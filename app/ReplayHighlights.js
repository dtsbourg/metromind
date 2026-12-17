import { ChevronLeft, ChevronRight, Share2 } from 'lucide-react'
import Construction from './Construction'
import { useLocale } from './locale'
import { galleryPath, storyText } from '../lib/gallery.mjs'
import { checkpoints } from '../lib/replay.mjs'
import Badge from './LineBadge'

function RouteStrip({ story }) {
  const { fr } = useLocale()
  const points = story.points
  const middle =
    points.length > 3
      ? points.length - 2 + (fr ? ' arrêts' : ' stops')
      : points[1].name
  return (
    <div className="routeStrip" style={{ '--route': story.color }}>
      {[
        points[0].name,
        ...(points.length > 2 ? [middle] : []),
        points.at(-1).name,
      ].map((text, j) => (
        <span key={j}>{text}</span>
      ))}
    </div>
  )
}

export default function ReplayHighlights({
  entry,
  stories,
  story,
  history,
  index,
  choose,
  jump,
}) {
  const { fr, href, number } = useLocale()
  const t = (en, frText) => (fr ? frText : en)
  const current = stories.indexOf(story)
  const move = (step) =>
    choose(stories[(current + step + stories.length) % stories.length])
  const line = story.kind === 'line'
  const custom = line && story.key.startsWith('C')
  const copy = storyText(story, fr)
  const frame = history[index]
  const riders = frame.day.lineTrips?.[story.key]
  const stages = checkpoints(history, story)
  return (
    <section
      className="replayHighlights"
      aria-label={t('Highlights', 'Temps forts')}
    >
      <div className="storyNav">
        {stories.length > 1 && (
          <button
            aria-label={t('Previous highlight', 'Temps fort précédent')}
            onClick={() => move(-1)}
          >
            <ChevronLeft size={18} />
          </button>
        )}
        <strong>
          {t('Highlights', 'Temps forts')} {current + 1} / {stories.length}
        </strong>
        {stories.length > 1 && (
          <button
            aria-label={t('Next highlight', 'Temps fort suivant')}
            onClick={() => move(1)}
          >
            <ChevronRight size={18} />
          </button>
        )}
        {entry && (
          <a href={href(galleryPath(entry, story.key))}>
            <Share2 size={15} />
            {t('Share', 'Partager')}
          </a>
        )}
      </div>
      <div aria-live="polite" aria-atomic="true" className="storyBody">
        {line ? (
          <>
            <div className="storyTitle">
              <Badge k={'M' + story.key} />
              <div>
                <small>
                  {custom
                    ? t('Agent-designed line', 'Ligne créée par l’agent')
                    : t('New preset line', 'Ouverture d’une ligne prédéfinie')}
                </small>
                <strong>{custom ? story.name : copy.title}</strong>
              </div>
            </div>
            <RouteStrip story={story} />
            <Construction history={history} line={story.key} index={index} jump={jump} />
            <div className="storyStats">
              <span>
                <strong>{copy.stats[0][0]}</strong>{' '}
                {t('to build', 'de travaux')}
              </span>
              {riders != null ? (
                <span>
                  <strong>{number(riders)}</strong>{' '}
                  {t('boardings / day', 'montées / jour')}
                </span>
              ) : (
                <span>
                  {frame.ledger.network?.building.includes(story.key)
                    ? t('Under construction', 'En travaux')
                    : t('Not open yet', 'Pas encore en service')}
                </span>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="storyTitle">
              {story.line && <Badge k={story.line} />}
              <div>
                <small>
                  {copy.name} · {story.year}
                </small>
                <strong>{copy.title}</strong>
              </div>
            </div>
            <p>{copy.text}</p>
          </>
        )}
      </div>
      <div className="storyYears">
        {stages.map(([i, key]) => (
          <button key={key} aria-pressed={index === i} onClick={() => jump(i)}>
            <span>
              {key === 'before'
                ? t('Before', 'Avant')
                : key === 'final'
                  ? t('Final year', 'Bilan')
                  : line
                    ? t('Opening', 'Ouverture')
                    : t('Highlight', 'Temps fort')}
            </span>
            <b>{history[i].year}</b>
          </button>
        ))}
      </div>
    </section>
  )
}
