import { storyText } from './gallery.mjs'

// The printable view contains game facts only. Never export an owner's stamp,
// pairing credentials, unpublished nickname, strategy journal or player memo.
export function ticketPrint(run, fr) {
  const num = (n) => Math.round(n).toLocaleString(fr ? 'fr-FR' : 'en-US')
  const s = run.ticketStory
  const text = s && storyText(s, fr)
  const fare = run.history.at(-1).ledger.ticket
  let event = text?.title
  if (s?.kind === 'line') event = text.name + '  ·  ' + text.title
  if (s?.kind === 'service') event = text.name + '  ·  ' + event
  return {
    score: run.summary.units
      ? run.summary.score.toFixed(2).replace('.', fr ? ',' : '.')
      : num(run.summary.score),
    fare: fare.toLocaleString(fr ? 'fr-FR' : 'en-US', {
      style: 'currency',
      currency: 'EUR',
    }),
    name: run.published || run.alias || 'MetroMind',
    agent:
      run.agent ||
      run.model ||
      (fr ? 'Agent non précisé' : 'Unspecified agent'),
    year: s?.year || 2055,
    event: event || (fr ? 'Réseau en service' : 'Network in service'),
    seed: run.scenario,
  }
}

export function printTicket(c, t, fr) {
  const ink = '#211e1c',
    purple = '#70447d',
    blue = '#3286bb'
  c.save()
  c.scale(2, 2)
  const rect = (x, y, w, h, color, r = 0) => {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
  const write = (
    text,
    x,
    y,
    size,
    weight = 750,
    color = ink,
    width = 750,
    mono = false,
  ) => {
    c.fillStyle = color
    c.font =
      weight +
      ' ' +
      size +
      'px ' +
      (mono ? 'monospace' : '"Source Sans 3 Variable", sans-serif')
    c.fillText(text, x, y, width)
  }
  rect(0, 0, 750, 330, '#fffdf3')
  // Reproducible flecks of uncoated paper.
  for (let i = 0; i < 2500; i++)
    rect((i * 197) % 751, (i * i * 19 + i * 57) % 331, 1.1, 1, '#72411e13')
  c.save()
  c.translate(42, 144)
  c.rotate(-Math.PI / 2)
  write('TICKET', 0, 0, 29, 950, ink, 112)
  c.restore()
  c.save()
  c.translate(56, 29)
  c.scale(3.8, 3.8)
  c.fillStyle = ink
  c.fill(new Path2D('M0 0h12v6h6v7h-6v5q0 5 6 5v7q-18 1-18-13Z'))
  rect(16, 17, 11, 2, ink)
  rect(20.5, 12.5, 2, 11, ink)
  rect(0, 14, 12, 0.35, '#faf7ec')
  c.restore()
  write('MetroMind', 183, 51, 34, 880)
  for (const [i, m] of ['M', 'RER', 'T'].entries()) {
    const x = 373 + i * 46
    c.strokeStyle = ink
    c.lineWidth = 2
    c.beginPath()
    c.arc(x, 40, 17, 0, Math.PI * 2)
    c.stroke()
    c.textAlign = 'center'
    write(m, x, m === 'RER' ? 45 : 47, m === 'RER' ? 15 : 22, 850)
    c.textAlign = 'left'
  }
  write(t.score, 180, 126, 77, 900, ink, 322)
  write(fr ? 'Score final' : 'Final score', 185, 154, 21, 640)
  c.save()
  c.translate(619, 90)
  c.rotate(-0.105)
  c.strokeStyle = purple
  c.lineWidth = 3
  c.strokeRect(-99, -46, 198, 92)
  c.textAlign = 'center'
  write('PARIS • ' + t.seed, 0, -16, 20, 700, purple, 174, true)
  write('2026–2055', 0, 12, 29, 800, purple, 176, true)
  write(fr ? 'VALIDÉ' : 'VALIDATED', 0, 35, 20, 700, purple, 165, true)
  c.restore()
  rect(0, 174, 750, 49, '#361f1a')
  rect(0, 177, 750, 2, '#69483a')
  write(t.agent, 25, 207, 26, 730, '#fffdf4', 273)
  write(t.name, 322, 207, 24, 650, '#fffdf4', 274)
  c.textAlign = 'right'
  write(t.fare, 725, 207, 27, 750, '#fffdf4', 116)
  c.textAlign = 'left'
  write(t.year, 24, 261, 25, 800, purple, 70, true)
  write(t.event, 105, 261, 25, 690, ink, 620)
  rect(24, 284, 37, 29, blue, 4)
  rect(61, 284, 76, 29, '#d4511f', 4)
  write('M', 31, 307, 24, 900, '#fffdf4')
  write('Paris', 69, 307, 24, 800, '#fffdf4')
  write('metro.dtsbourg.me', 159, 306, 21, 650)
  c.textAlign = 'right'
  write(
    'MM  ' + t.seed + '   20262055   SIMULATION',
    725,
    306,
    17,
    650,
    ink,
    310,
    true,
  )
  c.restore()
}
