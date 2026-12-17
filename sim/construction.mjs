// v0.24. Scenario assumptions in constant €m, not engineering surveys.
// Coarse Seine and Marne centrelines in the timetable's local metre grid.
const rivers = [
  [
    [-41000, -11000],
    [-30000, -11000],
    [-21000, -14500],
    [-15000, -7500],
    [-13000, -3000],
    [-10900, 1100],
    [-10400, 4100],
    [-9000, 5150],
    [-6860, 4650],
    [-5350, 2870],
    [-4280, 1600],
    [-3660, 420],
    [-2500, 440],
    [-1230, 750],
    [-250, 850],
    [1000, 1540],
    [2270, 2650],
    [4050, 4500],
    [5800, 7300],
    [6200, 11500],
    [10000, 17600],
    [14500, 34000],
  ],
  [
    [4050, 4500],
    [6650, 5000],
    [8700, 6450],
    [10700, 8300],
    [12800, 8300],
    [13100, 6500],
    [9900, 5000],
    [11600, 2450],
    [15100, 1800],
    [18600, 1100],
    [27000, 1000],
  ],
]
const side = (a, b, p) =>
  (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
const crosses = (a, b, c, d) =>
  side(a, b, c) > 0 !== side(a, b, d) > 0 &&
  side(c, d, a) > 0 !== side(c, d, b) > 0

export function engineering(points, depth, heavy, stations) {
  const path = points.map((p) => [p.x, p.y])
  let water = 0,
    junctions = 0,
    curves = 0,
    km = 0,
    dense = 0
  const radius = heavy ? 250 : 150
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i],
      c = path[i + 1]
    const length = distance(a, b)
    km += length / 1000
    if (Math.hypot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) < 5500)
      dense += length / 1000
    for (const river of rivers)
      for (let j = 1; j < river.length; j++)
        if (crosses(a, b, river[j - 1], river[j])) water++
    for (let j = 1; j < i - 1; j++)
      if (crosses(a, b, path[j - 1], path[j])) junctions++
    if (!c) continue
    const next = distance(b, c)
    const cos =
      ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) /
      (length * next)
    const turn = Math.acos(Math.max(-1, Math.min(1, cos)))
    // Reserve room for a platform and half of each adjoining tangent.
    if (radius * Math.tan(turn / 2) > (Math.min(length, next) - 100) / 2)
      throw Error(
        'Insufficient space for a ' +
          radius +
          ' m curve at ' +
          points[i].name +
          '. Move the stop or change the approach.',
      )
    curves += turn ** 2
  }
  const hubs = points.filter(
    (p) => p.id != null && stations[p.id][3].length >= 3,
  ).length
  const shallow = depth === -8
  const track = Math.round(
    (km * (shallow ? 118 : depth === -16 ? 148 : 186) +
      dense * (shallow ? 55 : 22) +
      water * (shallow ? 190 : 85) +
      junctions * 150 +
      curves * 12) *
      (heavy ? 1 : 0.92),
  )
  const platforms = Math.round(
    (points.length * (shallow ? 85 : depth === -16 ? 106 : 135) + hubs * 55) *
      (heavy ? 1 : 0.9),
  )
  const civil = Math.max(
    4,
    Math.ceil(
      2.5 +
        km / 5 +
        points.length / 8 +
        water * 0.45 +
        junctions * 0.65 +
        (depth === -25 ? 1 : 0),
    ),
  )
  return { track, platforms, water, junctions, hubs, radius, civil }
}

// Shared calendar by scenario. No dependence on agent identity, retries or line names.
export function conditions(seed, index) {
  const phase = (index * 7 + seed * 3) % 17
  if (phase === 1)
    return { shock: 'Materials shortage', capital: 1.12, demand: 1, delay: 1 }
  if (phase === 5)
    return { shock: 'Rail demand surge', capital: 1, demand: 1.045, delay: 0 }
  if (phase === 9)
    return { shock: 'Remote working', capital: 1, demand: 0.965, delay: 0 }
  return { capital: 1, demand: 1, delay: 0 }
}

export function scheduleWorks(q, state) {
  const start = 2026 + state.index
  const delay = conditions(state.seed, state.index).delay
  const years = 2 + q.civil + delay + 1
  return {
    ...q,
    start,
    years,
    opens: start + years,
    delay,
    phases: {
      planning: start,
      engineering: start + 1,
      construction: start + 2,
      fleetOrder: start + years - 3,
      commissioning: start + years - 1,
      open: start + years,
    },
  }
}
export function installment(q, elapsed) {
  if (!q.phases) return q.cost / q.years
  // 5% planning, 10% design, 80% civil works, 5% testing. Fleet paid on order.
  const share =
    elapsed === 0
      ? 0.05
      : elapsed === 1
        ? 0.1
        : elapsed === q.years - 1
          ? 0.05
          : 0.8 / (q.years - 3)
  return share * (q.cost - q.fleet) + (elapsed === q.years - 3 ? q.fleet : 0)
}
export function status(q, year) {
  const stage = Object.keys(q.phases)
    .filter((k) => k !== 'fleetOrder' && year >= q.phases[k])
    .at(-1)
  return {
    stage,
    opens: q.opens,
    progress: Math.min(100, Math.floor((100 * (year - q.start)) / q.years)),
    trainsOrdered: year >= q.phases.fleetOrder ? q.trainsets : 0,
    trainsDelivered: year >= q.phases.commissioning ? q.trainsets : 0,
  }
}
export const lineColor = (i) =>
  [
    '#d72f48',
    '#007567',
    '#603bc7',
    '#0059b3',
    '#a35400',
    '#ae2187',
    '#475939',
    '#106b91',
  ][i % 8]
