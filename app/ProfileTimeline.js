import { useId, useRef, useState } from 'react'
import { Info } from 'lucide-react'
import { useLocale } from './locale'
import { profileFormat } from './ResultTools'
import { opening } from '../lib/profiles.mjs'
import './profiles.css'

export function useProfileCopy() {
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

export function Change({ metric, amount, copy }) {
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

export function Hint({ label, children, sort, direction, info }) {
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

export function timelineScales(series) {
  if (!series.length) return []
  const points = series.flat()
  return points[0].map((_, j) => {
    const values = points.map((point) => point[j])
    return [Math.min(...values), Math.max(...values)]
  })
}

export function ProfileTimeline({
  years,
  name,
  year,
  change,
  scales,
  copy,
  metrics = [0, 1, 6, 2, 3, 4, 5],
}) {
  const { t, labels, annual, details } = copy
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
    <>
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
            aria-label={t('Year for ', 'Année pour ') + name}
            onChange={(e) => change(+e.target.value - 2026)}
          />
        </label>
        <output>{2026 + year}</output>
        <small>{t('Δ vs 2026', 'Δ / 2026')}</small>
      </div>
      {metrics.map((j) => {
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
                change(
                  Math.min(
                    29,
                    Math.max(
                      0,
                      Math.round((29 * (e.clientX - b.left)) / b.width),
                    ),
                  ),
                )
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
    </>
  )
}
