import test from 'node:test'
import assert from 'node:assert/strict'
import { inputs } from '../sim/world.mjs'
import { schedule, areaScores } from '../lib/commute.mjs'
import { parseTrip, ticketCopy } from '../lib/tripTicket.mjs'
import noDrop from '../lib/noDrop.json' with { type: 'json' }
import boundaries from '../public/communes.json' with { type: 'json' }

const original = inputs()
const stops = original.data.stations
const morning = 30600
const base = schedule(original.data, null, morning)

test('original weekday journeys respect source restrictions, initial waiting and transfers', () => {
  assert.deepEqual(noDrop, original.noDrop)
  const trip = base.journey(189, 176)
  assert.equal(trip.seconds, 867)
  assert.equal(trip.transfers, 1)
  assert.deepEqual(
    trip.legs.map((l) => l.line),
    ['M4', 'M14'],
  )
  assert(trip.legs[1].depart - trip.legs[0].arrive >= 120)
  assert.equal(trip.legs.at(-1).arrive, morning + trip.seconds)
  assert.equal(trip.times[176], trip.seconds)
  assert.equal(base.journey(83, 164).times[164], null)
})
test('a new service changes the fastest journey only after it opens', () => {
  const network = {
    open: [],
    building: ['C1'],
    frequency: {},
    designs: {
      C1: {
        stock: 'M11',
        trains_per_hour: 15,
        points: [189, 47, 176].map((id) => ({ id })),
      },
    },
  }
  assert.equal(
    schedule(original.data, network, morning).journey(189, 176).seconds,
    867,
  )
  const plan = schedule(
    original.data,
    { ...network, open: ['C1'], building: [] },
    morning,
  )
  const trip = plan.journey(189, 176)
  assert.equal(trip.seconds, 448)
  assert.equal(trip.transfers, 0)
  assert.equal(trip.legs[0].line, 'MC1')
  assert.equal(trip.legs[0].points.length, 6)
  assert.equal(base.journey(189, 176).seconds, 867)
})
test('nearby transfers cannot chain and interchange time still applies to shorter walks', () => {
  const data = {
    stations: [0, 100, 690, 2000].map((x) => ['x' + x, x, 0, []]),
    paths: [['M1', [100, 0, 2000, 0]]],
    patterns: [[0, [1, 3], [0, 1900]]],
    runs: [
      [0, [90, 90, 0, 0, 120, 120, 0, 0]],
      [0, [130, 130, 0, 0, 160, 160, 0, 0], [0]],
      [0, [180, 180, 0, 0, 210, 210, 0, 0]],
    ],
  }
  const scan = schedule(data, null, 0)
  assert.equal(scan.journey(0, 2).seconds, null)
  const trip = scan.journey(0, 3)
  assert.equal(trip.seconds, 210)
  assert.equal(trip.legs[0].arrive, 80)
  assert.equal(trip.legs[1].depart, 180)
  assert.equal(schedule(data, null, 190).journey(0, 3).seconds, null)
})
test('the half-hour map and district scores agree on common destinations across GPE phases', () => {
  const initial = base.access()
  const network = { open: [], building: [], frequency: {}, designs: {} }
  const first = schedule(original.data, { ...network, gpe: 2026 }, morning)
  const full = schedule(original.data, { ...network, gpe: 2055 }, morning)
  const final = full.access()
  assert(
    full.journey(189, 176).added.length > first.journey(189, 176).added.length,
  )
  for (const [router, counts] of [
    [base, initial],
    [full, final],
  ]) {
    for (const id of [0, 12, 189, 302, 400, 769]) {
      const trip = router.journey(id, 176)
      assert.equal(
        trip.times.slice(0, stops.length).filter((v) => v != null).length - 1,
        counts[id],
      )
    }
  }
  assert.equal(boundaries.filter((a) => a.code.startsWith('75')).length, 20)
  const ids = boundaries.flatMap((a) => a.ids)
  assert.equal(ids.length, new Set(ids).size)
  assert(ids.every((id) => stops[id]))
  assert(areaScores(boundaries, initial, initial).every((a) => a.delta === 0))
  assert(areaScores(boundaries, initial, final).some((a) => a.delta > 0))
})
test('commute ticket validates inputs and annualizes one-way travel only', () => {
  const p = {
    from: '189',
    to: '176',
    at: '08:30',
    case: '11',
    entry: '94ca57b1d6df03d1daa0e280',
  }
  assert(parseTrip(p))
  for (const bad of [
    { from: '-1' },
    { at: '24:61' },
    { entry: 'watch' },
    { to: '189' },
    { case: '12' },
  ])
    assert.equal(parseTrip({ ...p, ...bad }), null)
  assert.equal(
    ticketCopy({
      ...parseTrip(p),
      run: { agent: 'Example' },
      diff: -419,
      chosen: { seconds: 448 },
      base: { seconds: 867 },
    }).change,
    '25.6 h saved / year',
  )
})
