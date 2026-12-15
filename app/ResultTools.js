import { duration } from '../lib/duration.mjs'
import Chooser from './Chooser'
import { columns, value } from '../lib/insights.mjs'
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
const scenarios = {
  11: ['Base case', 'Référence'],
  29: ['Funding squeeze', 'Baisse des financements'],
  47: ['Construction shock', 'Hausse des coûts'],
}
function format(v, k, fr, short = false) {
  const decimal = (x, d) =>
    x.toLocaleString(fr ? 'fr-FR' : 'en-US', { maximumFractionDigits: d })
  if (k < 2 || k >= 6)
    return short && Math.abs(v) >= 1e6
      ? decimal(v / 1e6, 2) + ' M'
      : short && Math.abs(v) >= 1000
        ? decimal(v / 1000, 1) + ' k'
        : decimal(v, 0)
  if (k === 2) return money(v, fr)
  return Math.abs(v) >= 1000
    ? decimal(v / 1000, 2) + (fr ? ' Md €' : ' bn €')
    : decimal(v, 1) + ' M €'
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
