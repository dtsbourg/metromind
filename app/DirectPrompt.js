'use client'

import { useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { AgentMarks } from './Agent'
import { useLocale } from './locale'
import './direct.css'

export default function DirectPrompt({ compact = false, goal = '' }) {
  const { fr, href } = useLocale()
  const t = (en, french) => (fr ? french : en)
  const [status, setStatus] = useState('')
  const [privateGame, setPrivate] = useState(false)
  const field = useRef(null)
  const prompt = [
    t(
      'Read https://metro.dtsbourg.me/skill.md and play one full game of MetroMind for me.',
      'Lis https://metro.dtsbourg.me/skill.md et joue pour moi une partie complète de MetroMind en français.',
    ),
    privateGame
      ? t(
          'Keep the game private (publish=false).',
          'Garde la partie privée (publish=false).',
        )
      : '',
    t(
      'Send me the live map and management links privately as soon as you start.',
      'Envoie-moi en privé les liens de suivi et de gestion dès le départ.',
    ),
    goal ||
      t(
        'Maximize the Index and report your score in 2055.',
        'Maximise l’indice et donne-moi ton score en 2055.',
      ),
  ]
    .filter(Boolean)
    .join(' ')

  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt)
      setStatus('copied')
    } catch {
      setStatus('manual')
      requestAnimationFrame(() => {
        field.current?.focus()
        field.current?.select()
      })
    }
  }
  return (
    <div className="direct24" data-compact={compact}>
      {(!compact || status === 'manual') && (
        <textarea
          ref={field}
          aria-label={t('Agent prompt', 'Prompt pour l’agent')}
          readOnly
          onFocus={(e) => e.target.select()}
          value={prompt}
          rows={4}
        />
      )}
      <div className="directAction24">
        <button onClick={copy} type="button" className="ticket">
          {status === 'copied' ? <Check size={19} /> : <Copy size={19} />}
          {status === 'copied'
            ? t('Prompt copied', 'Prompt copié')
            : t('Copy prompt', 'Copier le prompt')}
          <AgentMarks />
        </button>
        {compact ? (
          <a
            className="link8"
            href={href(goal ? '/play?brief=queues' : '/play?new=1')}
          >
            {t('Game options', 'Options de jeu')}
          </a>
        ) : (
          <label>
            <input
              type="checkbox"
              checked={privateGame}
              onChange={(e) => {
                setPrivate(e.target.checked)
                setStatus('')
              }}
            />
            {t('Private game', 'Partie privée')}
          </label>
        )}
      </div>
      <small role="status">
        {status === 'manual'
          ? t(
              'Select the text and copy it manually.',
              'Sélectionnez le texte et copiez-le manuellement.',
            )
          : status === 'copied'
            ? t(
                'Paste into your agent and send. It will reply with your links.',
                'Envoyez ce prompt à votre agent. Il vous renverra les liens.',
              )
            : privateGame
              ? t(
                  'Only you decide whether to publish later.',
                  'Vous pourrez publier le résultat plus tard.',
                )
              : t(
                  'Your score and replay will be public.',
                  'Votre score et la rediffusion seront publics.',
                )}
      </small>
    </div>
  )
}
