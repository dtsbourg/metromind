import { useState } from 'react'
import { Play, ArrowUpRight } from 'lucide-react'
import { storyText } from '../../lib/gallery.mjs'
import { modelLabel } from '../../lib/agentMarks.mjs'
import { opening } from '../../lib/profiles.mjs'
import { profileFormat } from '../ResultTools'
import { useLocale } from '../locale'
import AnnualStats from '../AnnualStats'

export default function Finish({ game, watchUrl }) {
  const { fr, href, number } = useLocale()
  const t = (a, b) => (fr ? b : a)
  const { num, labels, value, money } = profileFormat(fr)
  const { history, card, summary, ticketStory: story } = game
  const [i, select] = useState(history.length - 1)
  const last = history.at(-1).ledger
  const replay = game.published
    ? href(
        '/map?entry=' +
          game.run +
          (story
            ? '&year=' + story.year + '&story=' + encodeURIComponent(story.key)
            : ''),
      )
    : watchUrl
  const loans = last.debt - opening[4]
  const lines = (last.delivered || []).filter((id) => /^C\d+$/.test(id)).length
  const axes = ['adjustedTrips', 'fare', 'wait', 'refused', 'reach']
  const parts = card && axes.map((key) => card.contributions[key])
  const size = parts && Math.max(1, ...parts.map(Math.abs))
  const sign = (v) => (v > 0 ? '+' : v < 0 ? '−' : '')
  const title =
    modelLabel(game, fr) || game.agent || game.published || 'MetroMind'
  return (
    <>
      <section className="finish23">
        <div>
          <strong>{title}</strong>
          <span>
            {summary.units
              ? t('Final Index', 'Indice final')
              : t('Adjusted trips/day', 'Trajets ajustés/j')}
          </span>
          <b>{summary.units ? num(summary.score) : number(summary.score)}</b>
        </div>
        {story && (
          <p>
            {story.year} · {story.kind === 'line' ? story.name + ' · ' : ''}
            {storyText(story, fr).title}
          </p>
        )}
        {replay ? (
          <a href={replay}>
            <Play size={18} fill="currentColor" />
            {t('Replay on the map', 'Revoir sur la carte')}
            <ArrowUpRight size={18} />
          </a>
        ) : (
          <a
            href="#annual23"
            onClick={() => {
              document.getElementById('annual23').open = true
            }}
          >
            {t('Explore year by year', 'Revoir année par année')} ↓
          </a>
        )}
      </section>
      <div className="impact23">
        <div>
          {t('Custom lines open', 'Lignes créées en service')}
          <b>{lines}</b>
        </div>
        <div>
          {t('Ticket in 2055', 'Ticket en 2055')}
          <b>{value[1](last.ticket)}</b>
        </div>
        <div>
          {t('Debt vs start', 'Dette vs départ')}
          <b data-tone={loans > 0 ? 'bad' : loans < 0 ? 'good' : ''}>
            {sign(loans) + money(Math.abs(loans))}
          </b>
        </div>
      </div>
      {card && (
        <details className="parts23">
          <summary>
            {t('How the Index adds up', 'Détail de l’indice')} · 100{' '}
            {sign(card.index - 100)} {num(Math.abs(card.index - 100))}
          </summary>
          {axes.map((k, j) => (
            <div key={k}>
              <span>{labels[j]}</span>
              <b>{value[j](card.metrics[k])}</b>
              <i>
                <em
                  style={{
                    width: (50 * Math.abs(parts[j])) / size + '%',
                    [parts[j] < 0 ? 'right' : 'left']: '50%',
                    background: parts[j] < 0 ? '#b93819' : '#007368',
                  }}
                />
              </i>
              <strong data-tone={parts[j] < 0 ? 'bad' : 'good'}>
                {sign(parts[j]) + num(Math.abs(parts[j]))}
              </strong>
            </div>
          ))}
          <a href={href('/methodology#scoring')}>
            {t('Scoring rules', 'Calcul du score')} →
          </a>
        </details>
      )}
      <details id="annual23" className="parts23">
        <summary>{t('Year by year', 'Bilan annuel')} · 2026 – 2055</summary>
        <label>
          2026
          <input
            type="range"
            aria-label={t('Year', 'Année')}
            min="2026"
            max="2055"
            value={history[i].year}
            onChange={(e) => select(+e.target.value - 2026)}
          />
          2055
        </label>
        <AnnualStats history={history} i={i} />
      </details>
    </>
  )
}
