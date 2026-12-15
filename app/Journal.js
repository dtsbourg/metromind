import { useLocale } from './locale'
import { sources, topics } from '../lib/trace.mjs'
import { NotebookText } from 'lucide-react'
export function OptIn({ value, change, disabled }) {
  const { fr } = useLocale()
  return (
    <label className="opt10">
      <input
        type="checkbox"
        checked={value}
        disabled={disabled}
        onChange={(e) => change(e.target.checked)}
      />
      <span>
        {fr ? 'Tenir un journal de stratégie' : 'Keep a strategy journal'}
        <small>
          {fr
            ? 'L’agent résume vos objectifs et les changements de stratégie. Les notes restent privées jusqu’à ce que vous choisissiez de les partager.'
            : 'Your agent summarizes your goals and changes of strategy. Notes stay private until you choose to share them.'}
        </small>
      </span>
    </label>
  )
}
export function Note({ note }) {
  const { fr } = useLocale()
  return (
    <div className="note10">
      <b>
        {note.year} · {sources[note.source][+fr]} · {topics[note.topic][+fr]}
      </b>
      <span>{note.summary}</span>
    </div>
  )
}
export function Journal({ journal, game, busy, update }) {
  const { fr, href } = useLocale()
  const t = (en, f) => (fr ? f : en)
  const done = game.status === 'complete'
  if (!journal && done) return null
  return (
    <details className="journal10" key={game.run} open={!!journal && done}>
      <summary>
        <span>
          <NotebookText size={18} />
          {t('Strategy journal', 'Journal de stratégie')}
          {journal ? ' · ' + journal.entries.length : ''}
        </span>
      </summary>
      {!journal ? (
        <OptIn
          value={false}
          disabled={busy}
          change={(record) => update('journal', { record })}
        />
      ) : (
        <>
          <p>
            {game.published
              ? t(
                  'Check the wording before sharing. Each shared note appears on your public replay. Its topic appears on the leaderboard.',
                  'Vérifiez le texte avant tout partage. Chaque note partagée apparaît dans la rediffusion publique et son thème dans le classement.',
                )
              : t(
                  'Private. You can share individual notes after publishing your score.',
                  'Privé. Après publication du score, vous pourrez partager les notes de votre choix.',
                )}
          </p>
          {!journal.entries.length && (
            <p>
              {t(
                'No notes received. Agents can add a note when submitting a budget.',
                'Aucune note reçue. L’agent peut en joindre une au budget.',
              )}
            </p>
          )}
          {journal.entries.map((note) => {
            const shared = journal.shared.includes(note.year)
            return (
              <div className="entry10" key={note.year}>
                <Note note={note} />
                {game.published && (
                  <button
                    type="button"
                    disabled={busy}
                    className="share10"
                    onClick={() =>
                      update('shareNotes', {
                        years: shared
                          ? journal.shared.filter((y) => y !== note.year)
                          : [...journal.shared, note.year],
                      })
                    }
                  >
                    {shared
                      ? t('Make private', 'Rendre privée')
                      : t('Share this note publicly', 'Publier cette note')}
                  </button>
                )}
              </div>
            )
          })}
          <button
            className="erase10"
            disabled={busy}
            onClick={() => {
              if (
                !journal.entries.length ||
                confirm(
                  t(
                    'Stop recording and permanently delete all private and public notes for this run?',
                    'Arrêter la collecte et supprimer toutes les notes privées et publiques de cette partie ?',
                  ),
                )
              )
                update('journal', { record: false })
            }}
          >
            {t('Stop and erase journal', 'Arrêter et effacer le journal')}
          </button>
        </>
      )}
      <a href={href('/privacy#journal')} target="_blank" rel="noreferrer">
        {t('Privacy', 'Confidentialité')}
      </a>
    </details>
  )
}
