'use client'
import { dynamic } from '../sim/cases.mjs'
import { caseName } from '../lib/caseNames.mjs'
import MobilityReport from './MobilityReport'
import { Souvenir } from './Tickets'
import { Note } from './Journal'
import AgentActivity from './Activity'
import Agent from './Agent'
import Chooser from './Chooser'
import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  Radio,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  X,
} from 'lucide-react'
import { useLocale } from './locale'
import { annual } from './AnnualStats'
import { profileFormat } from './ResultTools'
import RunSummary from './RunSummary'
import ReplayHighlights from './ReplayHighlights'
import { replayStart, storyMetric } from '../lib/replay.mjs'
async function post(route, body, signal) {
  const res = await fetch('/api/' + route, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  if (!res.ok) throw Error(String(res.status))
  return res.json()
}
export default function Watch({ target, apply, visible, exit, spot }) {
  const { fr, tr, href, number } = useLocale()
  const [storyKey, spotlight] = useState(null)
  const [auto, replay] = useState(false)
  const [metric, plot] = useState('trips')
  const [run, set] = useState(null),
    [cursor, select] = useState(null),
    [error, fail] = useState(''),
    [mapState, change] = useState(''),
    [retry, again] = useState(0)
  const n = run?.history.length || 0,
    i = cursor ?? n - 1,
    frame = run?.history[i]
  const example = target.entry === '23d1726f3a3fd2002fd06867'
  const title = target.demo
    ? fr
      ? 'Ligne X2'
      : 'Line X2'
    : run?.alias ||
      (target.entry
        ? fr
          ? 'Partie publiée'
          : 'Published run'
        : fr
          ? 'Partie en direct'
          : 'Live run')
  const status = run?.status
  const final = status === 'complete'
  const stories = target.entry && final ? run.stories || [] : []
  const story = stories.find((s) => s.key === storyKey)
  const euro = (value) =>
    new Intl.NumberFormat(fr ? 'fr-FR' : 'en-GB', {
      style: 'currency',
      currency: 'EUR',
      notation: 'compact',
      maximumFractionDigits: 2,
    }).format(value * 1e6)
  useEffect(() => {
    let revision, paired, t, seenYears
    const c = new AbortController()
    async function sync() {
      if (c.signal.aborted) return
      if (!document.hidden)
        try {
          const data = target.demo
            ? await fetch('/network-demo.json', { signal: c.signal }).then(
                (r) => r.json(),
              )
            : await post(
                'game',
                { action: 'watch', ...target, revision, paired, seenYears },
                c.signal,
              )
          if (c.signal.aborted) return
          fail('')
          if (!data.unchanged) {
            if (!revision && (target.entry || target.demo)) {
              const params = new URLSearchParams(location.search)
              const start = replayStart(
                data.history,
                data.stories || [],
                params,
              )
              select(start.index)
              spotlight(start.story)
              const chart = start.metric
              if (
                [
                  'departures',
                  'trips',
                  'denied',
                  'cash',
                  'before',
                  'borrowing',
                  'debt',
                  'ticket',
                  'wait',
                  'refused',
                  'pass',
                ].includes(chart)
              )
                plot(chart)
            }
            revision = data.revision
            paired = data.paired
            if (data.activityOnly) set((prev) => ({ ...prev, ...data }))
            else {
              seenYears = data.history.length
              set(data)
            }
          }
          if (data.status === 'complete') return
        } catch (e) {
          if (c.signal.aborted) return
          if (e.message === '400') {
            fail(
              fr
                ? 'Lien non valide ou désactivé.'
                : 'This link is invalid or has been turned off.',
            )
            return
          }
          fail(fr ? 'Reconnexion…' : 'Reconnecting…')
        }
      t = setTimeout(sync, target.spectator ? 2500 : 4000)
    }
    sync()
    return () => {
      clearTimeout(t)
      c.abort()
    }
  }, [target, fr])
  useEffect(() => {
    if (!frame) return
    const c = new AbortController()
    change('pending')
    const t = setTimeout(async () => {
      try {
        const game = await post(
          'operate',
          {
            seed: run.scenario,
            horizon: 'annual',
            replay: true,
            ...(dynamic(run.scenario)
              ? { entry: target.entry, spectator: target.spectator }
              : {}),
            legacyExpress: !run.history[0].ledger.network?.gpeDemand,
            plans: run.history.slice(0, i + 1).map((h) => h.plan),
          },
          c.signal,
        )
        if (!c.signal.aborted) {
          if (game.metrics.completed !== frame.day.completed)
            throw Error('Replay mismatch')
          apply({
            ...game,
            scenario: run.scenario,
            model: title,
            story,
            caseName: caseName(run.scenario, fr),
          })
          change('')
        }
      } catch {
        if (!c.signal.aborted) change('failed')
      }
    }, 180)
    return () => {
      clearTimeout(t)
      c.abort()
    }
  }, [i, retry, storyKey])
  useEffect(() => {
    if (!(target.entry || target.demo) || !frame) return
    const url = new URL(location.href)
    if (i === n - 1 && !story) url.searchParams.delete('year')
    else url.searchParams.set('year', frame.year)
    if (story) url.searchParams.set('story', story.key)
    if (metric === (storyMetric[story?.kind] || 'trips'))
      url.searchParams.delete('metric')
    else url.searchParams.set('metric', metric)
    history.replaceState(history.state, '', url)
  }, [target, frame, metric, i, n, story])
  useEffect(() => {
    if (!auto) return
    if (!visible || i === n - 1 || mapState === 'failed') {
      replay(false)
      return
    }
    if (mapState) return
    const timer = setTimeout(() => {
      if (document.hidden) replay(false)
      else select(i + 1)
    }, 2100)
    return () => clearTimeout(timer)
  }, [auto, i, n, mapState, visible])
  if (!visible) return null
  function jump(index) {
    replay(false)
    select(index)
  }
  function chooseStory(next) {
    jump(run.history.findIndex((h) => h.year === next.year))
    spotlight(next.key)
    plot(storyMetric[next.kind])
    const url = new URL(location.href)
    url.searchParams.delete('focus')
    history.replaceState(history.state, '', url)
  }
  const { wait, value } = profileFormat(fr)
  const charts = {
    wait: [
      fr ? 'Attente moyenne' : 'Average wait',
      (h) => annual(h).wait,
      wait,
    ],
    refused: [
      fr ? 'Taux de refus' : 'Refusal rate',
      (h) => annual(h).refused,
      value[3],
    ],
    pass: [
      fr ? 'Navigo mensuel' : 'Monthly Navigo',
      (h) => h.ledger.pass,
      value[1],
    ],
    departures: [tr('Departures'), (h) => h.day.departures || 16853, number],
    trips: [tr('Completed trips'), (h) => h.day.completed, number],
    denied: [tr('Boarding denials'), (h) => h.day.denied, number],
    before: [
      fr ? 'Avant emprunt' : 'Before borrowing',
      (h) => h.ledger.cash - h.ledger.borrowing,
      euro,
    ],
    borrowing: [tr('New loans'), (h) => h.ledger.borrowing, euro],
    cash: [tr('Cash balance'), (h) => h.ledger.cash, euro],
    debt: [tr('Debt'), (h) => h.ledger.debt, euro],
    ticket: [tr('Single ticket'), (h) => h.ledger.ticket, (v) => euro(v / 1e6)],
  }
  const [, pick, format] = charts[metric]
  const values = run?.history.map(pick) || []
  const finance = ['cash', 'before', 'borrowing'].includes(metric)
  const lo = Math.min(...values, finance ? 0 : Infinity),
    hi = Math.max(...values, finance ? 0 : -Infinity)
  const covered = run?.history.filter(
    (h) => h.ledger.cash === 0 && h.ledger.borrowing > 0,
  ).length
  const ledger = frame?.ledger
  const zeroYears = run?.history.filter((h) => h.ledger.cash === 0).length
  const x = (j) => 6 + (j * 318) / Math.max(1, n - 1),
    y = (v) => (hi === lo ? 46 : 7 + (78 * (hi - v)) / (hi - lo))
  return (
    <section className="standings watch5" data-tour={!!story}>
      <div className="rankTop">
        <a href={href('/leaderboard')}>
          <ArrowLeft size={16} />
          {fr ? 'Classement des joueurs' : 'Player leaderboard'}
        </a>
        <button aria-label={tr('Hide standings')} onClick={exit}>
          <X size={18} />
        </button>
      </div>
      <h1>
        {target.spectator && !n
          ? fr
            ? 'Avant le départ'
            : 'Before departure'
          : title}
      </h1>
      {target.demo ? (
        <div className="by7">
          {fr ? 'Ligne fictive · Hors classement' : 'Fictional line · Unranked'}
        </div>
      ) : (
        target.entry && (
          <div className="by7">
            <Agent
              profile={frame ? { ...run, swarm: frame.swarm } : run}
              example={example}
            />
            <span className="runId9">
              {' '}
              #{target.entry.slice(0, 6).toUpperCase()}
            </span>
          </div>
        )
      )}
      {error && <p role="alert">{error}</p>}
      {run && (
        <>
          {run.replayedFrom && (
            <a
              className="replayed23"
              href={href('/map?entry=' + run.originalId)}
            >
              {run.omittedStarts > 0 && (fr ? 'Ajustée · ' : 'Adjusted · ')}
              {run.scenario === 811
                ? fr
                  ? 'Rejeu v0.24 · Voir l’original'
                  : 'v0.24 replay · View original'
                : fr
                  ? 'Rejeu Standard · Voir la partie Classique d’origine'
                  : 'Standard replay · View original Classic run'}{' '}
              ↗
            </a>
          )}
          <div className="signal5" aria-live="polite">
            {!final && n > 0 && <Radio size={17} />}
            {caseName(run.scenario, fr)} ·{' '}
            {final
              ? fr
                ? 'Partie terminée'
                : 'Finished'
              : status === 'paused'
                ? fr
                  ? 'En pause'
                  : 'Paused'
                : !run.paired
                  ? tr('Waiting for agent')
                  : !n
                    ? tr('Connected')
                    : fr
                      ? 'En direct'
                      : 'Live'}{' '}
            · {n} / 30 {fr ? 'ans' : 'years'}
          </div>
          {!story && <AgentActivity run={run} year={frame?.year} jump={jump} />}
          {!n ? (
            <p>
              {run.paired
                ? fr
                  ? 'Agent connecté. Son premier budget apparaîtra ici automatiquement.'
                  : 'Agent connected. The first budget will appear here automatically.'
                : fr
                  ? 'Envoyez la consigne à votre agent. Cette vue se mettra à jour dès sa connexion.'
                  : 'Send the prompt to your agent. This view will update as soon as it connects.'}
            </p>
          ) : (
            <>
              <div className="value5">
                {run.summary.units
                  ? run.summary.score.toFixed(2).replace('.', fr ? ',' : '.')
                  : number(run.summary.score)}
                <small>
                  {run.summary.units
                    ? final
                      ? fr
                        ? 'Indice final'
                        : 'Final Index'
                      : fr
                        ? 'Indice provisoire'
                        : 'Provisional Index'
                    : final
                      ? fr
                        ? 'Score final'
                        : 'Final score'
                      : fr
                        ? 'Score provisoire'
                        : 'Provisional score'}
                </small>
              </div>
              {final && target.entry && !run.replayedFrom && (
                <a
                  className="rideLink"
                  href={href(
                    '/commute?case=' + run.scenario + '&entry=' + target.entry,
                  )}
                >
                  {fr ? 'Tester mon trajet en 2055' : 'Try my commute in 2055'}{' '}
                  <ArrowUpRight size={16} />
                </a>
              )}
              {story && (
                <ReplayHighlights
                  entry={run.replayedFrom ? null : target.entry}
                  history={run.history}
                  index={i}
                  choose={chooseStory}
                  {...{ stories, story, jump }}
                />
              )}
              {!story && final && target.entry && !run.replayedFrom && (
                <a
                  className="ownerResult"
                  href={href('/gallery?entry=' + target.entry)}
                >
                  {fr ? 'Partager les temps forts' : 'Share highlights'}{' '}
                  <ArrowUpRight size={17} />
                </a>
              )}
              {final && run.ownerRun && (
                <a
                  className="ownerResult"
                  href={href('/play?run=' + run.ownerRun)}
                >
                  {run.alias
                    ? fr
                      ? 'Gérer mon résultat publié'
                      : 'Manage published result'
                    : fr
                      ? 'Résultat privé · Publier au classement'
                      : 'Private result · Publish to leaderboard'}
                  <ArrowUpRight size={17} />
                </a>
              )}
              <div className="year5">
                <button
                  aria-label={tr('Previous year')}
                  disabled={!i}
                  onClick={() => jump(i - 1)}
                >
                  <ChevronLeft />
                </button>
                <b>{frame.year}</b>
                <button
                  aria-label={tr('Next year')}
                  disabled={i === n - 1}
                  onClick={() => jump(i + 1)}
                >
                  <ChevronRight />
                </button>
                {final ? (
                  <button
                    className="follow5 playYears6"
                    aria-pressed={auto}
                    onClick={() => {
                      if (!auto && i === n - 1) select(0)
                      replay(!auto)
                    }}
                  >
                    {auto ? <Pause size={15} /> : <Play size={15} />}
                    {auto
                      ? fr
                        ? 'Pause'
                        : 'Pause'
                      : fr
                        ? 'Défiler'
                        : 'Play years'}
                  </button>
                ) : (
                  <button
                    className="follow5"
                    disabled={cursor === null}
                    onClick={() => jump(null)}
                  >
                    {cursor === null
                      ? fr
                        ? 'Suivi en direct'
                        : 'Following live'
                      : fr
                        ? 'Suivre en direct'
                        : 'Follow live'}
                  </button>
                )}
              </div>
              {target.demo && (
                <div className="compare7">
                  <button aria-pressed={i === 0} onClick={() => jump(0)}>
                    2026 · {fr ? 'Travaux' : 'Works'}
                  </button>
                  <button aria-pressed={i === 5} onClick={() => jump(5)}>
                    2031 · {fr ? 'Ouverture' : 'Opening'}
                  </button>
                </div>
              )}
              <div className="balance5">
                <Chooser
                  aria-label={fr ? 'Indicateur' : 'Chart metric'}
                  value={metric}
                  onChange={(e) => plot(e.target.value)}
                >
                  {Object.entries(charts).map(([id, [label]]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </Chooser>
                <b>{format(values[i])}</b>
              </div>
              {metric === 'cash' && zeroYears > 0 && (
                <div className="zero12">
                  {fr ? 'Solde nul en fin d’exercice' : 'Zero closing balance'}{' '}
                  <b>
                    {zeroYears} / {n} {fr ? 'ans' : 'years'}
                  </b>
                </div>
              )}
              <svg
                className="spark5"
                viewBox="0 0 330 94"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M6 7H324 M6 46H324 M6 85H324"
                  stroke="#d4d7cc"
                  strokeDasharray="3 3"
                />
                <path
                  d={'M' + x(i) + ' 1V93'}
                  stroke="#101f48"
                  strokeDasharray="4 3"
                />
                {finance && lo <= 0 && hi >= 0 && (
                  <path
                    d={'M6 ' + y(0) + 'H324'}
                    stroke="#8b8e9a"
                    strokeWidth="1.5"
                  />
                )}
                <polyline
                  fill="none"
                  stroke="#076e65"
                  strokeWidth="3"
                  points={values.map((v, j) => x(j) + ',' + y(v)).join(' ')}
                />
                <circle
                  cx={x(i)}
                  cy={y(values[i])}
                  r="5"
                  fill="#076e65"
                  stroke="white"
                  strokeWidth="2"
                />
              </svg>
              <input
                type="range"
                min="0"
                max={Math.max(1, n - 1)}
                value={i}
                aria-valuetext={String(frame.year)}
                disabled={n < 2}
                aria-label={tr('Campaign year')}
                onChange={(e) => jump(+e.target.value)}
              />
              <div className="year5">
                <small>2026</small>
                <small style={{ marginLeft: 'auto' }}>{2025 + n}</small>
              </div>
              {mapState === 'pending' && (
                <p role="status">{tr('Updating the map…')}</p>
              )}
              {mapState === 'failed' && (
                <button onClick={() => again(retry + 1)}>
                  {tr('Map replay failed.')} {fr ? 'Réessayer' : 'Retry'}
                </button>
              )}
              {finance && (
                <div className="cash12">
                  <div>
                    <b>{format(lo)}</b>
                    <span>{fr ? 'Échelle du graphique' : 'Chart range'}</span>
                    <b>{format(hi)}</b>
                  </div>
                  <div>
                    <span>{fr ? 'Avant emprunt' : 'Before borrowing'}</span>
                    <b>{euro(ledger.cash - ledger.borrowing)}</b>
                  </div>
                  <div>
                    <span>{tr('New loans')}</span>
                    <b>
                      {ledger.borrowing > 0 ? '+' : ''}
                      {euro(ledger.borrowing)}
                    </b>
                  </div>
                  <div>
                    <span>
                      {fr ? 'Solde fin ' + frame.year : 'End of ' + frame.year}
                    </span>
                    <b>{euro(ledger.cash)}</b>
                  </div>
                  {covered > 0 && (
                    <p>
                      {fr
                        ? 'Les emprunts ont couvert exactement le déficit sur ' +
                          covered +
                          ' des ' +
                          n +
                          ' exercices, laissant un solde de 0 €.'
                        : 'Borrowing covered the shortfall exactly in ' +
                          covered +
                          ' of ' +
                          n +
                          ' years, leaving €0 in cash.'}
                    </p>
                  )}
                  <button
                    onClick={() => plot(metric === 'cash' ? 'before' : 'cash')}
                  >
                    {metric === 'cash'
                      ? fr
                        ? 'Voir le solde avant emprunt'
                        : 'View balance before borrowing'
                      : tr('Cash balance')}{' '}
                    →
                  </button>
                </div>
              )}
              {ledger?.modes && (
                <MobilityReport
                  last={frame}
                  audit={i === 29 ? run.summary?.unattended : null}
                />
              )}
              <RunSummary
                history={run.history}
                {...{ i, jump, euro, spot, plot }}
              />
              {story && (
                <AgentActivity run={run} year={frame.year} jump={jump} />
              )}
              {final && target.entry && <Souvenir compact run={run} />}
              {run.traces?.length > 0 && (
                <div className="shared10">
                  <h3>{fr ? 'Journal de stratégie' : 'Strategy journal'}</h3>
                  <p>
                    {fr
                      ? 'Notes rédigées par l’agent et partagées par le joueur. Choisissez une année pour voir son budget.'
                      : 'Agent notes shared by the player. Choose a year to see the budget.'}
                  </p>
                  {run.traces.map((note) => (
                    <button
                      key={note.year}
                      aria-pressed={note.year === frame.year}
                      onClick={() => jump(note.year - 2026)}
                    >
                      <Note note={note} />
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}
      <p>
        {fr
          ? 'Vue en lecture seule. La carte rejoue une journée simulée pour chaque budget annuel.'
          : 'Read-only view. The map replays a simulated day for each annual budget.'}
      </p>
    </section>
  )
}
