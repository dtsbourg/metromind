import { advance } from './network.mjs'
import { simulate } from './dispatch.mjs'
import { remember } from './mobility.mjs'
import { years, money } from './finance.mjs'

// Called only for accepted decisions. Forecasts never update rider memory.
// Running this inside the decision transaction keeps retries idempotent.
export function operate({ world, day }, step, plan) {
  const { ledger, next } = step
  const { monitor, ...serviceDay } = day
  const metrics = simulate(world, day, ledger, next.index - 1).metrics
  if (!next.mobility) return metrics
  const m = next.mobility
  m.memory = remember(m.memory, metrics)
  if (next.index === years) {
    const hold = {
      price: 0,
      start: [],
      upkeep: plan.upkeep,
      fleet: plan.fleet,
      bonds: plan.bonds,
      frequency: plan.frequency ?? {},
      memo: 'Automatic continuation',
    }
    const { ledger: l, next: end } = advance(next, hold, { unattended: true })
    const check = simulate(world, serviceDay, l, years).metrics
    m.audit = {
      year: l.year,
      completed: check.completed,
      denied: check.denied,
      railShare: l.modes.shares.rail,
      cash: end.cash,
      debt: end.debt,
      margin: l.margin,
      principal: l.principal,
      serviceGap: end.mobility.serviceGap,
      liquidity: money(
        Math.max(0, -end.cash, end.operatingDeficit, end.overdraftInterest),
      ),
      repairs: money(end.backlog + Math.max(0, end.fleetGap)),
    }
  }
  return metrics
}
