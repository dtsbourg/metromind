import { expressServices } from './gpe.mjs'
import { works } from './network.mjs'
// Runs carry their source index until the final sort so no-drop rules follow the train.
// Both the browser and the dispatch engine build the identical ordered timetable.
export function timetable(base, network) {
  const { frequency, open, building } = network
  const express = network.gpe ? expressServices(network.gpe) : {}
  const catalog = { ...works, ...network.designs, ...express }
  const platforms = new Map()
  const routesByPath = {}
  const paths = base.paths.slice(),
    patterns = base.patterns.slice()
  const stations = base.stations.map(([name, x, y, lines]) => [
    name,
    x,
    y,
    lines.slice(),
  ])
  const rows = [],
    groups = new Map(),
    changes = {}
  const repairs = [...building, ...open].filter((k) => catalog[k].lines)
  for (const [i, run] of base.runs.entries()) {
    const [pid, t, blocked] = run,
      [path, st] = patterns[pid],
      line = paths[path][0]
    let times = t
    for (const key of repairs) {
      const { lines, stops } = works[key]
      if (!lines.includes(line)) continue
      const a = st.indexOf(stops[0]),
        b = st.indexOf(stops.at(-1))
      if (a < 0 || b < 0) continue
      const offset = Math.max(a, b) * 4
      const shift = building.includes(key)
        ? 45
        : -Math.min(20, Math.max(0, times[offset] - times[offset - 3] - 30))
      times = times.map((v, i) => (i >= offset && i % 4 < 2 ? v + shift : v))
    }
    const item = { run: times === t ? run : [pid, times, blocked], source: i }
    rows.push(item)
    if (frequency[line]) {
      if (!groups.has(pid)) groups.set(pid, [])
      groups.get(pid).push(item)
    }
  }
  for (const [pid, group] of groups) {
    const line = paths[patterns[pid][0]][0]
    changes[line] ??= 0
    if (frequency[line] === -20) {
      for (let i = 3; i < group.length - 1; i += 5) {
        group[i].omit = true
        changes[line]--
      }
    } else {
      const slots = []
      for (let i = 1; i < group.length; i++) {
        const prev = group[i - 1],
          a = prev.run[1],
          b = group[i].run[1]
        const gap = b[1] - a[1]
        if (gap >= 90 && gap <= 3600) slots.push([prev, Math.floor(gap / 2)])
      }
      for (let i = 1; i < slots.length; i += 4) {
        const [prev, shift] = slots[i],
          [pattern, t, blocked] = prev.run
        const times = t.map((v, j) => (j % 4 < 2 ? v + shift : v))
        if (times.at(-4) >= 28 * 3600) continue
        rows.push({ run: [pattern, times, blocked], source: prev.source })
        changes[line]++
      }
    }
  }
  for (const key of [...Object.keys(express), ...open]) {
    const route = catalog[key]
    if (!route.stock) continue
    const line = route.line || 'M' + key
    changes[line] ??= 0
    const stops =
      route.stops ||
      route.points.map((p) => {
        if (p.id != null) return p.id
        if (route.line && platforms.has(p.name)) return platforms.get(p.name)
        const id = stations.push([p.name, p.x, p.y, []]) - 1
        if (route.line) platforms.set(p.name, id)
        return id
      })
    for (const id of stops)
      if (!stations[id][3].includes(line)) stations[id][3].unshift(line)
    for (const st of [stops, [...stops].reverse()]) {
      const points = [],
        distance = [],
        times = []
      let d = 0,
        t = 0
      for (const [i, id] of st.entries()) {
        const [, x, y] = stations[id]
        if (i) {
          const length = Math.hypot(x - points.at(-2), y - points.at(-1))
          d += length
          t += Math.round(length / 11) + 35
        }
        points.push(x, y)
        distance.push(d)
        times.push(t, t + (i && i < st.length - 1 ? 25 : 0), 0, 0)
        t = times.at(-3)
      }
      routesByPath[paths.length] = key
      const pattern =
        patterns.push([paths.push([line, points]) - 1, st, distance]) - 1
      for (
        let s = 19800;
        s <= 88200;
        s += 3600 / (route.trains_per_hour || 12)
      ) {
        rows.push({
          run: [pattern, times.map((x, j) => (j % 4 < 2 ? x + s : 0))],
        })
        changes[line]++
      }
    }
  }
  const ordered = rows
    .filter((r) => !r.omit)
    .sort((a, b) => a.run[1][1] - b.run[1][1])
  return {
    data: {
      ...base,
      stations,
      paths,
      patterns,
      runs: ordered.map((r) => r.run),
    },
    routesByPath,
    catalog,
    sources: ordered.map((r) => r.source),
    changes,
  }
}
