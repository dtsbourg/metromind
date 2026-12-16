import { dynamic, hasExpress } from '../sim/cases.mjs'
import { totals } from './activity.mjs'
import { scorecard, projects, frequencyCosts } from '../sim/network.mjs'
import { idfm } from '../sim/finance.mjs'
import { readFileSync } from 'node:fs'
import { sharedNotes } from '../lib/trace.mjs'
// Strict public projection. Never include plan text, line names, keys or journal prose here.
export function measures({ history = [], journal, state, summary, activity }) {
  const notes = sharedNotes(journal)
  const card =
    state && history.length
      ? scorecard(
          state,
          history.map((h) => h.day),
        )
      : summary
  const costs = {}
  if (card)
    for (const k of ['loanGap', 'liquidity', 'serviceGap', 'repairs']) {
      const eurosM = card[k]
      costs[k] = [eurosM, (eurosM * 1e6) / idfm.ticket / (card.years * 365)]
    }
  let custom = 0,
    starts = 0,
    service = 0,
    cuts = 0,
    reductions = 0,
    investment = 0,
    renewals = 0
  const delivered = new Set()
  const events = history.map(({ plan, ledger }, i) => {
    const start = plan.start.filter((id) => Object.hasOwn(projects, id))
    if (plan.line) start.push('C' + ++custom)
    const open = []
    for (const id of ledger.delivered) {
      if (
        !delivered.has(id) &&
        (Object.hasOwn(projects, id) || /^C[1-9][0-9]*$/.test(id))
      ) {
        open.push(id)
        delivered.add(id)
      }
    }
    const frequency = Object.entries(plan.frequency || {}).filter(([k]) =>
      Object.hasOwn(frequencyCosts, k),
    )
    starts += start.length
    if (frequency.length) service++
    if (plan.price < 0) cuts++
    if (ledger.ticket < (history[i - 1]?.ledger.ticket ?? idfm.ticket))
      reductions++
    if (plan.upkeep >= 100) renewals++
    investment += ledger.investment
    return {
      start,
      open,
      frequency,
      price: plan.price,
      upkeep: plan.upkeep,
      fleet: plan.fleet,
    }
  })
  return {
    ...totals(activity),
    points: history.map(({ day, ledger }) => [
      day.completed,
      day.denied,
      ledger.ticket,
      ledger.debt,
      ledger.cash,
      ledger.investment,
      day.queueHours,
      day.abandoned,
    ]),
    starts,
    custom,
    cuts,
    service,
    events,
    investment,
    reductions,
    renewals,
    notes: notes.map(({ year, topic }) => [year, topic]),
    ...(card
      ? {
          ...(card.unattended ? { unattended: card.unattended } : {}),
          costs,
          mean: card.meanCompleted,
          loss: card.penaltyPerDay,
          denied: card.meanDenied,
          queue: card.meanQueueHours,
        }
      : {}),
  }
}
let references
export function baselines(seed) {
  if (hasExpress(seed) || dynamic(seed)) return []
  references ??= ['0.5B', '1.5B']
    .map((size) =>
      JSON.parse(
        readFileSync('public/tournament/Qwen2.5-' + size + '-Instruct.json'),
      ),
    )
    .sort((a, b) => b.summary.score - a.summary.score)
  return references.map((m, index) => {
    const run = m.runs.find((r) => r.seed === seed)
    return {
      id: 'qwen' + index,
      alias: m.name.replace('-Instruct', ''),
      baseline: index,
      model: m.name,
      agent: 'Qwen',
      score: run.summary.score,
      ...measures(run),
    }
  })
}
