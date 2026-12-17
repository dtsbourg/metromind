import { Bot } from 'lucide-react'
import { useLocale } from './locale'

import { mark, modelLabel } from '../lib/agentMarks.mjs'
export function AgentLogo({ name, model }) {
  const icon = mark(model) === 'ekip' ? 'ekip' : mark(name) || mark(model)
  return icon ? (
    <img
      className="mark9"
      src={'/agents/' + icon + '-mark.svg'}
      alt=""
      width="17"
      height="17"
    />
  ) : (
    <Bot className="mark9" size={17} aria-hidden="true" />
  )
}
export function AgentMarks() {
  return (
    <span className="marks9" aria-hidden="true">
      {['Codex', 'Claude', 'Gemini', 'Cursor', 'Mistral'].map((name) => (
        <AgentLogo key={name} name={name} />
      ))}
    </span>
  )
}
const effortFr = {
  none: 'aucun',
  off: 'désactivé',
  minimal: 'minimal',
  low: 'faible',
  medium: 'moyen',
  high: 'élevé',
  very_high: 'très élevé',
  xhigh: 'très élevé',
  max: 'maximal',
  adaptive: 'adaptatif',
  auto: 'auto',
  enabled: 'activé',
  disabled: 'désactivé',
}
export default function Agent({ profile, example = false }) {
  const { fr } = useLocale()
  const { agent, model, reasoning, swarm } = example
    ? { agent: 'Codex', model: profile?.model }
    : profile || {}
  const parts = [
    agent,
    model !== agent && modelLabel({ agent, model }, fr),
    reasoning &&
      (fr
        ? 'Raisonnement ' + effortFr[reasoning]
        : {
            none: 'no reasoning',
            off: 'reasoning off',
            disabled: 'reasoning disabled',
            enabled: 'reasoning enabled',
            xhigh: 'extra high reasoning',
            auto: 'automatic reasoning',
          }[reasoning] || reasoning.replace('_', ' ') + ' reasoning'),
    swarm &&
      (fr ? 'Essaim' : 'Swarm') +
        ' · ' +
        swarm.size +
        (swarm.size === 1 ? ' agent' : ' agents'),
    ...(swarm?.composition || []).map(
      ({ model, count, role }) =>
        count +
        ' × ' +
        modelLabel({ model }, fr) +
        (role ? ' (' + role + ')' : ''),
    ),
    example && (fr ? 'horaires fixes' : 'fixed timetable'),
  ].filter(Boolean)
  return (
    <span className="agent9">
      <AgentLogo name={agent} model={model} />
      <span className="agentParts">
        {parts.length
          ? parts.map((part, i) => <span key={i}>{part}</span>)
          : fr
            ? 'Agent non précisé'
            : 'Agent unreported'}
      </span>
    </span>
  )
}
