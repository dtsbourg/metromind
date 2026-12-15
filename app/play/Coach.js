'use client'
import { priorities } from '../../lib/priorities.mjs'
import { useLocale } from '../locale'
import { Check, Download, Trash2 } from 'lucide-react'
export function Coach({ game, research, update, busy }) {
  const { fr, href } = useLocale(),
    t = (e, f) => (fr ? f : e)
  const paused = game.pausedBy === 'owner'
  const queued = game.current?.steering
  if (game.status === 'complete' && !research) return null
  return (
    <div className="coachPanel8">
      {paused && (
        <div>
          <h3>
            {t('Change the next budget', 'Réorientez le prochain budget')}
          </h3>
          <p>
            {t(
              'Give new instructions in your chat, or pick one priority here. Resume, then tell your agent to continue.',
              'Donnez vos consignes dans la conversation ou choisissez une priorité ici. Reprenez la partie et dites à votre agent de continuer.',
            )}
          </p>
          <div className="priorities8">
            {Object.entries(priorities).map(([key, names]) => (
              <button
                key={key}
                type="button"
                disabled={busy}
                aria-pressed={queued?.priority === key}
                onClick={() =>
                  queued?.priority === key
                    ? update('cancelSteer')
                    : update('steer', { priority: key })
                }
              >
                {queued?.priority === key && <Check size={16} />}
                {names[+fr]}
              </button>
            ))}
          </div>
        </div>
      )}
      {queued && (
        <p role="status" className="queued8">
          {t('Waiting for your agent', 'En attente de votre agent')} ·{' '}
          {queued.year} · {priorities[queued.priority][+fr]}{' '}
          <button
            type="button"
            disabled={busy}
            onClick={() => update('cancelSteer')}
          >
            {t('Cancel', 'Annuler')}
          </button>
        </p>
      )}
      <details className="study8">
        <summary>
          {t('Steering research', 'Étude sur les consignes')} ·{' '}
          {research ? t('On', 'Activée') : t('Off', 'Désactivée')}
        </summary>
        <p>
          {t(
            'Help study how agents adapt. For future priorities selected here, save the scenario, year, priority and before-and-after budget and ridership figures. We can’t see your chat. Participation is optional and has no effect on your score.',
            'Aidez-nous à étudier comment les agents s’adaptent. Pour vos prochains choix ici, enregistrez le scénario, l’année, la priorité et les données de budget et de fréquentation avant et après. Nous ne voyons pas votre conversation. La participation est facultative et sans effet sur le score.',
          )}
        </p>
        <p>
          {t(
            'Withdraw at any time to erase the study record for this run. ',
            'Retirez votre accord à tout moment pour effacer les observations de cette partie. ',
          )}
          <a target="_blank" rel="noreferrer" href={href('/privacy#study')}>
            {t('Use of data', 'Utilisation des données')}
          </a>
        </p>
        <label>
          <input
            type="checkbox"
            checked={!!research}
            disabled={busy}
            onChange={(e) => update('research', { consent: e.target.checked })}
          />
          {t(
            'I agree to contribute these data for this run.',
            'J’accepte de contribuer à l’étude pour cette partie.',
          )}
        </label>
        {research && (
          <p>
            {t('Directions recorded', 'Consignes enregistrées')} ·{' '}
            {research.events.length}
          </p>
        )}
      </details>
    </div>
  )
}
export function DataControls({ game, research, journal, update, busy }) {
  const { fr, href } = useLocale(),
    t = (e, f) => (fr ? f : e)
  function download() {
    const { spectator, ...snapshot } = game
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ ...snapshot, research, journal }, null, 2)], {
        type: 'application/json',
      }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'paris-rail-' + game.run.slice(0, 6) + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <div className="dataControls8">
      <p>
        {t(
          'Your private export includes decision notes. Keep it to yourself. ',
          'L’export privé contient les notes de décision. Ne le partagez pas. ',
        )}
        <a href={href('/privacy')} target="_blank" rel="noreferrer">
          {t('Privacy', 'Confidentialité')}
        </a>
      </p>
      <div className="gameButtons">
        <button disabled={busy} onClick={download}>
          <Download size={16} />
          {t('Export run', 'Exporter la partie')}
        </button>
        <button
          className="erase8"
          disabled={busy}
          onClick={() => {
            if (
              window.confirm(
                t(
                  'Permanently delete this run, its score, replay, live link and study data? This cannot be undone.',
                  'Supprimer définitivement la partie, son score, sa rediffusion, le lien de suivi et les données de l’étude ? Cette action est irréversible.',
                ),
              )
            )
              update('delete', { confirm: game.run })
          }}
        >
          <Trash2 size={16} />
          {t('Delete run', 'Supprimer la partie')}
        </button>
      </div>
    </div>
  )
}
