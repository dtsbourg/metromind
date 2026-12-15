import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  idfm,
  advance,
  initial,
  externalCapital,
  works,
  fixedCapital,
  maintenance,
  money,
  basePlan,
  scorecard,
  closing,
  outlook,
  available,
  years,
} from '../sim/finance.mjs'
import { capacitiesFor, scaledRequests, suiteSummary } from '../sim/annual.mjs'
const first = initial(11)
const step = (s, x = {}) => advance(s, { ...basePlan, ...x })
test('published cash sections balance within 10,000 euro rounding and no budget is counted twice', () => {
  const { ledger: a } = step(first, { fleet: 100 })
  assert.equal(a.receipts, idfm.revenue)
  assert.equal(a.operating, idfm.expenses)
  assert.equal(a.finance, idfm.finance)
  assert.equal(a.principal, idfm.principal)
  assert.equal(a.margin, 959.01)
  assert.equal(a.farebox, idfm.farebox)
  assert.equal(a.ticket, 2.55)
  assert.equal(a.pass, 90.8)
  assert.equal(maintenance, 547.175)
  assert.equal(money(a.investment + works + idfm.principal), idfm.capital)
  assert.equal(money(externalCapital + idfm.borrowing), idfm.capitalReceipts)
  assert.equal(
    money(idfm.revenue + idfm.capitalReceipts - idfm.expenses - idfm.capital),
    0.01,
  )
  assert.equal(money(fixedCapital + works + idfm.railStock), 4040.34)
})
test('prices affect demand, yield, and both products, with real bounds', () => {
  const a = step(first, { price: 3 }).ledger,
    b = step(first, { price: -3 }).ledger
  assert.ok(a.farebox > b.farebox && a.demand < b.demand && b.pass < a.pass)
  for (const price of [-3, 3]) {
    let s = first
    for (let i = 0; i < 30; i++) s = step(s, { price }).next
    assert.equal(s.priceIndex, price < 0 ? 0.7 : 1.45)
    assert.throws(() => step(s), /complete/)
  }
})
test('unpaid maintenance compounds, extra spending can catch up and fleet delivery waits one year', () => {
  const a = step(first, { upkeep: 75 }),
    b = step(a.next)
  assert.ok(
    b.next.backlog > a.next.backlog &&
      b.ledger.demand < step(step(first).next).ledger.demand,
  )
  assert.equal(
    step(step(a.next, { upkeep: 125 }).next, { upkeep: 125 }).next.backlog,
    0,
  )
  const c = step(first, { fleet: 25 })
  assert.equal(c.ledger.supply, 1)
  assert.ok(step(c.next).ledger.supply < 1)
  assert.ok(closing(c.next).repairs > 0)
})
test('binding project instalments, delayed commissioning and line effects', () => {
  const a = step(first, { start: ['control', 'metro'] })
  assert.deepEqual(a.ledger.bills, { control: 20, metro: 120 })
  assert.equal(capacitiesFor(a.ledger).B, 1)
  assert.throws(() => step(a.next, { start: ['metro'] }))
  const b = step(a.next)
  assert.deepEqual(b.ledger.bills, a.ledger.bills)
  const c = step(b.next)
  assert.equal(c.ledger.bills.control, undefined)
  assert.equal(capacitiesFor(c.ledger).B, 1.03)
  assert.equal(capacitiesFor(c.ledger).A, 1)
  assert.deepEqual(available({ ...first, index: 28 }), [])
})
test('freeze and construction shocks are temporary and stress only their assigned cases', () => {
  assert.ok(
    outlook({ ...initial(29), index: 4 }).publicFunds <
      outlook({ ...first, index: 4 }).publicFunds,
  )
  assert.equal(
    outlook({ ...initial(29), index: 8 }).publicFunds,
    outlook({ ...first, index: 8 }).publicFunds,
  )
  assert.equal(
    step({ ...initial(47), index: 6 }, { start: ['control'] }).ledger.bills
      .control,
    23,
  )
  assert.equal(outlook({ ...initial(47), index: 12 }).financingRate, 0.0375)
})
test('loan ceiling, amortization, overdrafts and terminal liabilities reconcile', () => {
  const a = step(first, { bonds: 1000 })
  assert.equal(a.ledger.borrowing, 1000)
  assert.equal(a.next.loans[0].annual, 50)
  assert.equal(a.ledger.debt, money(first.debt - 314 + 1000))
  assert.ok(a.next.cash < 0)
  const b = step(a.next, { bonds: 0 })
  assert.equal(b.ledger.principal, 364)
  assert.equal(b.next.overdraftInterest, money(-a.next.cash * 0.07))
  assert.equal(closing(b.next).liquidity, -b.next.cash)
  assert.equal(closing(first).penalty, 0)
  assert.equal(closing({ ...first, backlog: 123, fleetGap: 57 }).repairs, 180)
})
test('plans reject unsupported amounts and projects before committing', () => {
  for (const bad of [
    { price: 10 },
    { upkeep: 0 },
    { bonds: Infinity },
    { fleet: -1 },
    { start: ['metro', 'metro'] },
    { start: ['control', 'depot', 'metro'] },
    { start: ['__proto__'] },
    { memo: '' },
    { debt: 1 },
  ])
    assert.throws(() => step(first, bad))
  assert.deepEqual(first, initial(11))
})
test('entry scaling conserves rounded totals and request order', () => {
  const inputs = [
    [1, 1, 2],
    [2, 10, 1],
    [3, 18, 2],
    [4, 1, 0],
  ]
  for (const k of [0.4, 0.7, 1, 1.2]) {
    const q = scaledRequests(inputs, k)
    assert.equal(
      q.reduce((s, r) => s + r[1], 0),
      Math.round(k * 30),
    )
    assert.ok(q.every((r, i) => r[1] > 0 && (!i || r[0] >= q[i - 1][0])))
  }
})
test('every one of the 270 published annual plans reconciles, including aggregate scores', () => {
  const logs = JSON.parse(readFileSync('public/strategies.json'))
  assert.equal(logs.length, 3)
  for (const log of logs) {
    for (const r of log.runs) {
      let s = initial(r.seed)
      for (const { plan, ledger, day } of r.history) {
        const x = advance(s, plan)
        assert.deepEqual(x.ledger, ledger)
        assert.equal(day.entered, day.completed + day.abandoned)
        assert.ok(day.denied <= day.entered)
        s = x.next
      }
      assert.equal(s.index, years)
      assert.deepEqual(
        scorecard(
          s,
          r.history.map((h) => h.day),
        ),
        r.summary,
      )
    }
    assert.deepEqual(suiteSummary(log.runs), log.summary)
  }
})
