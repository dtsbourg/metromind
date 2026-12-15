// A teaching replay, never submitted to the public leaderboard.
import { writeFileSync } from 'node:fs'
import { initial, advance, scorecard } from '../sim/network.mjs'
import { simulate } from '../sim/dispatch.mjs'
import { basePlan } from '../sim/finance.mjs'
import { railEngine } from '../server/core.mjs'
const { world, day } = railEngine(11)
let state = initial(11)
const history = []
for (let i = 0; i < 30; i++) {
  const plan = {
    ...basePlan,
    bonds: 3096.67,
    price: i < 3 ? 3 : 0,
    frequency: i < 5 ? { B: 25 } : { M13: 25 },
    start: i === 0 ? ['X2', 'rail13'] : i === 5 ? ['railBD'] : [],
    memo: 'Scripted example',
  }
  const { ledger, next } = advance(state, plan)
  const { metrics } = simulate(world, day, ledger, i)
  history.push({ year: ledger.year, plan, day: metrics, ledger })
  state = next
}
writeFileSync(
  'public/network-demo.json',
  JSON.stringify({
    scenario: 11,
    status: 'complete',
    history,
    summary: scorecard(
      state,
      history.map((h) => h.day),
    ),
  }),
)
