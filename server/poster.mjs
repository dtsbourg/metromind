import { createCanvas, GlobalFonts, loadImage, Path2D } from '@napi-rs/canvas'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { metroColors, metroInk } from '../lib/metro.mjs'
import { colors } from '../lib/engine.mjs'
import { storyText } from '../lib/gallery.mjs'
const navy = '#101f48',
  gold = '#ffcd32',
  paper = '#fffdf3',
  mint = '#80ded0'
const width = 744,
  height = 630
const font = (size, w = 800) => size + 'px Metro' + w
let base
async function assets() {
  for (const w of [600, 800, 900]) {
    const key = 'Metro' + w
    if (
      !GlobalFonts.has(key) &&
      !GlobalFonts.registerFromPath(
        'node_modules/@fontsource/source-sans-3/files/source-sans-3-latin-' +
          w +
          '-normal.woff2',
        key,
      )
    )
      throw Error('Missing typeface')
  }
  const { stations, paths } = JSON.parse(
    gunzipSync(readFileSync('public/rail.bin')),
  )
  // The source contains a path per timetable pattern. Combine shared segments
  // in one stroke per line so service frequency never affects opacity.
  const tracks = new Map()
  for (const [k, p] of paths) {
    if (!metroColors[k] && !/^[ABCDE]$/.test(k)) continue
    if (!tracks.has(k)) tracks.set(k, new Path2D())
    const path = tracks.get(k)
    path.moveTo(p[0], p[1])
    for (let j = 2; j < p.length; j += 2) path.lineTo(p[j], p[j + 1])
  }
  return {
    stations,
    tracks,
    ground: await loadImage(readFileSync('public/ground12.webp')),
  }
}
function dot(c, x, y, r, color, rim, border = 0) {
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fillStyle = color
  c.fill()
  if (border) {
    c.lineWidth = border
    c.strokeStyle = rim
    c.stroke()
  }
}
function print(c, text, x, y, size, color, max, w = 800) {
  c.fillStyle = color
  c.font = font(size, w)
  c.fillText(text, x, y, max)
}
function map(c, s, { stations, tracks, ground }, small) {
  const focus = s.points || []
  const extent = s.line
    ? stations
        .filter((st) => st[3].includes(s.line))
        .map(([, x, y]) => ({ x, y }))
    : focus
  const xs = extent.map((p) => p.x),
    ys = extent.map((p) => p.y)
  const left = Math.min(...xs),
    right = Math.max(...xs),
    top = Math.min(...ys),
    bottom = Math.max(...ys)
  const scale = extent.length
    ? Math.min(
        0.27,
        526 / Math.max(1, right - left),
        (small ? 410 : 462) / Math.max(1, bottom - top),
      )
    : 0.093
  const dx = width / 2 - (extent.length ? (right + left) / 2 : -650) * scale
  const dy =
    height / 2 +
    (small ? 30 : 0) -
    (extent.length ? (top + bottom) / 2 : 0) * scale
  const pos = ({ x, y }) => [dx + x * scale, dy + y * scale]
  c.save()
  c.beginPath()
  c.rect(0, 0, width, height)
  c.clip()
  c.fillStyle = '#f2efdf'
  c.fillRect(0, 0, width, height)
  c.save()
  c.translate(dx, dy)
  c.scale(scale, scale)
  c.imageSmoothingQuality = 'low'
  c.drawImage(ground, -24000, -20000, ground.width * 10, ground.height * 10)
  c.restore()
  c.fillStyle = '#fffdf344'
  c.fillRect(0, 0, width, height)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  const trace = (path, color, weight) => {
    c.lineWidth = weight / scale
    c.strokeStyle = color
    c.stroke(path)
  }
  c.save()
  c.translate(dx, dy)
  c.scale(scale, scale)
  c.globalAlpha = extent.length ? 0.32 : 0.85
  for (const [line, path] of tracks) {
    trace(path, paper, 7)
    trace(path, colors[line], 4)
  }
  c.globalAlpha = 1
  const compare = s.line || s.parallel
  if (tracks.has(compare)) {
    const path = tracks.get(compare)
    trace(path, paper, 13)
    trace(path, navy, 10)
    trace(path, metroColors[compare], 7)
  }
  if (focus.length) {
    const route = new Path2D()
    focus.forEach(({ x, y }, i) =>
      i ? route.lineTo(x, y) : route.moveTo(x, y),
    )
    trace(route, paper, 22)
    trace(route, navy, 16)
    trace(route, s.color, 12)
  }
  c.restore()
  const busy = [[0, 595, 311, 630]]
  if (small) busy.push([0, 0, 480, 94])
  const fits = ([l, t, r, b]) =>
    l > 5 &&
    r < width - 5 &&
    t > 5 &&
    b < height - 5 &&
    !busy.some(([x, y, u, v]) => r > x && l < u && b > y && t < v)
  const captions = []
  const coords = focus.map(pos)
  coords.forEach(([x, y], i) => {
    const end = !i || i === coords.length - 1
    dot(c, x, y, end ? 12 : 8, paper, navy, 4)
    if (end) dot(c, x, y, 6, s.color)
    busy.push([x - 14, y - 14, x + 14, y + 14])
  })
  function caption(x, y, label, primary = false) {
    const size = primary ? 26 : 18
    c.font = font(size, 800)
    const h = size + 9,
      w = Math.min(primary ? 310 : 215, c.measureText(label).width)
    for (const [l, t] of [
      [x - w / 2, y - h - 15],
      [x - w / 2, y + 15],
      [x + 19, y - h / 2],
      [x - w - 19, y - h / 2],
      [x + 13, y - h - 10],
      [x - w - 13, y + 10],
    ]) {
      const rect = [Math.max(8, Math.min(l, width - w - 10)), t, 0, t + h]
      rect[2] = rect[0] + w + 4
      if (!fits(rect)) continue
      busy.push(rect)
      captions.push([label, rect[0], t + size + 1, size, w, primary])
      return
    }
  }
  if (coords.length) {
    for (const i of [
      0,
      coords.length - 1,
      ...coords.slice(1, -1).map((_, j) => j + 1),
    ])
      caption(...coords[i], focus[i].name, true)
  }
  if (compare) {
    const along = stations
      .filter((a) => a[3].includes(compare))
      .map(([, x, y]) => pos({ x, y }))
    for (const [x, y] of along) {
      if (fits([x - 5, y - 5, x + 5, y + 5])) dot(c, x, y, 4, paper, navy, 1.8)
    }
    for (const [x, y] of along.sort(
      ([x, y], [u, v]) => Math.abs(y - 300) - Math.abs(v - 300),
    )) {
      if (!fits([x - 25, y - 25, x + 25, y + 25])) continue
      dot(c, x, y, 21, metroColors[compare], paper, 3)
      c.textAlign = 'center'
      print(
        c,
        compare.slice(1).replace('B', 'bis'),
        x,
        y + 8,
        24,
        metroInk(compare),
        35,
        900,
      )
      c.textAlign = 'left'
      busy.push([x - 25, y - 25, x + 25, y + 25])
      break
    }
  }
  for (const id of [
    62, 233, 170, 176, 189, 164, 22, 13, 77, 133, 15, 47, 102, 108, 288, 103,
    145, 36, 261, 305,
  ]) {
    const [name, x, y] = stations[id]
    if (focus.some((a) => a.id === id)) continue
    const [u, v] = pos({ x, y })
    if (u < 20 || u > width - 20 || v < 20 || v > height - 20) continue
    if (fits([u - 6, v - 6, u + 6, v + 6])) {
      dot(c, u, v, 5, paper, navy, 2)
      caption(u, v, name)
    }
  }
  for (const [text, x, y, size, w, primary] of captions) {
    c.strokeStyle = paper
    c.lineWidth = primary ? 7 : 5
    c.font = font(size)
    c.strokeText(text, x, y, w)
    print(c, text, x, y, size, primary ? navy : '#495574', w)
  }
  c.fillStyle = paper
  c.fillRect(0, 600, 288, 30)
  print(c, 'OpenFreeMap · © OpenStreetMap · ODbL', 12, 621, 15, navy, 266, 600)
  c.restore()
}
function panel(c, s, fr, agent) {
  const { head, stats, name } = storyText(s, fr)
  c.fillStyle = navy
  c.fillRect(0, 0, 456, height)
  dot(c, 58, 56, 28, gold, mint, 4)
  print(c, 'M', 43, 68, 36, navy, 31, 900)
  print(c, 'MetroMind', 100, 68, 37, paper, 212, 900)
  print(c, String(s.year), 343, 68, 34, mint, 82)
  c.fillStyle = mint
  c.fillRect(32, 110, 391, 3)
  print(c, name.toUpperCase(), 34, 161, 27, mint, 383, 800)
  if (s.points) {
    c.strokeStyle = s.color
    c.lineWidth = 8
    c.beginPath()
    c.moveTo(46, 211)
    c.lineTo(46, 272)
    c.stroke()
    for (const y of [211, 272]) dot(c, 46, y, 10, paper)
  }
  const x = s.points ? 72 : 32
  head.forEach((line, i) =>
    print(c, line, x, 227 + i * 61, 46, paper, 424 - x, 900),
  )
  stats.forEach(([value, label], i) => {
    print(c, value, 32, 372 + 103 * i, 57, gold, 388, 900)
    print(c, label, 34, 401 + 103 * i, 24, paper, 385, 600)
  })
  c.fillStyle = '#24375e'
  c.fillRect(0, 548, 456, 82)
  print(c, agent || 'MetroMind', 32, 581, 22, paper, 380)
  print(
    c,
    fr ? 'Simulation · Paris, Île-de-France' : 'Simulation · Paris, France',
    32,
    609,
    20,
    mint,
    384,
    600,
  )
}
export async function poster(s, fr, agent, small = false) {
  const data = await (base ??= assets().catch((e) => {
    base = null
    throw e
  }))
  const canvas = createCanvas(small ? width : 1200, height)
  const c = canvas.getContext('2d')
  if (!small) {
    panel(c, s, fr, agent)
    c.translate(456, 0)
  }
  map(c, s, data, small)
  return small ? canvas.encode('jpeg', 88) : canvas.encode('png')
}
