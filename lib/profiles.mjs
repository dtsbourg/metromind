import { modelLabel } from './agentMarks.mjs'
import baseline from '../baseline.json' with { type: 'json' }
import { idfm, prices } from '../sim/finance.mjs'
import { measuresFor } from './ranking.mjs'

import { scoreIndex } from './scoreIndex.mjs'

export function modelFamily(model) {
  if (!model?.trim()) return ''
  const name = model.split('/').at(-1).trim()
  if (/^codex\b/i.test(name)) return 'GPT'
  for (const family of [
    'GPT',
    'Claude',
    'Gemini',
    'Qwen',
    'Mistral',
    'DeepSeek',
    'Grok',
    'Llama',
    'Kimi',
    'GLM',
  ]) {
    if (new RegExp('^' + family + '(?=[^a-z]|$)', 'i').test(name)) return family
  }
  return name.split(/[ ._-]/)[0].toLowerCase() || name
}

export function annualProfile([
  trips,
  denied,
  fare,
  debt,
  ,
  investment,
  hours,
  abandoned,
]) {
  const attempts = trips + abandoned
  return [
    trips,
    fare,
    (60 * hours) / attempts,
    (100 * denied) / attempts,
    debt,
    investment,
  ]
}

// Deltas use the same pre-decision weekday for every player. This is distinct
// from the 30-year Steady reference that anchors the scoring index.
const { completed, entered, peopleDenied, queueSeconds } = baseline.totals
export const opening = [
  completed,
  idfm.ticket,
  queueSeconds / 60 / entered,
  (100 * peopleDenied) / entered,
  idfm.debt,
  idfm.capital - idfm.principal,
  idfm.pass,
]

// Public standings already carry the annual fare decisions. Reconstruct the
// shared index as in sim/finance.advance, before rounding either price to cents.
export function navigoPrices(events) {
  let index = 1
  return events.map(({ price }) => {
    const next = index * (1 + price / 100)
    index = Math.round(Math.max(0.7, Math.min(1.45, next)) * 1e6) / 1e6
    return prices(index).pass
  })
}

export function profiles(runs, access, fr = false) {
  const rows = runs
    .map((run) => {
      const [trips, fare, wait, refused, , reach] = measuresFor(
        run,
        access[run.id],
      )
      const name = modelLabel(run, fr)
      const axes = [trips, fare, wait, refused, reach]
      if (!axes.every(Number.isFinite)) throw Error('Incomplete profile')
      const { parts, index } = scoreIndex(axes)
      const passes = navigoPrices(run.events)
      const pass = passes.reduce((a, b) => a + b, 0) / passes.length
      return {
        run,
        axes,
        parts,
        index,
        passes,
        pass,
        name: name || run.agent,
        family: run.swarm ? (fr ? 'Essaims' : 'Swarms') : modelFamily(name),
      }
    })
    .sort((a, b) => b.index - a.index || a.run.position - b.run.position)
  let rank = 0
  return rows.map((row, i) => {
    if (!i || row.index !== rows[i - 1].index) rank = i + 1
    return { ...row, rank }
  })
}

export function familyGroups(rows) {
  const groups = new Map()
  for (const row of rows) {
    if (!groups.has(row.family)) groups.set(row.family, [])
    groups.get(row.family).push(row)
  }
  return [...groups]
    .map(([name, list]) => {
      const mid = (list.length - 1) / 2
      const median =
        (list[Math.floor(mid)].index + list[Math.ceil(mid)].index) / 2
      return { name, list, median }
    })
    .sort((a, b) => Number(!a.name) - Number(!b.name) || b.median - a.median)
}

// Keep a run's index position even when ordering by a different outcome.
// Reversing a column changes the reading order, never which outcome is best.
export const profileColumns = [
  ['rank', (r) => r.rank, 1],
  ['trips', (r) => r.axes[0], -1],
  ['ticket', (r) => r.axes[1], 1],
  ['pass', (r) => r.pass, 1],
  ['wait', (r) => r.axes[2], 1],
  ['refused', (r) => r.axes[3], 1],
  ['reach', (r) => r.axes[4], -1],
  ['debt', (r) => r.run.points.at(-1)[3], 1],
  ['index', (r) => r.index, -1],
]

export function orderProfiles(ranked, key, reverse = false) {
  const [, read, direction] = profileColumns.find(([name]) => name === key)
  const sorted = [...ranked].sort((a, b) => direction * (read(a) - read(b)))
  let place = 0
  const results = sorted.map((row, i) => {
    if (!i || read(row) !== read(sorted[i - 1])) place = i + 1
    return { ...row, indexRank: row.rank, rank: place }
  })
  return reverse ? results.sort((a, b) => b.rank - a.rank) : results
}
