import { timetable } from '../sim/timetable.mjs'
import noDrop from './noDrop.json' with { type: 'json' }

export const limit = 30 * 60
const horizon = 3 * 3600
const transfer = 120

// The first 770 IDs remain stable across all published networks. An interchange
// walk connects distinct nearby platforms once, never a chain across the city.
function footpaths(stations) {
  const links = stations.map(() => [])
  for (let i = 0; i < stations.length; i++) {
    const [, x, y] = stations[i]
    for (let j = 0; j < i; j++) {
      const [, u, v] = stations[j]
      const d2 = (x - u) ** 2 + (y - v) ** 2
      if (d2 > 600 ** 2) continue
      const time = Math.max(60, Math.ceil(Math.sqrt(d2) / 1.25))
      links[i].push([j, time])
      links[j].push([i, time])
    }
  }
  return links
}

// Connections sorted by departure allow one sweep for every destination.
// Cache a compact half-hour prefix for the all-origin accessibility calculation.
export function schedule(base, network, start) {
  const { data, sources } = network ? timetable(base, network) : { data: base }
  const { stations, runs, patterns, paths } = data
  const links = footpaths(stations)
  const connections = []
  for (let r = 0; r < runs.length; r++) {
    const [pid, t, blocked] = runs[r]
    if (t.at(-4) < start || t[1] > start + horizon) continue
    const forbidden = noDrop[sources ? sources[r] : r]
    const stops = patterns[pid][1]
    for (let i = 0; i < stops.length - 1; i++) {
      const depart = t[4 * i + 1],
        arrive = t[4 * i + 4]
      if (depart < start || arrive > start + horizon) continue
      connections.push([
        depart,
        arrive,
        r,
        stops[i],
        stops[i + 1],
        blocked?.includes(i) ? 0 : 1,
        forbidden?.includes(i + 1) ? 0 : 1,
        i,
      ])
    }
  }
  connections.sort((a, b) => a[0] - b[0])
  const events = new Int32Array(connections.length * 8)
  connections.forEach((c, i) => events.set(c, i * 8))
  function scan(origin, detailed) {
    const end = start + (detailed ? horizon : limit)
    const arrival = new Int32Array(stations.length).fill(end + 1)
    const railArrival = arrival.slice()
    const ready = new Int32Array(stations.length).fill(end + 1)
    const boarded = new Int32Array(runs.length).fill(-1)
    const routes = detailed ? Array(stations.length) : null
    const boardRoutes = detailed ? Array(stations.length) : null
    const precedes = detailed ? Array(runs.length) : null
    function reach(to, at, via) {
      railArrival[to] = at
      if (at <= arrival[to]) {
        arrival[to] = at
        if (detailed) routes[to] = via
      }
      const available = at + (via === null ? 0 : transfer)
      if (available < ready[to]) {
        ready[to] = available
        if (detailed) boardRoutes[to] = via
      }
      for (const [id, walk] of links[to]) {
        const time = at + walk
        const board = at + Math.max(transfer, walk)
        if (time >= arrival[id] && board >= ready[id]) continue
        const step = detailed
          ? { from: to, to: id, depart: at, arrive: time, prev: via }
          : null
        if (board < ready[id]) {
          ready[id] = board
          if (detailed) boardRoutes[id] = step
        }
        if (time < arrival[id]) {
          arrival[id] = time
          if (detailed) routes[id] = step
        }
      }
    }
    reach(origin, start, null)
    for (let k = 0; k < events.length && events[k] <= end; k += 8) {
      const r = events[k + 2],
        from = events[k + 3],
        to = events[k + 4]
      if (boarded[r] < 0) {
        if (!events[k + 5] || ready[from] > events[k]) continue
        boarded[r] = k
        if (detailed) precedes[r] = boardRoutes[from]
      }
      const at = events[k + 1]
      if (!events[k + 6] || at > end || at >= railArrival[to]) continue
      const first = boarded[r]
      reach(
        to,
        at,
        detailed
          ? {
              from: events[first + 3],
              to,
              depart: events[first],
              arrive: at,
              r,
              i: events[first + 7],
              j: events[k + 7] + 1,
              prev: precedes[r],
            }
          : true,
      )
    }
    return { arrival, routes }
  }
  function journey(origin, destination) {
    const { arrival, routes } = scan(origin, true)
    const legs = []
    for (let step = routes[destination]; step; step = step.prev) {
      const { from, to, depart, arrive, r, i, j } = step
      const leg = { from: stations[from], to: stations[to], depart, arrive }
      if (r != null) {
        const [path, st, ds] = patterns[runs[r][0]]
        const [line, p] = paths[path]
        leg.line = line
        leg.toward = stations[st.at(-1)][0]
        leg.stops = st.slice(i, j + 1).map((id) => stations[id])
        leg.points = segment(p, ds[i], ds[j])
      }
      legs.unshift(leg)
    }
    const times = Array.from(arrival, (t) =>
      t - start <= limit ? t - start : null,
    )
    return {
      seconds:
        arrival[destination] > start + horizon
          ? null
          : arrival[destination] - start,
      transfers: Math.max(0, legs.filter((l) => l.line).length - 1),
      legs,
      times,
      added: stations.slice(base.stations.length),
    }
  }
  function access() {
    const n = base.stations.length
    return base.stations.map((_, origin) => {
      const { arrival } = scan(origin, false)
      let count = 0
      for (let i = 0; i < n; i++)
        if (i !== origin && arrival[i] <= start + limit) count++
      return count
    })
  }
  return { journey, access }
}

// Interpolate station offsets on the exact train path, including curved tracks.
function segment(path, from, to) {
  const points = []
  let d = 0
  for (let i = 2; i < path.length && d < to; i += 2) {
    const x = path[i - 2],
      y = path[i - 1],
      dx = path[i] - x,
      dy = path[i + 1] - y,
      len = Math.hypot(dx, dy)
    if (len && d + len >= from) {
      const add = (f) => points.push(x + dx * f, y + dy * f)
      if (!points.length) add(Math.max(0, (from - d) / len))
      add(Math.min(1, (to - d) / len))
    }
    d += len
  }
  return points
}
export function areaScores(areas, before, after) {
  return areas
    .map(({ ids, code, name }) => {
      const mean = (counts) =>
        ids.reduce((s, i) => s + counts[i], 0) / ids.length
      const prior = mean(before),
        current = mean(after)
      return { code, name, ids, prior, current, delta: current - prior }
    })
    .sort((a, b) => b.delta - a.delta || a.name.localeCompare(b.name))
}
