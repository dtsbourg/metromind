import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeLeague } from '../server/core.mjs'
import { basePlan } from '../sim/finance.mjs'

function league(t) {
  const dir = mkdtempSync(join(tmpdir(), 'rail-publish-'))
  const db = makeLeague(dir)
  t.after(() => {
    db.close()
    rmSync(dir, { recursive: true, force: true })
  })
  return db
}

test('publication is an explicit, revocable choice for one run only', async (t) => {
  const db = league(t)
  const create = (options) =>
    db.browser('player', { action: 'create', ...options })
  await assert.rejects(
    () => create({ autoPublish: true, alias: 'name|agent' }),
    /Use a name/,
  )
  const { game, code } = await create({ autoPublish: 'true', alias: 'ignore' })
  assert.equal(game.pendingAlias, null)
  const id = game.run
  const schedule = {
    action: 'autoPublish',
    id,
    autoPublish: true,
    alias: 'later',
  }
  await assert.rejects(() => db.browser('other', schedule), /unavailable/)
  await assert.rejects(
    () => db.browser('player', { ...schedule, alias: '' }),
    /Use a name/,
  )
  assert.equal(
    (await db.browser('player', schedule)).game.pendingAlias,
    'later',
  )
  const { access } = await db.agent('claim_run', { code })
  const child = await db.agent('new_run', { access })
  assert.equal(
    (await db.browser('player', { action: 'read', id: child.run })).game
      .pendingAlias,
    null,
  )
  const cancelled = await db.browser('player', {
    ...schedule,
    autoPublish: false,
  })
  assert.equal(cancelled.game.pendingAlias, null)
  assert.equal((await db.results(11)).entries.length, 0)
})

test('last decision publishes once with the saved name and private notes excluded', async (t) => {
  const db = league(t)
  const { game, code } = await db.browser('player', {
    action: 'create',
    scenario: 29,
    autoPublish: true,
    alias: 'original',
    record: true,
  })
  const id = game.run
  const session = await db.agent('claim_run', {
    code,
    agent: 'Claude',
    model: 'Example',
    reasoning: 'high',
  })
  assert.ok(!JSON.stringify(session).includes('"original"'))
  const watch = { action: 'watch', spectator: game.spectator }
  assert.equal((await db.browser('player', watch)).ownerRun, id)
  assert.equal((await db.browser('other', watch)).ownerRun, undefined)
  const decide = (year) =>
    db.agent('decide', {
      access: session.access,
      year,
      key: String(year),
      plan: basePlan,
      ...(year === 2026
        ? {
            trace: { source: 'brief', topic: 'fares', summary: 'Private goal' },
          }
        : {}),
    })
  await db.browser('player', {
    action: 'autoPublish',
    id,
    autoPublish: true,
    alias: 'updated',
  })
  for (let year = 2026; year < 2055; year++) {
    const result = await decide(year)
    assert.equal(result.published, null)
    assert.equal(result.result_path, undefined)
  }
  assert.equal((await db.results(29)).entries.length, 0)
  assert.equal((await db.gallery(id)).entries.length, 0)
  assert.equal((await db.networks(29)).entries.length, 0)
  const finish = await decide(2055)
  assert.equal(finish.published, 'updated')
  assert.equal(finish.result_path, '/leaderboard?case=29#run-' + id)
  assert.equal((await decide(2055)).alreadyApplied, true)
  const board = await db.results(29)
  assert.equal(board.entries.length, 1)
  assert.equal(board.entries[0].agent, 'Claude')
  assert.equal(board.entries[0].score, finish.summary.score)
  assert.equal(board.entries[0].points.length, 30)
  assert.ok(board.entries[0].reach > 0)
  assert.equal((await db.results(29)).entries[0].reach, board.entries[0].reach)
  const replay = await db.browser('other', { action: 'watch', entry: id })
  const projection = await db.networks(29, 0, id)
  assert.equal(projection.entries.length, 1)
  assert.equal(projection.entries[0].agent, 'Claude')
  assert(!JSON.stringify(projection).includes('Private goal'))
  assert(!('history' in projection.entries[0]))
  assert.deepEqual(
    projection.entries[0].network?.open,
    replay.history.at(-1).ledger.network?.open,
  )
  assert.deepEqual(replay.traces, [])
  assert.ok(!JSON.stringify([board, replay]).includes('Private goal'))
  const gallery = await db.gallery(id)
  assert.equal(gallery.entries[0].alias, 'updated')
  assert(gallery.entries[0].stories.length)
  assert(!JSON.stringify(gallery).includes('Private goal'))
  assert.equal((await db.gallery(game.spectator)).entries.length, 0)
  await db.browser('player', { action: 'unpublish', id })
  assert.equal((await db.gallery(id)).entries.length, 0)
  assert.equal((await db.networks(29)).entries.length, 0)
  assert.equal((await db.gallery()).entries.length, 0)
  assert.equal((await decide(2055)).result_path, '/play?run=' + id)
  assert.equal((await db.results(29)).entries.length, 0)
  await assert.rejects(
    () => db.browser('other', { action: 'publish', id, alias: 'other' }),
    /unavailable/,
  )
  await assert.rejects(
    () =>
      db.browser('player', {
        action: 'autoPublish',
        id,
        autoPublish: true,
        alias: 'again',
      }),
    /complete/,
  )
})
