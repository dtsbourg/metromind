import { duration } from '../lib/duration.mjs'
import { useState } from 'react'
import {
  ChartScatter,
  ChartNoAxesGantt,
  ChartLine,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Lightbulb,
  HardHat,
  Route,
  Ticket,
  Timer,
  Wrench,
} from 'lucide-react'
import { useLocale } from './locale'
import { colors, format, show, unique, Pick, selectLabels } from './ResultTools'
import {
  columns,
  value,
  styles,
  badges,
  eventAt,
  findings,
} from '../lib/insights.mjs'
import { topics } from '../lib/trace.mjs'

function useText() {
  const loc = useLocale()
  return { ...loc, t: (en, fr) => (loc.fr ? fr : en) }
}
const icons = {
  time: ChartLine,
  score: ChartNoAxesGantt,
  scatter: ChartScatter,
}
export function Switches({ options, value, onChange, label, compact }) {
  return (
    <div
      className={compact ? 'presets11' : 'views11'}
      role="group"
      aria-label={label}
    >
      {Object.entries(options).map(([key, title]) => {
        const Icon = icons[key]
        return (
          <button
            key={key}
            aria-pressed={value === key}
            onClick={() => onChange(key)}
          >
            {!compact && <Icon size={17} />}
            {title}
          </button>
        )
      })}
    </div>
  )
}
const marks = {
  designer: Route,
  builder: HardHat,
  fares: Ticket,
  service: Timer,
  upkeep: Wrench,
}
export function StyleMarks({ run }) {
  const { fr } = useText()
  return (
    <span className="marks11">
      {badges(run).map((k) => {
        const Icon = marks[k]
        return (
          <span key={k} data-style={k} title={styles[k][3 + Number(fr)]}>
            <Icon size={13} />
            {styles[k][+fr]}
          </span>
        )
      })}
    </span>
  )
}
const causes = {
  loanGap: ['Net debt growth', 'Hausse nette de la dette'],
  liquidity: ['Liquidity deficit', 'Manque de liquidités'],
  serviceGap: ['Debt service shortfall', 'Déficit du service de la dette'],
  repairs: [
    'Maintenance and fleet backlog',
    'Entretien et renouvellement en retard',
  ],
}
export function Finding({ rows, jump }) {
  const { fr, t, number: n } = useText()
  const items = findings(rows)
  const [index, set] = useState(0)
  const i = index % items.length,
    f = items[i],
    r = f.r
  const name = <b>{unique(r)}</b>
  let copy,
    action = t('See score', 'Voir le score')
  if (f.kind === 'finish')
    copy = (
      <>
        {name}
        {t(' finished 2055 with ', ' termine 2055 avec ')}
        <b>{n(f.delta)}</b>
        {t(' more daily trips than ', ' trajets de plus par jour que ')}
        <b>{unique(f.other)}</b>
        {t(' but scored ', ' mais obtient ')}
        <b>{n(f.gap)}</b>
        {t(' fewer points.', ' points de moins.')}
      </>
    )
  if (f.kind === 'loss')
    copy = (
      <>
        {name}
        {t(' lost ', ' perd ')}
        <b>{n(r.loss)}</b>
        {t(
          ' points in closing penalties. Largest deduction — ',
          ' points de pénalités. Premier poste — ',
        )}
        {causes[f.cause][+fr].toLowerCase()} ({n(r.costs[f.cause][1])}).
      </>
    )
  if (f.kind === 'growth') {
    action = t('See trips', 'Voir les trajets')
    copy = (
      <>
        {name}
        {t(' recorded ', ' enregistre ')}
        <b>{n(f.delta)}</b>
        {t(
          ' more completed trips per day in 2055 than in 2026.',
          ' trajets terminés de plus par jour en 2055 qu’en 2026.',
        )}
      </>
    )
  }
  if (f.kind === 'peak') {
    action = t('See ', 'Voir ') + f.year
    copy = (
      <>
        {name}
        {t(' recorded ', ' enregistre ')}
        <b>{n(f.count)}</b>
        {t(
          ' denied boardings in its peak year for refusals, ',
          ' refus d’embarquement lors de son pic de refus en ',
        )}
        {f.year}.
      </>
    )
  }
  return (
    <div
      role="note"
      className="finding11"
      aria-label={t(
        'Findings for selected runs',
        'Observations sur la sélection',
      )}
    >
      <Lightbulb size={21} />
      <span aria-live="polite">
        {copy} <button onClick={() => jump(f)}>{action} ↑</button>
      </span>
      <div>
        <button
          aria-label={t('Previous finding', 'Observation précédente')}
          onClick={() => set((i + items.length - 1) % items.length)}
        >
          <ChevronLeft size={17} />
        </button>
        {i + 1} / {items.length}
        <button
          aria-label={t('Next finding', 'Observation suivante')}
          onClick={() => set((i + 1) % items.length)}
        >
          <ChevronRight size={17} />
        </button>
      </div>
    </div>
  )
}

const projectLabels = {
  metro: ['Métro workshops', 'ateliers métro'],
  depot: ['SNCF workshops', 'ateliers SNCF'],
  control: ['RER B/D control', 'commande RER B/D'],
  stations: ['station renewals', 'rénovation des gares'],
  rail1: ['M1 tracks', 'voies M1'],
  rail13: ['M13 tracks', 'voies M13'],
  railBD: ['B/D tracks', 'voies B/D'],
}
const events = {
  works: ['Project milestones', 'Étapes des projets'],
  fares: ['Ticket changes', 'Évolution du ticket'],
  service: ['Frequency edits', 'Fréquences modifiées'],
  maintenance: ['Upkeep & fleet changes', 'Entretien et parc'],
  notes: ['Shared notes', 'Notes partagées'],
}
export function Events({ rows, year, setYear, kind, mark }) {
  const { fr, t } = useText()
  const years = Array.from({ length: 30 }, (_, i) => i).filter((i) =>
    rows.some((r) => eventAt(r, i, kind)),
  )
  return (
    <div className="events11">
      <Pick
        label={t('Decision markers', 'Repères de décision')}
        values={selectLabels(events, fr)}
        value={kind}
        onChange={mark}
      />
      {years.length ? (
        <div className="stops11">
          {years.map((i) => (
            <button
              key={i}
              aria-pressed={i === year}
              onClick={() => setYear(i)}
            >
              {i + 2026}
            </button>
          ))}
        </div>
      ) : (
        <span>
          {t('No events in selection', 'Aucun événement dans la sélection')}
        </span>
      )}
    </div>
  )
}
export function Decision({ run: r, index: i, kind }) {
  const { fr, t } = useText()
  const e = r.events[i],
    changes = []
  const names = (ids) =>
    ids.map((id) => projectLabels[id]?.[+fr] || id).join(', ')
  if (e.start.length)
    changes.push(t('Started ', 'Lancement · ') + names(e.start))
  if (e.open.length)
    changes.push(t('Delivered ', 'Livraison · ') + names(e.open))
  if (e.price || kind === 'fares')
    changes.push(
      t('Fare decision ', 'Décision tarifaire ') +
        (e.price > 0 ? '+' : '') +
        e.price +
        '%' +
        (e.price && !eventAt(r, i, 'fares')
          ? t(' (price unchanged)', ' (prix inchangé)')
          : ''),
    )
  for (const [line, d] of e.frequency)
    changes.push(line + ' ' + (d > 0 ? '+' : '') + d + '%')
  if (kind === 'maintenance' || eventAt(r, i, 'maintenance'))
    changes.push(
      t('Upkeep ', 'Entretien ') +
        e.upkeep +
        '% · ' +
        t('fleet ', 'parc ') +
        e.fleet +
        '%',
    )
  const note = r.notes.find(([y]) => y === i + 2026)
  if (note) changes.push('Note · ' + topics[note[1]][+fr])
  return (
    <span className="annotation11">
      {changes.join(' · ') ||
        t(
          'No fare, service or project changes',
          'Tarif et desserte stables, aucun jalon',
        )}
    </span>
  )
}
export function ScoreChart({ rows, focus, inspect, link }) {
  const { fr, t, number: n } = useText()
  const selected = rows.find((r) => r.id === focus) || rows[0]
  const max = Math.max(...rows.map((r) => Math.max(r.mean, r.loss)), 1)
  const loss = (v) => (v > 0 ? '−' + n(v) : '0')
  return (
    <section className="chart10 score11">
      <div>
        <div className="barHead11">
          <b>{t('Daily trips over 30 years', 'Trajets par jour sur 30 ans')}</b>
          <span>{t('Score', 'Score')}</span>
          <span>{t('Penalty', 'Pénalité')}</span>
        </div>
        {rows.map((r, i) => (
          <button
            key={r.id}
            className="bar11"
            aria-pressed={r === selected}
            onClick={() => inspect(r.id)}
          >
            <span>{unique(r)}</span>
            <b>
              {n(r.mean)} − {n(r.loss)} ≈ {n(r.score)}
            </b>
            <span className="track11">
              <i
                style={{
                  background: colors[i],
                  width: (100 * Math.max(0, r.score)) / max + '%',
                }}
              />
              <i style={{ width: (100 * r.loss) / max + '%' }} />
            </span>
          </button>
        ))}
        <p>
          {t(
            'Select a run to inspect its deductions. Each score uses the unrounded mean and penalty.',
            'Sélectionnez une partie pour détailler ses pénalités. Le calcul précède les arrondis.',
          )}
        </p>
      </div>
      <div className="bill11">
        <a href={link(selected)}>
          {unique(selected)} <ArrowUpRight size={17} />
        </a>
        {selected.unattended && (
          <p>
            {t(
              'The 2056 budget tests debt payments, liquidity and maintenance. Only trips from 2026 to 2055 count.',
              'Le budget 2056 vérifie les remboursements, la trésorerie et l’entretien. Seuls les trajets de 2026 à 2055 comptent.',
            )}
          </p>
        )}
        {Object.entries(causes)
          .filter(([k]) => k !== 'loanGap' || !selected.unattended)
          .map(([k, v]) => (
            <div key={k}>
              <span>
                {v[+fr]}
                <small>{format(selected.costs[k][0], 3, fr)}</small>
              </span>
              <b>{loss(selected.costs[k][1])}</b>
            </div>
          ))}
        <div>
          <strong>{t('Total points lost', 'Total des points perdus')}</strong>
          <b>{loss(selected.loss)}</b>
        </div>
      </div>
    </section>
  )
}

function scale(rows, k, fr) {
  if (!rows.length) return { ticks: [] }
  const vals = rows.map((r) => value(r, k))
  const min = vals.reduce((a, b) => Math.min(a, b)),
    max = vals.reduce((a, b) => Math.max(a, b))
  const type = columns[k][2] ?? 0
  const count = [
    'starts',
    'reductions',
    'service',
    'custom',
    'quotes',
    'previews',
  ].includes(k)
  const pad =
    (max - min) * 0.09 || (type === 2 ? 0.1 : Math.max(1, Math.abs(max) * 0.05))
  const low = min - pad,
    high = max + pad
  const convert = (v) => ((v - low) / (high - low)) * 100
  const ticks =
    min === max
      ? [min]
      : [min, (min + max) / 2, max].filter(
          (v, i) => i !== 1 || !count || Number.isInteger(v),
        )
  return {
    position: (r) => convert(value(r, k)),
    ticks: ticks.map((v) => [
      convert(v),
      k.endsWith('Ms')
        ? duration(v)
        : format(v, type, fr, high - low > Math.abs(max) * 0.02),
    ]),
  }
}
export function Scatter({ rows: allRows, pins, link, initialX = 'debt' }) {
  const { fr, t } = useText()
  const [x, setX] = useState(initialX),
    [y, setY] = useState('score'),
    [hot, setHot] = useState(null)
  const rows = allRows.filter(
    (r) => Number.isFinite(value(r, x)) && Number.isFinite(value(r, y)),
  )
  const h = scale(rows, x, fr),
    v = scale(rows, y, fr)
  const groups = new Map()
  for (const r of rows) {
    const id = value(r, x) + '/' + value(r, y)
    if (!groups.has(id)) groups.set(id, [])
    groups.get(id).push(r)
  }
  const r = rows.find((r) => r.id === hot) || rows[0]
  const choices = selectLabels(columns, fr)
  const pin = (id) => pins.findIndex((p) => p.id === id)
  const axis = (key, set, other, swap, axis) => (
    <label>
      {axis}
      <Pick
        label={t('Axis ', 'Axe ') + axis}
        values={choices}
        value={key}
        onChange={(newKey) => {
          if (newKey === other) swap(key)
          set(newKey)
        }}
      />
    </label>
  )
  return (
    <section className="chart10 scatter11">
      <div>
        <div className="axes11">
          {axis(x, setX, y, setY, 'X')}
          {axis(y, setY, x, setX, 'Y')}
        </div>
        {rows.length < allRows.length && (
          <p className="timing13">
            {t('Runs with both measurements', 'Parties avec les deux mesures')}{' '}
            · {rows.length} / {allRows.length}.{' '}
            {t(
              'Activity tracking began in v0.13. Earlier runs and fixed baselines have no timings or call counts.',
              'Le suivi a débuté en v0.13. Les parties antérieures et les références fixes ne disposent ni de durées ni de compteurs d’appels.',
            )}
          </p>
        )}
        {r && (
          <div className="plane11">
            {v.ticks.map(([pct, text]) => (
              <div
                key={pct}
                className="line10"
                style={{ top: 100 - pct + '%' }}
              >
                <span>{text}</span>
              </div>
            ))}
            {h.ticks.map(([pct, text]) => (
              <div key={pct} className="grid11" style={{ left: pct + '%' }}>
                <span>{text}</span>
              </div>
            ))}
            {Array.from(groups.entries()).map(([id, g]) => {
              const active = g.includes(r),
                entry = active ? r : g[0],
                multi = g.length > 1
              return (
                <button
                  key={id}
                  style={{
                    left: h.position(entry) + '%',
                    top: 100 - v.position(entry) + '%',
                    '--color': colors[pin(entry.id)] || '#617385',
                  }}
                  className="marker11"
                  data-fixed={entry.baseline != null}
                  aria-pressed={active}
                  aria-label={
                    unique(entry) +
                    ' · ' +
                    show(entry, x, fr) +
                    ' · ' +
                    show(entry, y, fr) +
                    (multi
                      ? t(
                          ' · Cycle through tied runs',
                          ' · Parcourir les ex æquo',
                        )
                      : '')
                  }
                  onFocus={() => {
                    if (!active) setHot(entry.id)
                  }}
                  onMouseEnter={() => {
                    if (!active) setHot(entry.id)
                  }}
                  onClick={() =>
                    setHot(
                      active && multi
                        ? g[(g.indexOf(entry) + 1) % g.length].id
                        : entry.id,
                    )
                  }
                >
                  <span>{multi ? g.length : ''}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>
      {r && (
        <div className="bill11">
          <Pick
            label={t('Inspect run', 'Examiner une partie')}
            value={r.id}
            values={Object.fromEntries(rows.map((a) => [a.id, unique(a)]))}
            onChange={setHot}
          />
          <div>
            <span>X · {choices[x]}</span>
            <b>{show(r, x, fr)}</b>
          </div>
          <div>
            <span>Y · {choices[y]}</span>
            <b>{show(r, y, fr)}</b>
          </div>
          <p>
            {t('Runs shown', 'Parties affichées')} · {rows.length}.{' '}
            {t(
              'Circles are players, diamonds are baselines. Select a numbered point to cycle through ties.',
              'Les cercles représentent les joueurs, les losanges les références. Un clic sur un point numéroté fait défiler les ex æquo.',
            )}
          </p>
          <a href={link(r)}>
            {t('Replay on map', 'Revoir sur la carte')}{' '}
            <ArrowUpRight size={16} />
          </a>
        </div>
      )}
    </section>
  )
}
