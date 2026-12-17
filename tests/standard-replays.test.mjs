import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { makeLeague } from '../server/core.mjs'
import snapshots from '../server/standard24.json' with { type: 'json' }
import { profiles } from '../lib/profiles.mjs'
import { replayKey } from '../server/replay24.mjs'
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
  // The replay inherits the original run's age, not a replay or publication date.
  sql
    .prepare('UPDATE games SET created=? WHERE id=?')
    .run(Date.now() - 75 * 60000 - 1000, original)
  const second = await league.results(411, 1, 1)
  assert.equal(second.entries[0].ageMinutes, 75)
  assert.equal((await league.results(11)).entries[0].ageMinutes, 75)
  assert.ok(!('created' in second.entries[0]))
  assert.ok(!('validatedAt' in second.entries[0]))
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

test('global board ranks original publications once across versions, including demand-enabled GPE', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'rail-global-'))
  const league = makeLeague(dir)
  const sql = new DatabaseSync(join(dir, 'league.sqlite'))
  t.after(() => {
    sql.close()
    league.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const started = await league.agent('start_run', { publish: false })
  assert.equal(started.scenario, 811)
  await assert.rejects(
    league.browser('owner', { action: 'create', scenario: 611 }),
    /closed/,
  )
  await assert.rejects(league.agent('start_run', { scenario: 1011 }), /closed/)
  const original = '23d1726f3a3fd2002fd06867'
  async function publish(seed, name, trips, gpeDemand = 1) {
    const { game } = await league.browser('owner', {
      action: 'create',
      scenario: seed === 611 ? 411 : seed,
    })
    const result = {
      state: { gpeDemand },
      publicStats11: {
        points: Array(30).fill([trips, 20000, 2.55, 13000, 0, 0, 860000, 123]),
        events: Array(30).fill({ price: 0, open: [] }),
        ...(seed >= 400 && { adjustedTrips: trips }),
      },
    }
    sql
      .prepare(
        'UPDATE games SET id=?,seed=?,alias=?,score=?,result=? WHERE id=?',
      )
      .run(
        seed === 11 ? original : game.run,
        seed,
        name,
        seed < 400 ? trips : 104,
        JSON.stringify(result),
        game.run,
      )
  }
  await publish(11, 'classic', 8000000)
  await publish(811, 'new', 8500000)
  await publish(911, 'express', 9000000)
  await publish(111, 'pilot', 9500000, 0)
  await publish(611, 'lab', 9500000)
  await publish(411, null, 9500000)
  // Website filters group both networks. Agent queries keep their exact case.
  const combined = await league.results(811, 0, 60, 'version')
  assert.deepEqual(combined.entries.map((r) => r.seed).sort(), [811, 911])
  assert.deepEqual(
    (await league.results(811)).entries.map((r) => r.seed),
    [811],
  )
  const replay = (await league.results('global')).entries.find(
    (r) => r.id === original,
  )
  assert.equal(replay.mapId, replayKey(original, 11))
  const originals = (await league.results('global', 0, 60, 'version', true))
    .entries
  assert.equal(originals.find((r) => r.id === original).mapId, undefined)
  assert.equal(originals.find((r) => r.id === original).score, 8000000)
  assert.equal(originals.find((r) => r.id === original).originalOnly, undefined)
  assert.equal(replay.index, snapshots[replay.mapId].summary.score)
  const page = await league.results('global', 0, 1, 'version', true)
  assert.equal(page.next, 1)
  assert.equal(page.entries[0].alias, 'express')
  assert.deepEqual(
    (await league.results('global', 1, 60, 'version', true)).entries.map(
      (r) => [r.seed, r.position],
    ),
    [
      [811, 2],
      [11, 3],
    ],
  )
  assert.ok(
    (await league.results(411)).entries.some(
      (r) => r.id === replayId(original),
    ),
  )
  sql.prepare("UPDATE games SET alias='recent' WHERE seed=411").run()
  assert.equal(
    (await league.results('global')).entries.find((r) => r.alias === 'recent')
      .originalOnly,
    true,
  )
  sql.prepare('UPDATE games SET alias=NULL WHERE id=?').run(original)
  assert.ok(
    !(await league.results('global')).entries.some((r) => r.id === original),
  )
  await assert.rejects(
    league.browser('viewer', { action: 'watch', entry: replay.mapId }),
  )
})

test('v0.24 replay scores agree with the displayed metrics and contain no player data', () => {
  assert.ok(Object.keys(snapshots).length >= 27)
  for (const { days, stats, summary, omitted } of Object.values(snapshots)) {
    assert.equal(days.length, 30)
    assert.ok(omitted >= 0 && Number.isInteger(omitted))
    assert.deepEqual(
      days.map((d) => d.completed),
      stats.points.map((p) => p[0]),
    )
    const [row] = profiles(
      [{ ...stats, id: 'test', score: stats.adjustedTrips }],
      { test: stats.reach },
    )
    assert.equal(row.index, summary.score)
    assert.doesNotMatch(
      JSON.stringify({ days, stats, summary }),
      /"(alias|owner|plan|memo|name|profile|journal|notes|network|credential|spectator)":/,
    )
  }
})
