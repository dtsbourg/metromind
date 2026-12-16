import test from 'node:test'
import assert from 'node:assert/strict'
import { stationReach, networkKey, computeReach, reachVersion } from '../server/reach.mjs'
import cache from '../server/reach.json' with { type: 'json' }

test('legacy reach matches an independent scan of the final timetable', () => {
  assert.equal(cache.version, reachVersion)
  for (const plan of [null, { open: [], building: [], frequency: { M14: 25, A: 25, J: 25 }, designs: {} }]) {
    const expected = computeReach(plan)
    assert.equal(cache.values[networkKey(plan)], expected)
    assert.equal(stationReach(plan), expected)
  }
})

test('new timetables use the same 08:30 reach calculation', () => {
  const plan = { open: [], building: [], frequency: { M1: 25 }, designs: {} }
  assert.equal(stationReach(plan), computeReach(plan))
  assert.notEqual(networkKey(plan), networkKey(null))
})
