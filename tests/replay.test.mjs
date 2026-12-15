import test from 'node:test'
import assert from 'node:assert/strict'
import { events } from '../lib/replay.mjs'
test('replay deduplicates construction and openings and records a return to baseline', () => {
  const rows = [0, 1, 2, 3].map((i) => ({
    year: 2026 + i,
    ledger: {
      ticket: 2,
      delivered: i < 2 ? [] : ['C1'],
      network: { building: i < 2 ? ['C1'] : [] },
    },
    plan: { frequency: i < 2 ? { M1: 25 } : {}, start: i ? [] : ['C1'] },
  }))
  assert.deepEqual(
    events(rows).map(({ year, type, detail }) => [year, type, detail]),
    [
      [2026, 'start', 'C1'],
      [2026, 'frequency', [['M1', 25]]],
      [2028, 'open', 'C1'],
      [2028, 'frequency', [['M1', 0]]],
    ],
  )
})
test('old fixed timetable histories support non-mapped projects', () => {
  const rows = [0, 1].map((i) => ({
    year: 2026 + i,
    ledger: { ticket: 2 + i, delivered: i ? ['metro'] : [] },
    plan: { start: i ? [] : ['metro'] },
  }))
  assert.deepEqual(
    events(rows).map((e) => e.type),
    ['start', 'open', 'fare'],
  )
})
