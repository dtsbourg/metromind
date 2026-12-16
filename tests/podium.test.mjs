import assert from 'node:assert/strict'
import test from 'node:test'
import { podium } from '../server/podium.mjs'

test('the podium includes index leaders from later pages and preserves ties', async () => {
  const runs = [1, 2, 3, 4, 5].map(position => ({
    position, id: String(position), score: 8000000,
    points: [[100, 1, 2.55, 0, 0, 0, 0, 0]],
    events: [{ open: [], price: 0 }],
    reach: position === 5 ? 165 : position === 4 ? 160 : 155,
  }))
  const db = { results: async (seed, offset) => {
    assert.equal(seed, 11)
    return { entries: runs.slice(offset, offset + 3), next: offset ? null : 3 }
  }}
  const rows = await podium(db, 11)
  assert.deepEqual(rows.map(r => r.id), ['5', '4', '1'])
  assert.equal(rows[0].axes[4], 165)
  runs[3].reach = 165
  assert.deepEqual((await podium(db, 11)).map(r => r.position), [1, 1, 3])
  assert.deepEqual(await podium({ results: async () => ({ entries: [] }) }, 11), [])
})
