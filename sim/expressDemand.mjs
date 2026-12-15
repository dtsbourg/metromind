import { phases } from './gpe.mjs'

// Gross weekday volumes from the line pages linked in PLAY.md. The 15 Sud
// estimate is part of the full ring total. Only a scenario share is new.
const volumes = {
  15: 300000,
  '15N': 1500000 - 300000,
  16: 200000,
  17: 60000,
  18: 110000,
}
const incrementalShare = 0.2
export function expressEntries(year) {
  const entries = {}
  for (const [key, volume] of Object.entries(volumes)) {
    let total = 0,
      active = 0
    for (const phase of phases) {
      if (phase.key !== key) continue
      const spans = phase.points.length - 1
      total += spans
      const age = year - phase.year
      if (age >= 0) active += spans * ([0.6, 0.8][age] ?? 1)
    }
    if (active)
      entries[key] = Math.round((volume * incrementalShare * active) / total)
  }
  return entries
}

// Representative connections from the frozen rail snapshot, in both directions.
const interchanges = [
  [358, 'B', 288],
  [266, 'M14', 62],
  [278, 'M14', 176],
  [727, 'A', 77],
  [164, 'A', 170],
  [372, 'B', 233],
  [335, 'N', 189],
]
function connections(world) {
  const links = new Map()
  for (const [hub, line, center] of interchanges) {
    const find = (a, b) =>
      world.legs.findIndex(
        ([l, x, y], i) =>
          l === line && x === a && y === b && world.service[i].length,
      )
    const inbound = find(center, hub),
      outbound = find(hub, center)
    if (inbound >= 0 && outbound >= 0) links.set(hub, { inbound, outbound })
  }
  return links
}

function attraction(p) {
  if (/Polytechnique|Université|La Défense|Aéroport/.test(p.name)) return 3
  return p.id != null ? 2 : 1
}
// Draw from a reproducible weighted distribution of open station pairs.
// Each path enters once, including when a four-minute interchange is added.
function destinations(pairs, links, routes) {
  const weights = [0, 0, 0]
  const options = pairs.map(({ from, to, leg, span }) => {
    const start = links.get(from.id),
      end = links.get(to.id)
    const direct = routes.push([leg]) - 1
    const before = start ? routes.push([start.inbound, 240, leg]) - 1 : direct
    const after = end ? routes.push([leg, 240, end.outbound]) - 1 : direct
    const base = 1 / (1 + span / 5)
    const ranges = [attraction(to), 1, attraction(from)].map(
      (w, i) => (weights[i] += base * w),
    )
    return { ranges, direct, before, after }
  })
  return (period, u, v) => {
    const target = weights[period] * u
    const option = options.find((o) => o.ranges[period] > target)
    return v < 0.25 ? option.before : v < 0.5 ? option.after : option.direct
  }
}

// 15-minute intervals, 05:30 to midnight. Airport traffic is less peaked.
function generate(key, count, pick, requests) {
  const bins = Array.from({ length: 74 }, (_, i) => {
    const hour = 5.5 + (i + 0.5) / 4
    const peak = (center, width) => Math.exp(-(((hour - center) / width) ** 2))
    return (
      (key === '17' ? 1.6 : 0.55) +
      3 * peak(8.25, 1.25) +
      2.5 * peak(17.75, 1.7)
    )
  })
  const total = bins.reduce((x, y) => x + y, 0)
  let cumulative = 0,
    issued = 0
  // Fixed sequence per service so that other openings cannot reroll its trips.
  let seed = key === '15N' ? 150 : Number(key)
  function sample() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (const [i, w] of bins.entries()) {
    cumulative += w
    const riders = Math.round((count * cumulative) / total) - issued
    issued += riders
    const groups = Math.max(12, Math.ceil(riders / 14))
    for (let j = 0; j < groups; j++) {
      const n =
        Math.floor(((j + 1) * riders) / groups) -
        Math.floor((j * riders) / groups)
      const time = 19800 + i * 900 + Math.floor((900 * (j + sample())) / groups)
      if (n)
        requests.push([
          time,
          n,
          pick(i < 18 ? 0 : i < 42 ? 1 : 2, sample(), sample()),
        ])
    }
  }
}

export function addExpressTrips(world, requests, routes, pairs, year) {
  const links = connections(world),
    extra = []
  let count = 0
  for (const [key, n] of Object.entries(expressEntries(year))) {
    generate(key, n, destinations(pairs[key], links, routes), extra)
    count += n
  }
  extra.sort((a, b) => a[0] - b[0])
  const merged = []
  let i = 0
  for (const request of requests) {
    while (i < extra.length && extra[i][0] < request[0]) merged.push(extra[i++])
    merged.push(request)
  }
  while (i < extra.length) merged.push(extra[i++])
  return { count, requests: merged }
}
