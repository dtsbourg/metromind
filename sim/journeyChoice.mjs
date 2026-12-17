import { capacities, patience } from './world.mjs'

// Scheduled cost of a known itinerary. Count the first feasible train, actual
// transfer walks and subsequent waits. The queue simulator still enforces loads.
export function arrival(world, route, start, fast = false, pressure = null) {
  let time = start
  for (let i = 0; i < route.length; i += 2) {
    if (i)
      time += fast ? Math.max(60, Math.round(0.9 * route[i - 1])) : route[i - 1]
    const options = world.service[route[i]]
    let a = 0,
      b = options.length
    while (a < b) {
      const m = (a + b) >>> 1
      if (world.calls[Math.floor(options[m] / 128)].depart < time) a = m + 1
      else b = m
    }
    if (a === options.length) return Infinity
    const code = options[a],
      k = Math.floor(code / 128),
      call = world.calls[k]
    if (call.depart - time > patience) return Infinity
    time = world.calls[call.offset + (code % 128)].time
    if (pressure) {
      const board = k
      // Reserve space on every segment of this train, not just the origin.
      const end = call.offset + (code % 128)
      for (let j = board; j < end; j++)
        if (
          pressure.loads[j] + pressure.n >
          capacities[call.line] * pressure.supply
        )
          return Infinity
      pressure.segments.push([board, end])
    }
  }
  return time
}

// Compare only feasible substitutions on existing journeys. Allocate expected
// seats in departure-request order. Full trains fall back to normal dispatch.
export function chooseJourneys(world, original, requests, links, ledger) {
  const candidates = new Map()
  for (const [i, path] of original.routes.entries()) {
    for (let a = 0; a < path.length; a += 2) {
      const from = original.legs[path[a]][1]
      const destinations = links.get(from)
      if (!destinations) continue
      for (let b = a; b < path.length; b += 2) {
        const to = original.legs[path[b]][2]
        for (const { leg, enter, exit } of destinations.get(to) ?? []) {
          const route = [...path.slice(0, a), leg, ...path.slice(b + 1)]
          if (a) route[a - 1] += enter
          if (b + 1 < path.length) route[a + 1] += exit
          if (!candidates.has(i)) candidates.set(i, [])
          candidates
            .get(i)
            .push({
              route,
              enter: a ? 0 : enter,
              exit: b + 1 < path.length ? 0 : exit,
            })
        }
      }
    }
  }
  const fast = ledger.delivered.includes('stations')
  const pressure = {
    loads: new Float64Array(world.calls.length),
    supply: ledger.supply,
  }
  let reorder = false
  const result = requests.map((request) => {
    const [start, n, id] = request
    const options = candidates.get(id)
    if (!options) return request
    pressure.n = n * ledger.demand
    pressure.segments = []
    let best = arrival(world, world.routes[id], start, fast, pressure)
    let chosen,
      segments = Number.isFinite(best) ? pressure.segments : []
    // A capacity estimate must never induce a longer scheduled journey.
    if (!Number.isFinite(best))
      best = arrival(world, world.routes[id], start, fast)
    for (const option of options) {
      pressure.segments = []
      const end =
        arrival(world, option.route, start + option.enter, fast, pressure) +
        option.exit
      if (end < best) {
        best = end
        chosen = option
        segments = pressure.segments
      }
    }
    for (const [a, b] of segments)
      for (let j = a; j < b; j++) pressure.loads[j] += pressure.n
    if (!chosen) return request
    if (chosen.enter) reorder = true
    chosen.id ??= world.routes.push(chosen.route) - 1
    return [start + chosen.enter, n, chosen.id]
  })
  return reorder ? result.sort((a, b) => a[0] - b[0]) : result
}

const reference = new WeakMap()
// Free advisory estimate against the original timetable. Uses existing rail
// entries as a catchment proxy, without assuming every resident takes the metro.
export function demandEstimate({ world, day }, q) {
  let flows = reference.get(day.requests)
  if (!flows) {
    flows = []
    for (const [time, n, id] of day.requests) {
      if (id < 0) continue
      const path = world.routes[id]
      flows.push({
        from: world.legs[path[0]][1],
        to: world.legs[path.at(-1)][2],
        time,
        n,
        path,
      })
    }
    reference.set(day.requests, flows)
  }
  const catchment = new Map(),
    times = [0]
  q.points.forEach((p, i) => {
    if (i) {
      const prev = q.points[i - 1]
      times.push(
        times[i - 1] +
          Math.round(Math.hypot(p.x - prev.x, p.y - prev.y) / 11) +
          60,
      )
    }
    for (const id of p.access) {
      const [, x, y] = world.data.stations[id]
      const walk = Math.ceil(Math.hypot(x - p.x, y - p.y) / 1.25)
      if (!catchment.has(id) || walk < catchment.get(id).walk)
        catchment.set(id, { i, walk })
    }
  })
  let entries = 0,
    matched = 0,
    faster = 0,
    saved = 0
  const corridors = new Map()
  for (const { from, to, time, n, path } of flows) {
    const a = catchment.get(from)
    if (!a) continue
    entries += n
    const b = catchment.get(to)
    if (!b || a.i === b.i) continue
    matched += n
    const old = arrival(world, path, time)
    const offset = a.i < b.i ? times[a.i] : times.at(-1) - times[a.i]
    const headway = 3600 / q.trains_per_hour
    const first = 19800 + offset
    const depart =
      first +
      Math.max(0, Math.ceil((time + a.walk - first) / headway)) * headway
    if (
      !Number.isFinite(old) ||
      depart - offset > 88200 ||
      depart - time - a.walk > patience
    )
      continue
    const gain =
      old - (depart + Math.abs(times[a.i] - times[b.i]) - 25 + b.walk)
    if (gain <= 0) continue
    saved += gain * n
    faster += n
    const key = from + '-' + to
    const row = corridors.get(key) ?? {
      from: 'S' + from,
      to: 'S' + to,
      journeys: 0,
      minutes: 0,
    }
    row.journeys += n
    row.minutes += (gain * n) / 60
    corridors.set(key, row)
  }
  return {
    basis:
      'Reference weekday, existing rail entries. Direct OD only, unconstrained seats. Residents are reported separately. No induced demand assumed.',
    catchmentEntries: entries,
    matchedTrips: matched,
    fasterTrips: faster,
    minutesSaved: Math.round(saved / 60),
    corridors: [...corridors.values()]
      .sort((a, b) => b.minutes - a.minutes)
      .slice(0, 5)
      .map((r) => ({ ...r, minutes: Math.round(r.minutes) })),
  }
}
