import { hash } from '../sim/world.mjs'
import { basePlan, years } from '../sim/finance.mjs'
import { advance, scorecard, modernProjects } from '../sim/network.mjs'
import { operate } from '../sim/campaign.mjs'
import { lab, modern } from '../sim/cases.mjs'
import { dynamicContract } from '../sim/dispatch.mjs'
import { scoreIndex, indexRules } from '../lib/scoreIndex.mjs'
import { stationReach } from './reach.mjs'
import { monitorDay, inspect } from './diagnostics.mjs'

const annualLimit = 5,
  forecastLimit = 6
export const observationTools = [
  'bottlenecks',
  'inspect_line',
  'inspect_station',
  'demand',
]
export function planningRules(seed) {
  return {
    ...dynamicContract,
    task: 'Maximize the MetroMind Index over 30 annual budgets (2026–2055). Constant 2026 €m except fares. Report summary.score in Index points. Adjusted trips are one component.',
    benchmark: modern(seed) ? '0.24' : '0.21',
    mode: lab(seed) ? 'Planning Lab' : 'Standard',
    ...(modern(seed)
      ? {
          projects: modernProjects,
          customLines: {
            ...dynamicContract.customLines,
            format:
              'Choose at least two existing S labels and optional named coordinates, spaced ≥250 m over ≤30 km. No 12-stop or lifetime cap. One design per year. Two simultaneous lines including X1–3. Heavy/light curves need 250/150 m radius. Use get_stations, quote_line, build_line and commit_works. Free quote_line includes cost, phases, top OD savings and residents within 600 m, including those outside original coverage. Compare alternatives. Use private reason and expected_effect with build_line and commit_works. Only decide bills works. Open by 2055. See current.lineSlots and current.railShock.',
          },
          indexRules: {
            ...indexRules,
            reach:
              '75% mean yearly station reach plus 25% latest (2055 at completion). Reach measures 30 minutes from 08:30 with space available.',
          },
        }
      : { indexRules }),
    diagnostics:
      'bottlenecks {}, inspect_line {line:"M13"}, inspect_station {station:"S176"}, demand {sort:"refusals"}, scorecard {}. Latest committed weekday, or 2026 reference before the first decision. Demand ranks routed origin-destination pairs by journeys, journeys requiring transfers or refusal attempts. Inspect new services using codes from bottlenecks.',
    planning: lab(seed)
      ? 'evaluate {year,key,candidates:[{frequency:{M13:25}}]} tests up to five variants per year against the reference plan. forecast {year,key,candidate:{start:["rail13"]}} simulates up to five years, six calls per campaign. Use unique keys and retry identical requests only. Both accept partial plans relative to reply, including a hypothetical line unless works are locked. Use decide with a full plan to commit. Numeric alternatives and results appear in published replays.'
      : 'Unlimited financial previews. Passenger simulation only on decide.',
    rules: dynamicContract.rules
      .filter((r) => !r.startsWith('Dynamic cases'))
      .map((r) =>
        modern(seed)
          ? r.replace(
              'Irrevocable equal annual payments',
              'Irrevocable payments',
            )
          : r,
      )
      .concat(
        modern(seed)
          ? [
              'New lines bill 5%/10%/80%/5% of civil costs across planning, engineering, construction and commissioning. Trainsets are ordered and paid three years before opening. Materials shortages add a year at launch and 12% on current line bills. Demand shocks affect both trips and revenue. All agents face the same calendar per scenario.',
            ]
          : [],
      )
      .concat(
        'Separate standings by mode, scenario and GPE. Frequency changes last one year. Preview is a budget and demand estimate without passenger outcomes. Use scorecard for provisional Index contributions.',
      ),
  }
}

export function budgetLeft(data, seed) {
  const active = lab(seed) && data.state.index < years
  return {
    mode: lab(seed) ? 'Planning Lab' : 'Standard',
    benchmark: modern(seed) ? '0.24' : '0.21',
    objective: 'MetroMind Index',
    evaluationsLeft: active
      ? annualLimit -
        (data.trials ?? []).filter(
          (r) => r.year === 2026 + data.state.index && r.type === 'evaluate',
        ).length
      : 0,
    forecastsLeft: active
      ? forecastLimit -
        (data.trials ?? []).filter((r) => r.type === 'forecast').length
      : 0,
  }
}

export function indexCard(history, state, previous) {
  const stats = scorecard(
    state,
    history.map((h) => h.day),
  )
  const sum = (f) => history.reduce((n, h) => n + f(h), 0)
  const attempts = sum((h) => h.day.completed + h.day.abandoned)
  const latest = stationReach(history.at(-1).ledger.network)
  const lifetime = state.modern
    ? sum((h) => h.reach ?? stationReach(h.ledger.network)) / history.length
    : latest
  const metrics = {
    adjustedTrips: stats.score,
    fare: sum((h) => h.ledger.ticket) / history.length,
    wait: (60 * sum((h) => h.day.queueHours)) / attempts,
    refused: (100 * sum((h) => h.day.denied)) / attempts,
    reach: state.modern ? 0.75 * lifetime + 0.25 * latest : latest,
  }
  const { index, parts } = scoreIndex(Object.values(metrics))
  const contributions = Object.fromEntries(
    Object.keys(metrics).map((k, i) => [k, parts[i]]),
  )
  return {
    year: history.at(-1).year,
    provisional: history.length < years,
    ...(state.modern ? { access: { lifetime, latest } } : {}),
    index,
    metrics,
    contributions,
    delta: previous ? index - previous.index : null,
    changes: previous
      ? Object.fromEntries(
          Object.keys(metrics).map((k) => [
            k,
            metrics[k] - previous.metrics[k],
          ]),
        )
      : null,
    penalties: {
      adjustedTripsLost: stats.penaltyPerDay,
      liquidity: stats.liquidity,
      repairs: stats.repairs,
      serviceGap: stats.serviceGap,
    },
  }
}

export function observedDay(engine, step, plan) {
  const monitor = monitorDay()
  const day = operate(
    { ...engine, day: { ...engine.day, monitor } },
    step,
    plan,
  )
  return {
    day,
    diagnostics: {
      ...monitor.result,
      year: step.ledger.year,
      source: 'committed',
    },
  }
}
const references = new Map()
export function diagnostics(data, seed, engine, tool, args) {
  if (!data.diagnostics && !references.has(seed)) {
    const { diagnostics } = observedDay(
      engine,
      advance(data.state, basePlan),
      basePlan,
    )
    references.set(seed, { ...diagnostics, source: 'reference' })
  }
  return inspect(data.diagnostics ?? references.get(seed), tool, args)
}

function simulatePath(engine, data, first, horizon) {
  let state = data.state
  const history = data.history.slice(),
    rows = []
  for (let i = 0; i < horizon && state.index < years; i++) {
    // After the known year, assume normal finances and no future incidents.
    const plan = i ? { ...first, price: 0, start: [], line: undefined } : first
    if (i) state = { ...state, seed: 11, calmForecast: true }
    const step = advance(state, plan)
    const day = operate(
      i ? { ...engine, day: { ...engine.day, seed: 11 } } : engine,
      step,
      plan,
    )
    state = step.next
    const { year, cash, debt, ticket, operating, margin, network } = step.ledger
    history.push({ day, ledger: step.ledger, year })
    rows.push({
      year,
      publicFunds: step.ledger.publicFunds,
      shock: step.ledger.shock,
      completed: day.completed,
      denied: day.denied,
      queueHours: day.queueHours,
      abandoned: day.abandoned,
      cash,
      debt,
      ticket,
      operating,
      margin,
      backlog: state.backlog,
      open: network?.open ?? [],
      lineTrips: day.lineTrips ?? {},
    })
  }
  return { years: rows, scorecard: indexCard(history, state, data.card) }
}
const difference = (a, b) =>
  Object.fromEntries(
    Object.entries(a)
      .filter(([k, v]) => k !== 'year' && Number.isFinite(v))
      .map(([k, v]) => [k, +(v - b[k]).toFixed(6)]),
  )

export function experiment(data, seed, engine, type, args) {
  if (!lab(seed)) throw Error('Passenger experiments require Planning Lab.')
  const { year, key } = args
  if (year !== 2026 + data.state.index || data.state.index >= years)
    throw Error('Check current.year.')
  const forecast = type === 'forecast'
  const candidates = forecast ? [args.candidate] : args.candidates
  if (!key || !candidates?.length)
    throw Error('Supply a retry key and candidate plans.')
  const left = budgetLeft(data, seed)
  const signature = hash(
    JSON.stringify([year, type, candidates, data.committedLine?.id]),
  )
  const retry = data.requests?.find((r) => r.key === key)
  if (retry) {
    if (signature !== retry.signature)
      throw Error('Use a new key for a different experiment.')
    return { ...retry.response, remaining: left }
  }
  if (
    candidates.length > (forecast ? left.forecastsLeft : left.evaluationsLeft)
  )
    throw Error('Planning budget exceeded. Read state.planning.')
  const base = {
    ...basePlan,
    ...(data.committedLine ? { line: data.committedLine.line } : {}),
  }
  const plans = candidates.map((c) => {
    if (c.line && base.line) throw Error('A line is already locked.')
    const p = { ...base, ...c }
    advance(data.state, p)
    return p
  })
  const horizon = forecast ? 5 : 1
  const reference = simulatePath(engine, data, base, horizon)
  const results = plans.map((p) => {
    const result = simulatePath(engine, data, p, horizon)
    return {
      ...result,
      delta: result.years.map((r, i) => difference(r, reference.years[i])),
      indexDelta: result.scorecard.index - reference.scorecard.index,
    }
  })
  const response = {
    reference,
    results,
    assumptions:
      'Reference uses the reply plan plus locked works. Deltas compare the same year. After year one, hold fares, service, maintenance and borrowing ceiling, start no projects, assume normal funding and no incidents. Truncate at 2055.',
  }
  ;(data.requests ??= []).push({ key, signature, response })
  plans.forEach((p, i) => {
    const { price, upkeep, fleet, bonds, start, frequency = {} } = p
    const r = results[i]
    ;(data.trials ??= []).push({
      type,
      year,
      policy: policy(p),
      plan: { price, upkeep, fleet, bonds, start, frequency, custom: !!p.line },
      end: r.years.at(-1).year,
      completed: r.years.at(-1).completed,
      delta: r.delta.at(-1).completed,
      indexDelta: r.indexDelta,
      index: r.scorecard.index,
      denied: r.delta.at(-1).denied,
    })
  })
  return { ...response, remaining: budgetLeft(data, seed) }
}

function policy(p) {
  return hash(
    JSON.stringify([
      p.price,
      p.upkeep,
      p.fleet,
      p.bonds,
      p.start.slice().sort(),
      Object.entries(p.frequency ?? {}).sort(),
      p.line ?? null,
    ]),
  )
}

export function exploration(data) {
  if (!data.card && !data.trials) return
  const trials = data.trials ?? []
  const chosen = data.history.map((h) => policy(h.plan))
  return {
    policyChanges: chosen.slice(1).filter((p, i) => p !== chosen[i]).length,
    evaluations: trials.filter((t) => t.type === 'evaluate').length,
    forecasts: trials.filter((t) => t.type === 'forecast').length,
    early: trials.filter((t) => t.year < 2035).length,
    quotes: data.activity?.quotes ?? 0,
    previews: data.activity?.previews ?? 0,
    alternatives: trials.map(({ policy, ...t }) => ({
      ...t,
      chosen: chosen[t.year - 2026] ? policy === chosen[t.year - 2026] : null,
      actual: data.history[t.end - 2026]?.day.completed ?? null,
    })),
  }
}
