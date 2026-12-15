import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, advance } from '../sim/network.mjs'
import { basePlan, externalCapital, money } from '../sim/finance.mjs'
import { sampleLine, quoteLine, assess, searchStations } from '../sim/lines.mjs'
import { railEngine } from '../server/core.mjs'
import { simulate } from '../sim/dispatch.mjs'
import { timetable } from '../sim/timetable.mjs'
import { prepare, applyReplay } from '../lib/engine.mjs'

test('quotes resolve station references, enforce bounds and leave the budget intact', () => {
  const state = initial(11),
    before = structuredClone(state)
  const quote = assess(state, sampleLine)
  assert.deepEqual(state, before)
  assert.equal(quote.opens, 2030)
  assert.equal(quote.cost, quote.track + quote.platforms + quote.fleet)
  assert.equal(searchStations('S176').stations[0].name, quote.points[0].name)
  for (const stops of [
    ['S9999', 'S13'],
    ['S13', 'S13'],
    ['S13', { name: 'Paris', at: [48.85, 2.35] }, 'S22'],
    ['S13', { name: 'Paris', at: [2.35, 48.85] }],
  ])
    assert.throws(() => quoteLine({ ...sampleLine, stops }))
  assert.throws(() => assess({ ...state, index: 29 }, sampleLine))
  assert.throws(() =>
    advance(state, { ...basePlan, line: sampleLine, start: ['X2', 'rail13'] }),
  )
  assert.throws(() => advance(state, { ...basePlan, frequency: { M13: 24 } }))
  assert.throws(() => advance(state, { ...basePlan, frequency: { ABC: 25 } }))
})

test('a bespoke alignment bills the ledger, opens both ways and carries real transfer passengers in the replay', () => {
  const { world, day } = railEngine(11)
  const line = {
    ...sampleLine,
    stops: [
      'S22',
      'S233',
      { name: 'Quartier', at: [2.342, 48.879] },
      'S13',
      'S170',
    ],
  }
  let state = initial(11)
  const q = assess(state, line)
  for (let i = 0; i <= q.years + 1; i++) {
    const { ledger, next } = advance(state, {
      ...basePlan,
      bonds: 3096.67,
      ...(i === 0
        ? { line, frequency: { M13: 25, B: -20 }, start: ['rail1'] }
        : {}),
    })
    assert.equal(
      ledger.cash + 0,
      0 +
        money(
          state.cash +
            ledger.margin +
            externalCapital -
            ledger.investment -
            ledger.principal +
            ledger.borrowing,
        ),
    )
    assert.equal(
      ledger.debt,
      money(state.debt - ledger.principal + ledger.borrowing),
    )
    assert.equal(ledger.network.running, i < q.years ? 0 : q.annual)
    if (i < q.years) {
      assert.ok(ledger.bills.C1 > 0)
      assert.ok(!ledger.network.open.includes('C1'))
      if (!i) {
        const { changes } = timetable(world.data, ledger.network)
        assert.ok(changes.M13 > 0 && changes.B < 0)
        assert.equal(changes.MC1, undefined)
      }
    } else {
      assert.ok(ledger.network.open.includes('C1'))
      assert.equal(ledger.bills.C1, undefined)
      const full = i === q.years
      const result = simulate(world, day, ledger, i, full)
      assert.equal(result.metrics.changes.MC1, 458)
      assert.ok(result.metrics.lineTrips.C1 > 0)
      if (full) {
        const net = prepare(
          structuredClone(timetable(world.data, ledger.network).data),
        )
        applyReplay(net, result.snapshot)
        assert.equal(net.places.at(-1).name, 'Quartier')
        const trains = net.trains.filter((t) => t.line === 'MC1')
        assert.equal(trains.length, 458)
        assert.equal(new Set(trains.map((t) => t.dest)).size, 2)
        assert.equal(
          trains.reduce(
            (n, t) =>
              n + t.t.filter((_, j) => j % 4 === 2).reduce((a, b) => a + b, 0),
            0,
          ),
          result.metrics.lineTrips.C1,
        )
      } else assert.equal(result.snapshot, undefined)
    }
    state = next
  }
})

test('unique station and route names across existing, planned, and open infrastructure', () => {
  const state = initial(11)
  for (const name of [
    'MéTro 14',
    'Ligne 14',
    'RER A',
    'M3B',
    '3 bis',
    'X2',
    'C1',
    'Transilien H',
    'TER',
  ]) {
    assert.throws(() => assess(state, { ...sampleLine, name }), /Line name/)
  }
  const withStop = (name, at = [2.342, 48.879]) => ({
    ...sampleLine,
    stops: ['S22', { name, at }, 'S13'],
  })
  assert.throws(() => assess(state, withStop('CHATELET')), /S62/)
  assert.throws(() => assess(state, withStop('S-12')), /Station name/)
  assert.throws(
    () =>
      assess(state, withStop('Ailleurs', searchStations('S0').stations[0].at)),
    /250 m/,
  )
  const line = withStop('Carré Bleu')
  const second = { name: 'Carre-Bleu', at: [2.344, 48.846] }
  assert.throws(
    () => assess(state, { ...line, stops: [...line.stops, second] }),
    /Station name/,
  )
  const next = advance(state, { ...basePlan, line }).next
  assert.throws(
    () => assess(next, { ...sampleLine, name: 'RIVE-GAUCHE' }),
    /Line name/,
  )
  assert.throws(
    () =>
      assess(next, {
        ...sampleLine,
        name: 'Étoiles',
        stops: ['S176', second, 'S189'],
      }),
    /Station name/,
  )
  assert.throws(
    () => assess(next, { ...withStop('Autre'), name: 'Étoiles' }),
    /250 m/,
  )
  const sample = advance(state, { ...basePlan, line: sampleLine }).next
  assert.throws(
    () =>
      assess(sample, {
        ...sampleLine,
        name: 'Retour',
        stops: [...sampleLine.stops].reverse(),
      }),
    /reverse/,
  )
  assert.ok(
    assess(sample, {
      ...sampleLine,
      name: 'Traversée',
      stops: ['S176', 'S133'],
    }),
  )
  assert.ok(assess(initial(11), line))
})
