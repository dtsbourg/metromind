// A separate public projection for the gallery. Only published decisions and
// observed outcomes. Never carry full history, prompts or forecasts forward.
import stations from '../sim/stations.json' with { type: 'json' }
import { works } from '../sim/network.mjs'
import { idfm } from '../sim/finance.mjs'
import { metroColors } from '../lib/metro.mjs'

export const validEntry = (id) =>
  typeof id === 'string' && /^[a-f0-9]{24}$/.test(id)
export const validStory = (key) =>
  typeof key === 'string' &&
  /^(?:C[1-9][0-9]?|X[123]|fare|crowding|service)$/.test(key)
function station(id) {
  const [name, x, y] = stations[id]
  return { id, name, x, y }
}
function lineStory(key, history, design) {
  const open = history.find((h) => h.ledger.delivered.includes(key))
  if (!open) return
  const points = design
    ? design.points.map(({ name, x, y, id }) => ({ name, x, y, id }))
    : works[key].stops.map(station)
  const cost = Math.round(
    history.reduce((v, h) => v + (h.ledger.bills?.[key] || 0), 0),
  )
  const first = stations[points[0].id]?.[3] || []
  const last = stations[points.at(-1).id]?.[3] || []
  // Shared line labels do not imply identical intermediate stops or branches.
  const parallel = first.find((k) => metroColors[k] && last.includes(k))
  const boardings = open.day.lineTrips?.[key] ?? 0
  const route = design || works[key]
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
  const length = points
    .slice(1)
    .reduce((n, p, i) => n + distance(p, points[i]), 0)
  const direct = distance(points[0], points.at(-1))
  const detour = direct ? +(length / direct).toFixed(1) : 1
  return {
    key,
    kind: 'line',
    year: open.year,
    points,
    detour,
    cost,
    boardings,
    parallel,
    color: route.color,
    name: design?.name || key,
    // Put unusual links and large builds with quiet openings ahead of presets.
    interest:
      (design ? 80 : 35) +
      (parallel ? 40 : 0) +
      Math.min(22, (detour - 1) * 15) +
      Math.min(22, cost / 120) +
      Math.min(24, (cost * 130) / (1000 + boardings)),
  }
}
export function highlights(history) {
  if (history?.length !== 30) return []
  const designs = history.at(-1).ledger.network?.designs || {}
  const out = [...Object.keys(designs), 'X1', 'X2', 'X3'].flatMap((k) => {
    if (k.startsWith('C') && !designs[k]) return []
    const line = lineStory(k, history, designs[k])
    return line ? [line] : []
  })
  let service, fare, peak
  for (const { year, day, ledger } of history) {
    for (const [line, change] of Object.entries(day.changes || {})) {
      if (
        !metroColors[line] ||
        !change ||
        Math.abs(change) <= Math.abs(service?.change || 0)
      )
        continue
      service = {
        key: 'service',
        kind: 'service',
        line,
        year,
        change,
        color: metroColors[line],
        interest: 28 + Math.min(30, Math.abs(change) / 10),
      }
    }
    const swing = Math.abs(ledger.ticket - idfm.ticket)
    if (swing > 0.005 && (!fare || swing > Math.abs(fare.ticket - idfm.ticket)))
      fare = {
        key: 'fare',
        kind: 'fare',
        year,
        ticket: ledger.ticket,
        base: idfm.ticket,
        trips: day.completed,
        interest: 20 + 40 * swing,
      }
    if (!peak || day.denied > peak.denied)
      peak = {
        key: 'crowding',
        kind: 'crowding',
        year,
        denied: day.denied,
        trips: day.completed,
        interest: 12 + Math.min(55, day.denied / 10000),
      }
  }
  return [...out, service, fare, peak]
    .filter(Boolean)
    .sort((a, b) => b.interest - a.interest)
}
