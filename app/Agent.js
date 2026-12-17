import { Bot, Plus, Waypoints } from 'lucide-react'
import { useLocale } from './locale'

import { mark, modelLabel, swarmModels } from '../lib/agentMarks.mjs'
export function AgentLogo({ name, model, swarm }) {
  if (swarm) return <Waypoints className="mark9" size={17} aria-hidden />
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
      <AgentLogo name="Claude" />
      <AgentLogo name="Codex" />
      <Plus className="mark9" strokeWidth={2.5} />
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
export function reasoningSetting(level, fr) {
  if (!level) return '—'
  const raw =
    (fr ? effortFr[level] : level === 'xhigh' ? 'extra high' : level) || level
  return raw[0].toUpperCase() + raw.slice(1).replaceAll('_', ' ')
}

export default function Agent({ profile, example = false }) {
  const { fr } = useLocale()
  const { agent, model, reasoning, swarm } = example
    ? { agent: 'Codex', model: profile?.model }
    : profile || {}
  const parts = [
    agent,
    (swarm || model !== agent) && modelLabel({ agent, model, swarm }, fr),
    !swarm &&
      reasoning &&
      (fr ? 'Raisonnement · ' : 'Reasoning · ') +
        reasoningSetting(reasoning, fr),
    ...swarmModels(swarm, fr).map(({ model, count }) => count + ' × ' + model),
    example && (fr ? 'horaires fixes' : 'fixed timetable'),
  ].filter(Boolean)
  return (
    <span className="agent9">
      <AgentLogo name={agent} model={swarm ? undefined : model} />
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
