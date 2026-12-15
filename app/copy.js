import { translations } from './translations'

export function translate(value) {
  if (typeof value !== 'string') return value
  if (Object.hasOwn(translations, value)) return translations[value]
  if (value.includes('Qwen')) return value.replace(/^Map Qwen/, 'Afficher Qwen')
  if (value === 'Pass and advance') return 'Passer et avancer'
  if (value === 'Pass and score') return 'Passer et calculer le score'
  const words = value.trim()
  if (words !== value && Object.hasOwn(translations, words))
    return value.replace(words, translations[words])
  if (!/[0-9€]/.test(value))
    return value
      .replace(/^Staff /, 'Personnel à ')
      .replace(/^Lease · /, 'Location · ')
      .replace(/^Reserve · /, 'Réserve · ')
      .replace(/^Map Qwen/, 'Afficher Qwen')
  return value
    .replace('Strategy year ', 'Année du scénario ')
    .replace('2026 timetable', 'horaires de 2026')
    .replace('Tue, 15 Dec', 'Mar. 15 déc.')
    .replace('Wed, 16 Dec', 'Mer. 16 déc.')
    .replace(/^Map /, 'Carte ')
    .replace(/(\d),(?=\d{3}(?:\D|$))/g, '$1 ')
    .replace(/(\d)\.(?=\d+(?:bn|m)?(?:$|[^A-Za-z0-9]))/g, '$1,')
    .replace(
      /€([\d ,]+)(bn|m)?/g,
      (_, n, u) => n + (u === 'bn' ? ' Md' : u === 'm' ? ' M' : '') + ' €',
    )
    .replace(/^(\d+,\d+)m$/, '$1 M')
    .replace(/(\d)y$/, '$1 ans')
    .replace(' planned changes', ' correspondances prévues')
    .replace(' planned boardings · ', ' montées prévues · ')
    .replace(/ runs$/, ' circulations')
    .replace(' · Operating margin', ' · Marge d’exploitation')
    .replace('Opens ', 'Ouverture ')
    .replace('Commit ', 'Valider ')
    .replace(' and advance', ' et avancer')
    .replace(' and score', ' et calculer le score')
    .replace('Spend ', 'Dépenser ')
    .replace('Year ', 'Année ')
    .replace('Case ', 'Scénario ')
    .replace('Simulating ', 'Simulation de ')
    .replace('Loading ', 'Chargement de ')
    .replace('Staff ', 'Personnel à ')
    .replace('Lease · ', 'Location · ')
    .replace('Reserve · ', 'Réserve · ')
    .replace('Map Qwen', 'Afficher Qwen')
}
export function copy(fr) {
  return {
    fr,
    href: (url) =>
      fr && url.startsWith('/') ? '/fr' + url.replace(/^\/(?=$|#)/, '') : url,
    number: (n) => Math.round(n).toLocaleString(fr ? 'fr-FR' : 'en-US'),
    tr: fr ? translate : (v) => v,
  }
}
