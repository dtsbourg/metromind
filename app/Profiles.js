'use client'

import { RunTags } from './CasePicker'
import { globalBoard, modeName } from '../lib/caseNames.mjs'
import { lab } from '../sim/cases.mjs'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, ChevronDown, GitCompare, Info, X } from 'lucide-react'
import { useLocale } from './locale'
import Agent, { AgentLogo } from './Agent'
import { example, profileFormat } from './ResultTools'
import { numberBadge } from '../lib/metro.mjs'
import {
  profiles,
  profileColumns,
  orderProfiles,
  annualProfile,
  familyGroups,
  opening,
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

function useCopy() {
  const { fr, href } = useLocale()
  const t = (a, b) => (fr ? b : a)
  const { num, money, wait, value, labels } = profileFormat(fr)
  const annual = [
    (v) => num(v, 0),
    value[1],
    wait,
    value[3],
    money,
    money,
    value[1],
  ]
  function delta(v, j) {
    if (Math.abs(v) < 1e-8) return '0'
    const a = Math.abs(v)
    const s =
      (j === 1 || j === 6) && a < 0.005
        ? '<' + value[1](0.01)
        : (j === 4 || j === 5) && a < 0.05
          ? '<' + money(0.1)
          : j === 2
            ? num(a * 60, a * 60 < 0.5 ? 2 : 0) + ' s'
            : j === 3
              ? (a < 0.005 ? '<' + num(0.01) : num(a)) + ' pp'
              : annual[j](a)
    return (v > 0 ? '+' : '−') + s
  }
  const details = [
    t(
      'Sort by index rank. Metric ranks use unrounded values across all runs in the scenario.',
      'Trier selon l’indice. Les rangs utilisent les valeurs non arrondies de toutes les parties du scénario.',
    ),
    t(
      'Average completed trips per simulated weekday over 30 years, minus financial and maintenance penalties.',
      'Moyenne des trajets terminés par jour de semaine simulé sur 30 ans, après pénalités financières et d’entretien.',
    ),
    t(
      'Average single ticket over 30 years compared with €2.55. Ticket and Navigo follow one price index and count once in the score.',
      'Prix moyen du ticket sur 30 ans comparé à 2,55 €. Le ticket et le Navigo suivent le même indice tarifaire et comptent une seule fois dans le score.',
    ),
    t(
      'Average queue time per attempted trip, including abandoned trips. The simulated 2026 reference is 6 min 04 s.',
      'Attente moyenne par trajet tenté, abandons compris. Référence simulée en 2026 de 6 min 04 s.',
    ),
    t(
      'Share of trips with at least one denied boarding. Change in percentage points from the simulated 2026 rate of 1.53%.',
      'Part des trajets avec au moins un refus. Écart en points de pourcentage par rapport au taux simulé de 1,53 % en 2026.',
    ),
    t(
      'Average number of other original stations reachable in 30 minutes at 08:30 with room on board. In v0.24, 75% comes from the annual average and 25% from 2055. Earlier versions use 2055 alone.',
      'Nombre moyen d’autres stations du réseau initial accessibles en 30 min à 8 h 30 (75 % de la moyenne annuelle et 25 % de 2055 en v0.24, uniquement 2055 auparavant), hors saturation.',
    ),
    t(
      'Debt at the end of 2055. A minus sign means debt fell below the initial €13.2431B.',
      'Dette fin 2055. Un signe moins indique une baisse par rapport aux 13,2431 Md€ de départ.',
    ),
    t(
      'Steady in the Classic base case scores 100. Expand a row to see how each outcome contributes.',
      'La stratégie stable du scénario Classique de référence vaut 100. Dépliez une ligne pour voir le détail.',
    ),
  ]
  const passInfo = t(
    'Mean monthly Navigo price over 30 years compared with €90.80 in 2026. It moves with the single ticket, so there is no additional score weight.',
    'Prix mensuel moyen du forfait Navigo sur 30 ans, comparé à 90,80 € en 2026. Il suit le prix du ticket sans pondération supplémentaire.',
  )
  return {
    t,
    fr,
    href,
    num,
    labels,
    details,
    value,
    annual,
    money,
    delta,
    passInfo,
  }
}

function Change({ metric, amount, copy }) {
  const diff = amount - opening[metric]
  const text = copy.delta(diff, metric)
  const better = metric === 0 ? diff > 0 : diff < 0
  return (
    <small
      className={
        metric === 5 || text === '0' ? '' : better ? 'improved' : 'worse'
      }
    >
      {text}
    </small>
  )
}

function Hint({ label, children, sort, direction, info }) {
  const id = useId()
  const [open, set] = useState(false)
  const target = useRef(null)
  function show() {
    const box = target.current.getBoundingClientRect()
    const width = Math.min(278, window.innerWidth - 30)
    const offset = Math.max(
      12 - box.left,
      Math.min(
        -width / 2 + box.width / 2,
        window.innerWidth - 12 - width - box.left,
      ),
    )
    set({
      left: offset,
      width,
      ...(window.innerHeight - box.bottom > 145
        ? { top: '100%' }
        : { bottom: '100%' }),
    })
  }
  return (
    <span className="pfHint" ref={target}>
      {sort && (
        <button
          type="button"
          className="pfSort"
          aria-pressed={!!direction}
          onClick={sort}
        >
          {label}
          {direction && <span>{direction > 0 ? '↑' : '↓'}</span>}
        </button>
      )}
      <button
        type="button"
        onMouseEnter={show}
        onMouseLeave={() => set(false)}
        aria-label={sort ? info : label}
        aria-expanded={!!open}
        aria-describedby={open ? id : undefined}
        onFocus={show}
        onBlur={() => set(false)}
        onClick={show}
        onKeyDown={(e) => {
          if (e.key === 'Escape') set(false)
        }}
      >
        {!sort && label + ' '}
        <Info size={14} />
      </button>
      {open && (
        <span role="tooltip" id={id} style={open}>
          {children}
        </span>
      )}
    </span>
  )
}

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
  const { t, labels, annual, num, href, details } = copy
  const { run, parts, index, years } = row
  const current = years[year]
  const lines = [
    t('Trips/day', 'Trajets/j'),
    ...labels.slice(1, 4),
    t('Debt', 'Dette'),
    t('Investment', 'Investissement'),
    'Navigo',
  ]
  const tips = [
    t(
      'Completed trips on the simulated weekday before penalties.',
      'Trajets terminés le jour simulé avant pénalités.',
    ),
    t('Single ticket price that year.', 'Prix unitaire cette année-là.'),
    details[3],
    details[4],
    t(
      'Year-end debt compared with €13.2431B at the start of 2026.',
      'Dette de fin d’année comparée aux 13,2431 Md€ de début 2026.',
    ),
    t(
      'Investment that year compared with the opening 2026 budget, excluding debt principal.',
      'Investissement de l’année comparé au budget initial de 2026 hors remboursement du capital.',
    ),
    t(
      'Monthly Navigo price that year compared with €90.80.',
      'Tarif mensuel Navigo de l’année comparé à 90,80 €.',
    ),
  ]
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
      <div className="pfTrack pfTime">
        <span>{t('Year', 'Année')}</span>
        <label>
          <span>2026</span>
          <span>2055</span>
          <input
            type="range"
            min={2026}
            max={2055}
            value={year + 2026}
            aria-label={t('Year for ', 'Année pour ') + run.alias}
            onChange={(e) => change(+e.target.value - 2026)}
          />
        </label>
        <output>{2026 + year}</output>
        <small>{t('Δ vs 2026', 'Δ / 2026')}</small>
      </div>
      {[0, 1, 6, 2, 3, 4, 5].map((j) => {
        const label = lines[j]
        const [lo, hi] = scales[j]
        const x = (i) => (100 * i) / 29
        const y = (v) => (lo === hi ? 20 : 34 - (28 * (v - lo)) / (hi - lo))
        const v = current[j]
        return (
          <div className="pfTrack" key={label}>
            <Hint label={label}>{tips[j]}</Hint>
            <div
              className="pfLine"
              onClick={(e) => {
                const b = e.currentTarget.getBoundingClientRect()
                change(Math.round((29 * (e.clientX - b.left)) / b.width))
              }}
            >
              <svg
                viewBox="0 0 100 40"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <polyline
                  points={years.map((a, k) => x(k) + ',' + y(a[j])).join(' ')}
                  fill="none"
                  stroke="currentColor"
                  strokeLinejoin="round"
                  strokeWidth={2.3}
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <span style={{ left: x(year) + '%' }}>
                <i style={{ top: y(v) }} />
              </span>
            </div>
            <b>{annual[j](v)}</b>
            <Change metric={j} amount={v} copy={copy} />
          </div>
        )
      })}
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
  const copy = useCopy()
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
  const scales = expanded.length
    ? expanded[0].years[0].map((_, j) => {
        const data = expanded.flatMap((r) => r.years.map((p) => p[j]))
        return [Math.min(...data), Math.max(...data)]
      })
    : []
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
