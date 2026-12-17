import { useEffect, useState } from 'react'
import DecisionLog from './DecisionLog'
import MobilityReport from '../MobilityReport'
import { caseName } from '../../lib/caseNames.mjs'
import { AgentLogo } from '../Agent'
import { Play, Trophy, ArrowUpRight } from 'lucide-react'
import { storyText } from '../../lib/gallery.mjs'
import { modelLabel } from '../../lib/agentMarks.mjs'
import {
  ProfileTimeline,
  timelineScales,
  useProfileCopy,
} from '../ProfileTimeline'
import { useLocale } from '../locale'
import AnnualStats, { annual } from '../AnnualStats'

// The global board may rank a v0.24 replay under the original run ID.
export function usePlacement(game) {
  const { fr } = useLocale()
  const [placement, set] = useState(null)
  const id =
    game?.published && game.result_path?.startsWith('/leaderboard')
      ? game.run
      : null
  useEffect(() => {
    set(null)
    if (!id) return
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch(
          '/api/standings?case=global&view=players',
          { signal: controller.signal, cache: 'no-store' },
        )
        if (!response.ok) return
        const rows = await response.json()
        const row = rows.find((r) => r.id === id)
        if (row?.position && !controller.signal.aborted)
          set({ ...row, total: rows.length })
      } catch {
        // A private result or unavailable board must never block the replay.
      }
    }
    load()
    return () => controller.abort()
  }, [id])
  if (!placement || placement.id !== id) return null
  const { position, total } = placement
  return {
    ...placement,
    label: fr
      ? position + (position === 1 ? 'er' : 'e') + ' sur ' + total
      : '#' + position + ' of ' + total,
  }
}

export default function Finish({ game, watchUrl, headingRef, placement }) {
  const { fr, href, number } = useLocale()
  const t = (a, b) => (fr ? b : a)
  const copy = useProfileCopy()
  const { num, labels, value } = copy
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
  const years = history.map((entry) => {
    const { trips, ticket, wait, refused, debt } = annual(entry)
    return [trips, ticket, wait, refused, debt]
  })
  const axes = ['adjustedTrips', 'fare', 'wait', 'refused', 'reach']
  const parts = card && axes.map((key) => card.contributions[key])
  const size = parts && Math.max(1, ...parts.map(Math.abs))
  const sign = (v) => (v > 0 ? '+' : v < 0 ? '−' : '')
  const factors = [
    t('Adjusted trips', 'Trajets ajustés'),
    t('Affordability', 'Tarifs'),
    t('Wait time', 'Attente'),
    t('Denied boardings', 'Refus d’embarquement'),
    t('Station reach', 'Accès aux gares'),
  ]
  const drivers = parts
    ? [Math.max(...parts), Math.min(...parts)]
        .filter((v, j) => (j ? v <= -0.005 : v >= 0.005))
        .map((v) => ({ label: factors[parts.indexOf(v)], v }))
    : []
  const title =
    modelLabel(game, fr) || game.agent || game.published || 'MetroMind'
  return (
    <>
      <section className="finish23">
        {placement && (
          <a className="position24" href={href('/leaderboard#run-' + game.run)}>
            <Trophy size={21} />
            {placement.label} {t('overall', 'au classement général')}
            {placement.mapId && (
              <span>
                {t('v0.24 replay', 'Rejeu v0.24')} · {num(placement.index)}
              </span>
            )}
            <ArrowUpRight size={17} />
          </a>
        )}
        <div>
          <h1 ref={headingRef} tabIndex={-1}>
            <AgentLogo name={game.agent} model={game.model} swarm={game.swarm} />
            {title}
          </h1>
          <span>
            {summary.units
              ? placement?.mapId
                ? t('Original Index', 'Indice d’origine')
                : t('Final Index', 'Indice final')
              : t('Adjusted trips/day', 'Trajets ajustés/j')}
          </span>
          <b>{summary.units ? num(summary.score) : number(summary.score)}</b>
        </div>
        <small>
          {caseName(game.scenario, fr)} · 2026 – 2055
          {game.published && ' · ' + game.published}
        </small>
        {drivers.length ? (
          <p className="drivers24">
            {drivers.map(({ label, v }) => (
              <span key={label}>
                <small>
                  {v > 0
                    ? t('Biggest gain', 'Principal gain')
                    : t('Biggest loss', 'Principale perte')}
                </small>
                {label}{' '}
                <strong data-tone={v > 0 ? 'good' : 'bad'}>
                  {sign(v)}
                  {num(Math.abs(v))} {Math.abs(v) < 2 && fr ? 'pt' : 'pts'}
                </strong>
              </span>
            ))}
          </p>
        ) : (
          story && (
            <p>
              {story.year} · {story.kind === 'line' ? story.name + ' · ' : ''}
              {storyText(story, fr).title}
            </p>
          )
        )}
        <nav aria-label={t('Game result', 'Résultat de la partie')}>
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
          {game.published && (
            <>
              {!placement && game.result_path?.startsWith('/leaderboard') && (
                <a className="resultLink24" href={href(game.result_path)}>
                  <Trophy size={17} />
                  {t('See my rank', 'Mon classement')}
                </a>
              )}
              <a
                className="resultLink24"
                href={href('/gallery?entry=' + game.run)}
              >
                {t('Share highlights', 'Partager les temps forts')}
                <ArrowUpRight size={16} />
              </a>
            </>
          )}
        </nav>
      </section>
      <div className="profiles outcome24">
        <ProfileTimeline
          years={years}
          scales={timelineScales([years])}
          metrics={[0, 1, 2, 3, 4]}
          name={title}
          copy={copy}
          year={i}
          change={select}
        />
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
        <summary>
          {t('Annual report', 'Bilan annuel')} · {history[i].year}
        </summary>
        <AnnualStats history={history} i={i} />
        {last.modes && (
          <MobilityReport last={game.last} audit={summary.unattended} />
        )}
        <DecisionLog history={history} />
      </details>
    </>
  )
}
