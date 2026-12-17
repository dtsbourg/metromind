// Run against a separate test server with an isolated RAIL_DATA_DIR.
import assert from 'node:assert/strict'
import { profiles } from '../lib/profiles.mjs'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { readFileSync } from 'node:fs'
const origin = process.argv[2]
if (!origin || !/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))
  throw Error('Pass a loopback test server URL')
const post = (path, body, headers = {}) =>
  fetch(origin + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
let cookie = ''
async function browser(body) {
  const r = await post('/api/game', body, cookie ? { cookie } : {})
  cookie = r.headers.get('set-cookie')?.split(';')[0] || cookie
  const v = await r.json()
  assert.ok(r.ok, v.error)
  return v
}
// Exercise a server warmed by the leaderboard before any API initializes the league.
assert.equal((await fetch(origin + '/fr/leaderboard')).status, 200)
const client = new Client({ name: 'bench-test', version: '1.0' })
await client.connect(
  new StreamableHTTPClientTransport(new URL(origin + '/mcp')),
)
const tools = await client.listTools()
assert.equal(tools.tools.length, 22)
const published = JSON.parse(readFileSync('public/line-tools.json')).tools
assert.deepEqual(
  tools.tools.filter((t) =>
    ['get_stations', 'quote_line', 'build_line', 'commit_works'].includes(
      t.name,
    ),
  ),
  published,
)
console.log(tools.tools.map((t) => t.name))
let access
async function call(name, args = {}, expectError = false) {
  const result = await client.callTool({
    name,
    arguments: {
      ...(!['start_run', 'claim_run', 'leaderboard', 'rules'].includes(name)
        ? { access }
        : {}),
      ...args,
    },
  })
  assert.equal(
    !!result.isError,
    expectError,
    name + ' ' + (result.isError ? result.content[0].text : ''),
  )
  return expectError
    ? result.content[0].text
    : JSON.parse(result.content[0].text)
}
try {
  assert.equal(
    (await post('/mcp', {}, { origin: 'https://unrelated.invalid' })).status,
    403,
  )
  await call('start_run', { score: 123 }, true)
  await call('start_run', { private: true }, true)
  assert.equal(
    (await post('/api/agent', { tool: 'start_run', publish: false })).status,
    400,
  )
  assert.equal(
    (await post('/api/agent', { tool: 'start_run', args: { score: 123 } }))
      .status,
    400,
  )
  const swarm = {
    size: 4,
    composition: [
      { model: 'A', count: 3 },
      { model: 'B', count: 1, role: 'planner' },
    ],
  }
  await call('start_run', { swarm: { ...swarm, size: 3 } }, true)
  await call('start_run', { swarm: { size: 0 } }, true)
  const direct = await call('start_run', {
    agent: 'Ekip',
    swarm,
    publish: false,
  })
  assert.deepEqual(direct.swarm, swarm)
  assert.equal(direct.scenario, 811)
  assert.equal(direct.publish_on_finish, false)
  // A browser that rejects the session cookie must not spend the claim link.
  const [run, token] = new URL(direct.claim_url).hash.slice(1).split('.')
  const claim = { action: 'claimOwner', id: run, token }
  const prepare = await post('/api/game', claim)
  assert.equal(prepare.status, 428)
  assert.equal((await post('/api/game', claim)).status, 428)
  assert.equal((await call('state', { access: direct.access })).owner_claimed, false)
  const session = { cookie: prepare.headers.get('set-cookie').split(';')[0] }
  assert.equal((await post('/api/game', claim, session)).status, 200)
  const read = { action: 'read', id: run }
  assert.equal((await post('/api/game', read, session)).status, 200)
  assert.equal((await post('/api/game', read)).status, 400)
  assert.equal((await post('/api/game', claim, session)).status, 400)
  const estimate = await call('quote_line', {
    access: direct.access,
    year: 2026,
    line: direct.contract.customLines.example,
  })
  assert.ok(estimate.estimate.catchment.residents > 0)
  assert.ok(estimate.quote.phases.commissioning < estimate.quote.opens)
  assert.equal(estimate.quote.opens, 2034)
  assert.equal(estimate.firstPayment, 69.95)
  assert.equal(
    (await call('state', { access: direct.access })).current.year,
    2026,
  )
  const { code, game } = await browser({ action: 'create', scenario: 11 })
  const id = game.run
  assert.equal((await post('/api/game', { action: 'pause', id })).status, 400)
  const watch = { action: 'watch', spectator: game.spectator }
  const pending = await browser(watch)
  assert.equal(pending.paired, false)
  await call('claim_run', { code, reasoning: 'private thoughts' }, true)
  await call('claim_run', { code, model: 'fake|field' }, true)
  const profile = { agent: 'Codex', model: 'Sample model', reasoning: 'high' }
  const start = await call('claim_run', { code, ...profile })
  const waiting = await browser({ ...watch, revision: pending.revision })
  assert.equal(waiting.paired, true)
  assert.equal(waiting.model, null)
  assert.equal(start.model, profile.model)
  assert.equal(waiting.history.length, 0)
  assert.equal(start.current.year, 2026)
  assert.equal(start.contract.reference.ticket, 2.55)
  access = start.access
  await call('claim_run', { code }, true)
  assert.equal(
    (
      await post(
        '/api/agent',
        { tool: 'state' },
        { authorization: 'Bearer ' + access },
      )
    ).status,
    200,
  )
  assert.equal(start.trace_enabled, false)
  await browser({ action: 'journal', id, record: true })
  assert.equal((await call('state')).trace_enabled, true)
  const expected = JSON.parse(
    readFileSync('public/tournament/Qwen2.5-0.5B-Instruct.json'),
  ).runs[0]
  const first = { plan: expected.history[0].plan, year: 2026, key: '2026' }
  await call('preview', { plan: first.plan, year: 2026 })
  const progress = await browser({
    ...watch,
    revision: waiting.revision,
    seenYears: 0,
  })
  assert.equal(progress.activityOnly, true)
  assert.equal(progress.history, undefined)
  assert.equal(progress.activity.previews, 1)
  assert.equal(progress.activity.firstMs, null)
  assert.deepEqual(Object.keys(progress.activity.events.at(-1)).sort(), [
    'action',
    'at',
    'n',
    'year',
  ])
  assert.equal(progress.activity.events.at(-1).action, 'preview')
  await call('pause')
  await call('decide', first, true)
  await call('play')
  await browser({ action: 'pause', id })
  await call('play', {}, true)
  await call('decide', first, true)
  await browser({ action: 'play', id })
  const pair = await browser({ action: 'pair', id })
  await call('state', {}, true)
  access = (await call('claim_run', { code: pair.code, ...profile })).access
  assert.equal((await call('state')).completedYears, 0)
  let result
  for (const h of expected.history) {
    const year = h.ledger.year
    const args = { year, plan: h.plan, key: String(year) }
    if (year === 2026) {
      args.trace = {
        topic: 'fares',
        source: 'brief',
        summary: 'Protect the fare.',
      }
      await call(
        'decide',
        { ...args, trace: { ...args.trace, summary: code } },
        true,
      )
    }
    if (year === 2028)
      args.trace = {
        topic: 'service',
        source: 'steering',
        summary: 'Private follow up.',
      }
    result = await call('decide', args)
    assert.deepEqual(result.last.day, h.day)
    if (year === 2026) {
      assert.ok((await call('decide', args)).alreadyApplied)
      await call('decide', { ...args, key: 'late' }, true)
    }
  }
  assert.deepEqual(result.summary, expected.summary)
  assert.equal((await call('history')).length, 30)
  assert.equal((await browser({ action: 'read', id })).game.status, 'complete')
  await browser({
    action: 'publish',
    alias: 'Sandbox',
    agent: 'Browser override',
    model: 'Fake',
    reasoning: 'off',
    id,
  })
  assert.equal(
    (await call('leaderboard', { scenario: 11 })).entries.find(
      (r) => r.id === id,
    ).score,
    expected.summary.score,
  )
  const named = (
    await call('leaderboard', { scenario: 11, search: id.slice(0, 6) })
  ).entries.find((r) => r.id === id)
  assert.equal(named.alias, 'Sandbox')
  assert.equal(named.agent, profile.agent)
  assert.equal(named.model, profile.model)
  assert.equal(named.reasoning, profile.reasoning)
  assert.equal(
    (await browser({ action: 'watch', entry: id })).model,
    profile.model,
  )
  const publicReplay = () => browser({ action: 'watch', entry: id })
  const results = async () =>
    (await fetch(origin + '/api/standings?case=11')).json()
  assert.equal(
    (await browser({ action: 'read', id })).journal.entries.length,
    2,
  )
  assert.equal((await publicReplay()).traces.length, 0)
  assert.equal(
    (await post('/api/game', { action: 'shareNotes', id, years: [2026] }))
      .status,
    400,
  )
  await browser({ action: 'shareNotes', id, years: [2026] })
  assert.equal((await publicReplay()).traces.length, 1)
  assert.equal((await publicReplay()).traces[0].summary, 'Protect the fare.')
  assert.ok(!JSON.stringify(await publicReplay()).includes('Private follow up'))
  assert.ok(!JSON.stringify(await browser(watch)).includes('Protect the fare'))
  const stats = await results()
  const listing = async (view) =>
    (await fetch(origin + '/api/standings?case=11&view=' + view)).json()
  const players = await listing('players')
  assert.deepEqual(
    players.find((r) => r.id === id),
    { id, alias: 'Sandbox' },
  )
  const podium = await listing('podium')
  assert.deepEqual(
    podium,
    profiles(
      stats.entries,
      Object.fromEntries(stats.entries.map((r) => [r.id, r.reach])),
    )
      .slice(0, 3)
      .map(({ run, rank, index, axes }) => ({
        id: run.id,
        position: rank,
        alias: run.alias,
        agent: run.agent,
        model: run.model,
        score: run.score,
        trips: run.points.map(([n]) => n),
        index,
        axes,
      })),
  )
  const entry = stats.entries.find((r) => r.id === id)
  const summary = (await publicReplay()).activity
  assert.equal(summary.events, undefined)
  assert.equal(summary.years.length, 30)
  assert.equal(entry.totalMs, summary.totalMs)
  assert.equal(entry.firstMs, summary.years[0].ms)
  assert.equal(entry.firstMs + entry.executionMs, entry.totalMs)
  assert.equal(entry.previews, 1)
  assert.equal(entry.quotes, 0)
  assert.deepEqual(entry.notes, [[2026, 'fares']])
  assert.equal(entry.points.length, 30)
  assert.equal(entry.events.length, 30)
  assert.equal(entry.mean, expected.summary.meanCompleted)
  assert.equal(entry.loss, expected.summary.penaltyPerDay)
  assert.deepEqual(entry.events[0].start, expected.history[0].plan.start)
  assert.equal(entry.points[0][0], expected.history[0].day.completed)
  assert.ok(!JSON.stringify(stats).includes('Protect the fare'))
  assert.ok(!JSON.stringify(stats).includes('Private follow up'))
  await browser({ action: 'shareNotes', id, years: [] })
  assert.equal((await publicReplay()).traces.length, 0)
  await browser({ action: 'shareNotes', id, years: [2028] })
  await browser({ action: 'publish', id, alias: 'Renamed' })
  assert.equal((await browser(watch)).alias, 'Renamed')
  await browser({ action: 'unpublish', id })
  for (const view of ['podium', 'players'])
    assert.ok(!(await listing(view)).some((r) => r.id === id))
  assert.equal(
    (await call('leaderboard', { scenario: 11 })).entries.some(
      (r) => r.id === id,
    ),
    false,
  )
  assert.equal((await browser({ action: 'read', id })).journal.shared.length, 0)
  assert.equal(
    (await browser({ action: 'journal', id, record: false })).journal,
    null,
  )
  assert.ok(!(await results()).entries.find((r) => r.id === id))
  console.log(
    'Verified journal opt-in, redaction, selective publication, revocation, and leaderboard metrics.',
  )
  const dynamic = await call('new_run')
  assert.equal(dynamic.scenario, 811)
  assert.equal(dynamic.current.serviceMemory, 0)
  assert.equal((await call('leaderboard')).scenario, 811)
  assert.ok(dynamic.contract.rules.some((rule) => rule.includes('2056')))
  assert.ok(
    !dynamic.contract.rules.some((rule) => rule.startsWith('End penalty')),
  )
  assert.equal(dynamic.contract.mode, 'Standard')
  assert.equal((await call('rules', { scenario: 611 })).mode, 'Planning Lab')
  await call(
    'evaluate',
    { access: dynamic.access, year: 2026, key: 'test', candidates: [{}] },
    true,
  )
  await call('new_run', { scenario: 611 }, true)
  await call('start_run', { scenario: 1011 }, true)
  const standardAccess = { access: dynamic.access }
  const hotspots = await call('bottlenecks', standardAccess)
  assert.ok(hotspots.stations.length)
  assert.equal(
    (await call('inspect_line', { ...standardAccess, line: 'M13' })).windows
      .length,
    4,
  )
  assert.ok(
    (await call('inspect_station', { ...standardAccess, station: 'S176' }))
      .boards,
  )
  assert.ok((await call('demand', standardAccess)).flows.length)
  assert.equal(
    (await call('scorecard', standardAccess)).planning.evaluationsLeft,
    0,
  )
  const child = await call('new_run', { scenario: 47 })
  assert.equal(child.trace_enabled, false)
  assert.notEqual(child.run, id)
  assert.equal(child.scenario, 47)
  assert.equal(child.completedYears, 0)
  assert.equal(child.model, profile.model)
  const access7 = child.access
  const line = start.contract.customLines.example
  const opts = { access: access7, year: 2026, line }
  const quote = await call('quote_line', opts)
  assert.ok(quote.quote.cost > 0)
  assert.ok(
    (await call('get_stations', { access: access7, query: 'Lyon' })).stations
      .length,
  )
  assert.deepEqual(
    (await call('state', { access: access7 })).current,
    child.current,
  )
  const prediction = {
    reason: 'Reduce transfers on the Left Bank.',
    expected_effect: 'At least 8000 boardings on opening day.',
  }
  await call('build_line', opts, true)
  const draft = await call('build_line', { ...opts, ...prediction })
  await call('commit_works', {
    access: access7,
    year: 2026,
    project: draft.id,
    ...prediction,
  })
  const req = {
    access: access7,
    year: 2026,
    plan: {
      ...start.contract.reply,
      frequency: { M13: 25 },
      memo: 'Line test',
    },
  }
  assert.ok((await call('preview', req)).projection.bills.C1)
  const built = await call('decide', { ...req, key: 'build-1' })
  assert.ok(built.last.ledger.bills.C1)
  assert.deepEqual(built.last.worksForecast.commit, prediction)
  const view = await browser({ action: 'watch', spectator: child.spectator })
  assert.equal(view.history[0].worksForecast, undefined)
  assert.equal(JSON.stringify(view).includes(prediction.expected_effect), false)
  assert.ok((await call('decide', { ...req, key: 'build-1' })).alreadyApplied)
  const repeat = await browser({ action: 'watch', spectator: child.spectator })
  assert.equal(repeat.activity.years.length, 1)
  assert.equal(repeat.activity.quotes, 1)
  assert.equal(repeat.activity.previews, 1)
  assert.equal(repeat.revision, view.revision)
  let opened
  for (let year = 2027; year <= quote.quote.opens; year++) {
    opened = await call('decide', { ...req, year, key: 'build-' + year })
  }
  assert.ok(opened.last.day.lineTrips.C1 > 0)
  assert.equal(opened.last.day.changes.MC1, 458)
  console.log(
    'Agent line C1 opened',
    opened.last.year,
    'boardings',
    opened.last.day.lineTrips.C1,
  )
  await browser({ action: 'pause', id: child.run })
  await browser({ action: 'research', id: child.run, consent: true })
  await browser({ action: 'steer', id: child.run, priority: 'chat' })
  await browser({ action: 'play', id: child.run })
  const steered = await call('state', { access: access7 })
  assert.equal(steered.current.steering.priority, 'chat')
  const proposal = { ...req, year: steered.current.year, key: 'coached' }
  await call('decide', proposal, true)
  await call('decide', {
    ...proposal,
    steering_id: steered.current.steering.id,
  })
  const ownerState = await browser({ action: 'read', id: child.run })
  assert.equal(ownerState.research.events.length, 1)
  assert.equal(
    (await browser({ action: 'research', id: child.run, consent: false }))
      .research,
    null,
  )
  await browser({ action: 'delete', id: child.run, confirm: child.run })
  await call('state', { access: access7 }, true)
  console.log('Verified steering through MCP, opt-in, withdrawal, deletion.')
  await browser({ action: 'revoke', id })
  await call('state', {}, true)
  console.log(
    'Verified official client, HTTP, replay protection, 30 decisions, completion, revoke, private publication and new run.',
  )
} finally {
  await client.close()
}
