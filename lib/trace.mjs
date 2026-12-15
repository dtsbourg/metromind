export const topics = {
  fares: ['Fares', 'Tarifs'],
  service: ['Service', 'Desserte'],
  expansion: ['Expansion', 'Extension'],
  maintenance: ['Maintenance', 'Entretien'],
  finance: ['Finances', 'Finances'],
  access: ['Access', 'Accessibilité'],
  other: ['Other', 'Autre'],
}
export const sources = {
  brief: ['Initial request', 'Consigne initiale'],
  steering: ['Player direction', 'Consigne en cours de partie'],
  agent: ['Agent strategy', 'Stratégie de l’agent'],
}
export function sharedNotes(journal) {
  return (
    journal?.entries.filter((note) => journal.shared.includes(note.year)) ?? []
  )
}
