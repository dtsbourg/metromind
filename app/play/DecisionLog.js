import { projects } from '../../sim/network.mjs'
import { useLocale } from '../locale'

export default function DecisionLog({ history }) {
  const { fr, tr, number } = useLocale()
  const locale = fr ? 'fr-FR' : 'en-US'
  const cash = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
    notation: 'compact',
    maximumFractionDigits: 2,
  })
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    signDisplay: 'exceptZero',
    maximumFractionDigits: 2,
  })
  const rows = history
    .map((h, i) => {
      const last = history[i - 1]?.day.completed
      return { ...h, delta: last ? h.day.completed / last - 1 : null }
    })
    .reverse()
  const max = Math.max(0.0001, ...rows.map((h) => Math.abs(h.delta)))
  return (
    <section className="decisionLog">
      <h2>{tr('Decision log')}</h2>
      <div className="decisionColumns">
        <span>{fr ? 'Année' : 'Year'}</span>
        <span>{fr ? 'Trajets / jour' : 'Trips / day'}</span>
        <span>{fr ? 'Évolution' : 'Change'}</span>
        <span>{fr ? 'Trésorerie' : 'Cash'}</span>
      </div>
      {rows.map(({ year, day, ledger, plan, delta }) => {
        const started = plan.start.map((k) => tr(projects[k]?.name || k))
        if (plan.line) started.push(plan.line.name)
        const service = Object.entries(plan.frequency || {}).map(
          ([k, v]) => k + ' ' + v + '%',
        )
        return (
          <details key={year}>
            <summary className="decisionColumns">
              <span>{year}</span>
              <span>{number(day.completed)}</span>
              <span className="decisionChange" data-negative={delta < 0}>
                {delta == null ? '—' : percent.format(delta)}
                <span aria-hidden="true">
                  <i style={{ width: (Math.abs(delta) / max) * 50 + '%' }} />
                </span>
              </span>
              <span>{cash.format(ledger.cash * 1e6)}</span>
            </summary>
            <div className="decisionDetail">
              <p>{plan.memo}</p>
              <dl>
                {[
                  [fr ? 'Tarifs' : 'Fares', percent.format(plan.price / 100)],
                  [fr ? 'Entretien' : 'Upkeep', plan.upkeep + '%'],
                  [fr ? 'Flotte' : 'Fleet', plan.fleet + '%'],
                  [
                    fr ? 'Plafond d’emprunt' : 'Loan limit',
                    cash.format(plan.bonds * 1e6),
                  ],
                  ...(day.gpeEntries != null
                    ? [
                        [
                          fr ? 'Nouvelles entrées GPE' : 'New GPE entries',
                          number(day.gpeEntries),
                        ],
                      ]
                    : []),
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <p>
                <strong>{fr ? 'Projets lancés' : 'Projects started'}</strong> ·{' '}
                {started.join(', ') || tr('none')}
              </p>
              {service.length > 0 && (
                <p>
                  <strong>{fr ? 'Fréquences' : 'Frequency'}</strong> ·{' '}
                  {service.join(' · ')}
                </p>
              )}
            </div>
          </details>
        )
      })}
    </section>
  )
}
