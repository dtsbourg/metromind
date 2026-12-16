// Offline only. Input is an array of published watch responses with their public
// id and scenario. Never export the source plans, names, notes or credentials.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { initial, advance, scorecard } from '../sim/network.mjs'
import { hash } from '../sim/world.mjs'
import { railEngine } from '../server/core.mjs'
import { indexCard, observedDay } from '../server/planning.mjs'
import { measures } from '../server/results.mjs'

const games = JSON.parse(readFileSync(process.argv[2]))
const snapshot = {}
for (const [i, g] of games.entries()) {
  assert.ok([11, 411].includes(g.scenario) && /^[a-f0-9]{24}$/.test(g.id))
  assert.equal(g.history.length, 30)
  let state = initial(411)
  const history = g.history.map(({ year, plan }, j) => {
    assert.equal(year, 2026 + j)
    const step = advance(state, plan)
    const { day } = observedDay(railEngine(411), step, plan)
    state = step.next
    return { year, plan, ledger: step.ledger, day }
  })
  const card = indexCard(history, state)
  const summary = scorecard(
    state,
    history.map((h) => h.day),
  )
  if (g.scenario === 411) {
    assert.equal(card.index, g.summary.score)
    assert.deepEqual(
      history.map((h) => h.day),
      g.history.map((h) => h.day),
    )
    continue
  }
  const fields = [
    'farebox',
    'receipts',
    'margin',
    'borrowing',
    'debt',
    'modes',
    'demand',
    'operating',
    'finance',
    'principal',
    'cash',
  ]
  const years = history.map(({ day, ledger }, j) => {
    const changes = Object.fromEntries(fields.map((k) => [k, ledger[k]]))
    assert.deepEqual(
      { ...g.history[j].ledger, ...changes },
      JSON.parse(JSON.stringify(ledger)),
    )
    return { day, changes }
  })
  const { points, costs, mean, loss, denied, queue, unattended } = measures({
    history,
    state,
  })
  snapshot[hash('standard-411:' + g.id).slice(0, 24)] = {
    years,
    card,
    summary,
    stats: {
      points,
      costs,
      mean,
      loss,
      denied,
      queue,
      unattended,
      adjustedTrips: card.metrics.adjustedTrips,
      reach: card.metrics.reach,
    },
  }
}
writeFileSync('server/standard-replays.json', JSON.stringify(snapshot) + '\n')
