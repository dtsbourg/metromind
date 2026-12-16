import { replayReport } from '../sim/replayVersions.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import {
  compile,
  session,
  validate,
  inputs,
  scenario,
  patience,
  score,
  funds,
  windowAt,
} from '../sim/world.mjs'

const plan = (...actions) => ({
  actions,
  reason: 'Test plan',
  expected_effect: 'Check flow',
})
const day = (requests) => ({
  requests,
  seed: 11,
  digest: 'test',
  incidents: [],
})
function fixture(trains, requests, routes, legs, noDrop = {}) {
  const db = {
    data: {
      stations: [['A'], ['B'], ['C']],
      paths: [['M3B'], ['M4']],
      patterns: trains.map(([l, st]) => [l, st]),
      runs: trains.map(([, st, ts, prohibited], i) => [
        i,
        ts.flatMap((t) => [t, t, 0, 0]),
        prohibited,
      ]),
    },
    routes,
    legs,
    noDrop,
    expected: requests.reduce((sum, r) => sum + r[1], 0),
  }
  return session(compile(db), day(requests))
}
function finish(s, actions = []) {
  for (let i = 0; i < 4; i++) s.step(plan(...(actions[i] || [])))
  return s.report()
}
test('FIFO partial boarding, retry, alight before boarding, and closed doors', () => {
  const s = fixture(
    [
      [0, [0, 1, 2], [15000, 15300, 15500]],
      [0, [0, 1, 2], [15600, 15800, 16000]],
    ],
    [
      [14900, 300, 0],
      [14910, 100, 1],
      [15100, 310, 2],
    ],
    [[0], [1], [2]],
    [
      ['M3B', 0, 1],
      ['M3B', 0, 2],
      ['M3B', 1, 2],
    ],
  )
  const { totals: t } = finish(s)
  assert.deepEqual(s.snapshot().boards, [350, 300, 0, 50, 10, 0])
  assert.deepEqual(s.snapshot().exits, [0, 300, 350, 0, 0, 60])
  assert.equal(t.peopleDenied, 60)
  assert.equal(t.completed, 710)
  assert.equal(
    t.queueSeconds,
    300 * 100 + 50 * 90 + 50 * 690 + 300 * 200 + 10 * 700,
  )
})
test('missed transfer, staffing and unique journey scoring', () => {
  const make = () =>
    fixture(
      [
        [0, [0, 1], [15000, 15300]],
        [1, [1, 2], [15450, 15700]],
        [1, [1, 2], [16100, 16500]],
      ],
      [[14950, 40, 0]],
      [[0, 200, 1]],
      [
        ['M3B', 0, 1],
        ['M4', 1, 2],
      ],
    )
  const a = finish(make()),
    b = finish(make(), [['staff:1']])
  assert.equal(a.totals.queueSeconds, (50 + 600) * 40)
  assert.equal(b.totals.queueSeconds, (50 + 10) * 40)
  assert.equal(b.totals.walkSeconds, 140 * 40)
  assert.equal(b.totals.completed, 40)
  assert.equal(b.totals.transferBoardings, 40)
  assert.equal(b.totals.boardings, 80)
  assert.equal(b.score, score(b.totals))
  assert.ok(b.score > a.score)
})
test('restricted stops, timeouts, distinct denials, unserved demand', () => {
  const s = fixture(
    [
      [0, [0, 1], [15000, 15400], [0]],
      [0, [0, 1], [15100, 15500]],
      [0, [0, 1], [15200, 15600]],
      [0, [0, 1], [15300, 15700]],
    ],
    [
      [14900, 800, 0],
      [14920, 40, -1],
    ],
    [[0]],
    [['M3B', 0, 1]],
    { 1: [1] },
  )
  const { totals: t } = finish(s)
  assert.equal(t.peopleDenied, 450)
  assert.equal(t.deniedAttempts, 550)
  assert.equal(t.completed, 700)
  assert.equal(t.noRoute, 40)
  assert.equal(t.abandoned, 100)
  assert.equal(t.queueSeconds, 350 * 300 + 350 * 400 + 100 * patience)
})
test('leases have lead time, reserves expire, journeys survive a window change', () => {
  const s = fixture(
    [
      [0, [0, 1], [35900, 36100]],
      [0, [0, 1], [36300, 36500]],
    ],
    [[35800, 810, 0]],
    [[0]],
    [['M3B', 0, 1]],
  )
  const a = finish(s, [['lease:M3B', 'reserve:M3B']])
  assert.deepEqual(s.snapshot().cap, [420, 402])
  assert.equal(a.history[0].metrics.completed, 0)
  assert.equal(a.history[1].metrics.completed, 810)
  assert.equal(a.remaining + a.spent, funds)
  assert.equal(windowAt(36000), 1)
  assert.throws(() => s.step(plan()), /finished/)
})
test('invalid and unaffordable plans do not mutate a session', () => {
  const s = fixture(
    [[0, [0, 1], [15000, 15500]]],
    [[14900, 1, 0]],
    [[0]],
    [['M3B', 0, 1]],
  )
  const old = s.inspect()
  for (const action of [
    plan('reserve:M3B', 'reserve:M3B'),
    plan('staff:4'),
    plan('constructor'),
    { ...plan(), expected_effect: '' },
    null,
    { ...plan(), euros: -3 },
  ])
    assert.throws(() => s.step(action))
  assert.deepEqual(s.inspect(), old)
  assert.throws(
    () => validate(plan('reserve:B'), { 'reserve:B': 100 }, 99),
    /Insufficient/,
  )
  assert.throws(
    () =>
      validate(plan('lease:B', 'lease:D'), { 'lease:B': 1, 'lease:D': 1 }, 100),
    /limit/,
  )
  assert.throws(() => s.report(), /Incomplete/)
})
test('calibrated entries reconcile in each draw, and all replay ledgers match', () => {
  const world = compile(inputs()),
    calibration = JSON.parse(readFileSync('sim/calibration.json'))
  const hourly = readFileSync('sim/station-hours.csv', 'utf8')
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => line.split(',').slice(-27, -3).map(Number))
  const logs = ['hold', 'reserve', 'staff', 'adaptive'].map((n) =>
    JSON.parse(readFileSync('sim/' + n + '.json')),
  )
  for (const [i, seed] of [11, 29, 47].entries()) {
    const sc = scenario(seed),
      hours = hourly.map((row) => row.map(() => 0))
    for (const [time, n, id] of sc.requests) {
      const origin = world.legs[world.routes[id][0]][1]
      hours[origin][Math.floor(time / 3600) - 4] += n
    }
    assert.deepEqual(hours, hourly)
    for (const file of logs) {
      const s = session(world, sc),
        { attempts, ...expected } = file.runs[i]
      for (const row of expected.history) s.step(row.plan)
      const actual = s.report()
      assert.deepEqual(replayReport(actual, expected), expected)
      const t = actual.totals
      assert.equal(t.entered, calibration.targetEntries)
      assert.ok(t.peopleDenied <= t.deniedAttempts)
      assert.ok(t.completed <= t.entered)
      assert.equal(t.boardings, t.alightings)

      assert.deepEqual(
        s.snapshot(),
        JSON.parse(
          gunzipSync(
            readFileSync(
              'public/' + file.name + (seed === 11 ? '' : '-' + seed) + '.bin',
            ),
          ),
        ),
      )
    }
  }
})
