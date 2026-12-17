import { advance, initial } from '../sim/network.mjs'
import { remember } from '../sim/mobility.mjs'
import { hash } from '../sim/world.mjs'

export const replayKey = (id, seed) =>
  hash('standard-811:' + seed + ':' + id).slice(0, 24)

// Keep the largest legal subset of the two allowed starts, in submitted
// order. All other budget decisions must still pass the normal validator.
export function replayStep(state, input) {
  const count = input.start.length + Number(!!input.line)
  if (count > 2) throw Error('Invalid source budget')
  for (const mask of count === 2 ? [3, 1, 2, 0] : count ? [1, 0] : [0]) {
    const plan = {
      ...input,
      start: input.start.filter((_, i) => mask & (1 << i)),
    }
    if (!(mask & (1 << input.start.length))) delete plan.line
    try {
      const step = advance(state, plan)
      return {
        plan,
        step,
        omitted: count - plan.start.length - Number(!!plan.line),
      }
    } catch (err) {
      if (!mask) throw err
    }
  }
}

// Rebuild only the budget and network layers from the still-public source.
// Passenger outcomes and the 2056 audit are frozen by the offline runner.
export function watch24(snapshot, source) {
  let state = initial(811)
  const history = source.map(({ year, plan: input, swarm }, i) => {
    const { plan, step } = replayStep(state, input)
    const day = snapshot.days[i]
    state = step.next
    state.mobility.memory = remember(state.mobility.memory, day)
    return { year, plan, day, ledger: step.ledger, ...(swarm ? { swarm } : {}) }
  })
  return { scenario: 811, history, summary: snapshot.summary }
}
