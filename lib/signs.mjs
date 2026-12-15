import { phases } from '../sim/gpe.mjs'
// Signs share the screen-space collision grid with stop names and route badges.
export function stationKeys(network) {
  const added = new Set()
  for (const key of network?.open || []) {
    for (const p of network.designs?.[key]?.points || [])
      if (p.id == null) added.add(p.x + ',' + p.y)
  }
  if (network?.gpe)
    for (const phase of phases) {
      if (phase.year <= network.gpe)
        for (const p of phase.points)
          if (p.id == null) added.add(p.x + ',' + p.y)
    }
  return added
}

export function signPosition(x, y, width, taken, w, h) {
  for (const offset of [-28, 29]) {
    const cy = Math.round(y + offset)
    const cx = Math.round(x)
    const half = width / 2
    if (
      cx - half < 6 ||
      cx + half > w - 6 ||
      cy < 18 ||
      cy > h - 30 ||
      (cy < 86 && (cx - half < 275 || cx + half > w - 240)) ||
      (cy > h - 308 && cx + half > w - 63) ||
      taken.some(
        ([a, b, d]) =>
          Math.abs(cx - a) < (width + d) / 2 + 8 && Math.abs(cy - b) < 32,
      )
    )
      continue
    taken.push([cx, cy, width])
    return { x: cx, y: cy, ww: width }
  }
}

export function drawSign(c, box, text, works) {
  const { x, y, ww } = box
  c.save()
  c.translate(x, y)
  const ink = works ? '#241e16' : '#fffef6'
  const bg = works ? '#ffd22e' : '#123779'
  const left = -ww / 2
  c.beginPath()
  c.roundRect(left, -12, ww, 24, works ? 2 : 4)
  c.fillStyle = bg
  c.fill()
  c.lineWidth = 2
  c.strokeStyle = works ? ink : '#102349'
  c.stroke()
  if (!works) {
    c.strokeStyle = ink
    c.lineWidth = 1
    c.beginPath()
    c.roundRect(left + 1.5, -10.5, ww - 3, 21, 3)
    c.stroke()
  } else {
    c.fillStyle = ink
    for (const dx of [5, 11]) {
      c.beginPath()
      c.moveTo(left + dx, 7)
      c.lineTo(left + dx + 5, -7)
      c.lineTo(left + dx + 8, -7)
      c.lineTo(left + dx + 3, 7)
      c.fill()
    }
  }
  c.fillStyle = ink
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(text, works ? 8 : 0, 0, ww - (works ? 30 : 17))
  c.restore()
}
