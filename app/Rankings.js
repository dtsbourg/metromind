'use client'
import { useEffect, useState } from 'react'
import {
  Layers,
  ChartNoAxesCombined,
  SlidersHorizontal,
  ArrowUpRight,
  ChevronDown,
  Link2,
  RotateCcw,
} from 'lucide-react'
import { useLocale } from './locale'
import { numberBadge } from '../lib/metro.mjs'
import { family, indexed } from '../sim/cases.mjs'
import { RunTags } from './CasePicker'
import { globalBoard, scenarioName } from '../lib/caseNames.mjs'
import { mixes, parseWeights, personalize } from '../lib/ranking.mjs'
import Agent from './Agent'
import './rankings.css'

const axes = [
  ['Adjusted trips', 'Trajets ajustés', '#007367'],
  ['Lower fares', 'Tarifs bas', '#1957af'],
  ['Shorter waits', 'Attente réduite', '#9c3779'],
  ['Fewer refusals', 'Moins de refus', '#c04c1e'],
  ['Completed projects', 'Projets livrés', '#6b439d'],
  ['30-minute reach', 'Accès en 30 min', '#ab8103'],
]
function useText() {
  const loc = useLocale()
  return {
    ...loc,
    t: (en, fr) => (loc.fr ? fr : en),
    decimal: (v, d = 2) =>
      v.toLocaleString(loc.fr ? 'fr-FR' : 'en-US', {
        maximumFractionDigits: d,
      }),
  }
}
export function BoardLinks({ seed, panel, liveOnly, original }) {
  const { fr, href, t } = useText()
  return (
    <div
      role="navigation"
      className="boards20"
      aria-label={t('Leaderboard views', 'Vues du classement')}
    >
      {[
        ['profiles', ChartNoAxesCombined, 'Profiles', 'Profils'],
        ['family', Layers, 'By family', 'Par famille'],
        ['priorities', SlidersHorizontal, 'My priorities', 'Mes priorités'],
      ].map(([key, Icon, en, f]) => (
        <a
          key={key}
          href={href(
            '/leaderboard?case=' +
              seed +
              '&board=' +
              key +
              (liveOnly ? '&live=1' : '') +
              (original ? '&scores=original' : ''),
          )}
          aria-current={panel === key ? 'page' : undefined}
        >
          <Icon size={18} />
          {fr ? f : en}
        </a>
      ))}
    </div>
  )
}
export function Priorities({ runs, initialWeights, seed, error, loading }) {
  const { fr, t, href, decimal, number } = useText()
  const [weights, set] = useState(() => parseWeights(initialWeights))
  const [copied, copy] = useState(false)
  const access = Object.fromEntries(runs.map((r) => [r.id, r.reach]))
  const ready = runs.every((r) => Number.isFinite(r.reach))
  const total = weights.reduce((a, b) => a + b, 0)
  const rows = weights[5] && !ready ? [] : personalize(runs, weights, access)
  const units = [
    t('trips/day', 'trajets/j'),
    '€',
    'min',
    '%',
    t('projects', 'projets'),
    t('stations', 'gares'),
  ]
  useEffect(() => {
    const u = new URL(location.href)
    u.searchParams.set('case', seed)
    u.searchParams.set('weights', weights.join(','))
    window.history.replaceState(window.history.state, '', u)
    copy(false)
  }, [weights, seed])
  const defaults = Object.keys(mixes)
  return (
    <div className="personal20">
      <div className="weights20">
        <h2>{t('What matters to you?', 'Vos priorités')}</h2>
        <p>
          {t(
            'Change the weights to rerank published runs. Official scores stay the same.',
            'Ajustez les poids pour reclasser les parties publiées. Les scores officiels restent inchangés.',
          )}
        </p>
        <div className="mixes20">
          {defaults.map((key, i) => (
            <button
              key={key}
              aria-pressed={weights.join() === mixes[key].join()}
              onClick={() => set(mixes[key])}
            >
              {
                [
                  t('Balanced', 'Équilibre'),
                  t('Riders', 'Voyageurs'),
                  t('Network', 'Réseau'),
                ][i]
              }
            </button>
          ))}
        </div>
        {axes.map(([en, f, color], i) => (
          <label key={en} style={{ '--axis': color }}>
            <span>
              <i /> {fr ? f : en}
            </span>
            <span>{weights[i]}</span>
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              aria-label={fr ? f : en}
              value={weights[i]}
              onChange={(e) =>
                set(weights.map((w, j) => (j === i ? +e.target.value : w)))
              }
            />
          </label>
        ))}
        <div className="actions20">
          <button onClick={() => set(mixes.balanced)}>
            <RotateCcw size={15} />
            {t('Reset', 'Réinitialiser')}
          </button>
          <button
            disabled={!total}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(location.href)
                copy(true)
              } catch {
                copy('manual')
              }
            }}
          >
            <Link2 size={17} />
            {copied === true
              ? t('Copied', 'Copié')
              : t('Copy link', 'Copier le lien')}
          </button>
        </div>
        {copied === 'manual' && (
          <input
            readOnly
            value={location.href}
            onFocus={(e) => e.target.select()}
            aria-label={t('Share link', 'Lien de partage')}
          />
        )}
        <details>
          <summary>{t('How the index works', 'Calcul de l’indice')}</summary>
          <p>
            {t(
              'Each metric ranges from 0 for the worst result in this scenario to 100 for the best. A constant metric gives everyone 50. We average these points using your weights. Ranks can change as runs are published.',
              'Chaque critère va de 0 pour le moins bon résultat du scénario à 100 pour le meilleur. Si tous sont à égalité, chacun reçoit 50. L’indice est la moyenne pondérée. Le classement évolue à chaque publication.',
            )}
          </p>
          <p>
            {t(
              'We use adjusted trips, mean single fare, minutes waiting per attempted journey, share of journeys refused at least once and projects opened. Attempts include completed and abandoned journeys. Each project counts once.',
              'On retient les trajets ajustés, le prix moyen du ticket, les minutes d’attente par trajet tenté, la part des trajets avec au moins un refus et le nombre de projets livrés. Les tentatives regroupent les trajets terminés et abandonnés.',
            )}
          </p>
          <p>
            {t(
              'Reach averages the number of other original stations within 30 minutes from each original station at 08:30 with room on board. In v0.24, 75% comes from the annual average and 25% from 2055. Earlier versions use 2055 alone. It measures geographic access only.',
              'L’accès mesure le nombre moyen d’autres gares du réseau initial accessibles en 30 minutes depuis chaque gare initiale à 8 h 30 (75 % de la moyenne annuelle et 25 % de 2055 en v0.24, uniquement 2055 auparavant), avec une place à bord. Il mesure uniquement la desserte géographique.',
            )}
          </p>
        </details>
      </div>
      <div>
        <div className="listHead20">
          <h2>{t('Your ranking', 'Votre classement')}</h2>
          <b>{t('Index / 100', 'Indice / 100')}</b>
        </div>
        {error ? (
          <p role="alert">
            {t(
              'Could not refresh runs. Reload this page.',
              'Échec de la mise à jour. Rechargez la page.',
            )}
          </p>
        ) : loading ? (
          <p role="status">{t('Loading runs…', 'Chargement…')}</p>
        ) : !runs.length ? (
          <Empty seed={seed} />
        ) : !total ? (
          <p role="status">
            {t(
              'Give at least one priority a weight.',
              'Donnez du poids à au moins un critère.',
            )}
          </p>
        ) : weights[5] > 0 && !ready ? (
          <p role="status">
            {t(
              'Reach unavailable. Set its weight to zero or ',
              'Accès indisponible. Réglez son poids sur zéro ou ',
            )}
            <button onClick={() => location.reload()}>
              {t('retry', 'réessayez')}
            </button>
          </p>
        ) : (
          <>
            <p className="guide20">
              {t(
                'Open a row for the numbers. Arrows show movement from the official rank.',
                'Ouvrez une ligne pour voir les chiffres. Les flèches indiquent l’écart au rang officiel.',
              )}
            </p>
            {rows.map(({ run, parts, value, values, place }) => {
              const move = run.position - place
              return (
                <details className="pick20" key={run.id}>
                  <summary>
                    <span className="rank10" style={numberBadge(place)}>
                      {place}
                    </span>
                    <span className="name20">
                      <b>{run.alias}</b>
                      <RunTags
                        run={run}
                        seed={run.seed}
                        version={seed === globalBoard}
                      />
                      {run.replayedFrom && (
                        <small>
                          {t(' · Classic replay', ' · Rejeu Classique')}
                        </small>
                      )}{' '}
                      <small>#{run.id.slice(0, 6).toUpperCase()}</small>
                      <Agent
                        profile={run}
                        example={run.id === '23d1726f3a3fd2002fd06867'}
                      />
                    </span>
                    <strong data-move={Math.sign(move)}>
                      {move ? (move > 0 ? '↑ ' : '↓ ') + Math.abs(move) : '—'}
                    </strong>
                    <b>{decimal(value)}</b>
                    <ChevronDown size={17} />
                    <span className="parts20">
                      {parts.map((p, i) => (
                        <i
                          key={i}
                          style={{ width: p + '%', background: axes[i][2] }}
                        />
                      ))}
                    </span>
                  </summary>
                  <div className="facts20">
                    {axes.map(([en, f, color], i) => (
                      <div style={{ '--axis': color }} key={en}>
                        <span>
                          <i />
                          {fr ? f : en}
                        </span>
                        <b>
                          {values[i] == null
                            ? '—'
                            : (i === 0
                                ? number(values[i])
                                : decimal(values[i])) +
                              ' ' +
                              (i === 4 && values[i] === 1
                                ? t('project', 'projet')
                                : units[i])}
                        </b>
                      </div>
                    ))}
                  </div>
                  <div className="replayLink20">
                    <span>
                      {t('Official rank', 'Rang officiel')} #{run.position}
                    </span>
                    <a href={href('/map?entry=' + (run.mapId ?? run.id))}>
                      {t('Replay', 'Revoir')} <ArrowUpRight size={15} />
                    </a>
                  </div>
                </details>
              )
            })}
          </>
        )}
      </div>
    </div>
  )
}
function Empty({ seed }) {
  const { t, href } = useText()
  return (
    <p>
      {t('No published runs yet. ', 'Aucune partie publiée. ')}
      <a href={href('/play')}>{t('Play this scenario', 'Jouer ce scénario')}</a>
    </p>
  )
}
export function Research({ seed }) {
  const { t, fr, number, href } = useText()
  const [rows, set] = useState(null)
  const points = (n) =>
    indexed(seed) ? n.toFixed(2).replace('.', fr ? ',' : '.') : number(n)
  const ids = family(seed)
  useEffect(() => {
    const c = new AbortController()
    fetch('/api/standings?view=research&case=' + seed, { signal: c.signal })
      .then((r) => {
        if (!r.ok) throw Error()
        return r.json()
      })
      .then(set)
      .catch(() => {
        if (!c.signal.aborted) set(false)
      })
    return () => c.abort()
  }, [seed])
  return (
    <div className="research20">
      <h2>
        {t('Models across three scenarios', 'Les modèles sur trois scénarios')}
      </h2>
      <p>
        {t(
          'Historical replays are excluded. We average published live runs for each reported agent, model and reasoning setting within each scenario. The three averages carry equal weight. A model needs all three to rank.',
          'Les rejeux historiques sont exclus. Chaque combinaison déclarée d’agent, de modèle et de niveau de raisonnement reçoit une moyenne par scénario. Les trois moyennes ont le même poids. Il faut les trois pour obtenir un rang.',
        )}
      </p>
      <p>
        {t(
          'Open scenarios below to add a run. Ranges show the lowest and highest scores. Players can steer agents and choose which results to publish.',
          'Choisissez un scénario pour ajouter une partie. Les intervalles indiquent les scores extrêmes. Les joueurs peuvent guider leur agent et choisir les résultats publiés.',
        )}
      </p>
      <div className="studies20">
        {ids.map((id) => (
          <a key={id} href={href('/play?case=' + id)}>
            {scenarioName(id, fr)} <ArrowUpRight size={15} />
          </a>
        ))}
      </div>
      {rows === null ? (
        <p role="status">{t('Loading…', 'Chargement…')}</p>
      ) : rows === false ? (
        <p role="alert">
          {t('Could not load results.', 'Chargement impossible.')}
        </p>
      ) : !rows.length ? (
        <p>
          {t(
            'No runs with a reported model yet.',
            'Aucune partie avec un modèle déclaré.',
          )}
        </p>
      ) : (
        <>
          {[true, false].map((ranked) => {
            const group = rows.filter((r) => (r.value != null) === ranked)
            if (!group.length) return null
            return (
              <div key={String(ranked)}>
                <h3>
                  {ranked
                    ? indexed(seed)
                      ? t('Ranked · Index', 'Classés · Indice')
                      : t(
                          'Ranked · adjusted trips per day',
                          'Classés · trajets ajustés par jour',
                        )
                    : t('Missing scenarios', 'Scénarios manquants')}
                </h3>
                {group.map((r) => (
                  <div className="study20" key={r.key}>
                    <div>
                      {r.place && (
                        <b>
                          #{r.place} · {points(r.value)}
                        </b>
                      )}
                      <Agent profile={r} />
                    </div>
                    {r.cells.map((cell, i) => (
                      <div key={i}>
                        <small>{scenarioName(ids[i], fr)}</small>
                        {cell ? (
                          <>
                            <b>{points(cell.avg)}</b>
                            <small>
                              {cell.n}{' '}
                              {cell.n === 1
                                ? t('run', 'partie')
                                : t('runs', 'parties')}
                              {cell.n > 1
                                ? ' · ' +
                                  points(cell.min) +
                                  '–' +
                                  points(cell.max)
                                : ''}
                            </small>
                          </>
                        ) : (
                          <a href={href('/play?case=' + ids[i])}>
                            {t('Play', 'Jouer')} ↗
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )
          })}
        </>
      )}
    </div>
  )
}
