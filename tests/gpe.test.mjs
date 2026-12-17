import test from 'node:test'
import assert from 'node:assert/strict'
import { expressLines, expressServices } from '../sim/gpe.mjs'
import { playerCases, baseCase, caseId } from '../sim/cases.mjs'
import { advance, initial, outlook } from '../sim/network.mjs'
import { basePlan } from '../sim/finance.mjs'
import { timetable } from '../sim/timetable.mjs'
import { simulate } from '../sim/dispatch.mjs'
import { railEngine } from '../server/core.mjs'
import { baselines } from '../server/results.mjs'
import { sampleLine, assess } from '../sim/lines.mjs'
import { prepare, applyReplay } from '../lib/engine.mjs'
import { ids } from '../lib/planned.mjs'

test('GPE case identity survives all 30 turns without changing the three financial scenarios', () => {
  assert.deepEqual(
    playerCases,
    [
      11, 29, 47, 111, 129, 147, 211, 229, 247, 311, 329, 347, 411, 429, 447,
      511, 529, 547, 611, 629, 647, 711, 729, 747, 811, 829, 847, 911, 929, 947,
      1011, 1029, 1047, 1111, 1129, 1147,
    ],
  )
  assert.throws(() => initial(112))
  for (const seed of [111, 129, 147]) {
    assert.equal(caseId(baseCase(seed), true), seed)
    assert.deepEqual(baselines(seed), [])
    let enhanced = initial(seed),
      original = initial(baseCase(seed))
    for (let year = 2026; year <= 2055; year++) {
      const a = advance(enhanced, basePlan),
        b = advance(original, basePlan)
      const { network, ...ledger } = a.ledger
      assert.deepEqual(ledger, b.ledger)
      assert.deepEqual(a.next, { ...b.next, gpe: true, gpeDemand: 1 })
      assert.equal(network.gpe, year)
      assert.deepEqual(network.open, [])
      assert.deepEqual(
        outlook(enhanced).grandParisExpress.inService,
        expressLines(year),
      )
      assert.equal(outlook(original).grandParisExpress, undefined)
      enhanced = a.next
      original = b.next
    }
  }
})
test('only commissioned sections carry trains and shared stations stay connected', () => {
  const { world } = railEngine(111)
  const endpoints = [
    [2026, { 18: [358, 'Christ de Saclay'] }],
    [2027, { 15: [84, 727], 18: [278, 'Christ de Saclay'] }],
    [
      2028,
      { 16: [266, 'Parc du Blanc-Mesnil'], 17: [266, 'Le Bourget Aéroport'] },
    ],
    [2029, { 16: [266, 727], 17: [266, 468] }],
    [2030, { 17: [266, 'Le Mesnil-Amelot'], 18: [278, 335] }],
    [2031, { '15N': [84, 'Champigny Centre'] }],
  ]
  for (const [year, expected] of endpoints) {
    const services = expressServices(year)
    for (const [key, ends] of Object.entries(expected)) {
      const pts = services[key].points
      assert.deepEqual(
        [pts[0], pts.at(-1)].map((p) => p.id ?? p.name),
        ends,
      )
      assert.ok(
        !expressServices(year - 1)[key] ||
          expressServices(year - 1)[key].points.length < pts.length,
      )
    }
  }
  assert.deepEqual(expressLines(2026), ['M18'])
  assert.deepEqual(expressLines(2027), ['M15', 'M18'])
  assert.deepEqual(expressLines(2028), ['M15', 'M16', 'M17', 'M18'])
  const network = {
    ...advance(initial(111), basePlan).ledger.network,
    gpe: 2031,
  }
  const { data, changes } = timetable(world.data, network)
  assert.deepEqual(changes, { M15: 764, M16: 382, M17: 382, M18: 382 })
  assert.equal(
    data.stations.filter(([name]) => name === 'Champigny Centre').length,
    1,
  )
  assert.equal(
    data.stations.filter(([name]) => name === 'La Courneuve Six Routes').length,
    1,
  )
  assert.ok(!world.data.stations[266][3].includes('M16'))
  assert.ok(data.stations[266][3].includes('M16'))
  assert.deepEqual(
    ids({ network }).filter((k) => /^M1[5-8]$/.test(k)),
    expressLines(2031),
  )
  assert.throws(() => assess(initial(111), { ...sampleLine, name: 'Métro 15' }))
  assert.throws(() =>
    advance(initial(111), { ...basePlan, frequency: { M18: 25 } }),
  )
})
test('express dispatch diverts real transfer journeys and matches replay alongside player works', () => {
  const { world, day } = railEngine(111)
  assert.equal(day.seed, 11)
  let s = initial(111),
    ledger
  for (let i = 0; i < 6; i++) {
    const r = advance(
      s,
      i === 0 ? { ...basePlan, line: sampleLine, start: ['rail1'] } : basePlan,
    )
    s = r.next
    ledger = r.ledger
  }
  assert.ok(ledger.network.open.includes('C1'))
  const { metrics, snapshot } = simulate(world, day, ledger, 5, true)
  const net = prepare(timetable(world.data, ledger.network).data)
  applyReplay(net, snapshot)
  assert.equal(net.trains.length, metrics.departures)
  for (const k of ['15', '16', '17', '18', 'C1']) {
    const boards = net.trains
      .filter((t) => t.line === 'M' + k)
      .reduce(
        (v, t) =>
          v + t.t.reduce((sum, val, i) => (i % 4 === 2 ? sum + val : sum), 0),
        0,
      )
    assert.ok(boards > 0, k)
    assert.equal(boards, metrics.lineTrips[k])
  }
})

test('demand phases mature independently, with no double counting of the southern arc', () => {
  const reference = (year) =>
    outlook({ ...initial(111), index: year - 2026 }).grandParisExpress
      .referenceEntries
  assert.deepEqual(reference(2026), { 18: 4400 })
  assert.equal(reference(2027)[15], 36000)
  assert.equal(reference(2028)[15], 48000)
  assert.equal(reference(2029)[15], 60000)
  assert.deepEqual(reference(2033), {
    15: 60000,
    '15N': 240000,
    16: 40000,
    17: 12000,
    18: 22000,
  })
})
test('new GPE riders use real trains and transfers and archived games retain their simulation', () => {
  const { world, day } = railEngine(111)
  const previous = initial(111)
  delete previous.gpeDemand
  const old = advance(previous, basePlan)
  assert.equal(old.next.gpeDemand, undefined)
  const legacy = simulate(world, day, old.ledger, 0).metrics
  assert.equal(legacy.lineTrips['18'], 0)
  assert.equal(legacy.gpeEntries, undefined)
  const { ledger } = advance(initial(111), basePlan)
  const { metrics, snapshot } = simulate(world, day, ledger, 0, true)
  assert.equal(metrics.gpeEntries, 4400)
  assert.equal(metrics.entered - legacy.entered, 4400)
  assert.equal(metrics.completed + metrics.abandoned, metrics.entered)
  assert.ok(metrics.transfers > legacy.transfers)
  assert.deepEqual(simulate(world, day, ledger, 0).metrics, metrics)
  const net = prepare(timetable(world.data, ledger.network).data)
  applyReplay(net, snapshot)
  const trains = net.trains.filter((t) => t.line === 'M18')
  const boards = (t) => t.t.reduce((n, x, i) => (i % 4 === 2 ? n + x : n), 0)
  assert.equal(
    trains.reduce((n, t) => n + boards(t), 0),
    metrics.lineTrips['18'],
  )
  const during = (h) =>
    trains
      .filter((t) => Math.floor(t.t[1] / 3600) === h)
      .reduce((n, t) => n + boards(t), 0)
  assert.ok(during(12) > 0)
  assert.ok(during(8) > during(12))
  assert.ok(during(18) > during(12))
})
