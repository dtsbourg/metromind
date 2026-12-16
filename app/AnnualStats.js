import { useState } from 'react'
import { TrainFront, Users, Wallet } from 'lucide-react'
import { opening } from '../lib/profiles.mjs'
import baseline from '../baseline.json'
import { profileFormat } from './ResultTools'
import { useLocale } from './locale'

const initial = {
  trips: opening[0],
  ticket: opening[1],
  wait: opening[2],
  refused: opening[3],
  debt: opening[4],
  investment: opening[5],
  pass: opening[6],
  cash: 0,
  departures: baseline.summary.All.runs,
  abandoned: baseline.totals.abandoned,
  transfers: baseline.totals.transfers,
  queueHours: baseline.totals.queueSeconds / 3600,
  denied: baseline.totals.peopleDenied,
}
export function annual({ day, ledger, plan }) {
  const attempts = day.completed + day.abandoned
  return {
    ...day,
    ...ledger,
    trips: day.completed,
    wait: (60 * day.queueHours) / attempts,
    refused: (100 * day.denied) / attempts,
    maintenance: plan.upkeep,
    renewal: plan.fleet,
  }
}
export default function AnnualStats({ history, i, plot, children }) {
  const { fr, tr, number } = useLocale()
  const t = (a, b) => (fr ? b : a)
  const { money, wait, num, value } = profileFormat(fr)
  const [prior, setPrior] = useState(false)
  const current = annual(history[i])
  const ref = prior && i > 0 ? annual(history[i - 1]) : initial
  const percent = (v) => v + '%'
  const pp = (v) => num(v) + ' pp'
  const seconds = (v) => number(v * 60) + ' s'
  const row = (
    key,
    label,
    direction = 0,
    format = number,
    change = format,
    metric = null,
  ) => {
    const x = current[key]
    if (!Number.isFinite(x)) return null
    const diff = x - ref[key]
    const zero = Number.isFinite(diff) && change(Math.abs(diff)) === change(0)
    const tone =
      zero || !direction || !Number.isFinite(diff)
        ? ''
        : diff * direction > 0
          ? 'good'
          : 'bad'
    return (
      <div className="metric23">
        {metric && plot ? (
          <button
            onClick={() => plot(metric)}
            title={t('Show on chart', 'Afficher sur le graphique')}
          >
            {label}
          </button>
        ) : (
          <span>{label}</span>
        )}
        <b>{format(x)}</b>
        <small data-tone={tone}>
          {!Number.isFinite(diff)
            ? '—'
            : zero
              ? '='
              : (diff > 0 ? '+' : '−') + change(Math.abs(diff))}
        </small>
      </div>
    )
  }
  return (
    <div className="annual23">
      <div className="against23">
        <strong>{history[i].year}</strong>
        <label>
          {t('vs', 'écart avec')}{' '}
          <select
            value={prior && i > 0 ? 'prior' : 'start'}
            onChange={(e) => setPrior(e.target.value === 'prior')}
          >
            <option value="start">{t('2026 baseline', 'Départ 2026')}</option>
            {i > 0 && (
              <option value="prior">
                {history[i - 1].year} · {t('Previous year', 'Année précédente')}
              </option>
            )}
          </select>
        </label>
      </div>
      <section>
        <h3>
          <Users size={17} />
          {t('Daily ridership', 'Voyageurs par jour')}
        </h3>
        {row('trips', tr('Completed trips'), 1, number, number, 'trips')}
        {row(
          'wait',
          t('Average wait', 'Attente moyenne'),
          -1,
          wait,
          seconds,
          'wait',
        )}
        {row(
          'refused',
          t('Refusal rate', 'Taux de refus'),
          -1,
          value[3],
          pp,
          'refused',
        )}
        {row('denied', tr('Boarding denials'), -1, number, number, 'denied')}
        {row('abandoned', tr('Abandoned'), -1)}
        {row('transfers', tr('Transfers'))}
        {row('queueHours', t('Hours waiting', 'Heures d’attente'))}
      </section>
      <section>
        <h3>
          <TrainFront size={17} />
          {t('Service and fares', 'Offre et tarifs')}
        </h3>
        {row('departures', tr('Departures'), 0, number, number, 'departures')}
        {row('ticket', tr('Single ticket'), -1, value[1], value[1], 'ticket')}
        {row(
          'pass',
          t('Monthly Navigo', 'Navigo mensuel'),
          -1,
          value[1],
          value[1],
          'pass',
        )}
        {row('maintenance', tr('Maintenance'), 0, percent, pp)}
        {row('renewal', tr('Fleet renewal'), 0, percent, pp)}
      </section>
      {children}
      <section>
        <h3>
          <Wallet size={17} />
          Finances · {history[i].year}
        </h3>
        {row('cash', tr('Cash balance'), 1, money, money, 'cash')}
        {row('debt', tr('Debt'), -1, money, money, 'debt')}
        {row('borrowing', tr('New loans'), 0, money, money, 'borrowing')}
        {row('investment', t('Capital spend', 'Investissements'), 0, money)}
      </section>
      <small>
        {t(
          'pp = percentage points. A dash means no comparable figure.',
          'pp = points de pourcentage. Un tiret indique une donnée non comparable.',
        )}
      </small>
    </div>
  )
}
