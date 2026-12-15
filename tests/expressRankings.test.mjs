import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { makeLeague } from '../server/core.mjs'

test('all GPE rankings exclude the transfer-only version without deleting it', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'metromind-ranks-'))
  const db = makeLeague(dir)
  const sql = new DatabaseSync(join(dir, 'league.sqlite'))
  t.after(() => {
    sql.close()
    db.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const create = async () =>
    (await db.browser('owner', { action: 'create', scenario: 111 })).game.run
  const old = await create(),
    current = await create()
  sql
    .prepare(
      "UPDATE games SET alias='archived',score=110,result=json_remove(result,'$.state.gpeDemand') WHERE id=?",
    )
    .run(old)
  sql
    .prepare("UPDATE games SET alias='current',score=100 WHERE id=?")
    .run(current)
  const board = await db.agent('leaderboard', { scenario: 111 })
  assert.equal(board.total, 1)
  assert.deepEqual(
    (await db.networks(111)).entries.map((r) => r.id),
    [current],
  )
  assert.equal(board.entries[0].id, current)
  assert.equal(board.entries[0].position, 1)
  assert.deepEqual(
    (await db.competitors(111)).map((row) => row.id),
    [current],
  )
  assert.deepEqual(
    (await db.results(111)).entries.map((row) => row.id),
    [current],
  )
  assert.equal(
    (await db.browser('owner', { action: 'read', id: old })).game.run,
    old,
  )
})
