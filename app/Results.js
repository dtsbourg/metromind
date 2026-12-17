'use client'
import CasePicker, { RunTags } from './CasePicker'
import { globalBoard, modeName } from '../lib/caseNames.mjs'
import { indexed, modern } from '../sim/cases.mjs'
import Profiles from './Profiles'
import { modelLabel } from '../lib/agentMarks.mjs'
import { BoardLinks, Priorities, Research } from './Rankings'
import { numberBadge } from '../lib/metro.mjs'
import { useState, useEffect, useRef } from 'react'
import {
  Images,
  ArrowUpRight,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Search,
  NotebookText,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { useLocale } from './locale'
import {
  colors,
  example,
  label,
  names,
  format,
  show,
  Pick,
  selectLabels,
} from './ResultTools'
import {
  columns,
  value,
  presets,
  eventAt,
  badges,
  styles,
} from '../lib/insights.mjs'
import {
  Finding,
  ScoreChart,
  Scatter,
  Decision,
  Events,
  Switches,
  StyleMarks,
} from './Comparisons'
import Agent from './Agent'
import { topics } from '../lib/trace.mjs'

function RouteChart({ rows, metric, year, setYear, highlight, kind }) {
  const { fr } = useLocale()
  const values = rows.flatMap((row) => row.points.map((p) => p[metric]))
  const min = Math.min(...values),
    max = Math.max(...values)
  const pad = Math.max((max - min) * 0.08, metric === 2 ? 0.02 : 1)
  const low = min - pad,
    high = max + pad
  const x = (i) => (i / 29) * 100,
    y = (v) => (100 * (high - v)) / (high - low)
  function move(e) {
    const rect = e.currentTarget.getBoundingClientRect()
    setYear(
      Math.min(
        29,
        Math.max(0, Math.round(((e.clientX - rect.left) / rect.width) * 29)),
      ),
    )
  }
  return (
    <div className="plot10">
      <div
        className="canvas10"
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse' || e.buttons) move(e)
        }}
        onPointerDown={move}
      >
        {[0, 25, 50, 75, 100].map((t) => (
          <div className="line10" key={t} style={{ top: t + '%' }}>
            <span>
              {format(high - ((high - low) * t) / 100, metric, fr, true)}
            </span>
          </div>
        ))}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {rows.map((r, j) => (
            <polyline
              key={r.id}
              vectorEffect="non-scaling-stroke"
              strokeWidth={highlight === r.id ? 5 : 3.5}
              opacity={highlight && highlight !== r.id ? 0.35 : 1}
              strokeLinejoin="round"
              strokeLinecap="round"
              stroke={colors[j]}
              strokeDasharray={r.baseline != null ? '7 5' : undefined}
              fill="none"
              points={r.points
                .map((p, i) => [x(i), y(p[metric])].join(','))
                .join(' ')}
            />
          ))}
        </svg>
        {rows.map((r, j) =>
          r.points.map((p, i) =>
            eventAt(r, i, kind) && year !== i ? (
              <span
                key={r.id + i}
                aria-hidden="true"
                className="stop11"
                style={{
                  left: x(i) + '%',
                  top: y(p[metric]) + '%',
                  borderColor: colors[j],
                  opacity: highlight && highlight !== r.id ? 0.25 : 1,
                }}
              />
            ) : null,
          ),
        )}
        <div className="cursor10" style={{ left: x(year) + '%' }} />
        {rows.map((r, j) => (
          <span
            key={r.id}
            className="dot10"
            style={{
              left: x(year) + '%',
              top: y(r.points[year][metric]) + '%',
              background: colors[j],
            }}
          />
        ))}
        {[0, 5, 10, 15, 20, 25, 29].map((i) => (
          <span
            className={'tick10 year' + i}
            key={i}
            style={{ left: x(i) + '%' }}
          >
            {2026 + i}
          </span>
        ))}
      </div>
      <input
        aria-label={fr ? 'Année de comparaison' : 'Comparison year'}
        type="range"
        min="2026"
        max="2055"
        value={2026 + year}
        onChange={(e) => setYear(+e.target.value - 2026)}
      />
    </div>
  )
}
const pageSize = 12
export default function Results({ initial, initialView, initialWeights,initialLive,panel,original }) {
  const { fr, href, number } = useLocale(),
    t = (en, f) => (fr ? f : en)
  const [data, set] = useState(initial),
    [error, fail] = useState(initial.error)
  const [highlight, emphasize] = useState(null)
  const [year, setYear] = useState(29),
    [metric, plot] = useState(0)
  const [expanded, expand] = useState(false)
  const [filters, filter] = useState({}),
    [order, sort] = useState(['score', -1]),
    [page, go] = useState(0)
  const [custom, select] = useState(null)
  // A result link can point beyond the first page of a scenario.
  const located = useRef(false)
  useEffect(() => {
    if (panel !== 'analysis' || located.current || !/^#run-[a-f0-9]{24}$/.test(location.hash)) return
    const target = location.hash.slice(5)
    const index = data.entries.findIndex((r) => r.id === target)
    if (index < 0) return
    const targetPage = Math.floor(index / pageSize)
    if (page !== targetPage) {
      go(targetPage)
      return
    }
    const row = document.getElementById('run-' + target)
    if (row) {
      row.scrollIntoView({ block: 'center' })
      located.current = true
    }
  }, [data.entries, page, panel])
  const seed = initial.seed
  function toggleScores() {
    const url = new URL(location.href)
    if (original) url.searchParams.delete('scores')
    else url.searchParams.set('scores','original')
    location.assign(url)
  }
  function changeCase(id) {
    if (id === seed) return
    const url = new URL(location.href)
    if (id === globalBoard) url.searchParams.delete('case')
    else url.searchParams.set('case', id)
    url.searchParams.delete('live')
    url.searchParams.delete('scores')
    url.hash = ''
    location.assign(url)
  }
  const isProfile = panel === 'profiles' || panel === 'family'
  const [view, switchView] = useState(initialView),
    [preset, choose] = useState('overview')
  const [kind, mark] = useState('works'),
    [focus, inspect] = useState(null)
  const [comparison, compare] = useState({ x: 'debt', key: 0 })
  const cols = presets[preset][2]
  const sortLabels = Object.fromEntries(
    ['score', ...cols].map((k) => [k, columns[k][+fr]]),
  )

  useEffect(() => {
    const url = new URL(location.href)
    if (view === 'time') url.searchParams.delete('view')
    else url.searchParams.set('view', view)
    if (url.href !== location.href) window.history.replaceState(null, '', url)
  }, [view])
  useEffect(() => {
    if(panel==='research')return
    let active = true,
      busy = false
    const controller = new AbortController()
    async function refresh(start) {
      if (busy || (!start && document.hidden)) return
      busy = true
      try {
        let snapshot = start,
          offset = start?.next ?? 0
        do {
          const res = await fetch(
            '/api/standings?scope=version&case=' + seed + (original ? '&scores=original' : '') + '&offset=' + offset,
            { signal: controller.signal, cache: 'no-store' },
          )
          if (!res.ok) throw Error()
          const part = await res.json()
          snapshot = snapshot
            ? {
                ...snapshot,
                next: part.next,
                entries: [...snapshot.entries, ...part.entries],
              }
            : part
          offset = part.next
        } while (offset && active)
        if (active) {
          set(snapshot)
          fail(false)
        }
      } catch {
        if (active) fail(true)
      } finally {
        busy = false
      }
    }
    if (initial.next) refresh(initial)
    const visible = (e) => {
      if (e.persisted) refresh()
    }
    const timer = setInterval(() => refresh(), 30000)
    window.addEventListener('pageshow', visible)
    return () => {
      active = false
      controller.abort()
      clearInterval(timer)
      window.removeEventListener('pageshow', visible)
    }
  }, [seed, initial,panel,original])
  function change(k, v) {
    emphasize(null)
    filter((f) => ({ ...f, [k]: v }))
    go(0)
    select(null)
  }
  function reset() {
    filter({})
    go(0)
    select(null)
  }
  const [liveOnly, setLiveOnly] = useState(initialLive)
  const replays = data.entries.filter(r => r.replayedFrom).length
  function toggleLive(e) {
    reset()
    const enabled = e.target.checked
    setLiveOnly(enabled)
    const url = new URL(location.href)
    if (enabled) url.searchParams.set('live','1')
    else url.searchParams.delete('live')
    url.hash = ''
    window.history.replaceState(window.history.state, '', url)
  }
  let position = 0
  const all = liveOnly ? data.entries.filter(r=>!r.replayedFrom).map((r,i,rows)=>{
    if (!i || r.index !== rows[i-1].index) position = i+1
    return {...r,position}
  }) : data.entries
  const test = (r) => {
    const q = filters.q?.trim().toLowerCase().replace(/^#/, '')
    if (
      q &&
      ![
        label(r), r.id, r.originalId, r.agent, r.swarm ? modelLabel(r, fr) : r.model,
        field(r, 'model'), field(r, 'agent'),
        ...(r.swarm?.composition || []).flatMap((member) => [
          member.model, modelLabel(member, fr),
        ]),
      ].some((a) => a?.toLowerCase().includes(q))
    )
      return false
    if (
      ['agent', 'model', 'reasoning'].some(
        (k) => filters[k] && field(r, k) !== filters[k],
      )
    )
      return false
    if (filters.policy?.startsWith('badge-'))
      return badges(r).includes(filters.policy.slice(6))
    switch (filters.policy) {
      case 'swarm':
        return !!r.swarm
      case 'assisted':
        return r.playMode === 'assisted'
      case 'notes':
        return r.notes.length > 0
      case 'custom':
        return r.custom > 0
      case 'starts':
        return r.starts > 0
      case 'cuts':
        return r.cuts > 0
      case 'frequencies':
        return r.service > 0
      default:
        return !filters.policy || r.notes.some((n) => n[1] === filters.policy)
    }
  }
  const field = (r, k) => {
    // A team has no single model or reasoning setting. Search its roster instead.
    if (r.swarm && (k === 'model' || k === 'reasoning')) return null
    if (k === 'model') return modelLabel(r, fr) || '—'
    return r.id === example && k === 'agent' ? 'Codex' : r[k] || '—'
  }
  const rows = all.filter(test).sort((a, b) => {
    const x = value(a, order[0]),
      y = value(b, order[0])
    if (x == null || y == null) return Number(x == null) - Number(y == null)
    return (x - y) * order[1]
  })
  const players = rows
  const last = Math.max(0, Math.ceil(players.length / pageSize) - 1),
    current = Math.min(page, last)
  const ordered = players
  const selected = custom
    ? custom.map((id) => ordered.find((r) => r.id === id)).filter(Boolean)
    : players.slice(0, 3)
  const list = selected.length ? selected : ordered.slice(0, 5)
  const pair = list.filter((r) => r.baseline == null).slice(0, 2)
  const valuesFor = (k) => [...new Set(all.map((r) => field(r, k)).filter(Boolean))].sort()
  const effort = {
    high: 'Élevé',
    medium: 'Moyen',
    low: 'Faible',
    xhigh: 'Très élevé',
    none: 'Aucun',
    minimal: 'Minimal',
    max: 'Maximal',
    enabled: 'Activé',
    disabled: 'Désactivé',
    adaptive: 'Adaptatif',
  }
  const option = (k, caption) => (
    <Pick
      label={caption}
      values={{
        '': caption,
        ...Object.fromEntries(
          valuesFor(k).map((v) => [
            v,
            v === '—'
              ? t('Unreported', 'Non précisé')
              : k === 'reasoning' && fr
                ? effort[v] || v
                : v,
          ]),
        ),
      }}
      value={filters[k] || ''}
      onChange={(v) => change(k, v)}
    />
  )
  const policy = t('All strategies', 'Stratégies')
  const policyValues = {
    '': policy,
    ...(all.some((r) => r.swarm) ? { swarm: t('Swarm', 'Essaim') } : {}),
    assisted: t('Player intervention', 'Intervention du joueur'),
    notes: t('Shared notes', 'Notes partagées'),
    custom: t('Custom lines', 'Lignes sur mesure'),
    starts: t('Projects started', 'Projets lancés'),
    frequencies: t('Frequency changes', 'Fréquences modifiées'),
    cuts: t('Fare cut requested', 'Baisse demandée'),
    ...Object.fromEntries(
      Object.entries(styles).map(([id, v]) => [
        'badge-' + id,
        t('Badge · ', 'Badge · ') + v[+fr],
      ]),
    ),
  }
  for (const topic of new Set(all.flatMap((r) => r.notes.map((n) => n[1]))))
    policyValues[topic] = t('Note · ', 'Note · ') + topics[topic][+fr]
  const playLink = (r) =>
    href(
      r.baseline == null
        ? '/map?entry=' + (r.mapId ?? r.id)
        : '/map?model=' + r.baseline + '&case=' + seed + '&year=2055',
    )
  function header(k, text) {
    const Icon =
      k !== order[0] ? ArrowUpDown : order[1] < 0 ? ArrowDown : ArrowUp
    return (
      <button
        type="button"
        key={k}
        aria-pressed={order[0] === k}
        onClick={() => {
          sort([k, k === order[0] ? -order[1] : -1])
          go(0)
        }}
      >
        {text}
        <Icon size={14} />
      </button>
    )
  }
  function row(r) {
    const j = list.findIndex((x) => x.id === r.id)
    const fixed = r.baseline != null
    const limit = j < 0 && list.length >= 5
    return (
      <div key={r.id} id={fixed ? undefined : 'run-' + r.id} className="row10">
        <button
          className="pin10"
          style={{ '--line': colors[j] }}
          aria-pressed={j >= 0}
          disabled={limit || (j >= 0 && list.length === 1)}
          title={
            limit
              ? t(
                  'Remove a run to compare another',
                  'Retirez une partie pour en ajouter une',
                )
              : t('Compare on chart', 'Comparer sur le graphique')
          }
          aria-label={
            t('Compare ', 'Comparer ') + label(r) + ' ' + r.id.slice(0, 6)
          }
          onClick={() =>
            select(
              j >= 0
                ? list.filter((a) => a.id !== r.id).map((a) => a.id)
                : [...list.map((a) => a.id), r.id],
            )
          }
        >
          <span />
        </button>
        <a className="result10" href={playLink(r)}>
          <span
            className="rank10"
            style={fixed ? undefined : numberBadge(r.position)}
          >
            {fixed ? 'Q' : r.position}
          </span>
          <span className="person10">
            <b>{label(r)}</b><RunTags run={r} seed={r.seed} version={seed === globalBoard} showSwarm={false} />{r.replayedFrom && <small>{t(' · Classic replay',' · Rejeu Classique')}</small>}{' '}
            {!fixed && <small>#{r.id.slice(0, 6).toUpperCase()}</small>}
            {fixed ? (
              <small>{t('Fixed timetable', 'Horaires fixes')}</small>
            ) : (
              <Agent profile={r} example={r.id === example} />
            )}
            <StyleMarks run={r} />
            {!!r.notes.length && (
              <em>
                <NotebookText size={14} />
                {r.notes.length}{' '}
                {r.notes.length === 1
                  ? t('shared note', 'note publiée')
                  : t('shared notes', 'notes publiées')}{' '}
                · {topics[r.notes[0][1]][+fr]}
              </em>
            )}
          </span>
          <strong>
            {number(r.score)}
            {order[0] !== 'score' && (
              <small className="mobileValue10">{show(r, order[0], fr)}</small>
            )}
          </strong>
          {cols.map((k) => (
            <span key={k}>{show(r, k, fr)}</span>
          ))}
          <ArrowUpRight size={18} />
          {preset !== 'overview' && (
            <span className="values11">
              {cols.map((k) => (
                <span key={k}>
                  {sortLabels[k]}
                  <b>{show(r, k, fr)}</b>
                </span>
              ))}
            </span>
          )}
        </a>
        {!fixed && !r.replayedFrom && (
          <a className="rowShare14" href={href('/gallery?entry=' + r.id)}>
            <Images size={16} />
            {t('Share highlights', 'Partager les temps forts')}
          </a>
        )}
      </div>
    )
  }
  return (
    <div className={isProfile ? "lab10 profileBoard" : "lab10"}>
      <div className="heading10">
        <h1>{t('Leaderboard', 'Classement')}</h1>
        {(panel === 'analysis' || isProfile) && <button
          className="filterToggle10"
          aria-controls="filters10"
          aria-expanded={expanded}
          onClick={() => expand(!expanded)}
        >
          <SlidersHorizontal size={16} />
          {t('Filters', 'Filtres')}{' '}
          {Object.values(filters).filter(Boolean).length || ''}
        </button>}
        {panel !== 'research' && (
          <div className="caseScope">
            <RunTags seed={seed} />
            <CasePicker seed={seed} change={changeCase} />
          </div>
        )}
      </div>
      <BoardLinks seed={seed} panel={panel} liveOnly={liveOnly} original={original}/>
      {panel !== 'research' && (
        <div className="cohort23" data-archive={seed !== globalBoard && !modern(seed)}>
          {seed === globalBoard ? (
            <>
              <span>{original
                ? t('Index under each run’s original rules.', 'Indice calculé selon les règles d’origine de chaque partie.')
                : t('Standard v0.24 · Adjusted replays skip invalid project starts.', 'Standard v0.24 · Les rejeux ajustés écartent les projets non autorisés.')}</span>
              <label><input type="checkbox" checked={original} onChange={toggleScores}/>{t('Original scores','Scores d’origine')}</label>
            </>
          ) : (
            <span>
              {!modern(seed) && <strong>Archives · {modeName(seed, fr)}</strong>}
              {modern(seed)
                ? t('Standard v0.24 counts station access every year.', 'Standard v0.24 tient compte de l’accès aux gares chaque année.')
                : indexed(seed)
                  ? t('Station access counted only in 2055.', 'Seul l’accès aux gares en 2055 comptait.')
                  : t('Original rankings use adjusted trips per day. Profiles show a retrospective Index.', 'Le classement historique repose sur les trajets ajustés par jour. Les profils affichent un indice rétrospectif.')}
            </span>
          )}
          {seed === globalBoard
            ? <a href={href('/methodology#scoring')}>{t('Scoring rules', 'Calcul du score')}</a>
            : <button type="button" onClick={() => changeCase(globalBoard)}>{t('All versions', 'Classement général')} →</button>}
        </div>
      )}
      {panel!=='research' && replays>0 && <div className="cohort23">
        <span>{t('Standard Index','Indice Standard')} · {data.entries.length-replays} {t('live','en direct')} · {replays} {t('Classic strategies replayed with Standard demand and finances.','stratégies Classique rejouées avec la demande et les finances Standard.')} <a href={href('/methodology#scoring')}>{t('How it works','Méthode')}</a></span>
        <label><input type="checkbox" checked={liveOnly} onChange={toggleLive}/>{t('Live runs only','Parties en direct uniquement')}</label>
      </div>}
      {panel==='research'? <Research seed={seed}/> : panel==='priorities'?
       <Priorities key={seed} seed={seed} error={error} loading={!!data.next} runs={all} initialWeights={initialWeights}/> : <>
      <div id="filters10" className="filter10" data-open={expanded}>
        <label>
          <Search size={17} />
          <input
            type="search"
            aria-label={t('Find a run', 'Chercher une partie')}
            placeholder={t('Player or run ID', 'Joueur ou numéro')}
            value={filters.q || ''}
            onChange={(e) => change('q', e.target.value)}
          />
        </label>
        {option('agent', t('All agents', 'Tous les agents'))}
        {option('model', t('All models', 'Modèles'))}
        {option('reasoning', t('Reasoning', 'Raisonnement'))}
        <Pick
          label={policy}
          values={policyValues}
          value={filters.policy || ''}
          onChange={(v) => change('policy', v)}
        />
      </div>
      {isProfile ? (
        <Profiles key={seed+String(liveOnly)} liveOnly={liveOnly} original={original} grouped={panel === 'family'} seed={seed} runs={all} visible={players} loading={!!data.next} error={error} reset={reset} />
      ) : <>
      <h2>{t('Advanced analysis', 'Analyse avancée')}</h2>
      <div className="compareLinks13">
        {pair.length === 2 && (
          <a
            className="link8"
            href={href(
              '/map?case=' +
                seed +
                (original ? '&scores=original' : '') + '&compare=' +
                pair.map((r) => r.id).join(',') +
                '&year=' +
                (year + 2026),
            )}
          >
            {list.length === 2
              ? t('Compare on the map', 'Comparer sur la carte')
              : t(
                  'Compare the first two on the map',
                  'Comparer les deux premières sur la carte',
                )}{' '}
            <ArrowUpRight size={16} />
          </a>
        )}
      </div>
      {error && (
        <p role="alert">
          {t('Could not refresh results.', 'Actualisation impossible.')}{' '}
          <a href={href('/leaderboard?case=' + seed)}>
            {t('Retry', 'Réessayer')}
          </a>
        </p>
      )}
      {data.next && (
        <p role="status">
          {t('Loading more runs…', 'Chargement des autres parties…')}
        </p>
      )}
      {ordered.length > 0 ? (
        <>
          <Switches
            options={{
              time: t('Trajectory', 'Évolution'),
              score: t('Score breakdown', 'Détail du score'),
              scatter: t('Scatter plot', 'Nuage de points'),
            }}
            value={view}
            onChange={(v) => {
              switchView(v)
              emphasize(null)
            }}
            label={t('Chart view', 'Graphique')}
          />
          {view === 'score' ? (
            <ScoreChart
              rows={list}
              focus={focus}
              inspect={inspect}
              link={playLink}
            />
          ) : view === 'scatter' ? (
            <Scatter
              key={comparison.key}
              initialX={comparison.x}
              rows={ordered}
              pins={list}
              link={playLink}
            />
          ) : (
            <section className="chart10">
              <div className="main10">
                <Pick
                  label={t('Chart metric', 'Indicateur du graphique')}
                  values={selectLabels(names, fr)}
                  value={metric}
                  onChange={(v) => plot(+v)}
                />
                <RouteChart
                  rows={list}
                  metric={metric}
                  year={year}
                  setYear={setYear}
                  kind={kind}
                  highlight={highlight}
                />
                <Events
                  rows={list}
                  year={year}
                  setYear={setYear}
                  kind={kind}
                  mark={mark}
                />
              </div>
              <div className="legend10">
                <div>
                  <button
                    disabled={!year}
                    aria-label={t('Previous year', 'Année précédente')}
                    onClick={() => setYear(year - 1)}
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <b>{year + 2026}</b>
                  <button
                    disabled={year === 29}
                    aria-label={t('Next year', 'Année suivante')}
                    onClick={() => setYear(year + 1)}
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
                {list.map((r, j) => (
                  <a
                    href={
                      playLink(r).replace('&year=2055', '') +
                      '&year=' +
                      (year + 2026)
                    }
                    key={r.id}
                    onMouseEnter={() => emphasize(r.id)}
                    onMouseLeave={() => emphasize(null)}
                    onFocus={() => emphasize(r.id)}
                    onBlur={() => emphasize(null)}
                  >
                    <i
                      style={{
                        borderColor: colors[j],
                        borderStyle: r.baseline == null ? 'solid' : 'dashed',
                      }}
                    />
                    <span>
                      {label(r)}
                      {r.baseline == null && (
                        <small> #{r.id.slice(0, 6).toUpperCase()}</small>
                      )}
                    </span>
                    <strong>
                      {format(r.points[year][metric], metric, fr)}
                    </strong>
                    <Decision run={r} index={year} kind={kind} />
                  </a>
                ))}
              </div>
            </section>
          )}
          <Finding
            key={list.map((r) => r.id).join(',')}
            rows={list}
            jump={(f) => {
              if (f.kind === 'peak' || f.kind === 'growth') {
                setYear((f.year || 2055) - 2026)
                plot(f.kind === 'peak' ? 1 : 0)
                switchView('time')
              } else {
                inspect(f.r.id)
                switchView('score')
              }
              document
                .querySelector('.views11')
                ?.scrollIntoView({ block: 'nearest' })
            }}
          />
        </>
      ) : (
        <p className="empty10" hidden={!data.entries.length}>
          {t('No matching runs.', 'Aucune partie correspondante.')}{' '}
          <button onClick={reset}>
            {t('Clear filters', 'Effacer les filtres')}
          </button>
        </p>
      )}
      <div className="title10">
        <h2>
          {players.length}{' '}
          {players.length === 1
            ? t('player run', 'partie publiée')
            : t('player runs', 'parties publiées')}
        </h2>
        {(custom || Object.values(filters).some(Boolean)) && (
          <button onClick={reset}>
            {t('Reset comparison', 'Réinitialiser')}
          </button>
        )}
        <a href={href('/methodology#scoring')}>
          {t('How scoring works', 'Calcul du score')} <ArrowUpRight size={15} />
        </a>
      </div>
      <p>
        {t(
          'Select up to five runs for charts and findings. Open a name to replay the run.',
          'Sélectionnez jusqu’à cinq parties à comparer. Cliquez sur un nom pour revoir la partie.',
        )}
      </p>
      <Switches
        compact
        options={selectLabels(presets, fr)}
        label={t('Table columns', 'Colonnes du tableau')}
        value={preset}
        onChange={(v) => {
          choose(v)
          sort(['score', -1])
          go(0)
        }}
      />
      {(preset === 'activity' || preset === 'timing') && (
        <p className="timing13">
          {t(
            'Time runs from connection to the last accepted budget, including idle time but excluding pauses. A dash means the run lacks a full record.',
            'Le temps va de la connexion au dernier budget validé, inactivité comprise et pauses déduites. Un tiret indique un suivi incomplet ou absent.',
          )}{' '}
          <button
            onClick={() => {
              compare({
                key: comparison.key + 1,
                x: preset === 'activity' ? 'previews' : 'firstMs',
              })
              switchView('scatter')
              document
                .querySelector('.views11')
                ?.scrollIntoView({ block: 'start' })
            }}
          >
            {preset === 'activity'
              ? t('Plot previews vs score', 'Comparer simulations et score')
              : t(
                  'Plot time to first budget vs score',
                  'Comparer délai du premier budget et score',
                )}{' '}
            ↑
          </button>
        </p>
      )}
      <div className="mobileSort10">
        <Pick
          label={t('Sort by', 'Trier par')}
          values={sortLabels}
          value={order[0]}
          onChange={(v) => {
            sort([v, -1])
            go(0)
          }}
        />
        <button
          aria-label={t('Reverse order', 'Inverser le tri')}
          onClick={() => {
            sort([order[0], -order[1]])
            go(0)
          }}
        >
          {order[1] < 0 ? <ArrowDown size={17} /> : <ArrowUp size={17} />}
        </button>
      </div>
      <div className="columns10">
        <span>{t('Rank · Player and agent', 'Rang · Joueur et agent')}</span>
        {header('score', t('Adj. trips/day', 'Trajets aj./j'))}
        {cols.map((k) => header(k, sortLabels[k]))}
      </div>
      {players.slice(current * pageSize, (current + 1) * pageSize).map(row)}
      {!players.length && !filters.policy && !error && !data.entries.length && (
        <p>
          {t('No player scores yet.', 'Aucun score publié pour le moment.')}{' '}
          <a href={href('/play')}>
            {t('Play this scenario', 'Jouer ce scénario')}
          </a>
        </p>
      )}
      {last > 0 && (
        <div className="pages10">
          <button disabled={!current} onClick={() => go(current - 1)}>
            {t('Previous', 'Précédent')}
          </button>
          {current + 1} / {last + 1}
          <button disabled={current === last} onClick={() => go(current + 1)}>
            {t('Next', 'Suivant')}
          </button>
        </div>
      )}
      <details className="rules11">
        <summary>
          {t(
            'Badge rules and metric definitions',
            'Badges et définitions des indicateurs',
          )}
        </summary>
        {Object.entries(styles).map(([k, v]) => (
          <div key={k}>
            <strong>{v[+fr]}</strong> · {v[3 + Number(fr)]}
          </div>
        ))}
        <p>
          {t(
            'Rider metrics average 30 representative days unless a year is shown. Waiting time adds up all passengers’ hours. Refusals count trips with at least one failed boarding. Capital spend totals 30 annual budgets in 2026 euros. Custom lines count starts. Fare and service columns count years with a lower ticket price or an edited frequency.',
            'Sauf mention d’une année, les indicateurs voyageurs sont des moyennes sur 30 journées types. L’attente cumule les heures de tous les voyageurs. Chaque trajet avec au moins un refus compte une fois. Les investissements cumulent 30 budgets en euros de 2026. Les lignes sur mesure sont comptées au lancement. Les deux dernières colonnes de stratégie comptent les années de baisse effective du ticket et de modification des fréquences.',
          )}
        </p>
      </details>
      <p className="caption10">
        {t(
          'Scores are adjusted daily trips over 30 years. Projects count starts. Ranks stay fixed within each scenario. Agent details and strategy notes are self-reported.',
          'Le score mesure les trajets quotidiens ajustés sur 30 ans. Les projets sont comptés au lancement. Les rangs restent ceux du scénario. Les agents déclarent leurs réglages et rédigent les notes de stratégie.',
        )}
      </p>
      </>}
      </>}
    </div>
  )
}
