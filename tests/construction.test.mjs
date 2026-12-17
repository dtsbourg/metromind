import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, initial, outlook } from '../sim/network.mjs'
import { basePlan } from '../sim/finance.mjs'
import { assess, sampleLine, stationList } from '../sim/lines.mjs'
import { engineering, installment } from '../sim/construction.mjs'
import { chooseJourneys, demandEstimate } from '../sim/journeyChoice.mjs'
import { population } from '../server/catchment.mjs'
import { railEngine } from '../server/core.mjs'
import { indexCard, planningRules } from '../server/planning.mjs'
import { stationReach } from '../server/reach.mjs'
import { simulate } from '../sim/dispatch.mjs'
import { lab } from '../sim/cases.mjs'

test('construction versions retain the old cap and allow long ordered lines in v0.24', () => {
  const row = stationList
    .filter((s) => s.lines.includes('M1'))
    .sort((a, b) => a.at[0] - b.at[0])
  const line = { name: 'Cross town', stops: row.map((r) => r.id) }
  assert.ok(line.stops.length > 12)
  assert.throws(() => assess(initial(411), line), /12/)
  assert.equal(assess(initial(811), line).points.length, row.length)
  assert.equal(lab(811), false)
  assert.equal(lab(1111), true)
  assert.equal(planningRules(811).benchmark, '0.24')
  assert.equal(planningRules(411).benchmark, '0.21')
  assert.equal(assess(initial(411), sampleLine).opens, 2030)
  assert.throws(
    () => assess({ ...initial(811), index: 22 }, sampleLine),
    /2055/,
  )
})
test('no hairpins, river crossings charge real money, clock and bills agree', () => {
  assert.throws(
    () =>
      engineering(
        [
          { x: 0, y: 0 },
          { x: 800, y: 0 },
          { x: 280, y: 4 },
        ],
        -16,
        true,
        [],
      ),
    /curve/,
  )
  assert.ok(
    engineering(
      [
        { x: 0, y: -1000 },
        { x: 0, y: 2000 },
      ],
      -16,
      true,
      [],
    ).water > 0,
  )
  let state = initial(811)
  const q = assess(state, sampleLine)
  assert.equal(q.years, 8)
  assert.ok(q.costPerKm > 175)
  assert.equal(q.phases.fleetOrder, q.opens - 3)
  const bills = Array.from({ length: q.years }, (_, i) => installment(q, i))
  assert.ok(Math.abs(bills.reduce((a, b) => a + b) - q.cost) < 0.001)
  for (let i = 0; i <= q.years; i++) {
    const step = advance(
      state,
      i ? basePlan : { ...basePlan, line: sampleLine, start: ['X2'] },
    )
    const l = step.ledger
    if (!i)
      assert.throws(
        () => advance(step.next, { ...basePlan, line: sampleLine }),
        /Only two new lines/,
      )
    assert.equal(l.network.open.includes('C1'), i === q.years)
    assert.equal(
      l.network.progress.C1.trainsDelivered,
      i >= q.years - 1 ? q.trainsets : 0,
    )
    if (i < q.years)
      assert.ok(
        Math.abs(l.bills.C1 - bills[i] * outlook(state).railShock.capital) <
          0.001,
      )
    state = step.next
  }
  assert.equal(outlook(state).lineSlots, 2)
})
test('the same scenario has the same shortage regardless of agent, preview order or design name', () => {
  const s = initial(811)
  while (!outlook(s).railShock.delay) s.index++
  const a = assess(s, sampleLine),
    b = assess(s, { ...sampleLine, name: 'Other' })
  assert.equal(a.opens, b.opens)
  assert.equal(a.years, assess(initial(811), sampleLine).years + 1)
  assert.deepEqual(
    advance(s, { ...basePlan, line: sampleLine }),
    advance(s, { ...basePlan, line: sampleLine }),
  )
})
test('a direct ride must beat the transfer including waiting, access walks and available seats', () => {
  const world = {
    routes: [[0, 60, 1]],
    service: [[1], [257], [513]],
    calls: [
      { depart: 10, offset: 0, line: 'M1' },
      { time: 90 },
      { depart: 180, offset: 2, line: 'M1' },
      { time: 300 },
      { depart: 50, offset: 4, line: 'M1' },
      { time: 310 },
    ],
  }
  const original = {
    legs: [
      ['M1', 0, 1],
      ['M1', 1, 2],
    ],
    routes: [[0, 60, 1]],
  }
  const offer = { leg: 2, enter: 0, exit: 0 }
  const links = new Map([[0, new Map([[2, [offer]]])]])
  const pick = (n = 1) =>
    chooseJourneys(world, original, [[0, n, 0]], links, {
      delivered: [],
      demand: 1,
      supply: 1,
    })[0][2]
  assert.equal(pick(), 0)
  world.calls[5].time = 240
  assert.ok(pick() > 0)
  assert.equal(pick(721), 0)
  offer.exit = 80
  assert.equal(pick(), 0)
  offer.exit = 0
  offer.enter = 51
  assert.equal(pick(), 0)
})
test('reference demand, non-overlapping catchments, operation and lifetime access under real schedules', () => {
  const engine = railEngine(811)
  let s = initial(811)
  const q = assess(s, sampleLine)
  const est = demandEstimate(engine, q)
  assert.ok(est.fasterTrips > 0 && est.fasterTrips <= est.matchedTrips)
  assert.ok(est.minutesSaved > 0 && est.minutesSaved < est.fasterTrips * 60)
  assert.deepEqual(population(q.points), population([...q.points, ...q.points]))
  assert.ok(population(q.points).residents > 10000)
  const history = []
  for (let i = 0; i <= q.years; i++) {
    const { next, ledger } = advance(
      s,
      i ? basePlan : { ...basePlan, line: sampleLine },
    )
    const day =
      i === q.years
        ? simulate(engine.world, engine.day, ledger, i).metrics
        : { completed: 1, denied: 0, abandoned: 0, queueHours: 0 }
    history.push({ year: ledger.year, ledger, day })
    s = next
  }
  assert.ok(history.at(-1).day.lineTrips.C1 > 0)
  const a = stationReach(history[0].ledger.network)
  const b = stationReach(history.at(-1).ledger.network)
  const card = indexCard(history, s)
  assert.ok(b > a)
  assert.ok(
    Math.abs(card.metrics.reach - ((0.75 * (8 * a + b)) / 9 + 0.25 * b)) < 1e-8,
  )
})
