import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initial, advance, scorecard, years } from '../sim/finance.mjs'
import { railEngine } from '../server/core.mjs'
import { simulate } from '../sim/annual.mjs'

test('the published Codex player run reproduces all 30 budgets and network outcomes', () => {
  const { scenario, history, summary } = JSON.parse(
    readFileSync(new URL('./codex-base.json', import.meta.url)),
  )
  assert.equal(scenario, 11)
  assert.equal(history.length, years)
  const { world, day } = railEngine(scenario)
  const metrics = []
  let state = initial(scenario)
  for (const [i, result] of history.entries()) {
    const { ledger, next } = advance(state, result.plan)
    assert.equal(result.year, ledger.year)
    assert.deepEqual(ledger, result.ledger)
    const outcome = simulate(world, day, ledger, i).metrics
    assert.deepEqual(outcome, result.day)
    metrics.push(outcome)
    state = next
  }
  assert.deepEqual(scorecard(state, metrics), summary)
  assert.equal(summary.score, 8484910.433)
})
