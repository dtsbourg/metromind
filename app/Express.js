import { expressColors, schedule } from '../sim/gpe.mjs'
import { metroInk } from '../lib/metro.mjs'
import { useLocale } from './locale'
import './express.css'

export function ExpressSwitch({ checked, change }) {
  const { fr } = useLocale()
  return (
    <div className="express16">
      <label>
        <strong>Grand Paris Express</strong>
        <span aria-hidden="true" className="lines16">
          {Object.entries(expressColors).map(([k, background]) => (
            <b key={k} style={{ background, color: metroInk(k) }}>
              {k.slice(1)}
            </b>
          ))}
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={(e) => change(e.target.checked)}
        />
      </label>
      <small>
        {fr
          ? 'Ouvertures progressives de 2026 à 2031 · Classement séparé'
          : 'Phased openings from 2026 to 2031 · Separate leaderboard'}
      </small>
      {checked && <Calendar />}
    </div>
  )
}

export function Calendar({ year }) {
  const { fr } = useLocale()
  return (
    <details className="calendar16">
      <summary>{fr ? 'Calendrier des ouvertures' : 'Opening schedule'}</summary>
      <ol>
        {schedule.map(({ line, year: opens, from, to, via }) => (
          <li key={line + opens} data-open={year >= opens}>
            <time>{opens}</time>
            <b
              style={{ background: expressColors[line], color: metroInk(line) }}
            >
              {line.slice(1)}
            </b>
            <span>
              {from} ↔ {via && via + ' ↔ '}
              {to}
            </span>
          </li>
        ))}
      </ol>
      <small>
        {fr
          ? 'Tracé et service simulés. Les ouvertures sont financées hors budget. La ligne 14 circule déjà dans les deux modes. Seuls les trajets avec correspondance peuvent être réaffectés. Certaines rames peuvent donc circuler à vide.'
          : 'Routes and service are simulated. Openings are funded separately. Line 14 already runs in both modes. Only existing transfer trips can switch to these lines, so some trains may run empty.'}{' '}
        <a
          href={
            'https://www.grandparisexpress.fr/' +
            (fr ? 'gpe-avance' : 'gpe-headway')
          }
          target="_blank"
          rel="noreferrer"
        >
          {fr ? 'Calendrier officiel' : 'Official schedule'} ↗
        </a>
      </small>
    </details>
  )
}
