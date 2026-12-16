// Public rollups only. Fixed badges never depend on the mix of other entries.
export const styles = {
  designer: [
    'Line designer',
    'Créateur de lignes',
    (r) => r.custom > 0,
    'At least one custom line started',
    'Au moins une ligne sur mesure lancée',
  ],
  builder: [
    'Builder',
    'Bâtisseur',
    (r) => r.starts >= 3,
    '3 or more project starts',
    'Au moins 3 projets lancés',
  ],
  fares: [
    'Fare cutter',
    'Tarifs en baisse',
    (r) => r.reductions >= 5,
    'Ticket price fell in 5 or more years',
    'Prix du ticket en baisse au moins 5 ans',
  ],
  service: [
    'Dispatcher',
    'Régulateur',
    (r) => r.service >= 5,
    'Frequencies changed in 5 or more years',
    'Fréquences modifiées au moins 5 ans',
  ],
  upkeep: [
    'Steady upkeep',
    'Entretien suivi',
    (r) => r.renewals === 30,
    'Upkeep funded at 100% or more every year',
    'Entretien financé à 100 % ou plus chaque année',
  ],
}
export const badges = (r) => Object.keys(styles).filter((k) => styles[k][2](r))
export const columns = {
  firstMs: ['First budget', '1ᵉʳ budget'],
  executionMs: ['After first', 'Après le 1ᵉʳ'],
  totalMs: ['Elapsed time', 'Durée totale'],
  previews: ['Previews', 'Simulations'],
  quotes: ['Line quotes', 'Devis de ligne'],
  score: ['Score / day', 'Score / jour'],
  ticket: ['Ticket · 2055', 'Ticket · 2055', 2],
  debt: ['Debt · 2055', 'Dette · 2055', 3],
  cash: ['Cash · 2055', 'Trésorerie · 2055', 4],
  starts: ['Projects', 'Projets'],
  mean: ['Mean trips / day', 'Trajets / j en moy.'],
  loss: ['Penalty / day', 'Pénalité / j'],
  final: ['Trips · 2055', 'Trajets · 2055', 0],
  denied: ['Refusals / day', 'Refus / jour'],
  queue: ['Wait hrs / day', 'Attente h / j'],
  investment: ['Capital spend', 'Investissements', 5],
  custom: ['Custom lines', 'Sur mesure'],
  reductions: ['Fare cut years', 'Ans de baisse'],
  service: ['Service edits (yr)', 'Fréq. (ans)'],
}
export const presets = {
  overview: ['Overview', 'Aperçu', ['ticket', 'debt', 'starts']],
  score: ['Score', 'Score', ['mean', 'loss', 'final']],
  finance: ['Finance', 'Finances', ['debt', 'cash', 'investment']],
  network: ['Riders', 'Voyageurs', ['mean', 'denied', 'queue']],
  policy: ['Strategy', 'Stratégie', ['custom', 'reductions', 'service']],
  activity: ['Activity', 'Activité', ['firstMs', 'previews', 'quotes']],
  timing: ['Timing', 'Durées', ['firstMs', 'executionMs', 'totalMs']],
}
export function value(r, k) {
  const i = columns[k][2]
  return i == null || k === 'investment' ? r[k] : r.points.at(-1)[i]
}
// A fare instruction at the cap/floor is not a change to the displayed price.
export function eventAt(r, i, kind) {
  const e = r.events[i]
  if (kind === 'works') return Boolean(e.start.length || e.open.length)
  if (kind === 'fares')
    return r.points[i][2] !== (i ? r.points[i - 1][2] : 2.55)
  if (kind === 'service') return !!e.frequency.length
  if (kind === 'notes') return r.notes.some(([y]) => y === i + 2026)
  return (
    !!i &&
    (e.upkeep !== r.events[i - 1].upkeep || e.fleet !== r.events[i - 1].fleet)
  )
}
// Compare only the current selection. Stable tie breaks independent of table order.
export function findings(rows) {
  if (!rows.length) return []
  const best = (fn) =>
    rows.reduce((a, b) =>
      fn(b) > fn(a) || (fn(b) === fn(a) && b.id < a.id) ? b : a,
    )
  const top = best((r) => r.score),
    final = best((r) => value(r, 'final')),
    loss = best((r) => r.loss)
  const out = []
  if (
    value(final, 'final') > value(top, 'final') &&
    Math.round(top.score) > Math.round(final.score)
  ) {
    out.push({
      kind: 'finish',
      r: final,
      other: top,
      delta: value(final, 'final') - value(top, 'final'),
      gap: Math.round(top.score) - Math.round(final.score),
    })
  }
  if (Math.round(loss.loss) > 0) {
    const cause = Object.keys(loss.costs).sort(
      (a, b) => loss.costs[b][0] - loss.costs[a][0],
    )[0]
    out.push({ kind: 'loss', r: loss, cause })
  }
  const growth = (r) => value(r, 'final') - r.points[0][0]
  const g = best(growth)
  if (growth(g) > 0) out.push({ kind: 'growth', r: g, delta: growth(g) })
  const peak = best((r) => Math.max(...r.points.map((p) => p[1])))
  const refusals = peak.points.map((p) => p[1])
  const count = Math.max(...refusals)
  out.push({
    kind: 'peak',
    r: peak,
    year: 2026 + refusals.indexOf(count),
    count,
  })
  return out
}

// Financial metrics are stored in millions of euros.
export function compactEuros(millions, fr) {
  const billions = Math.abs(millions) >= 1000
  const digits = billions ? 2 : 1
  const amount = (Math.abs(millions) / (billions ? 1000 : 1)).toLocaleString(
    fr ? 'fr-FR' : 'en-US',
    { minimumFractionDigits: digits, maximumFractionDigits: digits },
  )
  const sign = millions < 0 ? '−' : ''
  return (
    sign +
    (fr
      ? amount + (billions ? ' Md€' : ' M€')
      : '€' + amount + (billions ? 'B' : 'M'))
  )
}
