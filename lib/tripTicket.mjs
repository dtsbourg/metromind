import stations from '../sim/stations.json' with { type: 'json' }
import { playerCases } from '../sim/cases.mjs'
import { colors } from './planned.mjs'
import { metroInk } from './metro.mjs'

export function parseTrip(params) {
  const { from, to, entry, at, case: seed } = params
  if (
    ![from, to, entry, at, seed].every((x) => typeof x === 'string') ||
    !/^[a-f0-9]{24}$/.test(entry) ||
    !playerCases.includes(Number(seed)) ||
    !stations[from] ||
    !stations[to] ||
    from === to ||
    !/^\d{1,3}$/.test(from) ||
    !/^\d{1,3}$/.test(to) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(at)
  )
    return null
  return {
    from: Number(from),
    to: Number(to),
    time: at,
    seed: Number(seed),
    entry,
  }
}
export function ticketCopy({ fr, from, to, time, diff, run, chosen, base }) {
  const t = (a, b) => (fr ? b : a)
  const number = (n) =>
    new Intl.NumberFormat(fr ? 'fr-FR' : 'en-GB', {
      maximumFractionDigits: 1,
    }).format(n)
  const change = !diff
    ? t('Same travel time', 'Durée identique')
    : number((Math.abs(diff) * 220) / 3600) +
      ' ' +
      (diff < 0
        ? t('h saved / year', 'h gagnées / an')
        : t('h lost / year', 'h perdues / an'))
  const short = (s) =>
    Math.floor(s / 60) + '′' + String(s % 60).padStart(2, '0') + '″'
  const text = stations[from][0] + ' → ' + stations[to][0] + ' · ' + time
  const summary =
    text +
    '\n' +
    (run.agent || run.model || 'MetroMind') +
    ' · 2055 · ' +
    short(chosen.seconds) +
    ' vs ' +
    short(base.seconds) +
    ' (2026)\n' +
    change +
    ' · ' +
    t('220 one-way trips', '220 allers simples') +
    ' · MetroMind'

  return { change, summary, short }
}
export function drawTicket(
  c,
  params,
  font = '850 SIZEpx "Source Sans 3 Variable",sans-serif',
) {
  const { fr, time, from, to, run, chosen, base, diff } = params
  const { short, change } = ticketCopy(params)
  const t = (a, b) => (fr ? b : a)
  function rect(x, y, w, h, color) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const ink = '#111f45',
    paper = '#fffdf3'
  function print(txt, x, y, size, width, color = ink) {
    c.fillStyle = color
    c.font = font.replace('SIZE', size)
    c.fillText(txt, x, y, width)
  }
  rect(0, 0, 1200, 630, ink)
  rect(40, 40, 1120, 550, paper)
  print('t+', 70, 162, 119, 100, '#231f1d')
  print('MetroMind', 202, 113, 48, 340)
  print(
    (run.agent || run.model || 'MetroMind') + ' · ' + run.alias,
    204,
    157,
    30,
    665,
  )
  print('PARIS  /  ' + time, 870, 110, 32, 255)
  // The server's Latin font subset lacks the right arrow glyph.
  c.font = font.replace('SIZE', 60)
  const origin = stations[from][0]
  const destination = stations[to][0]
  const left = c.measureText(origin).width
  const right = c.measureText(destination).width
  const scale = Math.min(1, 966 / (left + right))
  const x = 76 + left * scale + 16
  print(origin, 76, 248, 60, left * scale)
  c.strokeStyle = ink
  c.lineWidth = 6
  c.beginPath()
  c.moveTo(x, 229)
  c.lineTo(x + 39, 229)
  c.moveTo(x + 23, 213)
  c.lineTo(x + 39, 229)
  c.lineTo(x + 23, 245)
  c.stroke()
  print(destination, x + 58, 248, 60, right * scale)
  print(
    '2026   ' +
      short(base.seconds) +
      '     /     2055   ' +
      short(chosen.seconds),
    76,
    330,
    44,
    740,
  )
  print(change, 76, 430, 78, 1040, diff > 0 ? '#ad2648' : '#00695c')
  chosen.legs
    .filter((l) => l.line)
    .slice(0, 5)
    .forEach(({ line }, i) => {
      const x = 844 + 60 * i
      c.beginPath()
      c.arc(x, 315, 26, 0, Math.PI * 2)
      c.fillStyle = colors[line] || ink
      c.fill()
      c.textAlign = 'center'
      print(
        line.replace(/^M/, ''),
        x,
        325,
        29,
        44,
        metroInk(line) || (['C', 'D', 'H', 'P'].includes(line) ? ink : paper),
      )
      c.textAlign = 'left'
    })
  rect(40, 462, 1120, 63, '#381e19')
  print(
    t(
      'Simulated timetable · 220 one-way trips',
      'Horaires simulés · 220 allers simples',
    ),
    75,
    505,
    30,
    720,
    paper,
  )
  print('metro.dtsbourg.me', 828, 505, 30, 300, paper)
  c.font = font.replace('SIZE', 25)
  c.fillStyle = ink
  c.fillText(
    'MM  ' + run.id.slice(0, 6).toUpperCase() + '    2026 — 2055    ' + time,
    74,
    568,
  )
}
