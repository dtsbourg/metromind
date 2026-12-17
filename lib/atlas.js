import { phases, expressColors, sharedTrunk } from '../sim/gpe.mjs'
import { stationKeys, signPosition, drawSign } from './signs.mjs'
import { metroInk } from './metro.mjs'
import { colors, routeLabel } from './planned.mjs'
import { works } from '../sim/network.mjs'
import { mode, point, position, read, label, selectNetwork } from './engine.mjs'
import { model } from './city'

const clamp = (n, l, h) => Math.max(l, Math.min(h, n))
const priority = [
  'Châtelet - Les Halles',
  'Gare du Nord',
  'Charles de Gaulle - Étoile',
  'Gare de Lyon',
  'La Défense',
  'Gare Montparnasse',
  'Gare Saint-Lazare',
  'Invalides',
  'Trocadéro',
  'Saint-Michel Notre-Dame',
  'Bastille',
  'République',
  'Nation',
  'Denfert-Rochereau',
  'Opéra',
  'Concorde',
  'Bercy',
  'Pont de Sèvres',
  'Vincennes',
  'Saint-Denis',
  'Massy - Palaiseau',
  'Versailles Chantiers',
  'Créteil Pompadour',
  'Val de Fontenay',
  'Noisy-le-Grand - Mont d’Est',
  'Melun',
  'Cergy le Haut',
  'Chessy',
  'Meaux',
  'Beauvais',
  'Chartres',
  'Dreux',
  'Évreux Normandie',
  'Creil',
  'Château-Thierry',
  'Montargis',
  'Laroche - Migennes',
  'Châteaudun',
]
function pathOf(p, path = new Path2D()) {
  path.moveTo(p[0], p[1])
  for (let j = 2; j < p.length; j += 2) path.lineTo(p[j], p[j + 1])
  return path
}
function setStroke(c, path, color, width) {
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke(path)
}
function disc(c, x, y, r, col) {
  c.fillStyle = col
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export function atlas(root, net, api) {
  let options = {
      names: true,
      trains: true,
      city: true,
      works: true,
      badges: true,
    },
    emphasis = null,
    before = null,
    split = 50,
    crowd = false,
    disposed = false,
    w = 0,
    h = 0,
    dpr = 1,
    dirty = true,
    flying = null,
    selection,
    subset
  const [base, web, rail, moving, monuments, text] = root.querySelectorAll(
    'canvas:not([data-before])',
  )
  const original = [...root.querySelectorAll('canvas[data-before]')]
  const ctx = base.getContext('2d'),
    track = rail.getContext('2d', { willReadFrequently: true }),
    names = text.getContext('2d'),
    live = moving.getContext('2d')
  const city = api.paint ? null : model(web, monuments),
    layers = {},
    requests = new Set()
  // Dispatch the exact paths for motion and de-duplicate common track for drawing.
  function paths(net) {
    const rails = {}
    const seen = new Set()
    for (const { p, line } of net.routes) {
      const target = (rails[line] ??= new Path2D())
      let connected = false
      for (let j = 2; j < p.length; j += 2) {
        const a = p[j - 2] + ',' + p[j - 1],
          b = p[j] + ',' + p[j + 1],
          k = line + (a < b ? a + ';' + b : b + ';' + a)
        if (seen.has(k)) {
          connected = false
          continue
        }
        seen.add(k)
        if (!connected) target.moveTo(p[j - 2], p[j - 1])
        target.lineTo(p[j], p[j + 1])
        connected = true
      }
    }
    return rails
  }
  let rails = paths(net)
  let hits = { points: [], targets: [], labels: [] },
    markers = []
  const cam = { x: -2530, y: -50, s: 0.2, angle: -0.215, elev: 0.895 }
  function home() {
    return {
      x: w < 680 ? -2450 : -2020,
      y: w < 680 ? 40 : -120,
      s: w < 680 ? 0.106 : Math.max(0.105, Math.min(w / 6330, h / 3650)),
      angle: -0.215,
      elev: 0.895,
    }
  }
  function fit(places, inset = 0) {
    const X = places.map((p) => p.x),
      Y = places.map((p) => p.y),
      x = Math.min(...X),
      y = Math.min(...Y),
      dx = Math.max(...X) - x,
      dy = Math.max(...Y) - y
    const s = Math.min(
      1,
      Math.max(120, w - inset - 92) / (dx + 700),
      Math.max(100, h - 86) / (dy + 700),
    )
    return {
      x: x + dx / 2 - inset / (2 * s),
      y: y + dy / 2 + 18 / s,
      s,
      angle: 0,
      elev: Math.PI / 2,
    }
  }
  function load(z) {
    if (requests.has(z)) return
    requests.add(z)
    const img = new Image()
    img.src = '/ground' + z + '.webp'
    img
      .decode()
      .then(() => {
        layers[z] = img
        dirty = true
      })
      .catch(() => api.error('Street detail unavailable. Reload to retry.'))
    if (z === 14 && city)
      read('blocks')
        .then((data) => {
          if (!disposed) {
            city.load(data)
            dirty = true
          }
        })
        .catch(() => api.error('3D buildings unavailable. Reload to retry.'))
  }
  const project = (x, y, z = 0) => {
    const dx = x - cam.x,
      dy = y - cam.y
    return [
      w / 2 + (dx * cam.b - dy * cam.a) * cam.s,
      h / 2 + ((dx * cam.a + dy * cam.b) * cam.c - z * cam.d) * cam.s,
    ]
  }
  function delta(dx, dy) {
    return [
      (dx * cam.b + (dy * cam.a) / cam.c) / cam.s,
      (-dx * cam.a + (dy * cam.b) / cam.c) / cam.s,
    ]
  }
  const visible = (x, y, r = 15) =>
    x >= -r && x <= w + r && y >= -r && y <= h + r
  function sizeCanvas(el) {
    el.width = w * dpr
    el.height = h * dpr
    const ctx = el.getContext('2d')
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    return ctx
  }
  function resize() {
    const ow = w
    w = root.clientWidth
    h = root.clientHeight
    dpr = Math.min(2, devicePixelRatio || 1)
    for (const el of [base, rail, moving, text]) sizeCanvas(el)
    if (before) original.forEach(sizeCanvas)
    if (!ow) Object.assign(cam, home())
    else if (Math.abs(ow - w) > 120 && cam.s < 0.012)
      Object.assign(cam, fit(net.places))
    dirty = true
  }
  function transform(c) {
    const { s, a, b, c: k } = cam
    c.translate(w / 2, h / 2)
    c.transform(b * s, a * k * s, -a * s, b * k * s, 0, 0)
    c.translate(-cam.x, -cam.y)
  }
  function paintBase() {
    const { s, x, y } = cam
    const z =
      s > 0.067 && Math.abs(x) < 8000 && Math.abs(y) < 6000
        ? 14
        : s > 0.021 && Math.abs(x) < 19000 && Math.abs(y) < 16000
          ? 12
          : 9
    if (!options.city) {
      monuments.style.visibility = web.style.visibility = 'hidden'
      ctx.fillStyle = '#f4f1e5'
      ctx.fillRect(0, 0, w, h)
      return
    }
    load(z)
    ctx.fillStyle = '#ede7d5'
    ctx.fillRect(0, 0, w, h)
    ctx.save()
    transform(ctx)
    const show = !!(z === 14 && city && cam.elev < 1.5)
    monuments.style.visibility = web.style.visibility = show
      ? 'visible'
      : 'hidden'
    const draw = (i, x, y, step) => {
      const image = layers[i]
      if (image)
        ctx.drawImage(image, x, y, image.width * step, image.height * step)
    }
    if (z === 9 || !layers[z]) {
      draw(9, -150000, -110000, 62.5)
      for (const [x1, y1, x2, y2] of [
        [-118000, 0, -88000, 0],
        [127000, 0, 93000, 0],
        [0, -110000, 0, -78000],
        [0, 140000, 0, 116000],
      ]) {
        const gradient = ctx.createLinearGradient(x1, y1, x2, y2)
        gradient.addColorStop(0, '#ede7d5')
        gradient.addColorStop(1, '#ede7d500')
        ctx.fillStyle = gradient
        ctx.fillRect(-150000, -110000, 300000, 250000)
      }
    }
    if (z === 12 || (z === 14 && !layers[14])) draw(12, -24000, -20000, 10)
    if (z === 14) draw(14, -10200, -7800, 3)
    ctx.restore()
    if (show) city.draw(cam, w, h, dpr)
  }
  function paintTrack({
    net,
    subset,
    rails,
    track,
    names,
    selection,
    emphasis,
    options,
  }) {
    let c = track
    const { s } = cam
    c.clearRect(0, 0, w, h)
    const lineWidth = clamp(40 * s, 2.2, 13),
      enabled = subset.enabled
    c.lineCap = 'round'
    c.lineJoin = 'round'
    const lines = Object.keys(colors)
      .filter((k) => enabled.has(k) && rails[k])
      .sort((a, b) => mode(b) - mode(a))
    for (let pass = 0; pass < 4; pass++) {
      c.save()
      if (pass === 0) c.translate(0, lineWidth * 0.32)
      transform(c)
      for (const k of lines) {
        const wide = expressColors[k]
          ? Math.max(4.5, lineWidth)
          : lineWidth * (mode(k) === 0 ? 1 : 1.17)
        setStroke(
          c,
          rails[k],
          ['rgba(25,36,63,.25)', '#fffbed', '#242842', colors[k]][pass],
          (wide + [3.2, 4.7, 2.1, 0][pass] * Math.min(1, s * 15)) / s,
        )
      }
      c.restore()
    }
    // A preview never enters the service index or the replay snapshot.
    const year = net.network?.gpe
    if (year ? lines.some((k) => expressColors[k]) : options.plan) {
      c.save()
      transform(c)
      c.lineCap = 'butt'
      c.setLineDash([8 / s, 5 / s])
      for (const { year: opens, line, points } of phases) {
        if (
          year &&
          (opens <= year || (lines.length === 1 && !enabled.has(line)))
        )
          continue
        const path = pathOf(points.flatMap((p) => [p.x, p.y]))
        setStroke(c, path, '#fffef1', 7 / s)
        setStroke(c, path, '#182846', 5 / s)
        setStroke(c, path, colors[line], 3.5 / s)
      }
      c.restore()
    }
    // Keep both line colours legible on the shared Pleyel–Le Bourget tracks.
    const sharedOpen = enabled.has('M16') && enabled.has('M17')
    if (
      sharedOpen ||
      (year
        ? year < 2028 && lines.some((k) => expressColors[k]) && lines.length > 1
        : options.plan)
    ) {
      c.save()
      transform(c)
      c.lineCap = 'butt'
      c.setLineDash(sharedOpen ? [7 / s, 7 / s] : [8 / s, 18 / s])
      setStroke(
        c,
        pathOf(sharedTrunk.flatMap((p) => [p.x, p.y])),
        colors.M16,
        sharedOpen ? Math.max(4.5, lineWidth) / s : 3.5 / s,
      )
      c.restore()
    }
    const targets = []
    let highlight
    if (emphasis?.startsWith('l:')) {
      const key = emphasis.slice(2)
      if (rails[key])
        highlight = { route: rails[key], color: colors[key], built: true }
    }
    if (net.network && options.works) {
      const { building, open, designs, frequency } = net.network
      c.save()
      transform(c)
      for (const [line, change] of Object.entries(frequency)) {
        if (!enabled.has(line)) continue
        c.setLineDash([2 / s, 14 / s])
        setStroke(
          c,
          rails[line],
          change > 0 ? '#ffffff' : '#81142b',
          Math.max(2, lineWidth * 0.55) / s,
        )
      }
      c.setLineDash([])
      for (const key of [...building, ...open]) {
        const p = works[key] || designs[key]
        const built = open.includes(key)
        if (
          p.stock
            ? built
              ? !enabled.has('M' + key)
              : enabled.size < 2
            : !p.lines.some((l) => enabled.has(l))
        )
          continue
        const pts = p.points || p.stops.map((id) => net.places[id])
        const route = pathOf(pts.flatMap((q) => [q.x, q.y]))
        const color = p.color || (built ? '#03715b' : '#bd5012')
        const id = 'p:' + key
        targets.push({
          id,
          building: !built,
          title: p.stock
            ? routeLabel('M' + key, net.network)
            : p.name.replace(/^M(\d+) /, 'Métro $1 '),
          points: pts.map((q) => project(q.x, q.y)),
        })
        if (emphasis === id) highlight = { route, color, built, pts }
        const width = Math.max(5, lineWidth * 1.18)
        setStroke(c, route, '#fffdf3', (width + 4) / s)
        c.lineCap = built ? 'round' : 'butt'
        if (!built) c.setLineDash([12 / s, 8 / s])
        setStroke(
          c,
          route,
          p.color || (built ? '#03715b' : '#bd5012'),
          width / s,
        )
        c.setLineDash([])
        for (const q of pts) {
          disc(c, q.x, q.y, (width * 0.6 + 2) / s, '#101f48')
          disc(c, q.x, q.y, (width * 0.6) / s, '#fffdf3')
        }
      }
      c.restore()
    }
    const points = []
    if (selection?.type === 'train') {
      const t = net.trains[selection.id]
      c.save()
      transform(c)
      const path = pathOf(t.route.p)
      setStroke(c, path, '#191b21', (lineWidth + 6) / s)
      setStroke(c, path, '#fffce3', (lineWidth + 3) / s)
      setStroke(c, path, colors[t.line], lineWidth / s)
      c.restore()
    }
    const r = clamp(s * 29, 1.6, 7)
    const added = stationKeys(net.network)
    for (const p of subset.places) {
      const [x, y] = project(p.x, p.y)
      if (!visible(x, y)) continue
      const first = p.lines.find((l) => enabled.has(l)),
        main = p.lines.length > 1
      const index = priority.indexOf(p.name),
        rank = index < 0 ? 100 - p.lines.length : index
      const plaque =
        added.has(p.x + ',' + p.y) &&
        (s >= 0.04 || !expressColors[first] || enabled.size === 1)
      points.push({ p, x, y, rank: plaque ? -1 : rank, plaque })
      if (!plaque && s < 0.018 && rank > 50) continue
      const size = r * (main ? 1.24 : 1)
      disc(c, x, y, size + 1, '#192541')
      disc(c, x, y, size, main ? '#192541' : colors[first])
      disc(c, x, y, size * (main ? 0.8 : 0.53), '#fffef2')
    }
    if (highlight) {
      const { route, color, built, pts } = highlight
      const width = Math.max(7, lineWidth * 1.2)
      c.save()
      if (!before) {
        c.fillStyle = 'rgba(255,253,243,.77)'
        c.fillRect(0, 0, w, h)
      }
      transform(c)
      c.lineCap = 'round'
      setStroke(c, route, '#122046', (width + 7) / s)
      setStroke(c, route, '#fffdf3', (width + 4) / s)
      if (!built) {
        c.lineCap = 'butt'
        c.setLineDash([12 / s, 8 / s])
      }
      setStroke(c, route, color, width / s)
      for (const q of pts ||
        subset.places.filter((q) => q.lines.includes(emphasis.slice(2)))) {
        disc(c, q.x, q.y, (width * 0.6 + 1.5) / s, '#101f48')
        disc(c, q.x, q.y, (width * 0.6) / s, '#fffdf3')
      }
      c.restore()
    }
    points.sort((a, b) => a.rank - b.rank)
    c = names
    c.clearRect(0, 0, w, h)
    const taken = []
    const labels = []
    let max = Math.floor((w * h) / (s < 0.04 ? 32500 : 35500))
    max = Math.max(4, max)
    c.font = '750 14px "Source Sans 3 Variable", sans-serif'
    c.textAlign = 'center'
    if (options.names) {
      for (const { p, x, y, plaque } of points) {
        if (!plaque) continue
        const width = Math.min(c.measureText(p.name).width + 20, w - 20, 246)
        const box = signPosition(x, y, width, taken, w, h)
        if (!box) continue
        drawSign(c, box, p.name, false)
        labels.push({ ...box, p })
      }
    }
    for (const target of targets) {
      if (!target.building || (emphasis && emphasis !== target.id)) continue
      const code = target.id.slice(2)
      const text =
        (api.fr ? 'Travaux' : 'Works') +
        ' · ' +
        (works[code]?.lines?.map(label).join('/') ||
          net.network?.designs?.[code]?.name ||
          code) + (net.network?.progress?.[code] ? ' · ' + net.network.progress[code].progress + '%' : '')
      const width = Math.ceil(c.measureText(text).width) + 30
      const path = target.points
      for (let j = 1; j < path.length; j++) {
        const [x, y] = path[j - 1],
          [u, v] = path[j]
        const box = signPosition((x + u) / 2, (y + v) / 2, width, taken, w, h)
        if (!box) continue
        drawSign(c, box, text, true)
        target.sign = box
        break
      }
    }
    if (options.names)
      for (const { p, x, y, rank, plaque } of points) {
        if (plaque) continue
        if ((rank > 50 && s < 0.07 && enabled.size > 1) || taken.length >= max)
          continue
        if (x < 12 || x > w - 12 || y < 46 || y > h - 24) continue
        if (
          s > 0.09 &&
          Math.abs(x - project(-4060, 179)[0]) < 85 &&
          Math.abs(y - project(-4060, 179)[1] + 60) < 95
        )
          continue
        const name =
            s < 0.014 && p.name === 'Châtelet - Les Halles'
              ? 'Paris'
              : p.name.replace(' - ', '–'),
          ww = c.measureText(name).width + 18
        if (
          (y < 92 && x < 285 + ww / 2 && !api.preview) ||
          (x > w - 65 - ww / 2 && y > h - 315) ||
          x < ww / 2 + 6 ||
          x > w - ww / 2 - 6 ||
          taken.some(
            ([a, b, d]) =>
              Math.abs(a - x) < (ww + d) / 2 + 28 &&
              Math.abs(b - (y - 26)) < 43,
          )
        )
          continue
        taken.push([x, y - 26, ww])
        labels.push({ p, x, y: y - 26, ww })
        c.lineJoin = 'round'
        c.strokeStyle = '#fffdf0'
        c.lineWidth = 4.6
        c.strokeText(name, x, y - 21)
        c.fillStyle = '#101e40'
        c.fillText(name, x, y - 21)
      }
    // Printed line identifiers share the label collision map.
    if (options.badges && (s > 0.065 || year)) {
      const marked = new Set()
      for (const { p, x, y } of points) {
        const k = p.lines.find(
          (k) =>
            (s > 0.065 || expressColors[k]) && enabled.has(k) && !marked.has(k),
        )
        if (
          !k ||
          x < 30 ||
          x > w - 68 ||
          y < 45 ||
          y > h - 56 ||
          taken.some(
            ([a, b, d]) =>
              Math.abs(a - x) < d / 2 + 23 && Math.abs(b - (y + 19)) < 32,
          )
        )
          continue
        targets.push({
          id: 'l:' + k,
          title: routeLabel(k, net.network),
          badge: [x, y + 19],
        })
        marked.add(k)
        taken.push([x, y + 19, 23])
        const txt = k.replace(/^M/, '').replace(/(\d)B/, '$1b')
        const r = txt.length >= 3 ? 13 : 11
        disc(c, x, y + 19, r + 1.6, '#fffdf0')
        disc(c, x, y + 19, r, colors[k])
        c.font =
          '800 ' +
          (txt.length === 1 ? 16 : 12) +
          'px "Source Sans 3 Variable", sans-serif'
        c.fillStyle =
          metroInk(k) ??
          (['C', 'D', 'H', 'P'].includes(k) ? '#111c38' : 'white')
        c.fillText(txt, x, y + (txt.length === 1 ? 24 : 23))
      }
    }
    return { targets, points, labels }
  }
  function setCamera() {
    cam.a = Math.sin(cam.angle)
    cam.b = Math.cos(cam.angle)
    cam.c = Math.sin(cam.elev)
    cam.d = Math.cos(cam.elev)
    paintBase()
    if (api.paint) {
      track.clearRect(0, 0, w, h)
      track.save()
      api.paint({ ctx: track, project, transform, w, h, scale: cam.s })
      track.restore()
      return
    }
    // Both networks use the same projection and city. Only replay features are interactive.
    if (before) paintTrack({ ...before, options: { ...options, plan: false } })
    hits = paintTrack({
      net,
      subset,
      rails,
      track,
      names,
      selection,
      emphasis,
      options,
    })
    api.view({
      tilt: cam.elev < 1.5,
      bearing: cam.angle,
      scale: cam.s,
      region: cam.s < 0.012,
    })
  }
  function update(now, time, active) {
    if (flying) {
      const f = Math.min(1, (now - flying.t) / flying.duration),
        u = f * f * (3 - 2 * f)
      for (const [k, v] of Object.entries(flying.to)) {
        const start = flying.from[k]
        cam[k] = k === 's' ? start * (v / start) ** u : start + (v - start) * u
      }
      if (f === 1) flying = null
      dirty = true
    }
    if (dirty) {
      setCamera()
      dirty = false
    }
    if (api.paint) return
    if (before) paintTrains(before.live, before.subset.active(time), time)
    markers = paintTrains(
      live,
      active,
      time,
      selection,
      before ? null : emphasis,
    )
  }
  function paintTrains(c, active, time, selection, emphasis) {
    const s = cam.s
    c.clearRect(0, 0, w, h)
    const markers = []
    const size = clamp(s * 20, 1.5, 6)
    if (!options.trains) return markers
    const key = emphasis?.slice(2)
    const focus = emphasis?.startsWith('p:')
      ? works[key]?.lines || ['M' + key]
      : [key]
    for (const t of active) {
      if (emphasis && !focus.includes(t.line)) continue
      const v = position(t, time),
        [x, y] = project(v.x, v.y)
      if (!visible(x, y, 50)) continue
      const chosen = selection?.id === t.id && selection.type === 'train'
      const stop = selection?.type === 'station' && t.st.includes(selection.id)
      if (crowd === 'hot') {
        if (v.load / t.capacity < 0.85) continue
        disc(c, x, y, s < 0.05 ? 9 : 17, 'rgba(229,28,72,.26)')
      }
      markers.push({ x, y, t, load: v.load })
      if (crowd) {
        const fill = v.load / t.capacity
        const r = s < 0.05 ? 2.6 : fill >= 0.85 ? 6.7 : 4.6
        disc(c, x, y, r + 1.3, '#10234a')
        disc(
          c,
          x,
          y,
          r,
          fill >= 0.85 ? '#ee3755' : fill >= 0.6 ? '#ffcf21' : '#64d7c1',
        )
        if (fill >= 0.85) disc(c, x, y, 2, '#fffef5')
        continue
      }
      if (chosen || stop)
        disc(c, x, y, chosen ? 16 : 8, 'rgba(252,254,209,.65)')
      if (s < 0.048) {
        if (!chosen && s < 0.016 && mode(t.line) === 0) continue
        disc(c, x, y, 1.9, '#453324')
        disc(c, x, y, 1.2, '#fffce8')
        continue
      }
      const m = mode(t.line),
        count = s > 0.26 ? (m === 0 ? 3 : 5) : s > 0.105 ? (m === 0 ? 2 : 3) : 1
      const length = clamp(s * 43, 5.5, 19),
        width = size * 1.32
      for (let j = 0; j < count; j++) {
        const d = v.dist + ((j - (count - 1) / 2) * (length + 1.4)) / s
        const [u, k] = project(...point(t.route, d)),
          [a, b] = project(...point(t.route, d + 5))
        if (Math.abs(a - u) + Math.abs(b - k) < 0.05 && j !== 0) continue
        c.save()
        c.translate(u, k - 2)
        c.rotate(Math.atan2(b - k, a - u))
        c.fillStyle = '#112342'
        c.beginPath()
        c.roundRect(
          -length * 0.5 - 0.7,
          -width * 0.5 - 1,
          length + 1.4,
          width + 2.4,
          2,
        )
        c.fill()
        c.fillStyle = chosen ? '#ffdf54' : '#fffef6'
        c.beginPath()
        c.roundRect(-length * 0.5, -width * 0.5 - 1, length, width, 1.5)
        c.fill()
        if (length > 6) {
          c.fillStyle = '#24424f'
          c.fillRect(-length * 0.36, -width * 0.26, length * 0.72, width * 0.22)
          c.fillStyle = colors[t.line]
          c.fillRect(-length * 0.42, width * 0.19, length * 0.84, 1)
        }
        c.restore()
      }
    }
    if (selection) {
      const p = selection.type === 'station' ? net.places[selection.id] : null
      const m = p
        ? project(p.x, p.y)
        : markers.find((a) => a.t.id === selection.id)
      if (m) {
        c.strokeStyle = '#25241b'
        c.lineWidth = 2.5
        c.beginPath()
        c.arc(p ? m[0] : m.x, p ? m[1] : m.y, 17, 0, Math.PI * 2)
        c.stroke()
      }
    }
    return markers
  }
  function fly(to) {
    if (reduced()) {
      Object.assign(cam, to)
      dirty = true
      flying = null
      return
    }
    flying = { from: { ...cam }, to, t: performance.now(), duration: 540 }
  }
  function zoom(q, x = w / 2, y = h / 2) {
    flying = null
    const target = clamp(cam.s * q, 0.001, 2.4)
    const [dx, dy] = delta(x - w / 2, y - h / 2)
    cam.x += dx * (1 - cam.s / target)
    cam.y += dy * (1 - cam.s / target)
    cam.s = target
    dirty = true
  }
  function locate(x, y) {
    if (before && x < (split * w) / 100) return null
    if (api.locate) return api.locate(x, y)
    const { targets, points, labels } = hits
    let near = null,
      r = 15
    for (const t of targets)
      if (
        (t.sign &&
          Math.abs(t.sign.x - x) <= t.sign.ww / 2 &&
          Math.abs(t.sign.y - y) <= 12) ||
        (t.badge && Math.hypot(t.badge[0] - x, t.badge[1] - y) < 14)
      )
        return { type: 'route', id: t.id, title: t.title }
    for (const hit of labels)
      if (Math.abs(x - hit.x) < hit.ww / 2 && Math.abs(y - hit.y) < 12)
        return { type: 'station', id: hit.p.id, title: hit.p.name }
    for (const a of points) {
      const d = Math.hypot(x - a.x, y - a.y)
      if (d < r) {
        near = { type: 'station', id: a.p.id, title: a.p.name }
        r = d
      }
    }
    for (const a of markers) {
      const d = Math.hypot(x - a.x, y - a.y)
      if (d < r - 1) {
        near = {
          type: 'train',
          id: a.t.id,
          title:
            routeLabel(a.t.line, net.network) +
            ' → ' +
            a.t.dest +
            ' · ' +
            Math.round((100 * a.load) / a.t.capacity) +
            '%',
        }
        r = d
      }
    }
    if (!near)
      for (const t of targets) {
        if (!t.points) continue
        for (let i = 1; i < t.points.length; i++) {
          const [a, b] = t.points[i - 1],
            dx = t.points[i][0] - a,
            dy = t.points[i][1] - b
          const u = clamp(
            ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1),
            0,
            1,
          )
          if (Math.hypot(x - a - u * dx, y - b - u * dy) < 7)
            return { type: 'route', id: t.id, title: t.title }
        }
      }
    return near
  }
  const ctrl = new AbortController()
  const on = (name, fn) =>
    root.addEventListener(name, fn, { signal: ctrl.signal, passive: false })
  const fingers = new Map()
  let drag = 0,
    turn = false
  function pinch() {
    const [a, b] = fingers.values()
    return Math.hypot(a[0] - b[0], a[1] - b[1])
  }
  on('contextmenu', (e) => e.preventDefault())
  on('pointerdown', (e) => {
    root.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, [
      e.clientX - root.getBoundingClientRect().left,
      e.clientY - root.getBoundingClientRect().top,
    ])
    turn = e.button === 2 || e.shiftKey
    drag = fingers.size > 1 ? 50 : 0
    root.style.cursor = 'grabbing'
    api.tooltip(null)
  })
  on('pointermove', (e) => {
    const x = e.clientX - root.getBoundingClientRect().left,
      y = e.clientY - root.getBoundingClientRect().top,
      last = fingers.get(e.pointerId)
    if (!last) {
      if (e.pointerType === 'touch') return
      const hit = locate(x, y)
      api.hover?.(hit?.type === 'route' ? hit.id : null)
      root.style.cursor = hit ? 'pointer' : 'grab'
      api.tooltip(hit ? { ...hit, x: e.clientX, y: e.clientY } : null)
      return
    }
    const dx = x - last[0],
      dy = y - last[1]
    drag += Math.hypot(dx, dy)
    flying = null
    const prev = fingers.size === 2 ? pinch() : 0
    fingers.set(e.pointerId, [x, y])
    if (prev) {
      const [a, b] = fingers.values()
      zoom(pinch() / prev, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    } else if (turn) {
      cam.angle -= dx * 0.006
      cam.elev = clamp(cam.elev + dy * 0.005, 0.37, Math.PI / 2)
    } else {
      const [u, v] = delta(dx, dy)
      cam.x -= u
      cam.y -= v
    }
    dirty = true
  })
  on('pointerleave', () => {
    api.hover?.(null)
    api.tooltip(null)
  })
  on('pointercancel', (e) => fingers.delete(e.pointerId))
  on('pointerup', (e) => {
    fingers.delete(e.pointerId)
    root.style.cursor = 'grab'
    if (drag < 5 && !turn && !fingers.size)
      api.select(
        locate(
          e.clientX - root.getBoundingClientRect().left,
          e.clientY - root.getBoundingClientRect().top,
        ),
      )
  })
  on('wheel', (e) => {
    e.preventDefault()
    zoom(
      Math.exp(clamp(-e.deltaY * 0.003, -0.6, 0.6)),
      e.clientX - root.getBoundingClientRect().left,
      e.clientY - root.getBoundingClientRect().top,
    )
  })
  on('dblclick', (e) =>
    zoom(
      1.8,
      e.clientX - root.getBoundingClientRect().left,
      e.clientY - root.getBoundingClientRect().top,
    ),
  )
  const obs = new ResizeObserver(resize)
  obs.observe(root)
  resize()
  document.fonts.ready.then(() => {
    dirty = true
  })
  return {
    update,
    zoom,
    invalidate() {
      dirty = true
    },
    highlight(id) {
      if (id === emphasis) return
      emphasis = id
      dirty = true
    },
    layers(values) {
      options = values
      dirty = true
    },
    crowd(value) {
      crowd = value
      rail.style.opacity = value ? 0.5 : 1
      if (before) original[0].style.opacity = rail.style.opacity
      dirty = true
    },
    fly,
    home: () => fly(home()),
    region: () => fly(fit(net.places)),
    rotate: (q) => fly({ angle: cam.angle + q }),
    north: () => fly({ angle: 0 }),
    tilt: () => fly({ elev: cam.elev < 1.5 ? Math.PI / 2 : 0.895 }),
    focus(p) {
      fly({
        x: p.x - (w > 780 ? 150 / Math.max(cam.s, 0.31) : 0),
        y: p.y + (w > 780 ? 0 : 360),
        s: Math.max(0.31, cam.s),
      })
    },
    line: (places, inset = 0) => fly(fit(places, inset)),
    replace(next) {
      net = next
      selection = null
      rails = paths(next)
      dirty = true
    },
    compare(initial) {
      if (initial) {
        const [track, live, names] = original.map(sizeCanvas)
        original[0].style.opacity = rail.style.opacity
        before = {
          track,
          live,
          names,
          net: initial,
          rails: paths(initial),
          subset: selectNetwork(initial, subset.enabled),
        }
      } else {
        before = null
        for (const el of original) el.width = el.height = 0
      }
      root.classList.toggle('comparing', !!initial)
      dirty = true
    },
    split(value) {
      split = value
      root.style.setProperty('--split', value + '%')
    },
    set(v) {
      subset = v
      if (before) before.subset = selectNetwork(before.net, v.enabled)
      dirty = true
    },
    choose(v) {
      selection = v
      dirty = true
    },
    changed() {
      return dirty || !!flying
    },
    dispose() {
      disposed = true
      obs.disconnect()
      ctrl.abort()
      city?.dispose()
    },
  }
}
