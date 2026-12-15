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
  assert.deepEqual(playerCases, [11, 29, 47, 111, 129, 147])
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
      assert.deepEqual(a.next, { ...b.next, gpe: true })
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
