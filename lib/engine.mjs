import { metroColors } from './metro.mjs'
export const modes = ['Métro', 'RER', 'Transilien', 'TER']
export const colors = {
  ...metroColors,
  A: '#ed2919',
  B: '#2188ec',
  C: '#f2ab03',
  D: '#007e41',
  E: '#cc147b',
  H: '#834f30',
  J: '#b8b300',
  K: '#7e8207',
  L: '#bc81db',
  N: '#00a493',
  P: '#ed5800',
  R: '#e876a7',
  U: '#ad005b',
  V: '#858200',
  TER: '#3240a3',
}
export const mode = (k) =>
  k.startsWith('M') ? 0 : 'ABCDE'.includes(k) ? 1 : k === 'TER' ? 3 : 2
export const label = (k) =>
  k === 'TER'
    ? k
    : modes[mode(k)] + ' ' + k.replace(/^M/, '').replace(/(\d)B/, '$1bis')
export const pad = (x) => ('0' + Math.floor(x)).slice(-2)
export const clock = (s, seconds = false) =>
  pad((s / 3600) % 24) +
  ':' +
  pad((s / 60) % 60) +
  (seconds ? ':' + pad(s % 60) : '')
export const normalize = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
export async function read(name) {
  const res = await fetch('/' + name + '.bin')
  if (!res.ok) throw Error('Missing ' + name)
  return new Response(
    res.body.pipeThrough(new DecompressionStream('gzip')),
  ).json()
}
export function upper(a, v) {
  let i = 0,
    j = a.length
  while (i < j) {
    let m = (i + j) >> 1
    if (a[m] <= v) i = m + 1
    else j = m
  }
  return i
}
export function prepare({ stations, paths, patterns, runs, total }) {
  const places = stations.map(([name, x, y, lines], id) => ({
    name,
    x,
    y,
    lines,
    id,
    departures: [],
    key: normalize(name),
  }))
  const routes = paths.map(([line, p]) => {
    const d = [0]
    for (let i = 2; i < p.length; i += 2)
      d.push(d.at(-1) + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]))
    return { line, p, d }
  })
  const trains = runs.map(([pid, t, blocked = []], id) => {
    const [path, st, ds] = patterns[pid],
      route = routes[path],
      line = route.line
    const loads = []
    let n = 0
    const train = {
      id,
      route,
      line,
      t,
      st,
      ds,
      start: t[1],
      end: t.at(-4),
      dest: places[st.at(-1)].name,
      loads,
    }
    for (let j = 0; j < st.length; j++) {
      n += t[j * 4 + 2] - t[j * 4 + 3]
      loads.push(n)
      if (j < st.length - 1 && !blocked.includes(j))
        places[st[j]].departures.push({
          id,
          time: t[j * 4 + 1],
          line,
          dest: train.dest,
        })
    }
    return train
  })
  places.forEach((p) => p.departures.sort((a, b) => a.time - b.time))
  const end = Math.max(...trains.map((v) => v.end))
  return { places, trains, routes, end, total }
}
export function point({ p, d }, s) {
  const j = Math.max(1, Math.min(d.length - 1, upper(d, s))),
    i = j * 2
  const u = Math.max(0, Math.min(1, (s - d[j - 1]) / (d[j] - d[j - 1] || 1)))
  return [
    p[i - 2] + (p[i] - p[i - 2]) * u,
    p[i - 1] + (p[i + 1] - p[i - 1]) * u,
  ]
}
export function position(train, now) {
  const { route, ds, st, t, loads } = train
  let i = 0
  while (i < st.length - 2 && now >= t[4 * i + 4]) i++
  const start = t[4 * i + 1],
    end = t[4 * i + 4],
    f = Math.min(1, Math.max(0, (now - start) / (end - start)))
  // Symmetric acceleration and braking ramps, constant speed in between.
  const r = Math.min(0.23, 15 / (end - start))
  const u =
    (f < r
      ? (f * f) / (2 * r)
      : f > 1 - r
        ? 1 - r - (1 - f) ** 2 / (2 * r)
        : f - r / 2) /
    (1 - r)
  const dist = ds[i] + (ds[i + 1] - ds[i]) * u
  const [x, y] = point(route, dist)
  return {
    x,
    y,
    dist,
    i,
    next: st[i + 1],
    load: loads[i] - (now < start ? t[4 * i + 2] : 0),
    stopped: now < start,
  }
}
export function selectNetwork(net, enabled) {
  const trains = net.trains.filter((t) => enabled.has(t.line))
  const starts = trains.map((t) => t.start),
    ends = trains.map((t) => t.end).sort((a, b) => a - b)
  const duration = Math.max(0, ...trains.map((t) => t.end - t.start))
  const active = (t) =>
    trains
      .slice(upper(starts, t - duration), upper(starts, t))
      .filter((r) => r.end > t)
  const count = (t) => upper(starts, t) - upper(ends, t)
  // A difference array makes both the chart and live load independent of frame rate.
  const onboard = new Int32Array(net.end + 1)
  for (const { t } of trains) {
    for (let i = 0; i < t.length; i += 4) {
      if (t[i + 2]) onboard[t[i + 1]] += t[i + 2]
      if (t[i + 3]) onboard[t[i]] -= t[i + 3]
    }
  }
  for (let i = 1; i <= net.end; i++) onboard[i] += onboard[i - 1]
  const riders = (t) => onboard[Math.floor(t)] || 0
  const graph = Array.from({ length: 301 }, (_, i) =>
    count((net.end * i) / 300),
  )
  const riderGraph = graph.map((_, i) => riders((net.end * i) / 300))
  return {
    trains,
    active,
    count,
    graph,
    riderGraph,
    riders,
    enabled,
    places: net.places.filter((p) => p.lines.some((k) => enabled.has(k))),
  }
}

// Install the stop-level ledger of a completed replay without resetting the camera.
export function applyReplay(net, snapshot) {
  if (snapshot.cap.length !== net.trains.length) throw Error('Wrong timetable')
  let k = 0
  for (const train of net.trains) {
    let aboard = 0
    train.capacity = snapshot.cap[train.id]
    for (let j = 0; j < train.st.length; j++, k++) {
      const enter = snapshot.boards[k],
        leave = snapshot.exits[k]
      aboard += enter - leave
      if (!Number.isInteger(aboard) || aboard < 0 || aboard > train.capacity)
        throw Error('Impossible load')
      train.t[4 * j + 2] = enter
      train.t[4 * j + 3] = leave
      train.loads[j] = aboard
    }
    if (aboard !== 0) throw Error('Occupied train at terminus')
  }
  net.total = snapshot.total
}

// Stop times contain mutable boarding and exit counts. Fixed-timetable
// replays use the same source runs, so only the comparison needs a copy.
export function comparisonNetwork(data, snapshot) {
  const initial = prepare(data)
  for (const train of initial.trains) train.t = train.t.slice()
  applyReplay(initial, snapshot)
  return initial
}
