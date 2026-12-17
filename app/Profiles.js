'use client'

import { RunTags } from './CasePicker'
import { globalBoard, modeName } from '../lib/caseNames.mjs'
import { lab } from '../sim/cases.mjs'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, ChevronDown, GitCompare, X } from 'lucide-react'
import {
  ProfileTimeline,
  useProfileCopy,
  Change,
  Hint,
  timelineScales,
} from './ProfileTimeline'
import Agent, { AgentLogo } from './Agent'
import { example } from './ResultTools'
import { numberBadge } from '../lib/metro.mjs'
import {
  profiles,
  profileColumns,
  orderProfiles,
  annualProfile,
  familyGroups,
} from '../lib/profiles.mjs'
import './profiles.css'

const palette = [
  '#007369',
  '#923278',
  '#2760ba',
  '#c64815',
  '#6842a2',
  '#826312',
  '#427b29',
]
const colors = new Map([
  ['GPT', palette[0]],
  ['Claude', palette[1]],
  ['Gemini', palette[2]],
  ['Mistral', palette[3]],
  ['Qwen', palette[4]],
  ['', '#536382'],
])
const color = (name) =>
  colors.get(name) || palette[name.charCodeAt(0) % palette.length]

function ProfilePlot({
  all,
  selected,
  tones,
  hover,
  highlight,
  copy,
  grouped,
  showFamily,
}) {
  const { t, labels, value } = copy
  const ref = useRef(null)
  const [width, resize] = useState(0)
  useEffect(() => {
    const observer = new ResizeObserver(([e]) => {
      resize(e.contentRect.width)
      e.target.parentElement.style.setProperty(
        '--plot-height',
        e.target.offsetHeight + 'px',
      )
    })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  const tight = width < 570
  const pad = tight ? 29 : 70
  const height = tight ? 147 : 164
  const names = tight
    ? [t('Trips/d', 'Traj./j'), ...labels.slice(1)]
    : [
        labels[0],
        t('Mean ticket price', 'Ticket moyen'),
        t('Wait per trip', 'Attente par trajet'),
        t('Refusal rate', 'Taux de refus'),
        t('30 min reach', 'Accès en 30 min'),
      ]
  const domain = labels.map((_, i) => {
    const step = [100000, 0.1, 0.1, 1, 1][i]
    const points = all.map((row) => row.axes[i])
    const lo = Math.floor(Math.min(...points) / step) * step
    const hi = Math.max(lo + step, Math.ceil(Math.max(...points) / step) * step)
    return i === 0 || i === 4 ? [hi, lo] : [lo, hi]
  })
  const x = (j) => pad + ((width - 2 * pad) * j) / 4
  const y = (j, v) =>
    58 + (height * (v - domain[j][0])) / (domain[j][1] - domain[j][0])
  const focus = all.find((row) => row.run.id === hover)
  const chosen = focus
    ? [focus, ...selected.filter((r) => r !== focus)]
    : hover?.family !== undefined && all.some((r) => r.family === hover.family)
      ? all.filter((row) => row.family === hover.family)
      : selected
  const path = (row) =>
    row.axes
      .map((v, i) => {
        const b = y(i, v)
        if (!i) return 'M' + x(i) + ' ' + b
        const a = y(i - 1, row.axes[i - 1]),
          d = (x(i) - x(i - 1)) / 3
        return (
          'C' +
          (x(i - 1) + d) +
          ' ' +
          a +
          ' ' +
          (x(i) - d) +
          ' ' +
          b +
          ' ' +
          x(i) +
          ' ' +
          b
        )
      })
      .join(' ')
  const compact = grouped
  const legend = compact
    ? [...new Map(selected.map((row) => [row.family, row])).values()]
    : selected
  return (
    <div className="pfPlot" ref={ref}>
      {width > 0 && (
        <svg
          width="100%"
          height={height + 90}
          role="img"
          aria-label={t(
            'Performance profiles. Higher is better on each axis.',
            'Profils de performance. Le meilleur résultat de chaque axe est en haut.',
          )}
        >
          {names.map((name, j) => (
            <g key={j}>
              <text x={x(j)} y={17} className="pfAxis">
                {name}
              </text>
              <text x={x(j)} y={37}>
                {value[j](domain[j][0])}
              </text>
              <line
                x1={x(j)}
                x2={x(j)}
                y1={49}
                y2={height + 66}
                stroke="#14264b40"
              />
              <text x={x(j)} y={height + 84}>
                {value[j](domain[j][1])}
              </text>
            </g>
          ))}
          {all.map((row) => (
            <path
              key={row.run.id}
              d={path(row)}
              stroke="#8290a2"
              strokeWidth={1.5}
              opacity=".26"
              fill="none"
            />
          ))}
          {chosen
            .slice()
            .reverse()
            .map((row) => (
              <g
                key={row.run.id}
                opacity={focus && focus !== row ? 0.36 : 1}
                style={{ color: tones.get(row) || color(row.family) }}
              >
                <path
                  d={path(row)}
                  stroke="currentColor"
                  strokeWidth={chosen.length > 5 ? 2 : 3.5}
                  fill="none"
                  strokeDasharray={
                    !focus && row === selected[0] && selected.length === 3
                      ? '10 4'
                      : undefined
                  }
                />
                {row.axes.map((v, i) => (
                  <circle
                    key={i}
                    cx={x(i)}
                    cy={y(i, v)}
                    r={chosen.length > 5 ? 3 : 4.5}
                    stroke="currentColor"
                    strokeWidth="2.5"
                    fill="#fffdf3"
                  >
                    <title>
                      {row.run.alias} · {labels[i]} {value[i](v)}
                    </title>
                  </circle>
                ))}
              </g>
            ))}
        </svg>
      )}
      <div className="pfLegend">
        {legend.map(({ family, run, rank, name }, i) => (
          <button
            key={run.id}
            type="button"
            style={{ '--tone': tones.get(legend[i]) }}
            onMouseEnter={() => highlight(compact ? { family } : run.id)}
            onMouseLeave={() => highlight(null)}
            onFocus={() => highlight(compact ? { family } : run.id)}
            onBlur={() => highlight(null)}
            onClick={() =>
              compact
                ? showFamily(family)
                : document.getElementById('run-' + run.id)?.focus()
            }
          >
            <i />
            {compact && <AgentLogo model={family} />}
            {compact
              ? family || t('Unreported', 'Non renseigné')
              : '#' +
                rank +
                ' ' +
                (legend.some(
                  (r) => r.run !== run && r.name === name && r.rank === rank,
                )
                  ? (name || run.alias) + ' · ' + run.alias
                  : name || t('Unreported', 'Non renseigné'))}
            {!compact && run.replayedFrom && t(' · Replay', ' · Rejeu')}
          </button>
        ))}
        {all.length > selected.length && (
          <span
            className="pfOther"
            style={
              focus && !selected.includes(focus)
                ? { '--tone': color(focus.family) }
                : undefined
            }
          >
            <i />
            {focus && !selected.includes(focus)
              ? '#' + focus.rank + ' ' + (focus.name || focus.run.alias)
              : t('Other runs', 'Autres parties')}
          </span>
        )}
      </div>
    </div>
  )
}

function History({ row, year, change, scales, copy }) {
  const { t, labels, num, href } = copy
  const { run, parts, index, years } = row
  return (
    <div className="pfHistory" id={'detail-' + run.id}>
      <div className="pfMeta">
        <strong>
          {run.alias} · #{row.rank}
        </strong>
        <Agent profile={run} example={run.id === example} />
        {run.mapId && (
          <small>
            {t(
              'v0.24 replay · Project starts omitted',
              'Rejeu v0.24 · Projets écartés',
            )}{' '}
            {run.omittedStarts}
          </small>
        )}
        {run.exploration && (
          <small>
            {run.exploration.previews} {t('budget previews', 'budgets testés')}{' '}
            · {run.exploration.quotes} {t('line quotes', 'devis')}{' '}
            {lab(run.seed) ||
            run.exploration.evaluations ||
            run.exploration.forecasts
              ? ' · ' +
                run.exploration.evaluations +
                ' ' +
                t('alternatives', 'variantes') +
                ' · ' +
                run.exploration.forecasts +
                ' ' +
                t('forecasts', 'projections')
              : null}
          </small>
        )}
        <a
          href={href(
            '/map?entry=' + (run.mapId ?? run.id) + '&year=' + (year + 2026),
          )}
        >
          {t('Replay', 'Revoir la partie')} <ArrowUpRight size={16} />
        </a>
        <a
          href={href(
            run.mapId
              ? '/map?entry=' + run.id
              : run.originalId
                ? '/leaderboard?case=11#run-' + run.originalId
                : '/gallery?entry=' + run.id,
          )}
        >
          {run.mapId
            ? t('Original run', 'Partie d’origine')
            : run.originalId
              ? t('Original Classic run', 'Partie Classique d’origine')
              : t('Highlights', 'Temps forts')}{' '}
          <ArrowUpRight size={16} />
        </a>
      </div>
      <ProfileTimeline
        years={years}
        name={run.alias}
        year={year}
        change={change}
        scales={scales}
        copy={copy}
      />
      <details>
        <summary>
          {t('Score breakdown', 'Détail de l’indice')} · {num(index)}
        </summary>
        <div className="pfParts">
          <span>
            {t('Steady', 'Stable')}
            <b>100</b>
          </span>
          {labels.map((label, i) => (
            <span key={label}>
              {i === 1 ? t('Affordability', 'Tarifs') : label}
              <b>
                {parts[i] > 0.005 ? '+' : ''}
                {num(Math.abs(parts[i]) < 0.005 ? 0 : parts[i])}
              </b>
            </span>
          ))}
        </div>
      </details>
    </div>
  )
}

export default function Profiles({
  seed,
  grouped,
  liveOnly,
  original,
  runs,
  visible,
  loading,
  error,
  reset,
}) {
  const copy = useProfileCopy()
  const { t, href, labels, details, num, value, money } = copy
  const [family, group] = useState(null)
  const [{ key, reverse }, sortBy] = useState({ key: 'index', reverse: false })
  const comparing = key !== 'rank' && key !== 'index'
  const [open, expand] = useState([])
  const [picks, pick] = useState(null)
  const [collapsed, collapse] = useState([])
  const [hover, highlight] = useState(null)
  const [year, change] = useState(29)
  const ranked = useMemo(() => {
    if (loading || !runs.every((r) => Number.isFinite(r.reach))) return null
    const access = Object.fromEntries(runs.map((r) => [r.id, r.reach]))
    return profiles(runs, access, copy.fr)
  }, [runs, loading, copy.fr])
  useEffect(() => {
    if (!ranked) return
    const target = location.hash.match(/^#run-([a-f0-9]{24})$/)?.[1]
    if (!target || !ranked.some((row) => row.run.id === target)) return
    if (grouped) group(ranked.find((row) => row.run.id === target).family)
    expand([target])
    const frame = requestAnimationFrame(() =>
      document
        .getElementById('run-' + target)
        ?.scrollIntoView({ block: 'center' }),
    )
    return () => cancelAnimationFrame(frame)
  }, [!!ranked, grouped])
  if (error || (!loading && !ranked))
    return (
      <p role="alert">
        {t('Could not load profiles.', 'Chargement des profils impossible.')}{' '}
        <button onClick={() => location.reload()}>
          {t('Retry', 'Réessayer')}
        </button>
      </p>
    )
  if (!runs.length && !loading)
    return (
      <p>
        {t('No published runs yet.', 'Aucune partie publiée pour le moment.')}{' '}
        <a href={href('/play')}>{t('Play', 'Jouer')}</a>
      </p>
    )
  if (!visible.length && !loading)
    return (
      <p>
        {t('No matches.', 'Aucun résultat.')}{' '}
        <button onClick={reset}>
          {t('Clear filters', 'Effacer les filtres')}
        </button>
      </p>
    )
  if (loading || !ranked)
    return <p role="status">{t('Loading runs…', 'Chargement des parties…')}</p>
  const idsShown = new Set(visible.map((r) => r.id))
  const rows = orderProfiles(ranked, key, reverse).filter((row) =>
    idsShown.has(row.run.id),
  )
  const groups = familyGroups(rows.slice().sort((a, b) => b.index - a.index))
  const active = grouped && groups.find((g) => g.name === family)
  const familyRows = active ? rows.filter((r) => r.family === family) : []
  const defaults = grouped
    ? active
      ? familyRows
      : groups.map((g) => g.list[0])
    : rows.slice(0, 3)
  // Keep A/B stable when the user sorts. Never silently substitute a filtered run.
  const pair = picks?.every((id) => idsShown.has(id))
    ? picks.map((id) => rows.find((row) => row.run.id === id))
    : null
  const selected = pair || defaults
  // A metric can put three runs from the same family on the podium.
  const tones = new Map()
  const used = new Set()
  const baseColors = selected.map((row) => color(row.family))
  for (const row of selected) {
    const base = color(row.family)
    const tone = used.has(base)
      ? palette.find((c) => !used.has(c) && !baseColors.includes(c)) || base
      : base
    tones.set(row, tone)
    used.add(tone)
  }
  const tableRows = pair ? rows.filter((r) => picks.includes(r.run.id)) : rows
  const expanded = (pair ? tableRows : grouped ? active?.list || [] : rows)
    .filter((r) =>
      pair ? !collapsed.includes(r.run.id) : open.includes(r.run.id),
    )
    .map((r) => ({
      ...r,
      years: r.run.points.map((p, i) => [...annualProfile(p), r.passes[i]]),
    }))
  const scales = timelineScales(expanded.map((r) => r.years))
  const headers = [
    t('Rank · Model', 'Rang · Modèle'),
    ...labels.slice(0, 2),
    'Navigo',
    ...labels.slice(2),
    t('Debt · 2055', 'Dette · 2055'),
    t('Index', 'Indice'),
  ]
  const tips = [...details.slice(0, 3), copy.passInfo, ...details.slice(3)]
  function renderRows(list) {
    return (
      <>
        <div className="pfGrid pfHead">
          {headers.map((label, i) => {
            const [column, , best] = profileColumns[i]
            return (
              <Hint
                key={column}
                label={label}
                info={t('About ', 'À propos de ') + label}
                sort={(event) => {
                  const first =
                    event.currentTarget.closest('.pfHead').nextElementSibling
                  if (
                    first.getBoundingClientRect().top <
                    event.currentTarget.getBoundingClientRect().top
                  ) {
                    first
                      .querySelector('.pfRow')
                      .scrollIntoView({ block: 'start' })
                  }
                  sortBy({ key: column, reverse: column === key && !reverse })
                  highlight(null)
                }}
                direction={column === key ? best * (reverse ? -1 : 1) : null}
              >
                {tips[i]}
              </Hint>
            )
          })}
        </div>
        {list.map((row) => {
          const { run, rank, indexRank, axes, index, family, name } = row
          const gain = indexRank - rank
          const debt = run.points.at(-1)[3],
            id = run.id
          const detail = expanded.find((r) => r.run.id === id)
          return (
            <div
              className="pfRecord"
              key={id}
              style={{ '--tone': tones.get(row) || color(family) }}
            >
              <button
                className="pfGrid pfRow"
                id={'run-' + id}
                aria-expanded={!!detail}
                aria-controls={detail ? 'detail-' + id : undefined}
                onMouseEnter={() => highlight(id)}
                onMouseLeave={() => highlight(null)}
                onFocus={() => highlight(id)}
                onBlur={() => highlight(null)}
                onClick={() =>
                  pair
                    ? collapse(
                        detail
                          ? [...collapsed, id]
                          : collapsed.filter((k) => k !== id),
                      )
                    : expand(
                        detail ? open.filter((k) => k !== id) : [...open, id],
                      )
                }
              >
                <span className="pfPerson">
                  <b style={numberBadge(rank)}>{rank}</b>
                  {comparing && (
                    <span
                      className="pfShift"
                      title={
                        t('Index rank', 'Rang selon l’indice') +
                        ' #' +
                        indexRank
                      }
                    >
                      <small>#{indexRank}</small>
                      <small
                        className={
                          gain > 0 ? 'improved' : gain < 0 ? 'worse' : ''
                        }
                      >
                        {gain ? (gain > 0 ? '↑' : '↓') + Math.abs(gain) : '–'}
                      </small>
                    </span>
                  )}
                  <span>
                    <strong>
                      <AgentLogo name={family} model={run.agent} />
                      {name || t('Unreported', 'Non renseigné')}
                    </strong>
                    <small>
                      {run.alias}
                      {run.agent && run.agent !== name && ' · ' + run.agent}
                    </small>
                    <RunTags
                      run={run}
                      seed={run.seed}
                      version={seed === globalBoard}
                    />
                    {run.replayedFrom && (
                      <small className="replayed23">
                        {t('Classic replay', 'Rejeu Classique')}
                      </small>
                    )}
                    {run.playMode && (
                      <small>
                        {run.playMode === 'agent'
                          ? t('Agent start', 'Lancement par agent')
                          : t('Player intervention', 'Intervention du joueur')}
                      </small>
                    )}
                  </span>
                </span>
                {[0, 1, 6, 2, 3, 4].map((i, k) => {
                  const v = i === 6 ? row.pass : axes[i]
                  return (
                    <span key={i} className={i === 0 ? 'pfTrips' : undefined}>
                      <small className="pfMobile">{headers[k + 1]}</small>
                      {i === 6 ? value[1](v) : value[i](v)}
                      {i !== 0 && i !== 4 && (
                        <Change metric={i} amount={v} copy={copy} />
                      )}
                    </span>
                  )
                })}
                <span>
                  <small className="pfMobile">{headers[7]}</small>
                  {money(debt)}
                  <Change metric={4} amount={debt} copy={copy} />
                </span>
                <strong className="pfIndex">{num(index)}</strong>
                <ChevronDown size={18} />
              </button>
              {detail && (
                <History
                  row={detail}
                  year={year}
                  change={change}
                  scales={scales}
                  copy={copy}
                />
              )}
            </div>
          )
        })}
      </>
    )
  }
  const min = Math.min(...rows.map((r) => r.index)),
    max = Math.max(...rows.map((r) => r.index))
  const position = (n) => (min === max ? 50 : (100 * (n - min)) / (max - min))
  return (
    <section className="profiles">
      <div className="pfTools">
        <strong>
          {pair
            ? t('Compare runs', 'Comparer deux parties')
            : active
              ? active.name || t('Unreported', 'Non renseigné')
              : grouped
                ? t('Best run per family', 'Meilleure partie par famille')
                : t('Model profiles', 'Profils des modèles')}
        </strong>
        <div className="pfActions">
          <small>
            {rows.length}{' '}
            {rows.length === 1 ? t('run', 'partie') : t('runs', 'parties')} ·
            2026–2055
          </small>
          {rows.length > 1 && (
            <button
              type="button"
              aria-expanded={!!pair}
              onClick={() => {
                pick(
                  pair
                    ? null
                    : (defaults.length >= 2 ? defaults : rows)
                        .slice(0, 2)
                        .map((r) => r.run.id),
                )
                collapse([])
                highlight(null)
              }}
            >
              {pair ? <X size={17} /> : <GitCompare size={17} />}
              {pair
                ? t('Exit comparison', 'Quitter la comparaison')
                : t('Compare', 'Comparer')}
            </button>
          )}
        </div>
      </div>
      {pair && (
        <div className="pfPick">
          {pair.map((row, i) => (
            <label key={i}>
              <b style={{ color: tones.get(row) }}>{i ? 'B' : 'A'}</b>
              <select
                aria-label={t('Run ', 'Partie ') + (i ? 'B' : 'A')}
                value={row.run.id}
                onChange={(event) => {
                  pick(
                    picks.map((id, n) => (n === i ? event.target.value : id)),
                  )
                  collapse([])
                  highlight(null)
                }}
              >
                {rows.map(({ run, rank, name }) => (
                  <option
                    key={run.id}
                    value={run.id}
                    disabled={run.id === picks[1 - i]}
                  >
                    #{rank} · {name || t('Unreported', 'Non renseigné')} ·{' '}
                    {run.alias}
                    {seed === globalBoard &&
                      ' · ' + modeName(run.seed, copy.fr)}
                    {run.replayedFrom && t(' · Replay', ' · Rejeu')} #
                    {run.id.slice(0, 6).toUpperCase()}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      )}
      <ProfilePlot
        grouped={!pair && grouped && !active}
        showFamily={(name) => {
          group(name)
          expand([])
          highlight(null)
          requestAnimationFrame(() =>
            document.getElementById('family-' + name)?.focus(),
          )
        }}
        all={rows}
        selected={selected}
        tones={tones}
        hover={hover}
        highlight={highlight}
        copy={copy}
      />
      <div className="pfFoot">
        <span>
          {comparing && (pair || !grouped || active)
            ? t(
                'Circle = metric rank · # = index rank · Arrows show places gained or lost',
                'Cercle = rang du critère · # = rang selon l’indice · Flèches = places gagnées ou perdues',
              )
            : t(
                'Higher is better on each axis · Changes vs the 2026 network',
                'Meilleurs résultats en haut · Écarts par rapport au réseau de 2026',
              )}
        </span>
        {selected.length > 1 && (
          <a
            href={href(
              '/map?case=' +
                seed +
                (original ? '&scores=original' : '') +
                '&compare=' +
                selected
                  .slice(0, 2)
                  .map((r) => r.run.id)
                  .join(',') +
                '&year=' +
                (year + 2026),
            )}
          >
            {pair
              ? t('Compare on map', 'Comparer sur la carte')
              : t(
                  'Compare first two on map',
                  'Comparer les deux premières sur la carte',
                )}{' '}
            <ArrowUpRight size={16} />
          </a>
        )}
      </div>
      {pair || !grouped ? (
        renderRows(tableRows)
      ) : (
        <>
          <div className="pfGroup pfHead">
            {[
              t('Family', 'Famille'),
              t('Runs', 'Parties'),
              t('Index range', 'Étendue'),
              t('Median', 'Médiane'),
            ].map((name, i) => (
              <Hint key={i} label={name}>
                {
                  [
                    t(
                      'Runs grouped by model family, across versions and agents.',
                      'Les parties sont regroupées par famille de modèles, toutes versions et tous agents confondus.',
                    ),
                    t(
                      'Published runs matching filters.',
                      'Parties publiées après filtrage.',
                    ),
                    t(
                      'Lowest and highest index. The dot is the median.',
                      'Indices minimum et maximum. Le point indique la médiane.',
                    ),
                    t(
                      'Middle index for this family.',
                      'Valeur centrale de cette famille.',
                    ),
                  ][i]
                }
              </Hint>
            ))}
          </div>
          {groups.map((g) => {
            const lo = g.list.at(-1).index,
              hi = g.list[0].index
            return (
              <div key={g.name}>
                <button
                  id={'family-' + g.name}
                  className="pfGroup"
                  style={{ '--tone': color(g.name) }}
                  aria-expanded={g === active}
                  onClick={() => {
                    group(g === active ? null : g.name)
                    expand([])
                    highlight(null)
                  }}
                >
                  <strong>
                    <AgentLogo model={g.name} />
                    {g.name || t('Unreported', 'Non renseigné')}
                  </strong>
                  <span>{g.list.length}</span>
                  <span className="pfSpread">
                    <small>{num(lo)}</small>
                    <span>
                      <i
                        style={{
                          left: position(lo) + '%',
                          width: position(hi) - position(lo) + '%',
                        }}
                      />
                      <b style={{ left: position(g.median) + '%' }} />
                    </span>
                    <small>{num(hi)}</small>
                  </span>
                  <b>{num(g.median)}</b>
                  <ChevronDown size={17} />
                </button>
                {g === active && renderRows(familyRows)}
              </div>
            )
          })}
        </>
      )}
      <div className="pfFoot">
        <span>
          {t(
            '100 = Steady policy in the Classic base case',
            '100 = stratégie stable du scénario Classique de référence',
          )}
        </span>
        <a
          href={href(
            '/leaderboard?case=' +
              seed +
              '&board=analysis&view=scatter' +
              (liveOnly ? '&live=1' : '') +
              (original ? '&scores=original' : ''),
          )}
        >
          {t('Advanced analysis', 'Analyse avancée')} <ArrowUpRight size={16} />
        </a>
      </div>
    </section>
  )
}
