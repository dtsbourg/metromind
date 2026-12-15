export const galleryPath = (id, key) =>
  '/gallery?entry=' + id + (key ? '&story=' + key : '')
export const picture = (id, key, fr, small = false) =>
  '/posters/' +
  id +
  '/' +
  key +
  '/' +
  (fr ? 'fr' : 'en') +
  (small ? '.jpg' : '.png')
export const highlightUrl = (id, key, fr) =>
  'https://metro.dtsbourg.me' + (fr ? '/fr' : '') + galleryPath(id, key)
export function intent(url, text) {
  return (
    'https://twitter.com/intent/tweet?' + new URLSearchParams({ text, url })
  )
}
export function storyText(s, fr = false) {
  const t = (en, frText) => (fr ? frText : en)
  const locale = fr ? 'fr-FR' : 'en-US'
  const num = (n) => Math.round(n).toLocaleString(locale)
  const euro = (n) =>
    n.toLocaleString(locale, { style: 'currency', currency: 'EUR' })
  const money = (m) =>
    m < 1000
      ? fr
        ? num(m) + ' M€'
        : '€' + num(m) + 'M'
      : fr
        ? (m / 1000).toLocaleString(locale) + ' Md€'
        : '€' + (m / 1000).toLocaleString(locale) + 'B'
  const line = (k) => t('Line ', 'Ligne ') + k.slice(1).replace('B', ' bis')
  const when = s.year
  const completed = t('Completed trips', 'Trajets terminés')
  if (s.kind === 'line') {
    const a = s.points[0].name,
      b = s.points.at(-1).name
    const name = s.key + (s.name === s.key ? '' : ' · ' + s.name)
    const cost = money(s.cost),
      boardings = num(s.boardings)
    const via =
      s.points.length > 2
        ? ' via ' + s.points[Math.floor((s.points.length - 1) / 2)].name
        : ''
    const overlap = s.parallel
      ? t(
          line(s.parallel) + ' already serves both ends.',
          'La ligne ' +
            s.parallel.slice(1).replace('B', ' bis') +
            ' dessert déjà les deux terminus.',
        )
      : ''
    const title = a + ' ↔ ' + b
    const extra =
      s.detour >= 1.5
        ? t(
            'The route is ' + s.detour + '× the straight-line distance.',
            'Le tracé mesure ' +
              String(s.detour).replace('.', ',') +
              ' fois la distance à vol d’oiseau.',
          )
        : ''
    const text =
      [overlap, extra].filter(Boolean).join(' ') ||
      t(
        name + ' opened in ' + when + ' with ' + s.points.length + ' stops.',
        name + ' ouvre en ' + when + ' avec ' + s.points.length + ' stations.',
      )
    const draft =
      t(
        'Paris, ' +
          when +
          '. A new metro line from ' +
          a +
          ' to ' +
          b +
          via +
          '.',
        'Paris, ' +
          when +
          '. Nouvelle ligne de métro entre ' +
          a +
          ' et ' +
          b +
          via +
          '.',
      ) +
      '\n\n' +
      cost +
      t(' to build. ', ' de travaux. ') +
      boardings +
      t(' boardings on opening day.', ' montées le jour de l’ouverture.') +
      '\n\n' +
      (overlap || extra) +
      ' ' +
      t('Would you ride it?', 'Vous la prendriez ?') +
      '\n\nMetroMind'
    return {
      name,
      title,
      text,
      category: t('New line', 'Nouvelle ligne'),
      head: [a, b],
      draft,
      stats: [
        [cost, t('Construction', 'Travaux')],
        [boardings, t('Opening day boardings', 'Montées à l’ouverture')],
      ],
    }
  }
  if (s.kind === 'service') {
    const name = line(s.line),
      n = num(Math.abs(s.change)),
      up = s.change > 0
    const title = t(
      n + (up ? ' extra departures' : ' fewer departures'),
      n + (up ? ' départs en plus' : ' départs en moins'),
    )
    const text = t(
      'The largest single-line change on the existing Métro in this run, compared with the 2026 timetable.',
      'Le plus grand écart de cette partie sur une ligne de métro existante par rapport aux horaires de 2026.',
    )
    return {
      name,
      title,
      text,
      category: t('Service', 'Desserte'),
      head: [name, t('New timetable', 'Nouveaux horaires')],
      draft:
        name +
        ' · ' +
        when +
        '\n\n' +
        title +
        t(
          ' in a day compared with the 2026 timetable. Would you keep this change?',
          ' en une journée par rapport aux horaires de 2026. Vous garderiez ce changement ?',
        ) +
        '\n\nMetroMind',
      stats: [
        [(up ? '+' : '−') + n, t('Departures / day', 'Départs / jour')],
        ['2026', t('Reference timetable', 'Horaires de référence')],
      ],
    }
  }
  if (s.kind === 'fare') {
    const price = euro(s.ticket)
    const name = t('Single ticket', 'Ticket à l’unité')
    const title = t('A ride through Paris for ', 'Paris à ') + price
    const text = t(
      'The fare moved furthest from its starting price of ' +
        euro(s.base) +
        ' in ' +
        when +
        '.',
      'C’est en ' +
        when +
        ' que le tarif s’écarte le plus du prix initial de ' +
        euro(s.base) +
        '.',
    )
    return {
      name,
      title,
      text,
      category: t('Fares', 'Tarifs'),
      head: [t('Paris', 'Paris'), t('Single ticket', 'Ticket à l’unité')],
      draft:
        title +
        '.\n\n' +
        num(s.trips) +
        ' ' +
        completed.toLowerCase() +
        t(' on a simulated weekday in ', ' sur une journée simulée en ') +
        when +
        '.\n\nMetroMind',
      stats: [
        [price, name],
        [num(s.trips), completed],
      ],
    }
  }
  const denied = num(s.denied)
  const name = t('Crowding', 'Affluence')
  const title = denied + t(' denied boardings', ' refus d’embarquement')
  const text = t(
    'The highest daily count in this run. A rider can be turned away more than once.',
    'Le maximum journalier de cette partie. Une même personne peut rester à quai plusieurs fois.',
  )
  return {
    name,
    title,
    text,
    category: name,
    head: [t('Paris', 'Paris'), t('Left behind', 'À quai')],
    draft:
      title +
      t(
        ' in one simulated day on the Paris rail network. How would you fix it?',
        ' en une journée simulée sur le réseau francilien. Vous feriez quoi ?',
      ) +
      '\n\nMetroMind · ' +
      when,
    stats: [
      [denied, t('Denied boardings', 'Refus d’embarquement')],
      [num(s.trips), completed],
    ],
  }
}
// Put a different run in each slot before repeating a player’s network.
export function arrange(rows, filter, sort) {
  const list = rows.filter(
    ({ s }) =>
      filter === 'all' ||
      filter === s.kind ||
      (filter === 'overlap' && s.parallel),
  )
  if (sort === 'detour')
    return list
      .filter((r) => r.s.kind === 'line')
      .sort((a, b) => b.s.detour - a.s.detour)
  if (sort === 'cost')
    return list
      .filter((r) => r.s.kind === 'line')
      .sort((a, b) => b.s.cost - a.s.cost)
  if (sort === 'quiet')
    return list
      .filter((r) => r.s.kind === 'line')
      .sort((a, b) => a.s.boardings - b.s.boardings)
  if (sort === 'recent') return list
  const seen = new Set(),
    rest = [],
    top = []
  for (const r of list.sort((a, b) => b.s.interest - a.s.interest)) {
    if (seen.has(r.id)) rest.push(r)
    else {
      seen.add(r.id)
      top.push(r)
    }
  }
  return [...top, ...rest]
}
