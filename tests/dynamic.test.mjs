import test from 'node:test'
import assert from 'node:assert/strict'
import { modeChoice, remember } from '../sim/mobility.mjs'
import { basePlan, closing } from '../sim/finance.mjs'
import { advance, initial, scorecard } from '../sim/network.mjs'
import { operate } from '../sim/campaign.mjs'
import { railEngine } from '../server/core.mjs'
import { baselines } from '../server/results.mjs'
import { defaultCase, caseId, family } from '../sim/cases.mjs'
import {
  modelBoard,
  personalize,
  mixes,
  parseWeights,
} from '../lib/ranking.mjs'

test('new campaigns default to Standard and keep the twelve scenario families separate', () => {
  assert.equal(defaultCase, 811)
  for (const first of [
    11, 111, 211, 311, 411, 511, 611, 711, 811, 911, 1011, 1111,
  ]) {
    const cases = family(first)
    assert.deepEqual(cases, [first, first + 18, first + 36])
    for (const id of cases) {
      const s = initial(id)
      assert.equal(!!s.mobility, first > 200)
      assert.equal(!!s.gpe, first % 200 === 111)
      assert.equal(caseId(id, !!s.gpe), id)
      if (first > 11) assert.deepEqual(baselines(id), [])
    }
  }
})
test('service deterioration shifts mode choice faster than recovery, affecting next year revenue', () => {
  const day = {
    entered: 60,
    queueHours: 10,
    walkHours: 0,
    denied: 0,
    abandoned: 0,
  }
  assert.equal(remember(0, day), 0)
  const worse = remember(0, { ...day, queueHours: 20 })
  assert.equal(worse, 7)
  assert.equal(remember(worse, day), 4.9)
  for (const key of ['walkHours', 'denied', 'abandoned'])
    assert(remember(0, { ...day, [key]: 8 }) > 0)
  const normal = modeChoice(1, 0)
  assert.equal(normal.factor, 1)
  const weak = modeChoice(1, worse)
  assert(weak.shares.rail < normal.shares.rail)
  for (const key of ['bus', 'car', 'walk'])
    assert(weak.shares[key] > normal.shares[key])
  assert(
    Math.abs(Object.values(weak.shares).reduce((a, b) => a + b, 0) - 1) <
      0.000003,
  )
  const s = initial(211)
  const a = advance(s, basePlan).ledger,
    b = advance(s, { ...basePlan, price: -3 }).ledger
  assert(b.demand > a.demand && b.farebox < a.farebox)
  assert.deepEqual(s, initial(211))
  s.mobility.memory = worse
  assert(advance(s, basePlan).ledger.farebox < a.farebox)
})
test('debt balance alone is neutral in Dynamic and the worse endpoint counts once per risk', () => {
  const legacy = initial(11),
    s = initial(211)
  legacy.debt += 1000
  s.debt += 1000
  assert.equal(closing(legacy).loanGap, 1000)
  assert.equal(closing(s).penalty, 0)
  s.cash = -25
  s.backlog = 20
  s.mobility.audit = { liquidity: 10, repairs: 30, serviceGap: 5 }
  assert.deepEqual(closing(s), {
    loanGap: 0,
    liquidity: 25,
    repairs: 30,
    serviceGap: 5,
    penalty: 60,
  })
})
test('the automatic GPE continuation contributes liabilities but no extra day to the score', () => {
  const plan = { ...basePlan, frequency: { M1: 25 }, fleet: 25, price: -3 }
  let s = initial(311)
  for (let i = 0; i < 29; i++) s = advance(s, basePlan).next
  const step = advance(s, plan)
  const day = operate(railEngine(311), step, plan)
  const { next } = step
  assert.equal(next.index, 30)
  assert.throws(() => advance(next, basePlan), /complete/)
  const audit = next.mobility.audit
  assert.equal(audit.year, 2056)
  assert(audit.completed > 0)
  const hold = advance(next, { ...plan, price: 0 }, { unattended: true })
  assert.equal(hold.ledger.network.gpe, 2056)
  assert.equal(hold.ledger.ticket, step.ledger.ticket)
  assert.equal(audit.cash, hold.next.cash)
  assert(audit.repairs > next.fleetGap)
  const result = scorecard(next, Array(30).fill(day))
  assert.equal(result.meanCompleted, day.completed)
  assert.equal(result.years, 30)
  assert.equal(result.repairs, audit.repairs)
})
test('personal weights invert costs, preserve ties, and never silently substitute missing reach', () => {
  const run = (id, ticket, denied) => ({
    id,
    score: 30,
    position: id,
    points: [[90, denied, ticket, 0, 0, 0, 10, 10]],
    events: [{ open: [] }],
  })
  const rows = [run(1, 2, 12), run(2, 3, 1)]
  assert.equal(personalize(rows, [0, 1, 0, 0, 0, 0])[0].run.id, 1)
  const best = personalize(rows, [0, 0, 0, 50, 0, 0])[0]
  assert.equal(best.run.id, 2)
  assert.equal(best.values[3], 1)
  assert.equal(best.values[2], 6)
  assert.deepEqual(
    personalize(rows, [10, 0, 0, 0, 0, 0]).map((r) => [r.place, r.value]),
    [
      [1, 50],
      [1, 50],
    ],
  )
  assert.throws(() => personalize(rows, mixes.balanced), /Incomplete/)
  assert.equal(
    personalize(rows, [0, 0, 0, 0, 0, 1], { 1: 5, 2: 9 })[0].run.id,
    2,
  )
  assert.deepEqual(parseWeights('0,0,0,100,0,0'), [0, 0, 0, 100, 0, 0])
  for (const bad of ['-1,1,1,1,1,1', '0,0,0,0,0,0', '101,0,0,0,0,1', undefined])
    assert.deepEqual(parseWeights(bad), mixes.balanced)
})
test('research gives each scenario equal weight, separates effort and leaves incomplete rows unranked', () => {
  const run = (score, reasoning = 'low') => ({
    agent: 'CLI',
    model: 'A',
    score,
    reasoning,
  })
  const rows = modelBoard([
    [run(10), run(30), run(99, 'high'), { score: 100 }],
    [run(30)],
    [run(40)],
  ])
  assert.equal(rows.length, 2)
  assert.equal(rows[0].value, 30)
  assert.deepEqual(rows[0].cells[0], { n: 2, avg: 20, min: 10, max: 30 })
  assert.equal(rows[1].value, null)
  assert.equal(rows[1].place, undefined)
})
