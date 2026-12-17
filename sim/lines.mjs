import { engineering, scheduleWorks, lineColor } from './construction.mjs'
import { expressServices } from './gpe.mjs'
import stations from './stations.json' with { type: 'json' }
import { normalize, colors, label } from '../lib/engine.mjs'
const rad = Math.PI / 180,
  scale = 6371000 * Math.cos(48.86 * rad),
  origin = Math.asinh(Math.tan(48.86 * rad))
export const stationList = stations.map(([name, x, y, lines], id) => ({
  id: 'S' + id,
  name,
  lines,
  at: [
    2.35 + x / scale / rad,
    Math.atan(Math.sinh(origin - y / scale)) / rad,
  ].map((n) => +n.toFixed(6)),
}))
export function searchStations(query = '', offset = 0) {
  const q = normalize(query)
  const found = stationList.filter(
    (s) => !q || normalize(s.name).includes(q) || s.id.toLowerCase() === q,
  )
  return {
    total: found.length,
    stations: found.slice(offset, offset + 40),
    nextOffset: offset + 40 < found.length ? offset + 40 : null,
  }
}
const goodName = (s) =>
  typeof s === 'string' && /^[\p{L}\p{N}][\p{L}\p{N} .’'-]{0,35}$/u.test(s)
// Preserve non-Latin station names while ignoring typography and accents.
const nameKey = (text) =>
  text
    .normalize('NFKD')
    .toLowerCase()
    .replaceAll('œ', 'oe')
    .replaceAll('æ', 'ae')
    .replace(/[^\p{L}\p{N}]/gu, '')
const stationNames = new Map(stationList.map((s) => [nameKey(s.name), s.id]))
const reserved = new Set(
  [
    'X1',
    'X2',
    'X3',
    'C1',
    'C2',
    'C3',
    'MX1',
    'MX2',
    'MX3',
    'MC1',
    'MC2',
    'MC3',
    ...Object.keys(colors).flatMap((k) => [k, label(k), k.replace(/^M/, '')]),
  ].map(nameKey),
)
function routeKey(text) {
  return nameKey(text)
    .replace(/^(?:ligne|line)(?=.)/, '')
    .replace(/^(?:metro|m)(?=\d)/, '')
    .replace(/^0+(?=\d)/, '')
    .replace(/^(\d+)bis$/, '$1b')
}
function checkNames(name, points, designs) {
  const key = routeKey(name)
  if (reserved.has(key) || designs.some((d) => routeKey(d.name) === key))
    throw Error('Line name already in use. Choose a distinct line name.')
  const prior = designs.flatMap((d) =>
    d.points.filter((p) => p.id === undefined),
  )
  const names = new Set(prior.map((p) => nameKey(p.name)))
  for (const p of points) {
    if (p.id !== undefined) continue
    const k = nameKey(p.name)
    const id = stationNames.get(k)
    if (id)
      throw Error(
        'Station name already in use. Use ' +
          id +
          ' for the existing station or choose a new name.',
      )
    if (names.has(k) || /^s\d+$/.test(k))
      throw Error('Station name already in use. Choose a distinct name.')
    names.add(k)
    const near = stations.findIndex(
      ([, x, y]) => Math.hypot(x - p.x, y - p.y) < 250,
    )
    if (near !== -1)
      throw Error(
        'New station within 250 m of S' +
          near +
          '. Use that ID or move the stop.',
      )
    if (prior.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 250))
      throw Error(
        'New station within 250 m of an earlier custom station. Move the stop.',
      )
  }
  if (
    designs.some(
      (d) =>
        d.points.length === points.length &&
        [d.points, [...d.points].reverse()].some((seq) =>
          seq.every((q, i) => q.x === points[i].x && q.y === points[i].y),
        ),
    )
  )
    throw Error(
      'This custom line already exists in this run, possibly in reverse.',
    )
}
export const sampleLine = {
  name: 'Rive gauche',
  stops: ['S176', 'S133', 'S189'],
  trains_per_hour: 12,
  track_type: 'heavy-metro',
  depth_m: -16,
}
export function quoteLine(
  line,
  designs = [],
  historical = false,
  modern = false,
) {
  if (
    !line ||
    !goodName(line.name) ||
    Object.keys(line).some((k) => !Object.hasOwn(sampleLine, k))
  )
    throw Error(
      'Use a name of 1–36 letters, numbers, spaces or simple punctuation and only documented fields.',
    )
  const {
    name,
    stops,
    trains_per_hour: tph = 12,
    track_type: type = 'heavy-metro',
    depth_m: depth = -16,
  } = line
  // 30 km / 250 m + the origin. Longer arrays cannot be feasible.
  if (
    !Array.isArray(stops) ||
    stops.length < 2 ||
    stops.length > (modern ? 121 : 12)
  )
    throw Error(
      modern
        ? 'Choose at least two ordered stops within 30 km at 250 m spacing.'
        : 'Choose 2–12 ordered stops.',
    )
  if (
    ![6, 10, 12, 15, 20].includes(tph) ||
    !['heavy-metro', 'light-metro'].includes(type) ||
    ![-8, -16, -25].includes(depth)
  )
    throw Error('Check service, track type and depth options.')
  let metres = 0,
    seconds = 0
  const hubs = new Set(),
    points = []
  for (const stop of stops) {
    let point
    if (
      typeof stop === 'string' &&
      /^S(0|[1-9][0-9]{0,2})$/.test(stop) &&
      stations[+stop.slice(1)]
    ) {
      const id = +stop.slice(1),
        [label, x, y] = stations[id]
      point = { id, name: label, x, y, access: [id] }
      hubs.add(id)
    } else {
      if (
        !stop ||
        !goodName(stop.name) ||
        Object.keys(stop).sort().join() !== 'at,name' ||
        !Array.isArray(stop.at) ||
        stop.at.length !== 2 ||
        !stop.at.every(Number.isFinite)
      )
        throw Error('Use S IDs or {name,at:[longitude,latitude]}.')
      const [lng, lat] = stop.at
      if (lng < 1.45 || lng > 3.55 || lat < 48.12 || lat > 49.25)
        throw Error('New stop outside the Paris simulation.')
      const x = Math.round(scale * rad * (lng - 2.35)),
        y = Math.round(scale * (origin - Math.asinh(Math.tan(lat * rad))))
      const access = stations.flatMap(([, a, b], i) =>
        Math.hypot(x - a, y - b) <= 600 ? [i] : [],
      )
      point = { name: stop.name, x, y, access }
    }
    const distance = (p) => Math.hypot(p.x - point.x, p.y - point.y)
    if (points.some((p) => distance(p) < 250))
      throw Error('Keep stops at least 250 m apart and do not repeat stations.')
    if (points.length) {
      const length = distance(points.at(-1))
      metres += length
      seconds += Math.round(length / 11) + 60
    }
    points.push(point)
  }
  if (hubs.size < 2 || metres > 30000)
    throw Error(
      'Include two existing interchanges and stay within 30 route-km.',
    )
  if (modern && /^m?c[0-9]+$/.test(routeKey(name)))
    throw Error('Use a distinct name, not a custom line code.')
  if (!historical) checkNames(name, points, designs)
  const km = metres / 1000,
    heavy = type === 'heavy-metro',
    factor = heavy ? 1 : 0.77
  const years = (depth === -8 ? 3 : depth === -16 ? 4 : 5) + Math.floor(km / 10)
  const trainsets = Math.ceil(((2 * seconds + 120) * tph) / 3600)
  const track = Math.round(
    (km + 0.3) * (depth === -8 ? 100 : depth === -16 ? 156 : 216) * factor,
  )
  const platforms = Math.round(
    points.length * (depth === -8 ? 68 : depth === -16 ? 98 : 132) * factor,
  )
  const fleet = trainsets * (heavy ? 12 : 8)
  const annual = Math.round(
    (2.2 * km + 2.5 * points.length + 2 * trainsets) * factor,
  )
  const design = modern ? engineering(points, depth, heavy, stations) : null
  const cost = design
    ? design.track + design.platforms + fleet
    : track + platforms + fleet
  return {
    name,
    points,
    route_km: +km.toFixed(3),
    track_type: type,
    depth_m: depth,
    trains_per_hour: tph,
    stock: heavy ? 'M14' : 'M11',
    trainsets,
    track,
    platforms,
    fleet,
    ...(design ? { ...design, costPerKm: +(cost / km).toFixed(1) } : {}),
    cost,
    annual,
    years,
  }
}
export function activeLines(s) {
  return Object.values({ ...s.presets, ...s.designs }).filter(
    (q) => q.opens > 2026 + s.index,
  ).length
}
export function assess(state, line, historical = false) {
  const designs = Object.values(state.designs || {})
  if (state.gpe) {
    if (typeof line?.name === 'string' && /^1[5-8]$/.test(routeKey(line.name)))
      throw Error('Line name reserved for Grand Paris Express.')
    designs.push(
      ...Object.values(expressServices(2031)).map((r) => ({
        ...r,
        name: r.line,
      })),
    )
  }
  const raw = quoteLine(line, designs, historical, !!state.modern)
  const quote = state.modern ? scheduleWorks(raw, state) : raw
  const count = Object.keys(state.designs || {}).length
  if (state.modern && activeLines(state) >= 2)
    throw Error('Two lines already under construction.')
  if (!state.modern && count >= 3)
    throw Error('Three custom lines already committed.')
  if (state.index + quote.years >= 30)
    throw Error('The line would open after 2055.')
  return {
    ...quote,
    opens: 2026 + state.index + quote.years,
    color: lineColor(count),
  }
}
