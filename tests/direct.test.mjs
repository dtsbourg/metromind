import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeLeague } from '../server/core.mjs'
import { basePlan } from '../sim/finance.mjs'

function league(t) {
  const dir = mkdtempSync(join(tmpdir(), 'metro-direct-'))
  const db = makeLeague(dir)
  t.after(() => {
    db.close()
    rmSync(dir, { recursive: true, force: true })
  })
  return db
}
function handoff(start) {
  const [id, token] = new URL(start.claim_url).hash.slice(1).split('.')
  assert.equal(id, start.run)
  return { action: 'claimOwner', id, token }
}
function checkPrivate(output, start) {
  const json = JSON.stringify(output)
  for (const secret of [start.access, handoff(start).token, start.claim_url]) {
    assert.ok(secret && !json.includes(secret), 'Secret in projection')
  }
}
test('direct starts have independent one-time management links and retain browser games', async (t) => {
  const db = league(t)
  const first = await db.browser('player', { action: 'create' })
  const start = await db.agent('start_run', { agent: 'Ekip', language: 'fr' })
  const other = await db.agent('start_run', { scenario: 429, publish: false })
  const { access, run: id } = start
  assert.match(start.alias, /^[a-z]+-[a-z]+-\d{2}$/)
  const generic = await db.agent('start_run', { alias: 'MetroMind-Benchmark' })
  assert.match(generic.alias, /^[a-z]+-[a-z]+-\d{2}$/)
  assert.equal(start.scenario, 811)
  assert.equal(start.current.year, 2026)
  assert.ok(start.contract)
  assert.equal(start.publish_on_finish, true)
  assert.equal(other.publish_on_finish, false)
  assert.equal(new URL(start.claim_url).pathname, '/fr/claim')
  assert.ok(start.watch_url.endsWith('/fr/map#watch=' + start.spectator))
  const request = handoff(start)
  const read = () => db.agent('state', { access })
  checkPrivate(await read(), start)
  const watch = await db.browser('visitor', {
    action: 'watch',
    spectator: start.spectator,
  })
  checkPrivate(watch, start)
  assert.equal(watch.ownerRun, undefined)
  for (const token of [start.spectator, access, handoff(other).token]) {
    await assert.rejects(db.browser('player', { ...request, token }), /Invalid/)
  }
  await assert.rejects(
    db.browser(request.token, { action: 'read', id }),
    /unavailable/,
  )
  await assert.rejects(db.agent('new_run', { access }), /start_run/)
  const claims = await Promise.allSettled([
    db.browser('player', request),
    db.browser('late', request),
  ])
  assert.deepEqual(
    claims.map((r) => r.status),
    ['fulfilled', 'rejected'],
  )
  const { runs, game } = claims[0].value
  assert.equal(game.owner_claimed, true)
  assert.equal(runs.length, 2)
  assert.ok(runs.some((r) => r.id === first.game.run))
  checkPrivate(game, start)
  await assert.rejects(
    db.browser('player', { action: 'read', id: other.run }),
    /unavailable/,
  )
  const manage = (action, args = {}) =>
    db.browser('player', { action, id, ...args })
  await manage('autoPublish', { autoPublish: false })
  assert.equal((await read()).publish_on_finish, false)
  await manage('pause')
  await assert.rejects(db.agent('play', { access }), /Paused/)
  await manage('steer', { priority: 'repair' })
  await manage('play')
  const steering_id = (await read()).current.steering.id
  const result = await db.agent('decide', {
    access,
    plan: basePlan,
    year: 2026,
    key: 'first',
    steering_id,
  })
  assert.equal(result.playMode, 'assisted')
  const { code } = await manage('pair')
  await assert.rejects(read(), /revoked/)
  const replacement = await db.agent('claim_run', { code })
  assert.equal(replacement.completedYears, 1)
  assert.equal(replacement.playMode, 'assisted')
})
test('unclaimed links expire, without extending agent access', async (t) => {
  const db = league(t)
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() })
  const start = await db.agent('start_run', { scenario: 447 })
  assert.equal(start.claim_until - Date.now(), 7 * 86400000)
  assert.equal(start.until - Date.now(), 86400000)
  t.mock.timers.tick(7 * 86400000)
  await assert.rejects(db.browser('browser', handoff(start)), /expired/)
  await assert.rejects(db.agent('state', { access: start.access }), /expired/)
})
test('Standard posts the server score once at completion and allows later owner withdrawal', async (t) => {
  const db = league(t)
  const start = await db.agent('start_run', {
    agent: 'Ekip',
    model: 'Example',
    alias: 'test-driver',
    swarm: { size: 2 },
  })
  const board = () => db.agent('leaderboard', { scenario: 811 })
  const decide = (year) =>
    db.agent('decide', {
      access: start.access,
      year,
      key: String(year),
      ...(year === 2030
        ? {
            swarm: {
              size: 3,
              composition: [
                { model: 'A', count: 1, role: 'planner' },
                { model: 'B', count: 2 },
              ],
            },
          }
        : {}),
      plan: basePlan,
    })
  for (let year = 2026; year < 2055; year++) await decide(year)
  assert.equal((await board()).total, 0)
  const result = await decide(2055)
  assert.equal(result.published, 'test-driver')
  assert.ok((await decide(2055)).alreadyApplied)
  const ranking = await board()
  assert.equal(ranking.total, 1)
  assert.equal(ranking.entries[0].score, result.summary.score)
  assert.equal(ranking.entries[0].playMode, 'agent')
  const rows = await db.results(811)
  assert.equal(rows.entries[0].playMode, 'agent')
  assert.equal(rows.entries[0].index, result.summary.score)
  assert.equal(result.swarm.size, 3)
  assert.deepEqual(rows.entries[0].swarm, result.swarm)
  assert.ok(Number.isSafeInteger(rows.entries[0].ageMinutes))
  assert.ok(
    (await db.results('global')).entries[0].ageMinutes >=
      rows.entries[0].ageMinutes,
  )
  assert.deepEqual(ranking.entries[0].swarm, result.swarm)
  const watch = await db.browser('viewer', {
    action: 'watch',
    entry: start.run,
  })
  assert.equal(watch.history[3].swarm.size, 2)
  assert.deepEqual(watch.history[4].swarm, result.swarm)
  assert.deepEqual(watch.history[29].swarm, result.swarm)
  assert.deepEqual(watch.swarm, result.swarm)
  await assert.rejects(
    db.agent('decide', {
      access: start.access,
      year: 2055,
      key: '2055',
      plan: basePlan,
      swarm: { size: 5 },
    }),
    /different key/,
  )
  checkPrivate(
    [
      ranking,
      rows,
      await db.browser('viewer', { action: 'watch', entry: start.run }),
    ],
    start,
  )
  const claimed = await db.browser('player', handoff(start))
  assert.equal(claimed.game.published, 'test-driver')
  await db.browser('player', { action: 'unpublish', id: start.run })
  assert.equal((await board()).total, 0)
})
test('private direct runs stay off the board even on the last budget', async (t) => {
  const db = league(t)
  const start = await db.agent('start_run', {
    scenario: 11,
    publish: false,
    alias: 'ignored',
  })
  for (let year = 2026; year <= 2055; year++)
    await db.agent('decide', {
      access: start.access,
      year,
      key: String(year),
      plan: basePlan,
    })
  assert.equal((await db.results(11)).entries.length, 0)
  assert.equal(
    (await db.browser('player', handoff(start))).game.status,
    'complete',
  )
})
