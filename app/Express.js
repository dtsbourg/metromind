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
          ? 'Ouvertures progressives de 2026 à 2031 · Badge GPE au classement'
          : 'Phased openings from 2026 to 2031 · GPE badge on the leaderboard'}
      </small>
      {checked && <Calendar />}
    </div>
  )
}

export function Calendar({ year, legacy = false }) {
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
          ? 'Tracé et service simulés. Les ouvertures sont financées hors budget. La ligne 14 circule déjà dans les deux modes. Les trajets existants peuvent changer d’itinéraire.'
          : 'Routes and service are simulated. Openings are funded separately. Line 14 already runs in both modes. Existing transfer trips can change routes.'}{' '}
        {legacy
          ? fr
            ? 'Cette ancienne partie ne tient compte que des correspondances existantes.'
            : 'This older run uses existing transfer demand only.'
          : fr
            ? 'Le jeu ajoute des trajets à chaque ouverture. Il suppose que 20 % de la fréquentation prévue correspond à de nouvelles entrées, avec une montée en charge sur trois ans.'
            : 'Each opening adds trips. The game assumes 20% of projected ridership is new demand, ramping up over three years.'}{' '}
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
