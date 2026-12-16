import { useLocale } from './locale'
import './mobility.css'

export default function MobilityReport({ last, audit }) {
  const { fr, number } = useLocale()
  const labels = fr
    ? ['Train et métro', 'Bus', 'Voiture', 'Marche']
    : ['Rail', 'Bus', 'Car', 'Walk']
  const data = ['rail', 'bus', 'car', 'walk'].map((key) => [
    key,
    last.ledger.modes.shares[key],
  ])
  const percent = (n) =>
    n.toLocaleString(fr ? 'fr-FR' : 'en-US', {
      style: 'percent',
      maximumFractionDigits: 1,
    })
  return (
    <section className="mobility20">
      <b>
        {fr ? 'Modes de transport simulés' : 'Simulated mode choices'} ·{' '}
        {last.year}
      </b>
      <div aria-hidden="true">
        {data.map(([k, v]) => (
          <i key={k} className={k} style={{ width: percentWidth(v) }} />
        ))}
      </div>
      <ul>
        {data.map(([k, v], i) => (
          <li key={k}>
            <i className={k} />
            {labels[i]} <strong>{percent(v)}</strong>
          </li>
        ))}
      </ul>
      {audit && (
        <details>
          <summary>
            {fr
              ? '2056 · Un an sans agent'
              : '2056 · One year without the agent'}
          </summary>
          {fr
            ? 'Le dernier plan reste en place. Les pénalités tiennent compte de ce bilan. Les trajets de 2056 sont exclus du score.'
            : 'The final plan stays in place. This check affects penalties. Trips in 2056 earn no points.'}
          <dl>
            {[
              [
                fr ? 'Trajets par jour' : 'Trips per day',
                number(audit.completed),
              ],
              [
                fr
                  ? 'Déficit du service de la dette'
                  : 'Debt service shortfall',
                audit.serviceGap,
              ],
              [
                fr ? 'Manque de liquidités' : 'Liquidity deficit',
                audit.liquidity,
              ],
              [
                fr ? 'Retards de renouvellement' : 'Repair backlog',
                audit.repairs,
              ],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>
                  {typeof v === 'number'
                    ? v.toLocaleString(fr ? 'fr-FR' : 'en-US', {
                        maximumFractionDigits: 2,
                      }) + ' M€'
                    : v}
                </dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </section>
  )
}
const percentWidth = (n) => n * 100 + '%'
