import test from 'node:test'
import {
  comparisonNetwork,
  prepare,
  applyReplay,
  selectNetwork,
} from '../lib/engine.mjs'
import assert from 'node:assert/strict'
import { events, replayStart, checkpoints } from '../lib/replay.mjs'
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

test('the tour opens on the featured year and preserves explicit year and chart links', () => {
  const history = Array.from({ length: 30 }, (_, i) => ({ year: 2026 + i }))
  const stories = [
    { key: 'C1', kind: 'line', year: 2049 },
    { key: 'service', line: 'M13', kind: 'service', year: 2041 },
    { key: 'fare', kind: 'fare', year: 2047 },
  ]
  const start = (params) =>
    replayStart(history, stories, new URLSearchParams(params))
  assert.deepEqual(start(''), { index: 23, story: 'C1', metric: 'trips' })
  assert.deepEqual(start('year=2055&metric=cash'), {
    index: 29,
    story: 'C1',
    metric: 'cash',
  })
  assert.deepEqual(start('focus=M13&year=2041'), {
    index: 15,
    story: 'service',
    metric: 'departures',
  })
  assert.deepEqual(start('story=fare&year=2046'), {
    index: 20,
    story: 'fare',
    metric: 'ticket',
  })
  assert.equal(start('story=unknown&year=2100').index, 23)
  assert.equal(replayStart(history, [], new URLSearchParams()).index, 29)
  assert.deepEqual(checkpoints(history, stories[0]), [
    [22, 'before'],
    [23, 'event'],
    [29, 'final'],
  ])
  assert.deepEqual(checkpoints(history, { year: 2026 }), [
    [0, 'event'],
    [29, 'final'],
  ])
  assert.deepEqual(checkpoints(history, { year: 2055 }), [
    [28, 'before'],
    [29, 'event'],
  ])
})

test('the original timetable stays independent across fixed-timetable replay years and line filters', () => {
  const data = {
    stations: [
      ['A', 0, 0, ['M1']],
      ['B', 10, 0, ['M1']],
    ],
    paths: [['M1', [0, 0, 10, 0]]],
    patterns: [[0, [0, 1], [0, 10]]],
    runs: [[0, [0, 1, 0, 0, 10, 11, 0, 0]]],
  }
  const day = (total) => ({
    total,
    cap: [20],
    boards: [total, 0],
    exits: [0, total],
  })
  const replay = prepare(data)
  applyReplay(replay, day(8))
  const initial = comparisonNetwork(data, day(3))
  const subset = (net, k = 'M1') => selectNetwork(net, new Set([k]))
  assert.equal(subset(replay).riders(5), 8)
  applyReplay(replay, day(11))
  assert.equal(subset(initial).riders(5), 3)
  assert.equal(subset(initial).active(5)[0].loads[0], 3)
  assert.equal(subset(initial, 'MC1').active(5).length, 0)
  assert.equal(subset(replay).riders(5), 11)
})
