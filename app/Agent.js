import { Bot } from 'lucide-react'
import { useLocale } from './locale'

// Only local artwork. A self-reported label is never an image URL.
function mark(label) {
  if (/^(codex|openai|chatgpt|gpt)\b/i.test(label)) return 'openai'
  if (/^(claude|anthropic)\b/i.test(label)) return 'claude'
  if (/^(gemini|google gemini)\b/i.test(label)) return 'gemini'
  if (/^cursor\b/i.test(label)) return 'cursor'
  if (/^pi\b/i.test(label)) return 'pi'
}
export function AgentLogo({ name, model }) {
  const icon = mark(name) || mark(model)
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
      {['Codex', 'Claude', 'Gemini', 'Cursor'].map((name) => (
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
  const { agent, model, reasoning } = example
    ? { agent: 'Codex' }
    : profile || {}
  const parts = [
    agent,
    model !== agent && model,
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
    example && (fr ? 'horaires fixes' : 'fixed timetable'),
  ].filter(Boolean)
  return (
    <span className="agent9">
      <AgentLogo name={agent} model={model} />
      <span>
        {parts.join(' · ') || (fr ? 'Agent non précisé' : 'Agent unreported')}
      </span>
    </span>
  )
}
