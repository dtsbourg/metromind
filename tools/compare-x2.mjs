// Re-run the same annual decisions with only the X2 start omitted.
import { readFileSync, writeFileSync } from 'node:fs'
import { initial, advance, scorecard } from '../sim/network.mjs'
import { simulate } from '../sim/dispatch.mjs'
import { railEngine } from '../server/core.mjs'
import assert from 'node:assert/strict'
const demo = JSON.parse(readFileSync('public/network-demo.json'))
const { world, day } = railEngine(demo.scenario)
let state = initial(demo.scenario)
const days = []
const comparison = demo.history.map(({ year, plan, day: withLine }, i) => {
  const { ledger, next } = advance(state, {
    ...plan,
    start: plan.start.filter((k) => k !== 'X2'),
  })
  state = next
  const { metrics } = simulate(world, day, ledger, i)
  days.push(metrics)
  if (year < 2031) assert.equal(withLine.completed, metrics.completed)
  return {
    year,
    boardings: withLine.lineTrips.X2 || 0,
    withLine: withLine.completed,
    withoutLine: metrics.completed,
    difference: withLine.completed - metrics.completed,
    deniedWith: withLine.denied,
    deniedWithout: metrics.denied,
    waitWith: withLine.queueHours,
    waitWithout: metrics.queueHours,
  }
})
const result = {
  scenario: demo.scenario,
  comparison,
  withLine: demo.summary,
  withoutLine: scorecard(state, days),
}
console.log(comparison[5], result.withLine, result.withoutLine)
writeFileSync('public/x2-study.json', JSON.stringify(result, null, 2) + '\n')
