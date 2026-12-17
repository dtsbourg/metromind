'use client'
import { useState } from 'react'
import { Trash2, ArrowUp } from 'lucide-react'
import { useLocale } from './locale'
import Chooser from './Chooser'
import {
  searchStations,
  stationList,
  assess,
  sampleLine,
} from '../sim/lines.mjs'
import { frequencyCosts } from '../sim/network.mjs'
import { label } from '../lib/engine.mjs'

export default function LineEditor({ draft, change, state }) {
  const { fr, number } = useLocale()
  const t = (e, f) => (fr ? f : e)
  const [line, edit] = useState(draft.line || sampleLine)
  const [query, filter] = useState('')
  const [route, focus] = useState('M13')
  const f = draft.frequency || {}
  let quote, error
  try {
    quote = assess(state, line)
  } catch (e) {
    error = e.message
  }
  const update = (patch) => {
    edit({ ...line, ...patch })
    if (draft.line) change({ line: undefined })
  }
  const exhausted = draft.start.length >= 2
  return (
    <div className="edit7">
      <h3>{t('Train frequency', 'Fréquence des trains')}</h3>
      <p>
        {t(
          'Change up to three lines for one year. Unlisted lines keep their timetable.',
          'Jusqu’à trois lignes pour un an. Les autres conservent leurs horaires.',
        )}
      </p>
      <Chooser
        aria-label={t('Service line', 'Ligne')}
        value={route}
        onChange={(e) => focus(e.target.value)}
      >
        {Object.keys(frequencyCosts).map((k) => (
          <option key={k} value={k}>
            {label(k)}
          </option>
        ))}
      </Chooser>
      <div className="levels7">
        {[-20, 0, 25].map((v) => (
          <button
            type="button"
            key={v}
            disabled={v !== 0 && !f[route] && Object.keys(f).length >= 3}
            aria-pressed={(f[route] || 0) === v}
            onClick={() => {
              const next = { ...f }
              if (v) next[route] = v
              else delete next[route]
              change({ frequency: next })
            }}
          >
            {v === 0 ? t('Normal', 'Normal') : v === 25 ? '+25%' : '−20%'}
          </button>
        ))}
      </div>
      <p>
        {Object.entries(f)
          .map(([k, v]) => label(k) + ' ' + (v > 0 ? '+' : '') + v + '%')
          .join(' · ') || t('Reference timetable', 'Horaires de référence')}
      </p>
      <details>
        <summary>{t('Design a new line', 'Tracer une nouvelle ligne')}</summary>
        <p>
          {t(
            'Edit this example. Pick stops in travel order. Your line gets dedicated trains and runs both ways.',
            'Modifiez cet exemple. Choisissez les arrêts dans l’ordre. La ligne a ses propres rames dans les deux sens.',
          )}
        </p>
        <label>
          {t('Line name', 'Nom de la ligne')}
          <input
            maxLength={36}
            value={line.name}
            onChange={(e) => update({ name: e.target.value })}
          />
        </label>
        <ol>
          {line.stops.map((id, i) => (
            <li key={id}>
              <span>{stationList[+id.slice(1)].name}</span>
              <button
                aria-label={t('Move up', 'Remonter') + ' ' + id}
                disabled={!i}
                onClick={() => {
                  const stops = line.stops.slice()
                  stops.splice(i - 1, 0, ...stops.splice(i, 1))
                  update({ stops })
                }}
              >
                <ArrowUp size={16} />
              </button>
              <button
                aria-label={t('Remove', 'Retirer') + ' ' + id}
                onClick={() =>
                  update({ stops: line.stops.filter((x) => x !== id) })
                }
              >
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ol>
        <label>
          {t('Add a stop', 'Ajouter un arrêt')}
          <input
            type="search"
            value={query}
            placeholder={t('Search stations', 'Chercher une gare')}
            onChange={(e) => filter(e.target.value)}
          />
        </label>
        {query &&
          searchStations(query)
            .stations.filter((s) => !line.stops.includes(s.id))
            .slice(0, 5)
            .map((s) => (
              <button
                className="row"
                key={s.id}
                disabled={!state.modern && line.stops.length >= 12}
                onClick={() => {
                  update({ stops: [...line.stops, s.id] })
                  filter('')
                }}
              >
                + {s.name} · {s.id}
              </button>
            ))}
        {[
          [
            'trains_per_hour',
            t('Trains per hour', 'Trains par heure'),
            [6, 10, 12, 15, 20],
          ],
          ['depth_m', t('Depth (m)', 'Profondeur (m)'), [-8, -16, -25]],
          [
            'track_type',
            t('Train type', 'Matériel'),
            ['heavy-metro', 'light-metro'],
          ],
        ].map(([field, text, options]) => (
          <label key={field}>
            {text}
            <Chooser
              aria-label={text}
              value={line[field]}
              onChange={(e) =>
                update({
                  [field]:
                    field === 'track_type' ? e.target.value : +e.target.value,
                })
              }
            >
              {options.map((x) => (
                <option key={x} value={x}>
                  {x === 'heavy-metro'
                    ? t('Heavy metro', 'Métro lourd')
                    : x === 'light-metro'
                      ? t('Light metro', 'Métro léger')
                      : x}
                </option>
              ))}
            </Chooser>
          </label>
        ))}
        {quote ? (
          <p>
            {quote.route_km.toLocaleString(fr ? 'fr-FR' : 'en-US')} km ·{' '}
            {number(quote.cost)} M€ · {quote.costPerKm && <>{number(quote.costPerKm)} M€/km · </>} {t('Opens', 'Ouverture')} {quote.opens} ·{' '}
            {quote.annual} M€/{t('year', 'an')}
          </p>
        ) : (
          <p role="alert">
            {fr
              ? error.includes('name already')
                ? 'Ce nom est déjà utilisé. Choisissez un autre nom.'
                : error.includes('custom line already')
                  ? 'Cette ligne existe déjà, éventuellement dans le sens inverse.'
                  : 'Vérifiez le nom, les arrêts et le délai. Deux arrêts minimum, 250 m d’écart et 30 km maximum.'
              : error}
          </p>
        )}
        <button
          className="secondary"
          aria-pressed={!!draft.line}
          disabled={!quote || exhausted}
          onClick={() => change({ line: draft.line ? undefined : line })}
        >
          {draft.line
            ? t('Remove from budget', 'Retirer du budget')
            : exhausted
              ? t('Both project slots are taken', 'Deux projets déjà choisis')
              : t('Add to this budget', 'Ajouter au budget')}
        </button>
      </details>
      {draft.line && (
        <p>
          {draft.line.name} · {t('Included in budget', 'Inclus dans le budget')}
        </p>
      )}
    </div>
  )
}
