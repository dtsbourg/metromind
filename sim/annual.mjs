import { readFileSync } from 'node:fs'
import {
  compile,
  inputs,
  scenario,
  session,
  capacities,
  hash,
} from './world.mjs'
import {
  initial,
  advance,
  outlook,
  scorecard,
  choices,
  basePlan,
  projects,
  idfm,
  years,
  seeds,
  maintenance,
  money,
} from './finance.mjs'
import { mode } from '../lib/engine.mjs'

export const contract = {
  task: 'Operate for 30 annual decisions, 2026–2055, in constant 2026 euros. Amounts in millions except fares. Maximize mean completed representative daily journeys minus end penalties in millions times 1e6 / (2.55 × 30 × 365).',
  reply: basePlan,
  choices,
  projects,
  reference: idfm,
  maintenance,
  rules: [
    'Return exactly the fields of reply. Memo is public and carried forward. Use listed numeric options. Price is a percentage change to both fares, compounded and clamped to 70–145% of initial. Demand = (1 + 0.005 × year index) × price index ^ −0.30 × sqrt(availability). Fare revenue = 4408 × demand × price index.',
    'Upkeep is % of annual maintenance. Unpaid work grows 4% then changes by requirement less spend, floor zero. Fleet is % of reference rail stock investment. 50% keeps up with wear. Shortfalls accumulate and surplus builds up to 3000 in extra fleet from next year. Availability declines with deferred renewals (/30000) and upkeep (/18000) to 60%. Extra fleet adds up to 10% capacity.',
    'Start up to two available project IDs. Irrevocable equal annual payments begin now, assets open after the listed number of years. Capital multiplier applies to fleet, ongoing projects and other capital. No same-year benefit. Passenger day uses real train schedules and queues. Incident lines can lose 25% of capacity.',
    'Choose a bonds ceiling. Borrow only to cover a cash shortfall up to investment and ceiling. Debt repaid in equal principal over 20 years plus interest. Negative cash automatically incurs 7% next year. Positive cash carries. No direct points for cash.',
    'End penalty adds growth of debt over initial net of saved cash (floor 0), maximum of outstanding overdraft, cumulative overdraft interest and cumulative operating loss, one-year debt service shortfall, deferred upkeep and positive fleet gap. Budget includes other modes. Compare only rail trips. Each annual simulation uses one representative day, not 365 separate timetables.',
    'Public funds rise linearly by 0.6% of base each year before any shocks. Other capital declines to 450 by year 8. Some cases face temporary funding or cost shocks. You observe only the current shock. Excluding financial charges and adjustable upkeep, operating costs are fixed. Capital receipts excluding loans are 298.67 per year.',
  ],
}
export const rules =
  'Make one annual Paris regional transport decision. Return only valid JSON matching reply with a nonempty public memo of at most 500 characters. No external tools.'
export function scaledRequests(requests, scale) {
  if (scale === 1) return requests
  let count = 0,
    previous = 0
  const rows = []
  for (const [time, n, path] of requests) {
    count += n
    const target = Math.round(count * scale)
    if (target > previous) rows.push([time, target - previous, path])
    previous = target
  }
  return rows
}
export function capacitiesFor(ledger) {
  return Object.fromEntries(
    Object.keys(capacities).map((k) => {
      const d = ledger.delivered
      let extra = 0
      if (d.includes('metro') && (mode(k) === 0 || k === 'A' || k === 'B'))
        extra += 0.04
      if (d.includes('depot') && mode(k) !== 0) extra += 0.06
      if (d.includes('control') && ['B', 'D'].includes(k)) extra += 0.03
      return [k, ledger.supply + extra]
    }),
  )
}
export function incidentYear(seed, i) {
  return seed !== 11 && i % 5 === 3
}
export function simulate(world, day, ledger, index, snapshot = false) {
  const sc = {
    ...day,
    incidents: incidentYear(day.seed, index)
      ? day.incidents
      : [null, null, null, null],
    requests: scaledRequests(day.requests, ledger.demand),
    factors: capacitiesFor(ledger),
    fastTransfers: ledger.delivered.includes('stations'),
  }
  const run = session(
    { ...world, expected: Math.round(world.expected * ledger.demand) },
    sc,
  )
  for (let w = 0; w < 4; w++)
    run.step({
      actions: [],
      reason: 'Annual service plan',
      expected_effect: 'No extra dispatch.',
    })
  const report = run.report()
  sc.monitor?.finish(world, sc.requests, report)
  const { totals: t } = report
  const metrics = {
    entered: t.entered,
    completed: t.completed,
    denied: t.peopleDenied,
    abandoned: t.abandoned,
    queueHours: money(t.queueSeconds / 3600),
    walkHours: money(t.walkSeconds / 3600),
    transfers: t.transferBoardings,
  }
  return snapshot ? { metrics, snapshot: run.snapshot() } : { metrics }
}
export const controls = {
  steady: () => ({
    ...basePlan,
    bonds: idfm.borrowing,
    memo: 'Hold fares and meet routine wear.',
  }),
  access: (o) => ({
    ...basePlan,
    bonds: idfm.borrowing,
    price: -3,
    fleet: o.index < 4 ? 100 : 50,
    start:
      o.index === 0
        ? ['metro', 'depot']
        : o.index === 1
          ? ['stations', 'control']
          : [],
    memo: 'Lower fares and expand early.',
  }),
  balance: (o) => ({
    ...basePlan,
    bonds: idfm.borrowing,
    price:
      o.cash < -100 || o.debt > 21000
        ? 3
        : o.index > 7 && o.priceIndex > 0.78 && o.margin > 1100
          ? -3
          : 0,
    fleet: o.index >= 8 && o.index <= 11 ? 100 : 50,
    start:
      o.index === 1
        ? ['control']
        : o.index === 4
          ? ['metro']
          : o.index === 8
            ? ['depot', 'stations']
            : [],
    memo: 'Phase works and reduce prices when operating margins permit.',
  }),
}
export function createRunner() {
  const world = compile(inputs())
  const version = hash(
    JSON.stringify([
      world.signature,
      contract,
      rules,
      hash(readFileSync('sim/annual.mjs')),
      hash(readFileSync('sim/finance.mjs')),
      hash(readFileSync('lib/engine.mjs')),
    ]),
  )
  const cache = new Map()
  return {
    version,
    async episode(seed, act) {
      const day = scenario(seed)
      let state = initial(seed)
      const history = [],
        attempts = []
      for (let i = 0; i < years; i++) {
        const prev = history.at(-1)
        const observation = {
          ...outlook(state),
          index: i,
          priceIndex: state.priceIndex,
          cash: state.cash,
          debt: state.debt,
          margin: prev?.ledger.margin ?? 0,
          backlog: state.backlog,
          fleetGap: state.fleetGap,
          incidents: incidentYear(seed, i) ? day.incidents : [],
          recent: history.slice(-3).map((r) => ({
            year: r.ledger.year,
            memo: r.plan.memo,
            ticket: r.ledger.ticket,
            margin: r.ledger.margin,
            completed: r.day.completed,
            denied: r.day.denied,
            cash: r.ledger.cash,
          })),
          debtSchedule: state.loans,
          legacy: state.legacy,
          cumulativeOperatingDeficit: state.operatingDeficit,
          overdraftInterest: state.overdraftInterest,
          previous: prev ?? null,
        }
        let plan, step
        for (let j = 0; j < 2; j++) {
          const req = {
            rules,
            contract,
            observation,
            correction: j ? attempts.at(-1).error : null,
          }
          const reply = await act(req)
          const attempt = {
            year: start(i),
            request: hash(JSON.stringify(req)),
            ...reply,
          }
          attempts.push(attempt)
          try {
            if (
              typeof reply.content !== 'string' ||
              reply.content.length > 4096
            )
              throw Error('Expected one JSON object under 4096 characters.')
            plan = JSON.parse(reply.content)
            step = advance(state, plan)
            break
          } catch (e) {
            if (e.message === 'Ledger does not close') throw e
            attempt.error =
              e instanceof SyntaxError ? 'Invalid JSON' : e.message
            if (j)
              throw Error(
                'Two invalid decisions in ' + start(i) + '. Suite unscorable.',
              )
          }
        }
        const { ledger, next } = step
        const key = JSON.stringify([
          seed,
          ledger.demand,
          ledger.supply,
          ledger.delivered,
          incidentYear(seed, i),
        ])
        if (!cache.has(key))
          cache.set(key, simulate(world, day, ledger, i).metrics)
        history.push({ plan, ledger, day: cache.get(key) })
        state = next
      }
      return {
        seed,
        demandHash: day.digest,
        history,
        attempts,
        summary: scorecard(
          state,
          history.map((r) => r.day),
        ),
      }
    },
  }
}
const start = (i) => 2026 + i
export function suiteSummary(runs) {
  if (
    runs.length !== seeds.length ||
    runs.some((r, i) => r.seed !== seeds[i] || r.history.length !== years)
  )
    throw Error('Incomplete suite')
  const mean = (k) =>
    money(runs.reduce((s, r) => s + r.summary[k], 0) / runs.length)
  return Object.fromEntries(
    [
      'score',
      'meanCompleted',
      'meanDenied',
      'penaltyPerDay',
      'endDebt',
      'endCash',
    ].map((k) => [k, mean(k)]),
  )
}
