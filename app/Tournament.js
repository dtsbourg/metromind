'use client'
import { modelLabel } from '../lib/agentMarks.mjs'
import {
  indexed,
  dynamic,
  playerCases as seeds,
  hasExpress,
} from '../sim/cases.mjs'
import { caseName, globalBoard, boardSeed } from '../lib/caseNames.mjs'
import { numberBadge } from '../lib/metro.mjs'
import Chooser from './Chooser'
import { useLocale } from './locale'
import { useEffect, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  X,
  Check,
  TrainFront,
} from 'lucide-react'
import CasePicker, { RunTags } from './CasePicker'
import Players from './Players'
import { projects } from '../sim/network.mjs'

const files = ['Qwen2.5-0.5B-Instruct', 'Qwen2.5-1.5B-Instruct']
const number = (n) => Math.round(n).toLocaleString('en-US')
const euros = (n) =>
  (n < 0 ? '−' : '') +
  '€' +
  (Math.abs(n) >= 1000
    ? (Math.abs(n) / 1000).toFixed(2) + 'bn'
    : number(Math.abs(n)) + 'm')
const short = (n) =>
  Math.abs(n) >= 1e6 ? (n / 1e6).toFixed(2) + 'm' : number(n)
const price = (n) => '€' + n.toFixed(2)
const series = {
  'Cash balance': ['cash', euros],
  'Outstanding debt': ['debt', euros],
  'Operating margin': ['margin', euros],
  'Fare revenue': ['farebox', euros],
  Investment: ['investment', euros],
  'Fleet gap': ['fleetGap', euros],
  'Single ticket': ['ticket', price],
  'Completed trips': ['completed', short],
  'Boarding denials': ['denied', short],
  'Wait hours': ['queueHours', short],
  Abandonments: ['abandoned', short],
}
const display = (n) =>
  n.replace('-Instruct', '').replace('Qwen2.5-', 'Qwen 2.5 · ')
const cases = ['Base case', 'Funding squeeze', 'Construction shock']
function Curves({ rows, year, metric, setYear }) {
  const { tr } = useLocale()

  const [key, format] = series[metric]
  const data = rows.map((r) =>
    r.history.map((v) => v.ledger[key] ?? v.day[key]),
  )
  const min = Math.min(...data.flat()),
    max = Math.max(...data.flat())
  const lo = min === max ? min - 1 : min,
    hi = min === max ? max + 1 : max
  const x = (t) => 62 + (t * 289) / 29,
    y = (n) => 10 + ((hi - n) * 94) / (hi - lo)
  const levels = [hi, (hi + lo) / 2, lo]
  const move = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    setYear(
      Math.max(
        0,
        Math.min(
          29,
          Math.round(
            ((((e.clientX - box.left) * 358) / box.width - 62) / 289) * 29,
          ),
        ),
      ),
    )
  }
  return (
    <>
      <div
        className="curve"
        role="slider"
        tabIndex={0}
        aria-label={tr('Comparison year')}
        aria-valuemin={2026}
        aria-valuemax={2055}
        aria-valuenow={year + 2026}
        onKeyDown={(e) => {
          const i = {
            ArrowLeft: year - 1,
            ArrowRight: year + 1,
            Home: 0,
            End: 29,
          }[e.key]
          if (i !== undefined) {
            e.preventDefault()
            e.stopPropagation()
            setYear(Math.max(0, Math.min(29, i)))
          }
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          move(e)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e)
        }}
      >
        <svg viewBox="0 0 358 130" aria-hidden="true">
          {levels.map((n) => (
            <g key={n}>
              <path d={'M62 ' + y(n) + 'H352'} stroke="#d6d9d6" />
              <text x="0" y={y(n) + 4}>
                {tr(format(n))}
              </text>
            </g>
          ))}
          {lo < 0 && hi > 0 && (
            <path
              d={'M62 ' + y(0) + 'H352'}
              stroke="#6a7884"
              strokeDasharray="3 3"
            />
          )}
          {[0, 9, 19, 29].map((t) => (
            <text
              key={t}
              x={x(t)}
              y={124}
              textAnchor={t === 29 ? 'end' : 'middle'}
            >
              {tr(2026 + t)}
            </text>
          ))}
          <path
            d={'M' + x(year) + ' 4V109'}
            stroke="#14224a"
            strokeWidth="1.25"
            strokeDasharray="3 3"
          />
          {data.map((line, i) => (
            <g key={i} className={'route' + i}>
              <polyline
                points={line.map((v, t) => [x(t), y(v)].join(',')).join(' ')}
                stroke="currentColor"
                strokeWidth="2.9"
                strokeDasharray={i === 1 ? '6 5' : undefined}
                strokeLinejoin="round"
                strokeLinecap="round"
                fill="none"
              />
              <circle
                cx={x(year)}
                cy={y(line[year])}
                r="4.8"
                fill="currentColor"
                stroke="white"
                strokeWidth="1.8"
              />
            </g>
          ))}
        </svg>
      </div>
      <div className="key4">
        {data.map((line, i) => (
          <span key={i} className={'route' + i}>
            <i />
            {tr(rows[i].size)}{' '}
            <b>{tr((format === short ? number : format)(line[year]))}</b>
          </span>
        ))}
      </div>
    </>
  )
}
function Compare({ label, values }) {
  const { tr } = useLocale()

  return (
    <div className="pair4">
      <span>{tr(label)}</span>
      {values.map((v, i) => (
        <strong key={i}>{tr(v)}</strong>
      ))}
    </div>
  )
}
function Table({ records, fields }) {
  return fields.map(([label, get]) => (
    <Compare key={label} label={label} values={records.map(get)} />
  ))
}

async function read(url, signal, body) {
  const response = await fetch(url, {
    signal,
    cache: 'no-store',
    ...(body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {}),
  })
  if (!response.ok) throw Error('Unavailable')
  return response.json()
}
export default function Tournament({ visible, apply, exit, busy, resetMap }) {
  const { tr, href, fr, number: count } = useLocale()
  const [mode, choose] = useState(''),
    [original, setOriginal] = useState(false),
    [scenario, changeScenario] = useState(-1),
    [year, setYear] = useState(29),
    [metric, setMetric] = useState('Completed trips'),
    [tab, setTab] = useState('Decisions'),
    [index, setIndex] = useState(0),
    [options, setOptions] = useState(null),
    [ids, setIds] = useState([]),
    [models, setModels] = useState(null),
    [rows, setRows] = useState(null),
    [retry, setRetry] = useState(0),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(false)
  const seed = seeds[scenario] ?? globalBoard,
    archive = mode === 'archive',
    players = mode === 'players'
  const scoreQuery = seed === globalBoard && original ? '&scores=original' : ''
  const again = () => setRetry((v) => v + 1)
  function switchMode(next) {
    if (mode === next) return
    setIndex(0)
    setOptions(null)
    setIds([])
    setRows(null)
    setError('')
    choose(next)
    resetMap()
  }
  function setScenario(i) {
    if (i === scenario) return
    setOptions(null)
    setRows(null)
    setIds([])
    setError('')
    changeScenario(i)
    resetMap()
  }
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    setOriginal(params.get('scores') === 'original')
    const s = seeds.indexOf(
      boardSeed(params.get('players') || params.get('case')),
    )
    if (s < 0 && params.has('model')) changeScenario(0)
    if (s >= 0) changeScenario(params.has('model') && s >= cases.length ? 0 : s)
    const y = Number(params.get('year')) - 2026
    if (Number.isInteger(y) && y >= 0 && y < 30) setYear(y)
    if (params.has('compare')) {
      setIds(
        params
          .get('compare')
          .split(',')
          .filter((id) => /^[a-f0-9]{24}$/.test(id))
          .slice(0, 2),
      )
      setIndex(Number(params.get('side') === '1'))
      choose('compare')
    } else if (params.has('model') && !params.has('players')) {
      setIndex(Number(params.get('model') === '1'))
      choose('archive')
    } else choose('players')
  }, [])
  useEffect(() => {
    if (!visible || !mode || players) return
    const c = new AbortController()
    setError('')
    if (archive) {
      Promise.all(
        files.map((f) => read('/tournament/' + f + '.json', c.signal)),
      )
        .then((all) => {
          if (c.signal.aborted) return
          const ranked = all.sort((a, b) => b.summary.score - a.summary.score)
          setModels(ranked)
          setRows(
            ranked.map((m) => ({
              ...m.runs[scenario],
              name: display(m.name),
              size: m.name.split('-')[1],
            })),
          )
        })
        .catch(() => {
          if (!c.signal.aborted) setError('list')
        })
    } else {
      read(
        '/api/standings?view=players&scope=version&case=' + seed + scoreQuery,
        c.signal,
      )
        .then((entries) => {
          if (c.signal.aborted) return
          setOptions(entries)
          setIds((old) => {
            const picks = old.filter((id) => entries.some((r) => r.id === id))
            return [...new Set([...picks, ...entries.map((r) => r.id)])].slice(
              0,
              2,
            )
          })
        })
        .catch(() => {
          if (!c.signal.aborted) setError('list')
        })
    }
    return () => c.abort()
  }, [mode, scenario, visible, retry, scoreQuery])
  useEffect(() => {
    if (
      mode !== 'compare' ||
      !visible ||
      !options ||
      ids.length !== 2 ||
      !ids.every((id) => options.some((o) => o.id === id))
    )
      return
    const c = new AbortController()
    setError('')
    Promise.all(
      ids.map(async (id, i) => {
        const selected = options.find((o) => o.id === id)
        const run = await read('/api/game', c.signal, {
          action: 'watch',
          entry: selected.mapId ?? id,
        })
        if (
          run.scenario !== (selected.mapId ? 811 : (selected.seed ?? seed)) ||
          run.status !== 'complete' ||
          run.history.length !== 30
        )
          throw Error('Invalid replay')
        return {
          ...run,
          agent: id === '23d1726f3a3fd2002fd06867' ? 'Codex' : run.agent,
          seed: run.scenario,
          mapId: selected.mapId,
          originalOnly: selected.originalOnly,
          sourceSeed: selected.seed,
          boardScore: selected.index ?? run.summary.score,
          name:
            run.alias +
            (run.replayedFrom ? (fr ? ' · Rejeu' : ' · Replay') : ''),
          size: i ? 'B' : 'A',
          id,
        }
      }),
    )
      .then((pair) => {
        if (!c.signal.aborted) setRows(pair)
      })
      .catch(() => {
        if (!c.signal.aborted) setError('list')
      })
    return () => c.abort()
  }, [ids, options, visible, mode, seed])
  useEffect(() => {
    if (!mode || !visible || busy) return
    const url = new URL(location.href)
    const preview = url.searchParams.get('gpe') === '1'
    url.search = '?case=' + seed + scoreQuery
    if (preview) url.searchParams.set('gpe', '1')
    if (!players) {
      if (archive) url.searchParams.set('model', index)
      else {
        url.searchParams.set('compare', ids.join(',') || 'top')
        url.searchParams.set('side', index)
      }
      url.searchParams.set('year', year + 2026)
    }
    history.replaceState(history.state, '', url)
    if (players) {
      resetMap()
      return
    }
    if (!rows) return
    const run = rows[index],
      replaySeed = archive ? seed : run.seed,
      c = new AbortController()
    setLoading(true)
    setError('')
    const timer = setTimeout(async () => {
      try {
        const result = await read('/api/operate', c.signal, {
          seed: replaySeed,
          horizon: 'annual',
          replay: true,
          ...(dynamic(replaySeed) ? { entry: run.mapId ?? run.id } : {}),
          legacyExpress: !run.history[0].ledger.network?.gpeDemand,
          plans: run.history.slice(0, year + 1).map((h) => h.plan),
        })
        if (result.metrics.completed !== run.history[year].day.completed)
          throw Error('Replay mismatch')
        if (!c.signal.aborted)
          apply({
            ...result,
            model: archive ? run.name : run.size + ' · ' + run.name,
            caseName: caseName(replaySeed, fr),
          })
      } catch {
        if (!c.signal.aborted) setError('Map replay failed.')
      } finally {
        if (!c.signal.aborted) setLoading(false)
      }
    }, 200)
    return () => {
      clearTimeout(timer)
      c.abort()
    }
  }, [mode, rows, index, year, scenario, busy, visible, ids])
  if (!visible || !mode) return null
  const selected = rows?.map((r) => r.history[year])
  // Subtract the same rounded scores the player sees on the two rows.
  const isIndex = seed === globalBoard || indexed(seed)
  const score = (row) => row.boardScore ?? row.summary.score
  const units = isIndex ? 100 : 1
  const displayScore = (v) =>
    isIndex ? v.toFixed(2).replace('.', fr ? ',' : '.') : count(v)
  const gap = rows
    ? (Math.round(score(rows[0]) * units) -
        Math.round(score(rows[1]) * units)) /
      units
    : 0
  const changeCase = (id) => setScenario(seeds.indexOf(id))
  const archiveLink = seed !== globalBoard &&
    !dynamic(seed) &&
    !hasExpress(seed) && (
      <a className="archive13" href={href('/map?model=0&case=' + seed)}>
        {fr
          ? 'Expérience Qwen à horaires fixes'
          : 'Fixed-timetable Qwen experiment'}{' '}
        <ChevronRight size={15} />
      </a>
    )
  const label = fr ? 'Comparer' : 'Compare'
  return (
    <div className="standings" role="region" aria-label={tr('Leaderboard')}>
      <div className="rankTop">
        <h1>{archive ? 'Qwen 2.5' : players ? tr('Leaderboard') : label}</h1>
        <button onClick={exit} aria-label={tr('Hide standings')}>
          <X />
        </button>
      </div>
      <div className="switch5">
        <button aria-pressed={players} onClick={() => switchMode('players')}>
          {fr ? 'Joueurs' : 'Players'}
        </button>
        <button
          aria-pressed={mode === 'compare'}
          onClick={() => switchMode('compare')}
        >
          {label}
        </button>
      </div>
      {mode === 'compare' && <CasePicker seed={seed} change={changeCase} />}
      {players ? (
        <>
          <a
            className="demoLink7"
            href={href('/leaderboard?case=' + seed + scoreQuery)}
          >
            {fr ? 'Classement complet' : 'Full leaderboard'}{' '}
            <ChevronRight size={16} />
          </a>
          <p className="explain6">
            {fr
              ? 'La carte affiche le service de référence. Sélectionnez une partie pour voir ses effets sur le réseau.'
              : 'The map shows baseline service. Select a run to see how it changed the network.'}
          </p>
          <Players
            original={!!scoreQuery}
            scenario={seed}
            setScenario={changeCase}
          />
          <a className="demoLink7" href={href('/map?demo=x2&year=2031')}>
            {fr
              ? 'Voir une nouvelle ligne en service'
              : 'See a new line in service'}{' '}
            <TrainFront size={16} />
          </a>
          <a className="ticket5" href={href('/play')}>
            {tr('Play with an agent')}
          </a>
        </>
      ) : error === 'list' ? (
        <p role="alert">
          {tr('Standings unavailable. Refresh to retry.')}{' '}
          <button onClick={again}>{tr('Retry')}</button>
        </p>
      ) : !archive && options && options.length < 2 ? (
        <div className="empty13">
          <p>
            {fr
              ? 'Il faut deux parties publiées pour les comparer.'
              : 'Two published runs are needed to compare.'}
          </p>
          <a className="ticket5" href={href('/play')}>
            {tr('Play with an agent')}
          </a>
        </div>
      ) : !rows ? (
        <p role="status">{tr('Loading the standings…')}</p>
      ) : (
        <>
          {archive ? (
            <>
              <div className="sub4">
                {fr
                  ? 'Deux modèles Qwen · Horaires fixes · Moyenne de trois scénarios sur 30 ans'
                  : 'Two Qwen models · Fixed timetable · Mean of three 30-year scenarios'}
              </div>
              <div className="scoreLabel">
                <span>{tr('Model')}</span>
                <span>{tr('Adjusted trips / day')}</span>
              </div>
              {models.map((m, i) => (
                <button
                  key={m.name}
                  className={'entrant route' + i}
                  aria-pressed={index === i}
                  onClick={() => setIndex(i)}
                  aria-label={tr('Map ' + m.name)}
                >
                  <span className="medal" style={numberBadge(i + 1)}>
                    {tr(i + 1)}
                  </span>
                  <span className="modelName">
                    Qwen2.5 <b>{tr(rows[i].size)}</b>
                    <small>Instruct</small>
                  </span>
                  <strong>{tr(number(m.summary.score))}</strong>
                  {index === i ? (
                    <Check size={16} />
                  ) : (
                    <ChevronRight size={16} />
                  )}
                </button>
              ))}
              <div className="rule4" />
            </>
          ) : (
            <div className="duel13">
              <p>
                {fr
                  ? 'Choisissez deux parties. Touchez A ou B pour afficher son réseau la même année.'
                  : 'Pick two runs. Select A or B to see that network in the same year.'}
              </p>
              {rows.map((r, i) => (
                <div className={'side13 route' + i} key={r.id}>
                  <button
                    className="sideToggle13"
                    aria-label={
                      (fr ? 'Afficher sur la carte ' : 'Show on map ') +
                      r.size +
                      ' · ' +
                      r.name
                    }
                    aria-pressed={index === i}
                    onClick={() => setIndex(i)}
                  >
                    {r.size}
                  </button>
                  <Chooser
                    aria-label={(fr ? 'Partie ' : 'Run ') + r.size}
                    value={r.id}
                    onChange={(e) => {
                      const next = ids.slice()
                      next[i] = e.target.value
                      setRows(null)
                      setIds(next)
                      setIndex(i)
                      resetMap()
                    }}
                  >
                    {options
                      .filter((o) => o.id !== rows[1 - i].id)
                      .map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.alias +
                            (o.replayedFrom
                              ? fr
                                ? ' · Rejeu'
                                : ' · Replay'
                              : '') +
                            ' · #' +
                            o.id.slice(0, 6).toUpperCase()}
                        </option>
                      ))}
                  </Chooser>
                  <a
                    href={href(
                      '/map?entry=' +
                        (r.mapId ?? r.id) +
                        '&year=' +
                        (2026 + year),
                    )}
                  >
                    <span>
                      {[r.agent, modelLabel(r, fr)]
                        .filter(Boolean)
                        .join(' · ') || '#' + r.id.slice(0, 6).toUpperCase()}
                    </span>
                    <RunTags
                      run={r}
                      seed={r.sourceSeed ?? r.seed}
                      version={seed === globalBoard}
                    />
                    <strong>{displayScore(score(r))} ↗</strong>
                  </a>
                </div>
              ))}
              <p className="diff13">
                {fr ? 'Écart au score final' : 'Final score gap'}{' '}
                <b>
                  {gap === 0
                    ? '='
                    : (gap > 0 ? 'A' : 'B') +
                      ' +' +
                      displayScore(Math.abs(gap))}
                </b>
              </p>
            </div>
          )}
          <div className="year4">
            <div>
              <button
                aria-label={tr('Previous year')}
                disabled={!year}
                onClick={() => setYear(year - 1)}
              >
                <ChevronLeft />
              </button>
              <b>{tr(year + 2026)}</b>
              <button
                aria-label={tr('Next year')}
                disabled={year === 29}
                onClick={() => setYear(year + 1)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
          <div className="metric4">
            <label>
              <Chooser
                value={metric}
                aria-label={tr('Chart metric')}
                onChange={(e) => setMetric(e.target.value)}
              >
                {Object.keys(series).map((v) => (
                  <option key={v} value={v}>
                    {tr(v)}
                  </option>
                ))}
              </Chooser>
            </label>
            <span>2026 – 2055</span>
          </div>
          <Curves {...{ rows, year, setYear, metric }} />
          <div className="tabs4">
            {['Decisions', 'Finances', 'Network'].map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                aria-pressed={tab === t}
              >
                {tr(t)}
              </button>
            ))}
          </div>
          <div className="pair4 yearLabel">
            <b>
              {tr(year + 2026)} · {tr(tab)}
            </b>
            {rows.map((r, i) => (
              <b className={'route' + i} key={i}>
                {tr(r.size)}
              </b>
            ))}
          </div>
          <Table
            records={selected}
            fields={
              tab === 'Decisions'
                ? [
                    [
                      'Fare change',
                      (r) => (r.plan.price > 0 ? '+' : '') + r.plan.price + '%',
                    ],
                    ['Single ticket', (r) => price(r.ledger.ticket)],
                    ['Navigo month', (r) => price(r.ledger.pass)],
                    ['Maintenance', (r) => r.plan.upkeep + '%'],
                    ['Fleet renewal', (r) => r.plan.fleet + '%'],
                    ['Borrowing limit', (r) => euros(r.plan.bonds)],
                    [
                      'Projects started',
                      (r) => r.plan.start.length + Number(!!r.plan.line),
                    ],
                    [
                      fr ? 'Nouvelle ligne' : 'New line',
                      (r) => r.plan.line?.name || '—',
                    ],
                    [
                      fr ? 'Fréquences' : 'Frequencies',
                      (r) =>
                        Object.entries(r.plan.frequency || {})
                          .map(
                            ([k, v]) => k + ' ' + (v > 0 ? '+' : '') + v + '%',
                          )
                          .join(' · ') || '—',
                    ],
                  ]
                : tab === 'Finances'
                  ? [
                      ['Fare revenue', (r) => euros(r.ledger.farebox)],
                      ['Operating costs', (r) => euros(r.ledger.operating)],
                      ['Operating margin', (r) => euros(r.ledger.margin)],
                      ['Upkeep', (r) => euros(r.ledger.upkeep)],
                      ['Capital spending', (r) => euros(r.ledger.investment)],
                      ['New loans', (r) => euros(r.ledger.borrowing)],
                      ['Debt', (r) => euros(r.ledger.debt)],
                      ['Cash', (r) => euros(r.ledger.cash)],
                      [
                        'Repairs due',
                        (r) =>
                          euros(
                            r.ledger.backlog + Math.max(0, r.ledger.fleetGap),
                          ),
                      ],
                    ]
                  : [
                      ['Daily entries', (r) => number(r.day.entered)],
                      ['Completed trips', (r) => number(r.day.completed)],
                      ['Denied boarding', (r) => number(r.day.denied)],
                      ['Abandoned', (r) => number(r.day.abandoned)],
                      ['Queue hours', (r) => number(r.day.queueHours)],
                      ['Transfer hours', (r) => number(r.day.walkHours)],
                      ['Transfers', (r) => number(r.day.transfers)],
                    ]
            }
          />
          {tab === 'Decisions' && (
            <details>
              <summary>{tr('Investment timeline')}</summary>
              {Object.entries(projects).map(([k, p]) => (
                <Compare
                  key={k}
                  label={p.name}
                  values={rows.map((r) => {
                    const h = r.history.find((h) => h.plan.start.includes(k))
                    return h
                      ? h.ledger.year + '–' + (h.ledger.year + p.years)
                      : 'None'
                  })}
                />
              ))}
              <p>
                {tr(
                  'Each range spans approval to opening. 100% maintenance covers routine wear. 50% fleet renewal replaces aging trains.',
                )}
              </p>
            </details>
          )}

          <details>
            <summary>{tr('Score breakdown')}</summary>
            <Table
              records={rows}
              fields={[
                ['Trips / day', (r) => number(r.summary.meanCompleted)],
                ['Deduction / day', (r) => number(r.summary.penaltyPerDay)],
                [isIndex ? 'Index' : 'Score', (r) => displayScore(score(r))],
              ]}
            />
          </details>
          {archive && (
            <>
              <details>
                <summary>
                  {fr ? 'Trois scénarios' : 'All three scenarios'}
                </summary>
                <Table
                  records={models}
                  fields={[
                    ['Trips / day', (m) => number(m.summary.meanCompleted)],
                    ['Deduction / day', (m) => number(m.summary.penaltyPerDay)],
                    ['Score', (m) => number(m.summary.score)],
                    ...cases.map((name, i) => [
                      name,
                      (m) => number(m.runs[i].summary.score),
                    ]),
                  ]}
                />
                <p>
                  {tr(
                    'Rank is the mean across all three cases. Each daily score counts completed journeys and deducts debt, losses and deferred repairs at €2.55 per trip. The chart and map show one case.',
                  )}
                </p>
              </details>
              <details>
                <summary>{tr('How we ran it')}</summary>
                <p>
                  {tr(
                    'Two local Qwen2.5 Instruct models chose from the same menus for 30 annual budgets in each case. Greedy decoding, one run per case. Memos summarize selections. The simulator replays a representative day on the 2026 network each year.',
                  )}
                </p>
                <p>
                  {tr(
                    'Funding squeeze cuts public receipts by 6% in 2029–33. Construction shock raises capital costs by 15% and loan rates to 5.25% in 2032–37. Both include recurring disruptions. All outcomes are simulations.',
                  )}
                </p>
                {models.map((m) => (
                  <a
                    className="logLink"
                    key={m.name}
                    download
                    href={'/tournament/' + m.name + '.json'}
                  >
                    <Download size={14} /> {tr(display(m.name))}{' '}
                    {tr('decisions and results')}
                  </a>
                ))}
              </details>
            </>
          )}
          <div className="replay4" role="status">
            {loading ? (
              tr('Updating the map…')
            ) : error ? (
              <button onClick={() => setRetry(retry + 1)}>
                {tr(error)} {tr('Retry')}
              </button>
            ) : (
              <>
                <TrainFront size={16} /> {tr(rows[index].size)} ·{' '}
                {tr(year + 2026)} {tr('on map')}
              </>
            )}
          </div>
        </>
      )}
      {!archive && archiveLink}
    </div>
  )
}
