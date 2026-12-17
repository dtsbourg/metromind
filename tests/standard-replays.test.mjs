import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { makeLeague } from '../server/core.mjs'
import { replayId } from '../server/replays.mjs'
import { scoreIndex } from '../lib/scoreIndex.mjs'
import snapshot from '../server/standard-replays.json' with { type: 'json' }

test('v0.23 replay cohort contains only anonymous simulation metrics and consistent scores', () => {
  assert.equal(Object.keys(snapshot).length, 15)
  for (const { years, stats, summary, card } of Object.values(snapshot)) {
    assert.equal(years.length, 30)
    assert.equal(card.index, scoreIndex(Object.values(card.metrics)).index)
    assert.equal(summary.score, stats.adjustedTrips)
    assert.deepEqual(
      years.map(({ day }) => day.completed),
      stats.points.map((p) => p[0]),
    )
    assert.deepEqual(
      years.map(({ changes }) => changes.debt),
      stats.points.map((p) => p[3]),
    )
    assert.doesNotMatch(
      JSON.stringify({ years, stats, summary, card }),
      /"(alias|owner|plan|memo|name|profile|journal|notes|network|credential|spectator)":/,
    )
  }
})

test('Standard ranks before pagination and search, honors renames and withdrawal and leaves Classic intact', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'rail-standings-'))
  const league = makeLeague(dir)
  const sql = new DatabaseSync(join(dir, 'league.sqlite'))
  t.after(() => {
    sql.close()
    league.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const original = '23d1726f3a3fd2002fd06867',
    projected = replayId(original)
  async function add(seed, id, name, score) {
    const { game } = await league.browser('owner', {
      action: 'create',
      scenario: seed,
    })
    sql
      .prepare('UPDATE games SET id=?,alias=?,score=? WHERE id=?')
      .run(id, name, score, game.run)
  }
  await add(11, original, 'old', 8000000)
  await add(411, 'a'.repeat(24), 'winner', 110)
  await add(411, 'b'.repeat(24), 'third', 99)
  const second = await league.results(411, 1, 1)
  assert.equal(second.next, 2)
  assert.equal(second.entries[0].id, projected)
  assert.equal(second.entries[0].originalId, original)
  assert.equal(second.entries[0].position, 2)
  assert.equal(second.entries[0].index, snapshot[projected].card.index)
  assert.equal((await league.results(11)).entries[0].score, 8000000)
  assert.equal((await league.networks(411, 0, projected)).entries.length, 1)
  assert.equal((await league.competitors(411))[1].id, projected)
  assert.equal((await league.results(611)).entries.length, 0)
  sql.prepare('UPDATE games SET alias=? WHERE id=?').run('renamed', original)
  const found = await league.agent('leaderboard', {
    scenario: 411,
    search: 'renamed',
  })
  assert.equal(found.total, 1)
  assert.equal(found.entries[0].position, 2)
  assert.equal(found.entries[0].replayedFrom, 11)
  sql.prepare('UPDATE games SET alias=NULL WHERE id=?').run(original)
  assert.equal(
    (await league.browser('', { action: 'board', scenario: 411 })).total,
    2,
  )
  assert.equal((await league.networks(411, 0, projected)).entries.length, 0)
  await assert.rejects(
    league.browser('', { action: 'watch', entry: projected }),
  )
})
