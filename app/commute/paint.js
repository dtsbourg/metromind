import { colors } from '../../lib/planned.mjs'
import stations from '../../sim/stations.json'

const navy = '#101f48',
  paper = '#fffdf3'
export const reachColors = ['#123e68', '#007d73', '#65c8a7']
export const gains = ['#ad2648', '#e28072', '#e6e3d7', '#64c5a6', '#007461']
export const shade = (d) =>
  gains[d <= -5 ? 0 : d < 0 ? 1 : d === 0 ? 2 : d < 5 ? 3 : 4]
const xy = ([, x, y]) => ({ x, y })
function path(target, coords, close = false) {
  if (!coords.length) return
  target.moveTo(coords[0], coords[1])
  for (let i = 2; i < coords.length; i += 2)
    target.lineTo(coords[i], coords[i + 1])
  if (close) target.closePath()
}
export function outline(lines) {
  const p = new Path2D()
  for (const points of lines) path(p, points)
  return p
}
export function frame({ tab, chosen, base, from, to, compare }) {
  if (tab === 'areas')
    return [
      { x: -15500, y: -12800 },
      { x: 15500, y: 12800 },
    ]
  if (tab === 'reach') {
    const [, x, y] = stations[from]
    const points = stations
      .filter(
        (_, i) => chosen.times[i] != null || (compare && base.times[i] != null),
      )
      .map(xy)
    return [
      ...points,
      { x: x - 2700, y: y - 2700 },
      { x: x + 2700, y: y + 2700 },
    ]
  }
  const points = [xy(stations[from]), xy(stations[to])]
  for (const journey of compare ? [base, chosen] : [chosen]) {
    for (const leg of journey.legs) {
      const line = leg.points || []
      for (let i = 0; i < line.length; i += 2)
        points.push({ x: line[i], y: line[i + 1] })
      points.push(xy(leg.from), xy(leg.to))
    }
  }
  const xs = points.map((p) => p.x),
    ys = points.map((p) => p.y)
  const extra = Math.max(460, (Math.max(...xs) - Math.min(...xs)) * 0.16)
  return [
    ...points,
    { x: Math.min(...xs) - extra, y: Math.min(...ys) - extra * 0.58 },
    { x: Math.max(...xs) + extra, y: Math.max(...ys) + extra * 0.58 },
  ]
}
export function drawMap({ ctx: c, project, w, h, scale, transform }, state) {
  if (!state) return () => null
  const {
    tab,
    chosen,
    base,
    from,
    to,
    compare,
    divider,
    tracks,
    areas,
    selected,
    fr,
  } = state
  const hits = [],
    regions = [],
    taken = []
  const pos = ([, x, y]) => project(x, y)
  function disk(x, y, r, color, border, thickness = 1.5) {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
    if (border) {
      c.strokeStyle = border
      c.lineWidth = thickness
      c.stroke()
    }
  }
  function name(label, x, y, important = false) {
    c.font =
      (important ? '800 15' : '700 13') +
      'px "Source Sans 3 Variable",sans-serif'
    c.textAlign = 'center'
    const width = Math.min(w - 30, c.measureText(label).width + 10)
    if (important) x = Math.max(width / 2 + 4, Math.min(x, w - width / 2 - 4))
    if (x - width / 2 < 0 || x + width / 2 > w || y < 18 || y > h - 30) return
    if (
      taken.some(
        ([a, b, len]) =>
          Math.abs(x - a) < (width + len) / 2 + 9 && Math.abs(y - b) < 25,
      )
    ) {
      if (!important) return
      y += 46
    }
    taken.push([x, y, width])
    c.strokeStyle = paper
    c.lineWidth = 4
    c.strokeText(label, x, y, width)
    c.fillStyle = navy
    c.fillText(label, x, y, width)
  }
  c.fillStyle = 'rgba(255,253,243,.39)'
  c.fillRect(0, 0, w, h)
  c.lineCap = c.lineJoin = 'round'
  if (tracks) {
    c.save()
    transform(c)
    c.lineWidth = Math.min(3, Math.max(1.1, scale * 18)) / scale
    c.strokeStyle = tab === 'areas' ? '#16295726' : '#34466254'
    c.stroke(tracks)
    c.restore()
  }
  if (tab === 'areas') {
    for (const area of areas) {
      const p = new Path2D()
      for (const ring of area.rings) {
        for (let i = 0; i < ring.length; i += 2) {
          const [x, y] = project(ring[i], ring[i + 1])
          if (!i) p.moveTo(x, y)
          else p.lineTo(x, y)
        }
        p.closePath()
      }
      regions.push([area, p])
      c.fillStyle = shade(area.delta) + 'd9'
      c.fill(p, 'evenodd')
      c.strokeStyle = paper
      c.lineWidth = 1
      c.stroke(p)
    }
    for (const [a, p] of regions)
      if (a.code === selected) {
        c.strokeStyle = navy
        c.lineWidth = 3
        c.stroke(p)
        name(a.name, ...project(...a.center), true)
      }
    for (const [a] of regions) {
      const [x, y] = project(...a.center)
      if (
        a.code !== selected &&
        (scale > 0.07 || Math.abs(a.delta) >= 4 || a.ids.length > 3)
      )
        name(a.name, x, y)
    }
    return (x, y) => {
      const hit = regions.find(([, p]) =>
        c.isPointInPath(
          p,
          (x * c.canvas.width) / w,
          (y * c.canvas.height) / h,
          'evenodd',
        ),
      )
      if (hit)
        return {
          code: hit[0].code,
          title:
            hit[0].name +
            ' · ' +
            (hit[0].delta > 0 ? '+' : '') +
            hit[0].delta.toLocaleString(fr ? 'fr-FR' : 'en-US', {
              maximumFractionDigits: 1,
            }),
        }
    }
  }
  function side(journey, left) {
    const cut = (w * divider) / 100
    const visible = (x) => !compare || (left ? x < cut : x >= cut)
    c.save()
    if (compare) {
      c.beginPath()
      c.rect(left ? 0 : cut, 0, left ? cut : w - cut, h)
      c.clip()
    }
    const dots = []
    const places = stations.concat(journey.added)
    places.forEach((station, i) => {
      const [x, y] = pos(station)
      if (x < 0 || x > w || y < 0 || y > h) return
      const t = journey.times[i]
      const reachable = tab === 'reach' && t != null
      if (visible(x))
        hits.push({
          id: i,
          x,
          y,
          title:
            station[0] + (reachable ? ' · ' + Math.ceil(t / 60) + ' min' : ''),
        })
      if (reachable) dots.push({ x, y, t })
      else disk(x, y, scale > 0.055 ? 3 : 1.6, paper, '#717b8d', 1)
    })
    if (tab === 'reach') {
      for (const { x, y, t } of dots) {
        const color = reachColors[t <= 600 ? 0 : t <= 1200 ? 1 : 2]
        disk(x, y, Math.max(5, Math.min(23, scale * 345)), color + '42')
      }
      for (const { x, y, t } of dots)
        disk(
          x,
          y,
          Math.min(7, Math.max(3, scale * 85)),
          reachColors[t <= 600 ? 0 : t <= 1200 ? 1 : 2],
          paper,
          1,
        )
    } else {
      for (const leg of journey.legs) {
        const p = new Path2D()
        path(
          p,
          leg.points?.length
            ? leg.points
            : [...leg.from.slice(1, 3), ...leg.to.slice(1, 3)],
        )
        c.save()
        transform(c)
        if (!leg.line) c.setLineDash([2 / scale, 8 / scale])
        for (const [width, ink] of [
          [14, paper],
          [11, navy],
          [8, colors[leg.line] || navy],
        ]) {
          c.lineWidth = (leg.line ? width : width * 0.45) / scale
          c.strokeStyle = ink
          c.stroke(p)
        }
        c.restore()
        for (const stop of leg.stops || []) disk(...pos(stop), 3.6, paper, navy)
      }
      for (const leg of journey.legs) {
        if (leg.from[0] === stations[from][0]) continue
        const [x, y] = pos(leg.from)
        disk(x, y, 6, paper, navy, 2)
        if (visible(x)) name(leg.from[0], x, y - 15, true)
      }
    }
    c.restore()
  }
  if (compare) side(base, true)
  side(chosen, false)
  for (const id of tab === 'reach' ? [from] : [from, to]) {
    const [x, y] = pos(stations[id])
    disk(x, y, 10, id === from ? '#ffcd32' : '#80ded0', navy, 3)
    disk(x, y, 3, navy)
    name(stations[id][0], x, y - 20, true)
  }
  for (const hit of hits) {
    if (hit.id === from || (tab === 'trip' && hit.id === to)) continue
    const station = stations[hit.id]
    if (
      station &&
      (scale > 0.12 || station[3].length >= (scale > 0.032 ? 3 : 5)) &&
      taken.length < Math.max(6, (w * h) / 38000)
    )
      name(station[0], hit.x, hit.y + 20)
  }
  return (x, y) => {
    let best,
      dist = 14
    for (const p of hits) {
      const d = Math.hypot(x - p.x, y - p.y)
      if (d < dist) {
        best = p
        dist = d
      }
    }
    return best
  }
}
