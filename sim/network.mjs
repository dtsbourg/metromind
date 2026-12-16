import { assess } from './lines.mjs'
// Optional player actions. Costs in constant €m are scenario assumptions.
// Base decisions use the original audited finance path unchanged.
import {
  advance as baseAdvance,
  outlook as baseOutlook,
  initial as baseInitial,
  scorecard as baseScore,
  money,
  externalCapital,
  years,
  projects as original,
} from './finance.mjs'
import { colors, mode } from '../lib/engine.mjs'
import { dynamic, hasExpress, baseCase } from './cases.mjs'
import { expressEntries } from './expressDemand.mjs'
import { expressLines, schedule } from './gpe.mjs'
export function initial(id) {
  const s = baseInitial(baseCase(id))
  if (dynamic(id)) s.mobility = { memory: 0 }
  if (hasExpress(id)) {
    s.gpe = true
    s.gpeDemand = 1
  }
  return s
}
export const works = {
  railBD: {
    name: 'RER B/D · Gare du Nord ↔ Châtelet',
    lines: ['B', 'D'],
    stops: [233, 369],
    cost: 380,
    years: 3,
  },
  rail13: {
    name: 'M13 · Saint-Lazare ↔ Invalides',
    lines: ['M13'],
    stops: [13, 98, 172, 102],
    cost: 210,
    years: 2,
  },
  rail1: {
    name: 'M1 · Châtelet ↔ Bastille',
    lines: ['M1'],
    stops: [62, 61, 175, 108],
    cost: 180,
    years: 2,
  },
  X1: {
    name: 'X1 · Gare de Lyon ↔ Invalides',
    via: 'Place d’Italie, Denfert-Rochereau, Montparnasse',
    stops: [176, 133, 288, 189, 102],
    stock: 'M14',
    cost: 2300,
    years: 6,
    annual: 58,
    color: '#ad164e',
  },
  X2: {
    name: 'X2 · République ↔ Étoile',
    via: 'Gare du Nord, Saint-Lazare',
    stops: [22, 233, 13, 170],
    stock: 'M11',
    cost: 1850,
    years: 5,
    annual: 48,
    color: '#006154',
  },
  X3: {
    name: 'X3 · Austerlitz ↔ Nation',
    via: 'Gare de Lyon',
    stops: [47, 176, 77],
    stock: 'M10',
    cost: 940,
    years: 4,
    annual: 31,
    color: '#7634d1',
  },
}
export const projects = { ...original, ...works }
export const frequencyCosts = Object.fromEntries(
  Object.keys(colors).map((k) => [k, [32, 75, 42, 25][mode(k)]]),
)
export function outlook(state) {
  const o = baseOutlook(state)
  for (const [id, p] of Object.entries(works)) {
    const first = state.works?.[id]
    if (first !== undefined)
      o.projects.push({ id, opens: 2026 + first + p.years })
    else if (state.index + p.years < years) o.available.push(id)
  }
  for (const [id, q] of Object.entries(state.designs || {}))
    o.projects.push({ id, opens: q.opens, name: q.name })
  if (state.gpe)
    o.grandParisExpress = {
      inService: expressLines(o.year),
      ...(state.gpeDemand ? { referenceEntries: expressEntries(o.year) } : {}),
      openings: schedule.filter((p) => p.year >= o.year),
    }
  return o
}
export function advance(s, plan, options) {
  const step = budget(s, plan, options)
  if (s.mobility) {
    const l = step.ledger
    step.next.mobility = {
      memory: s.mobility.memory,
      serviceGap: money(Math.max(0, l.principal - l.margin)),
    }
  }
  if (s.gpe) {
    step.next.gpe = true
    const l = step.ledger
    l.network ??= {
      designs: {},
      frequency: {},
      service: 0,
      running: 0,
      open: [],
      building: [],
    }
    l.network.gpe = l.year
    if (s.gpeDemand) {
      step.next.gpeDemand = s.gpeDemand
      l.network.gpeDemand = s.gpeDemand
    }
  }
  return step
}
function budget(s, plan, { historical = false, unattended = false } = {}) {
  if (!plan || typeof plan !== 'object' || !Array.isArray(plan.start))
    throw Error('Supply a plan and a project list.')
  const { frequency = {}, line, ...p } = plan
  if (
    !frequency ||
    typeof frequency !== 'object' ||
    Array.isArray(frequency) ||
    Object.keys(frequency).length > 3
  )
    throw Error('Choose up to three frequency changes.')
  let service = 0
  for (const [line, delta] of Object.entries(frequency)) {
    if (!Object.hasOwn(frequencyCosts, line) || ![25, -20].includes(delta))
      throw Error('Use +25 or -20 on a listed line.')
    service += frequencyCosts[line] * (delta === 25 ? 1 : -0.5)
  }
  const available = outlook(s).available
  if (
    p.start.length + (line !== undefined ? 1 : 0) > 2 ||
    new Set(p.start).size !== p.start.length ||
    p.start.some((id) => !available.includes(id))
  )
    throw Error('Choose at most two distinct available projects.')
  const work = { ...s.works },
    designs = { ...s.designs }
  if (line !== undefined) {
    const id = 'C' + (Object.keys(designs).length + 1)
    designs[id] = assess(s, line, historical)
    work[id] = s.index
  }
  for (const k of p.start) if (Object.hasOwn(works, k)) work[k] = s.index
  if (!Object.keys(work).length && !Object.keys(frequency).length)
    return baseAdvance(s, p, unattended)
  const old = { ...p, start: p.start.filter((k) => Object.hasOwn(original, k)) }
  // The base engine validates the complete budget, including its borrowing ceiling.
  const { ledger: l, next } = baseAdvance(s, old, unattended)
  const o = baseOutlook(s)
  const annualBase = l.investment
  const fees = {}
  for (const [id, first] of Object.entries(work)) {
    const a = works[id] || designs[id]
    if (s.index - first >= a.years) {
      l.delivered.push(id)
      if (a.annual) fees[id] = a.annual
    } else l.bills[id] = money((a.cost / a.years) * o.worksMultiplier)
  }
  const running = Object.values(fees).reduce((a, b) => a + b, 0)
  const capital = money(
    Object.keys(work).reduce((v, k) => v + (l.bills[k] || 0), 0),
  )
  l.investment = money(annualBase + capital)
  l.operating = money(l.operating + service + running)
  l.margin = money(l.receipts - l.operating)
  const cash = money(
    s.cash + l.margin + externalCapital - l.investment - l.principal,
  )
  if (l.borrowing) next.loans.pop()
  l.borrowing = money(Math.min(p.bonds, l.investment, Math.max(0, -cash)))
  if (l.borrowing)
    next.loans.push({
      balance: l.borrowing,
      annual: Math.ceil((l.borrowing * 1000) / 20) / 1000,
      rate: l.rate,
    })
  l.cash = next.cash = money(cash + l.borrowing)
  l.debt = next.debt = money(
    next.legacy + next.loans.reduce((sum, v) => sum + v.balance, 0),
  )
  if (l.debt !== money(s.debt - l.principal + l.borrowing))
    throw Error('Ledger does not close')
  next.operatingDeficit = money(s.operatingDeficit - l.margin)
  next.works = work
  next.designs = designs
  l.network = {
    designs,
    frequency,
    service,
    running,
    open: l.delivered.filter((k) => Object.hasOwn(work, k)),
    building: Object.keys(work).filter((k) => l.bills[k]),
  }
  return { ledger: l, next }
}
export function scorecard(s, days) {
  if (s.mobility || !s.works) return baseScore(s, days)
  const cost = Object.entries(s.works).reduce((v, [k, i]) => {
    const a = works[k] || s.designs[k]
    return v + (s.index - i >= a.years ? a.annual || 0 : 0)
  }, 0)
  // Include committed line operations when testing next year's ability to pay debt.
  if (!cost) return baseScore(s, days)
  return baseScore(
    { ...s, loans: [...s.loans, { balance: cost, annual: cost, rate: 0 }] },
    days,
  )
}
export const networkRules = [
  'Optional frequency maps up to 3 existing lines to 25 or -20 for this year only. On each pattern add one midpoint departure per four eligible intervals, or remove one interior departure per five. +25 costs the listed frequencyCosts in €m per year, -20 saves half that. Other lines keep the reference timetable.',
  'The same two-project start limit covers track renewal and new lines. Track works slow each crossing by 45 seconds during works and save up to 20 seconds thereafter. X1, X2, X3 are hypothetical new metro links between existing hubs. On opening, run both ways every five minutes from 05:30 through 00:30 and reroute eligible transfer journeys. The annual operating fee continues after opening. All new costs and service effects are modeled.',
]
