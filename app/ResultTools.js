import { scenarios } from '../lib/caseNames.mjs'
import { duration } from '../lib/duration.mjs'
import Chooser from './Chooser'
import { columns, value, compactEuros } from '../lib/insights.mjs'
const colors = ['#007368', '#9c3779', '#255bc5', '#b94a12', '#624798']
const example = '23d1726f3a3fd2002fd06867'
const label = (r) => r.alias
const money = (v, fr) =>
  new Intl.NumberFormat(fr ? 'fr-FR' : 'en-GB', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 2,
  }).format(v)
const names = [
  ['Completed trips / day', 'Trajets terminés / jour'],
  ['Denied boardings / day', 'Refus d’embarquement / jour'],
  ['Ticket price', 'Prix du ticket'],
  ['Debt', 'Dette'],
  ['Cash balance', 'Trésorerie'],
  ['Capital spend', 'Investissements'],
  ['Passenger wait hours / day', 'Heures d’attente / jour'],
  ['Abandoned trips / day', 'Trajets abandonnés / jour'],
]
function format(v, k, fr, short = false) {
  const decimal = (x, d) =>
    x.toLocaleString(fr ? 'fr-FR' : 'en-US', { maximumFractionDigits: d })
  if (k < 2 || k >= 6)
    return short && Math.abs(v) >= 1e6
      ? decimal(v / 1e6, 2) + (fr ? ' M' : 'M')
      : short && Math.abs(v) >= 1000
        ? decimal(v / 1000, 1) + ' k'
        : decimal(v, 0)
  if (k === 2) return money(v, fr)
  return compactEuros(v, fr)
}
function Pick({ label, values, value, onChange }) {
  return (
    <Chooser
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {Object.entries(values).map(([k, v]) => (
        <option key={k} value={k}>
          {v}
        </option>
      ))}
    </Chooser>
  )
}
const selectLabels = (obj, fr) =>
  Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, v[+fr]]))

function show(r, k, fr, short = false) {
  const v = value(r, k)
  if (v == null) return '—'
  if (k.endsWith('Ms')) return duration(v)
  return format(v, columns[k][2] ?? 0, fr, short)
}
function unique(r) {
  return (
    label(r) + (r.baseline == null ? ' #' + r.id.slice(0, 6).toUpperCase() : '')
  )
}
export {
  colors,
  example,
  label,
  unique,
  names,
  scenarios,
  format,
  show,
  Pick,
  selectLabels,
}

export function profileFormat(fr) {
  const t = (en, f) => (fr ? f : en)
  const num = (n, d = 2) =>
    n.toLocaleString(fr ? 'fr-FR' : 'en-US', {
      maximumFractionDigits: d,
      minimumFractionDigits: d,
    })
  const money = (n) => format(n, 3, fr)
  const wait = (n) =>
    Math.floor(Math.round(n * 60) / 60) +
    'm' +
    String(Math.round(n * 60) % 60).padStart(2, '0')
  const value = [
    (v) => num(v / 1e6) + (fr ? ' M' : 'M'),
    (v) => format(v, 2, fr),
    wait,
    (v) => num(v) + '%',
    (v) => num(v, 1),
  ]
  const labels = [
    t('Adj. trips/day', 'Trajets aj./j'),
    'Ticket',
    t('Wait', 'Attente'),
    t('Refused', 'Refus'),
    t('Reach', 'Accès'),
  ]
  return { num, money, wait, value, labels }
}
