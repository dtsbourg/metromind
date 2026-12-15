import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeLeague } from '../server/core.mjs'
import { hash } from '../sim/world.mjs'
import { suiteSummary } from '../sim/annual.mjs'
import { initial, advance, scorecard } from '../sim/finance.mjs'
const read = (p) => JSON.parse(readFileSync(p))

test('one-time codes, browser authority, isolated sessions and restart', async (t) => {
  const path = mkdtempSync(join(tmpdir(), 'rail-game-'))
  let league = makeLeague(path)
  t.after(() => {
    league.close()
    rmSync(path, { recursive: true, force: true })
  })
  const owner = (action, id) =>
    league.browser('owner', { action, id, scenario: 11 })
  const first = await owner('create'),
    id = first.game.run
  const claim = (code) => league.agent('claim_run', { code })
  const fresh = await owner('pair', id)
  await assert.rejects(() => claim(first.code), /expired/)
  const { access, current } = await claim(fresh.code)
  assert.equal(current.year, 2026)
  await assert.rejects(() => claim(fresh.code), /expired/)
  await assert.rejects(
    () => league.browser('stranger', { action: 'read', id }),
    /unavailable/,
  )
  await assert.rejects(() => owner('publish', id), /30 years/)
  await owner('pause', id)
  league.close()
  league = makeLeague(path)
  assert.equal((await league.agent('state', { access })).pausedBy, 'owner')
  await assert.rejects(() => league.agent('play', { access }), /Paused/)
  await owner('play', id)
  const other = await league.agent('new_run', { access, scenario: 29 })
  assert.notEqual(other.run, id)
  assert.notEqual(other.access, access)
  assert.equal((await league.agent('state', { access })).scenario, 11)
  await owner('revoke', id)
  await assert.rejects(() => league.agent('state', { access }), /revoked/)
  assert.equal(
    (await league.agent('state', { access: other.access })).scenario,
    29,
  )
  assert.equal((await league.agent('leaderboard', {})).entries.length, 0)
  const expiring = await owner('create')
  t.mock.timers.enable({ apis: ['Date'], now: expiring.expires })
  await assert.rejects(() => claim(expiring.code), /expired/)
  t.mock.timers.tick(86400001)
  await assert.rejects(
    () => league.agent('state', { access: other.access }),
    /expired/,
  )
})

for (const size of ['0.5B', '1.5B'])
  test(
    'Qwen2.5 ' + size + ' choices, financial ledgers and scores agree',
    () => {
      const data = read('public/tournament/Qwen2.5-' + size + '-Instruct.json')
      assert.equal(data.version, read('public/strategies.json')[0].version)
      assert.equal(
        data.driverSHA256,
        hash(readFileSync('tools/local_driver.py')),
      )
      assert.deepEqual(suiteSummary(data.runs), data.summary)
      for (const { seed, attempts, history, summary } of data.runs) {
        let state = initial(seed)
        assert.equal(attempts.length, 30)
        attempts.forEach((attempt, i) => {
          const { plan, ledger } = history[i]
          assert.equal(attempt.year, 2026 + i)
          assert.deepEqual(JSON.parse(attempt.content), plan)
          const values = attempt.selection.map(
            ({ token, menu, probabilities }) => {
              const index = 'ABCDE'.indexOf(token)
              assert.equal(probabilities[index], Math.max(...probabilities))
              return menu[index]
            },
          )
          assert.deepEqual(values.slice(0, 4), [
            plan.price,
            plan.upkeep,
            plan.fleet,
            plan.bonds,
          ])
          assert.deepEqual(
            values.slice(4).filter((v) => v !== 'none'),
            plan.start,
          )
          const replay = advance(state, plan)
          assert.deepEqual(replay.ledger, ledger)
          state = replay.next
        })
        assert.deepEqual(
          scorecard(
            state,
            history.map((h) => h.day),
          ),
          summary,
        )
      }
    },
  )

test('spectators only receive sanitized decisions and a rotated link stops working', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'rail-viewers-'))
  const db = makeLeague(dir)
  t.after(() => {
    db.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const { game, code } = await db.browser('owner', { action: 'create' })
  const { access } = await db.agent('claim_run', { code })
  const readView = (spectator, revision) =>
    db.browser('other', { action: 'watch', spectator, revision })
  const initial = await readView(game.spectator)
  assert.equal(initial.history.length, 0)
  assert.ok((await readView(game.spectator, initial.revision)).unchanged)
  const plan = {
    ...read('public/tournament/Qwen2.5-0.5B-Instruct.json').runs[0].history[0]
      .plan,
    memo: 'private-message',
  }
  const key = 'private-key'
  await db.agent('decide', { access, year: 2026, plan, key })
  const snapshot = await readView(game.spectator, initial.revision)
  assert.equal(snapshot.history[0].year, 2026)
  for (const secret of [access, code, game.run, game.spectator, plan.memo, key])
    assert.equal(JSON.stringify(snapshot).includes(secret), false)
  await assert.rejects(() =>
    db.browser('other', { action: 'watch', entry: game.run }),
  )
  await assert.rejects(() =>
    db.browser('other', { id: game.run, action: 'share' }),
  )
  const disabled = await db.browser('owner', { id: game.run, action: 'hide' })
  assert.equal(disabled.game.spectator, null)
  await assert.rejects(() => readView(game.spectator))
  const link = await db.browser('owner', { id: game.run, action: 'share' })
  assert.notEqual(link.game.spectator, game.spectator)
  assert.equal(
    (await readView(link.game.spectator)).summary.score,
    snapshot.summary.score,
  )
})

test('121 local scores paginate in rank order, search preserves global ranks and scenarios stay separate', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'rail-many-'))
  const db = makeLeague(dir)
  const { DatabaseSync } = await import('node:sqlite')
  const conn = new DatabaseSync(join(dir, 'league.sqlite'))
  t.after(() => {
    conn.close()
    db.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const { game } = await db.browser('owner', { action: 'create' })
  const insert = conn.prepare(
    "INSERT INTO games(id,owner,version,created,seed,result,alias,score) VALUES(?,'fixture',?,0,?,'{}',?,?)",
  )
  for (let i = 1; i <= 122; i++)
    insert.run(
      String(i),
      game.version,
      i === 122 ? 29 : 11,
      'Player ' + i,
      1000 - i,
    )
  assert.equal(await db.publishedScore(game.run), null)
  assert.equal(await db.publishedScore(game.spectator), null)
  const first = await db.agent('leaderboard', { scenario: 11 })
  const metrics = await db.results(11)
  assert.equal(metrics.next, 60)
  assert.equal(metrics.entries.length, 60)
  const next = await db.results(11, metrics.next)
  assert.equal(next.entries[0].position, 61)
  assert.equal((await db.results(11, next.next)).entries[0].position, 121)
  assert.equal((await db.results(29)).entries.length, 1)
  assert.equal(first.total, 121)
  assert.equal(first.entries.length, 10)
  const last = await db.browser('unknown', {
    action: 'board',
    scenario: 11,
    page: 13,
  })
  assert.equal(last.entries.length, 1)
  assert.equal(last.entries[0].position, 121)
  const search = await db.agent('leaderboard', {
    scenario: 11,
    search: 'plAYEr 111',
  })
  assert.equal(search.total, 1)
  assert.equal(search.entries[0].position, 111)
  assert.equal((await db.agent('leaderboard', { scenario: 29 })).total, 1)
  assert.equal((await db.agent('leaderboard', { scenario: 47 })).total, 0)
  await assert.rejects(() => db.agent('leaderboard', { page: 0 }))
})

test('watchers see connection changes without private settings and code-only claims remain valid', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'rail-profile-'))
  const db = makeLeague(dir)
  t.after(() => {
    db.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const { game, code } = await db.browser('player', { action: 'create' })
  const watch = (revision) =>
    db.browser('guest', {
      action: 'watch',
      spectator: game.spectator,
      revision,
    })
  const before = await watch()
  assert.equal(before.paired, false)
  const profile = {
    agent: 'Claude Code',
    model: 'Test model',
    reasoning: 'high',
  }
  await db.agent('claim_run', { code, ...profile })
  const paired = await watch(before.revision)
  assert.equal(paired.paired, true)
  assert.equal(paired.agent, null)
  assert.equal(paired.model, null)
  assert.equal(paired.reasoning, null)
  assert.equal(paired.history.length, 0)
  const id = game.run
  assert.equal(
    (await db.browser('player', { action: 'read', id })).game.model,
    profile.model,
  )
  await db.browser('player', { action: 'revoke', id })
  assert.equal((await watch(paired.revision)).paired, false)
  const next = await db.browser('player', { action: 'pair', id })
  const legacy = await db.agent('claim_run', { code: next.code })
  assert.equal(legacy.agent, null)
  assert.equal(legacy.reasoning, null)
})
