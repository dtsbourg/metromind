'use client'
import { useEffect, useState } from 'react'
import {
  Activity,
  ChevronDown,
  Calculator,
  Check,
  Route,
  Radio,
  Search,
  Pause,
  Play,
  TrainFront,
  CircleX,
  ClipboardList,
} from 'lucide-react'
import { duration } from '../lib/duration.mjs'
import { useLocale } from './locale'
const labels = {
  evaluate: ['Alternatives tested', 'Variantes testées', Calculator],
  forecast: ['Forecast simulated', 'Projection réalisée', Activity],
  claim: ['Agent connected', 'Agent connecté', Radio],
  disconnect: ['Access closed', 'Accès fermé', CircleX],
  preview: ['Budget tested', 'Budget testé', Calculator],
  quote_line: ['Line priced', 'Devis de ligne', Route],
  get_stations: ['Stations searched', 'Recherche de stations', Search],
  build_line: ['Line drafted', 'Tracé préparé', TrainFront],
  commit_works: ['Project confirmed', 'Projet confirmé', Check],
  decide: ['Budget accepted', 'Budget validé', Check],
  pause: ['Game paused', 'Partie suspendue', Pause],
  play: ['Play resumed', 'Partie reprise', Play],
  state: ['Network state read', 'État du réseau consulté', ClipboardList],
  history: ['History checked', 'Historique consulté', ClipboardList],
}
function Event({ event, fr }) {
  const [en, frText, Icon] = labels[event.action]
  return (
    <div className="event13">
      <i>
        <Icon size={14} />
      </i>
      <span>
        {fr ? frText : en}
        {event.n > 1 ? ' ×' + event.n : ''} <small>· {event.year}</small>
      </span>
      <time>{duration(event.at)}</time>
    </div>
  )
}
export default function AgentActivity({ run, year, jump, compact = false }) {
  const { fr } = useLocale()
  const t = (en, f) => (fr ? f : en)
  const a = run.activity,
    done = run.status === 'complete'
  const [clock, setClock] = useState(null),
    [expanded, expand] = useState(null)
  useEffect(() => {
    if (!a || done || !run.paired || run.status === 'paused') return
    const start = performance.now()
    const timer = setInterval(
      () => setClock({ activity: a, tick: performance.now() - start }),
      1000,
    )
    return () => clearInterval(timer)
  }, [a, done, run.paired, run.status])
  if (!a) return null
  const tick = clock?.activity === a ? clock.tick : 0
  const elapsed = a.totalMs + Math.min(tick, a.runningMs || 0)
  const events = a.events?.slice().reverse() || []
  const latest = events[0]
  const open = expanded ?? (!compact && !done && !a.years.length)
  const age = (a.age || 0) + tick
  const active = run.paired && !done && run.status !== 'paused' && age < 30000
  const current = a.years.find((v) => v.year === year)
  const max = Math.max(...a.years.map((v) => v.ms), 1)
  const first = a.firstMs
  const measured = first != null
  return (
    <section className="activity13" data-recent={active}>
      <button
        type="button"
        className="head13"
        aria-expanded={open}
        onClick={() => expand(!open)}
      >
        <Activity size={18} />
        {t('Agent activity', 'Activité de l’agent')}
        <time>{duration(elapsed)}</time>
        <ChevronDown size={16} />
      </button>
      {latest && (
        <div className="latest13" aria-live="polite">
          <Event event={latest} fr={fr} />
        </div>
      )}
      {!done && run.paired && run.status !== 'paused' && age >= 30000 && (
        <p>
          {fr
            ? 'Dernier appel il y a ' + duration(age)
            : 'Last call ' + duration(age) + ' ago'}
        </p>
      )}
      {a.partial && (
        <p>
          {t(
            'Partial record from the update onward.',
            'Suivi partiel depuis la mise à jour.',
          )}
        </p>
      )}
      {open && (
        <div className="body13">
          <div className="metrics13">
            <div>
              <strong>{a.previews}</strong>
              {t('Previews', 'Simulations')}
            </div>
            <div>
              <strong>{a.quotes}</strong>
              {t('Line quotes', 'Devis')}
            </div>
            <div>
              <strong>{duration(first)}</strong>
              {t('First budget', '1ᵉʳ budget')}
            </div>
          </div>
          {!!run.exploration?.alternatives?.length && (
            <Experiments data={run.exploration} fr={fr} jump={jump} />
          )}
          {measured && (
            <>
              <div className="split13">
                <i
                  style={{ width: (100 * first) / Math.max(1, elapsed) + '%' }}
                />
              </div>
              <div className="phases13">
                <span>
                  {t('To first budget', 'Avant validation')}
                  <b>{duration(first)}</b>
                </span>
                <span>
                  {t('After first budget', 'Après validation')}
                  <b>{duration(elapsed - first)}</b>
                </span>
              </div>
            </>
          )}
          {events.length > 1 && (
            <div className="recent13">
              {events.slice(1, 6).map((e, i) => (
                <Event key={i} event={e} fr={fr} />
              ))}
            </div>
          )}
          {jump && a.years.length > 0 && (
            <>
              <h4>{t('Time per budget', 'Durée par budget')}</h4>
              <div className="bars13">
                {a.years.map((v) => (
                  <button
                    type="button"
                    key={v.year}
                    title={v.year + ' · ' + duration(v.ms)}
                    aria-label={v.year + ' · ' + duration(v.ms)}
                    aria-pressed={v.year === year}
                    onClick={() => jump(v.year - 2026)}
                  >
                    <i
                      style={{ height: Math.max(6, (v.ms / max) * 100) + '%' }}
                    />
                  </button>
                ))}
              </div>
              {current && (
                <div className="caption13">
                  <b>
                    {year} · {duration(current.ms)}
                  </b>
                  <span>
                    {t('Previews', 'Simulations')} {current.previews} ·{' '}
                    {t('Quotes', 'Devis')} {current.quotes}
                  </span>
                </div>
              )}
            </>
          )}
          <p>
            {t(
              'Elapsed time while connected and unpaused, including idle time. Only calls to the game are visible.',
              'Temps écoulé en connexion, hors pauses, inactivité comprise. Seuls les appels au jeu sont visibles.',
            )}
          </p>
        </div>
      )}
    </section>
  )
}

function Experiments({ data, fr, jump }) {
  const t = (a, b) => (fr ? b : a)
  const fmt = (v, digits = 0) =>
    v.toLocaleString(fr ? 'fr-FR' : 'en-US', {
      signDisplay: 'exceptZero',
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    })
  return (
    <details className="trials21">
      <summary>
        {data.evaluations} {t('alternatives', 'variantes')} · {data.forecasts}{' '}
        {t('forecasts', 'projections')}
      </summary>
      <p>
        {data.early} {t('tests before 2035', 'essais avant 2035')} ·{' '}
        {data.policyChanges} {t('budget changes', 'changements de budget')}
      </p>
      <p>
        {t(
          'Differences from the reference budget in the same year. A check marks a matching first budget. Later decisions can change the outcome.',
          'Écarts par rapport au budget de référence de la même année. Une coche indique que le premier budget a été retenu. Les décisions suivantes peuvent modifier le résultat.',
        )}
      </p>
      <ol>
        {data.alternatives.map(
          (
            {
              year,
              end,
              indexDelta,
              delta,
              denied,
              completed,
              actual,
              plan,
              chosen,
            },
            i,
          ) => (
            <li key={i}>
              <b>
                {chosen ? '✓ ' : ''}
                {year}
                {end > year ? ' → ' + end : ''} · {fmt(indexDelta, 3)}{' '}
                {t('Index points', 'points d’indice')}
              </b>
              <span>
                {t('Fares', 'Tarifs')} {fmt(plan.price)}% ·{' '}
                {t('Upkeep', 'Entretien')} {plan.upkeep}% · {t('Fleet', 'Parc')}{' '}
                {plan.fleet}% · {t('Loan cap', 'Plafond')} {plan.bonds} M€
              </span>
              <span>
                {[
                  ...plan.start,
                  ...Object.entries(plan.frequency).map(
                    ([k, v]) => k + ' ' + fmt(v) + '%',
                  ),
                  ...(plan.custom ? [t('Custom line', 'Ligne créée')] : []),
                ].join(' · ')}
              </span>
              <span>
                {fmt(delta)} {t('trips/day', 'trajets/j')} · {fmt(denied)}{' '}
                {t('refused', 'refus')}
              </span>
              {end > year && actual != null && (
                <span>
                  {end} · {t('Actual vs forecast', 'Réalisé vs prévision')}{' '}
                  {fmt(actual - completed)} {t('trips/day', 'trajets/j')}
                </span>
              )}
              {jump && actual != null && (
                <button type="button" onClick={() => jump(end - 2026)}>
                  {t('See', 'Voir')} {end} →
                </button>
              )}
            </li>
          ),
        )}
      </ol>
    </details>
  )
}
