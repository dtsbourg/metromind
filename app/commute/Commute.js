'use client'
import { useState, useRef, useEffect, useMemo, useId } from 'react'
import {
  ArrowRight,
  ArrowUpDown,
  Route,
  Clock3,
  MapPinned,
  Link2,
  ArrowUpRight,
  Footprints,
  TrainFront,
} from 'lucide-react'
import { useLocale } from '../locale'
import SiteNav from '../SiteNav'
import Badge from '../LineBadge'
import { AgentLogo } from '../Agent'
import { normalize, clock } from '../../lib/engine.mjs'
import { defaultCase } from '../../sim/cases.mjs'
import { caseName, scenarios } from '../../lib/caseNames.mjs'
import stations from '../../sim/stations.json'
import { areaScores } from '../../lib/commute.mjs'
import TripMap from './TripMap'
import ShareTicket from './ShareTicket'

const modes = ['trip', 'reach', 'areas']
const stationIndex = stations.map(([name, , , lines], id) => ({
  id,
  name,
  lines,
  key: normalize(name),
}))
const delta = (n, fr) =>
  (n > 0 ? '+' : '') +
  n.toLocaleString(fr ? 'fr-FR' : 'en-US', { maximumFractionDigits: 1 })
const count = (r) => r.times.reduce((s, v) => s + (v != null), -1)
const duration = (seconds) =>
  seconds == null
    ? '—'
    : Math.floor(seconds / 60) +
      ' min ' +
      String(Math.round(seconds % 60)).padStart(2, '0') +
      ' s'
const initial = {
  from: 189,
  to: 176,
  time: '08:30',
  seed: defaultCase,
  tab: 'trip',
  entry: '',
  area: '',
  compare: false,
}
function readLink() {
  const q = new URLSearchParams(location.search)
  const tab = modes.includes(q.get('view')) ? q.get('view') : 'trip'
  const station = (k) =>
    q.has(k) && stations[Number(q.get(k))] ? Number(q.get(k)) : initial[k]
  const from = station('from'),
    dest = station('to')
  return {
    tab,
    from,
    to: dest === from ? (from === 176 ? 189 : 176) : dest,
    seed: scenarios[Number(q.get('case'))]
      ? Number(q.get('case'))
      : defaultCase,
    time: /^([01]\d|2[0-3]):[0-5]\d$/.test(q.get('at'))
      ? q.get('at')
      : initial.time,
    entry: q.get('entry') || '',
    area: q.get('area') || '',
    compare: q.has('compare') ? q.get('compare') === '1' : tab === 'reach',
  }
}
function Station({ id, label, choose, other }) {
  const [q, search] = useState(null),
    [index, focus] = useState(0)
  const list = useId()
  const key = normalize(q || '')
  const options = stationIndex
    .filter((s) => s.id !== other && s.key.includes(key))
    .sort(
      (a, b) =>
        a.key.indexOf(key) - b.key.indexOf(key) || a.name.localeCompare(b.name),
    )
    .slice(0, 8)
  function pick(i) {
    choose(i)
    search(null)
  }
  return (
    <div className="rideField">
      <label htmlFor={list + 'input'}>{label}</label>
      <input
        id={list + 'input'}
        role="combobox"
        autoComplete="off"
        aria-expanded={q !== null}
        aria-controls={list}
        aria-autocomplete="list"
        aria-activedescendant={
          q !== null && options[index] ? list + index : undefined
        }
        value={q ?? stations[id][0]}
        onFocus={(e) => {
          e.target.select()
          focus(0)
          search('')
        }}
        onBlur={() => search(null)}
        placeholder={stations[id][0]}
        onChange={(e) => {
          search(e.target.value)
          focus(0)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') e.target.blur()
          if (e.key === 'Enter' && options[index]) {
            pick(options[index].id)
            e.target.blur()
          }
          if (['ArrowUp', 'ArrowDown'].includes(e.key) && options.length) {
            e.preventDefault()
            const next =
              (index + (e.key === 'ArrowUp' ? -1 : 1) + options.length) %
              options.length
            focus(next)
            document
              .getElementById(list + next)
              ?.scrollIntoView({ block: 'nearest' })
          }
        }}
      />
      {q !== null && (
        <div id={list} role="listbox">
          {options.map((s, i) => (
            <button
              tabIndex={-1}
              role="option"
              aria-selected={i === index}
              id={list + i}
              key={s.id}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(s.id)}
            >
              {s.name}
              <span>
                {s.lines.slice(0, 3).map((k) => (
                  <Badge key={k} k={k} />
                ))}
              </span>
            </button>
          ))}
          {!options.length && <span>—</span>}
        </div>
      )}
    </div>
  )
}

function RouteCard({ chosen, base, run, from, to, time, seed }) {
  const { fr } = useLocale(),
    t = (a, b) => (fr ? b : a)
  const diff =
    base.seconds == null || chosen.seconds == null
      ? null
      : chosen.seconds - base.seconds
  return (
    <div className="rideCard">
      <div className="rideTotals">
        <div>
          <small>
            {run
              ? run.agent || run.alias
              : t('Original network', 'Réseau initial')}{' '}
            · {run ? 2055 : 2026}
          </small>
          <strong>{duration(chosen.seconds)}</strong>
        </div>
        {run && (
          <div>
            <small>2026</small>
            <b>{duration(base.seconds)}</b>
          </div>
        )}
      </div>
      {chosen.seconds == null ? (
        <p>
          {t(
            'No arrival within three hours. Try an earlier departure.',
            'Aucune arrivée sous trois heures. Essayez un départ plus tôt.',
          )}
        </p>
      ) : (
        <>
          <div className="rideLegs">
            {chosen.legs.map((l, i) => (
              <div key={i}>
                <time>{clock(l.depart)}</time>
                {l.line ? <Badge k={l.line} /> : <Footprints size={19} />}
                <span>
                  {l.from[0]} <ArrowRight size={13} /> {l.to[0]}
                  <small>
                    {l.line?.startsWith('MC') &&
                      run?.network?.designs?.[l.line.slice(1)]?.name + ' · '}
                    {l.toward
                      ? t('Towards ', 'Direction ') + l.toward
                      : t('Walk', 'Marche')}{' '}
                    · {clock(l.arrive)}
                  </small>
                </span>
              </div>
            ))}
          </div>
          {run && diff !== null && (
            <ShareTicket
              {...{ from, to, time, seed, diff, run, chosen, base }}
            />
          )}
        </>
      )}
    </div>
  )
}

function Districts({ areas, selected, setArea, before, after, origin }) {
  const { fr } = useLocale(),
    t = (a, b) => (fr ? b : a)
  const [filter, search] = useState(''),
    [sort, order] = useState('all')
  const active = areas.find((a) => a.code === selected)
  const summary = (paris) => {
    const ids = areas
      .filter((a) => a.code.startsWith('75') === paris)
      .flatMap((a) => a.ids)
    return delta(
      ids.reduce((n, i) => n + after[i] - before[i], 0) / ids.length,
      fr,
    )
  }
  const filtered = areas.filter((a) =>
    normalize(a.name).includes(normalize(filter)),
  )
  const sorted =
    sort === 'all'
      ? [...filtered].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
      : sort === 'gain'
        ? filtered.filter((a) => a.delta > 0)
        : filtered.filter((a) => a.delta < 0).reverse()
  return (
    <>
      <p>
        {t(
          'Change in the average number of other original stations reachable in 30 minutes from each local station.',
          'Évolution du nombre moyen d’autres gares du réseau initial accessibles en 30 min depuis chaque gare locale.',
        )}
      </p>
      <div className="rideTotals">
        <div>
          <small>Paris</small>
          <strong>{summary(true)}</strong>
        </div>
        <div>
          <small>{t('Rest of Île-de-France', 'Hors Paris')}</small>
          <strong>{summary(false)}</strong>
        </div>
      </div>
      {active && (
        <div className="areaCard">
          <b>
            {active.name} · {delta(active.delta, fr)}
          </b>
          <p>
            2026 ·{' '}
            {active.prior.toLocaleString(fr ? 'fr-FR' : 'en-US', {
              maximumFractionDigits: 1,
            })}{' '}
            → 2055 ·{' '}
            {active.current.toLocaleString(fr ? 'fr-FR' : 'en-US', {
              maximumFractionDigits: 1,
            })}
          </p>
          {active.ids.map((id) => (
            <button key={id} onClick={() => origin(id)}>
              {stations[id][0]} <b>{delta(after[id] - before[id])}</b>
              <ArrowUpRight size={14} />
            </button>
          ))}
        </div>
      )}
      <div className="areaSort">
        {[
          ['all', t('All', 'Toutes')],
          ['gain', t('Gains', 'Gains')],
          ['loss', t('Losses', 'Pertes')],
        ].map(([key, title]) => (
          <button
            key={key}
            aria-pressed={key === sort}
            onClick={() => order(key)}
          >
            {title}
          </button>
        ))}
      </div>
      <input
        className="areaFilter"
        type="search"
        aria-label={t('Find a district', 'Chercher une commune')}
        value={filter}
        onChange={(e) => search(e.target.value)}
        placeholder={t(
          'Commune or arrondissement',
          'Commune ou arrondissement',
        )}
      />
      <div className="rideRanks">
        {sorted.map((a) => (
          <button
            key={a.code}
            aria-pressed={selected === a.code}
            onClick={() => setArea(a.code)}
          >
            {a.name}
            <b className={a.delta < 0 ? 'loss' : a.delta > 0 ? 'gain' : ''}>
              {delta(a.delta, fr)}
            </b>
          </button>
        ))}
        {!sorted.length && <p>{t('No matching area', 'Aucun résultat')}</p>}
      </div>
    </>
  )
}
async function standings(seed, signal) {
  let offset = 0,
    entries = []
  do {
    const r = await fetch(
      '/api/standings?view=networks&case=' + seed + '&offset=' + offset,
      { signal },
    )
    if (!r.ok) throw Error()
    const page = await r.json()
    entries.push(...page.entries)
    offset = page.next
  } while (offset != null)
  return entries
}
export default function Commute() {
  const { fr, href } = useLocale(),
    t = (a, b) => (fr ? b : a)
  const [query, change] = useState(null)
  const { tab, seed, from, to, time, entry, compare, area } = query || initial
  const [list, load] = useState(null),
    [results, show] = useState(null),
    [bounds, regions] = useState(null),
    [counts, score] = useState(null)
  const [paths, lines] = useState(null),
    [error, fail] = useState(false),
    [copied, copy] = useState(false)
  const worker = useRef(null),
    serial = useRef(0),
    areaSerial = useRef(0)
  function update(patch) {
    copy(false)
    change((old) => {
      const next = { ...old, ...patch }
      if (next.from === next.to)
        next.to =
          old.from === next.from ? (next.from === 176 ? 189 : 176) : old.from
      return next
    })
  }
  useEffect(() => {
    change(readLink())
    const router = new Worker(new URL('./router.worker.js', import.meta.url), {
      type: 'module',
    })
    worker.current = router
    router.onerror = () => fail(true)
    router.onmessage = ({ data }) => {
      if (data.paths) {
        lines(data.paths)
        return
      }
      if (data.id !== serial.current && data.id !== areaSerial.current) return
      if (data.failed) fail(true)
      else if (data.results) show(data.results)
      else score(data)
    }
    return () => router.terminate()
  }, [])
  useEffect(() => {
    if (!query) return
    serial.current++
    areaSerial.current--
    const ctrl = new AbortController()
    load(null)
    show(null)
    score(null)
    standings(seed, ctrl.signal)
      .then((rows) => {
        if (!ctrl.signal.aborted) load(rows)
      })
      .catch(() => {
        if (!ctrl.signal.aborted) fail(true)
      })
    return () => ctrl.abort()
  }, [seed, !!query])
  useEffect(() => {
    if (tab === 'areas' && !bounds)
      fetch('/communes.json')
        .then((r) => r.json())
        .then(regions)
        .catch(() => fail(true))
  }, [tab])
  const start = Number(time.slice(0, 2)) * 3600 + Number(time.slice(3)) * 60
  useEffect(() => {
    if (!list) return
    show(null)
    score(null)
    worker.current.postMessage({
      id: ++serial.current,
      start,
      from,
      to,
      entries: list,
    })
  }, [list, start, from, to])
  const ordered = useMemo(
    () =>
      results && list
        ? results
            .slice(1)
            .map((r, i) => ({ ...r, run: list[i] }))
            .sort(
              (a, b) =>
                (a.seconds ?? Infinity) - (b.seconds ?? Infinity) ||
                a.transfers - b.transfers,
            )
        : [],
    [results, list],
  )
  const base = results?.[0]
  const chosen =
    entry === 'base' && tab !== 'areas'
      ? base
      : ordered.find((r) => r.id === entry) || ordered[0] || base
  const run = chosen?.run
  useEffect(() => {
    if (tab !== 'areas' || !chosen) return
    score(null)
    worker.current.postMessage({
      id: --areaSerial.current,
      start,
      area: run || { network: null },
    })
  }, [tab, chosen, start])
  const areas = useMemo(() => {
    if (!counts || !bounds) return []
    const scores = areaScores(bounds, counts.before, counts.after)
    const lookup = new Map(bounds.map((a) => [a.code, a]))
    return scores.map((a) => ({ ...lookup.get(a.code), ...a }))
  }, [bounds, counts])
  useEffect(() => {
    if (!query || !chosen) return
    const params = new URLSearchParams({
      case: seed,
      from,
      to,
      at: time,
      view: tab,
      entry: chosen.id,
      compare: compare ? '1' : '0',
    })
    if (area && tab === 'areas') params.set('area', area)
    history.replaceState(history.state, '', '?' + params)
  }, [query, chosen])
  const ready = chosen && (tab !== 'areas' || areas.length > 0)
  function mode(tab) {
    update({
      tab,
      compare: tab === 'reach',
      area: '',
      entry: chosen?.id === 'base' && tab !== 'trip' ? '' : chosen?.id || entry,
    })
  }
  function pick(item) {
    if (tab === 'areas') update({ area: item.code })
    else if (item.id < stations.length && item.id !== to)
      update({ from: item.id })
  }
  const ranks =
    tab === 'reach' ? [...ordered].sort((a, b) => count(b) - count(a)) : ordered
  return (
    <div className="site journey19">
      <SiteNav />
      <div className="rideBody">
        <section className="ridePanel">
          <div className="rideHeading">
            <h1>{t('My commute', 'Mon trajet')}</h1>
            <button
              disabled={!ready}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(location.href)
                  copy(true)
                } catch {
                  window.prompt(t('Copy link', 'Copier le lien'), location.href)
                }
              }}
            >
              <Link2 size={16} />
              {copied ? t('Copied', 'Copié') : t('Copy link', 'Copier le lien')}
            </button>
          </div>
          <div className="rideTabs">
            {[
              [Route, t('Journey', 'Trajet')],
              [Clock3, '30 min'],
              [MapPinned, t('Districts', 'Communes')],
            ].map(([Icon, text], i) => (
              <button
                key={text}
                aria-pressed={tab === modes[i]}
                onClick={() => mode(modes[i])}
              >
                <Icon size={16} />
                {text}
              </button>
            ))}
          </div>
          {tab !== 'areas' && (
            <div className="rideStops">
              <Station
                id={from}
                other={tab === 'trip' ? to : -1}
                label={t('From', 'Départ')}
                choose={(id) => update({ from: id })}
              />
              {tab === 'trip' && (
                <>
                  <button
                    className="rideSwap"
                    aria-label={t('Swap stations', 'Inverser')}
                    onClick={() => update({ from: to, to: from })}
                  >
                    <ArrowUpDown size={18} />
                  </button>
                  <Station
                    id={to}
                    other={from}
                    label={t('To', 'Arrivée')}
                    choose={(id) => update({ to: id })}
                  />
                </>
              )}
            </div>
          )}
          <div className="rideOptions">
            <input
              aria-label={t('Departure', 'Heure de départ')}
              type="time"
              value={time}
              onChange={(e) => {
                if (e.target.value) update({ time: e.target.value })
              }}
            />
            <select
              aria-label={t('Scenario', 'Scénario')}
              value={seed}
              onChange={(e) => {
                load(null)
                show(null)
                update({ seed: +e.target.value, entry: '', area: '' })
              }}
            >
              {Object.keys(scenarios).map((id) => (
                <option key={id} value={id}>
                  {caseName(id, fr)}
                </option>
              ))}
            </select>
          </div>
          {error ? (
            <button onClick={() => location.reload()}>
              {t(
                'Could not load journeys. Retry',
                'Trajets indisponibles. Réessayer',
              )}
            </button>
          ) : !chosen ? (
            <p role="status">
              {t('Comparing timetables…', 'Comparaison des horaires…')}
            </p>
          ) : (
            <>
              {list.length === 0 && (
                <p>
                  {t(
                    'No published runs in this scenario yet. Showing the original timetable.',
                    'Aucune partie publiée pour ce scénario. Horaires du réseau initial.',
                  )}
                </p>
              )}
              {entry && entry !== chosen.id && (
                <p>
                  {t(
                    'That run is unavailable. Showing the first available result.',
                    'Partie indisponible. Premier résultat disponible affiché.',
                  )}
                </p>
              )}
              {tab === 'areas' && !!list.length && (
                <select
                  className="areaFilter"
                  aria-label={t('Player', 'Joueur')}
                  value={chosen.id}
                  onChange={(e) => {
                    score(null)
                    update({ entry: e.target.value, area: '' })
                  }}
                >
                  {list.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.agent || r.model} · {r.alias}
                      {r.replayedFrom && t(' · Replay', ' · Rejeu')}
                    </option>
                  ))}
                </select>
              )}
              {tab === 'trip' ? (
                <RouteCard {...{ base, chosen, run, from, to, time, seed }} />
              ) : tab === 'reach' ? (
                <>
                  <div className="rideTotals">
                    <div>
                      <small>
                        {run?.agent ||
                          run?.alias ||
                          t('Stations in 30 min', 'Gares en 30 min')}{' '}
                        · {run ? 2055 : 2026}
                      </small>
                      <strong>{count(chosen)}</strong>
                    </div>
                    <div>
                      <small>2026</small>
                      <strong>{count(base)}</strong>
                    </div>
                  </div>
                  <p>
                    <b>
                      {count(chosen) - count(base) > 0 ? '+' : ''}
                      {count(chosen) - count(base)}{' '}
                      {t('stations vs 2026', 'gares par rapport à 2026')}.
                    </b>{' '}
                    {t(
                      'Choose an original station on the map to start there. New stops count once they open.',
                      'Choisissez une gare de départ du réseau initial sur la carte. Les nouvelles gares comptent dès leur ouverture.',
                    )}
                  </p>
                </>
              ) : ready ? (
                <Districts
                  {...{ areas, ...counts }}
                  selected={area}
                  setArea={(area) => update({ area })}
                  origin={(from) =>
                    update({ from, tab: 'reach', compare: true })
                  }
                />
              ) : (
                <p role="status">
                  {t('Measuring access…', 'Calcul de la desserte…')}
                </p>
              )}
              {tab !== 'areas' && (
                <div className="rideRanks">
                  <h2>
                    {tab === 'trip'
                      ? t('Fastest journeys', 'Trajets les plus rapides')
                      : t('Most stations reached', 'Gares accessibles')}{' '}
                    <small>
                      · {list.length}{' '}
                      {list.length === 1
                        ? t('run', 'partie')
                        : t('runs', 'parties')}
                    </small>
                  </h2>
                  {[base, ...ranks].map((r) => (
                    <button
                      key={r.id}
                      aria-pressed={r.id === chosen.id}
                      onClick={() => update({ entry: r.id })}
                    >
                      {r.run ? (
                        <AgentLogo name={r.run.agent} model={r.run.model} />
                      ) : (
                        <TrainFront size={17} />
                      )}
                      <span>
                        {r.run?.agent ||
                          r.run?.model ||
                          (r.run
                            ? t('Player', 'Joueur')
                            : t('Original network', 'Réseau initial'))}
                        <small>
                          {r.run
                            ? [
                                r.run.model !== r.run.agent && r.run.model,
                                r.run.alias,
                              ]
                                .filter(Boolean)
                                .join(' · ')
                            : '2026'}
                        </small>
                      </span>
                      <span>
                        {tab === 'trip' ? duration(r.seconds) : count(r)}
                        {tab === 'trip' && r.seconds != null && (
                          <small>
                            {r.transfers === 0
                              ? r.legs.some((l) => l.line)
                                ? 'Direct'
                                : t('Walk', 'Marche')
                              : r.transfers +
                                ' ' +
                                (fr
                                  ? 'corresp.'
                                  : r.transfers === 1
                                    ? 'transfer'
                                    : 'transfers')}
                          </small>
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              {run && (
                <a
                  className="rideLink"
                  href={href('/map?entry=' + run.id + '&year=2055')}
                >
                  {t('Replay', 'Revoir')} · {run.alias}
                  <ArrowUpRight size={16} />
                </a>
              )}
            </>
          )}
          <details className="rideNotes">
            <summary>{t('How estimates work', 'Méthode de calcul')}</summary>
            <p>
              {t(
                'Earliest scheduled arrival within three hours, including waits. Allow two minutes to transfer and walks of up to 600 m between nearby stations at 1.25 m/s. Trains may be full in the simulation. This planner assumes space on board.',
                'Première arrivée prévue sous trois heures, attente comprise. Correspondance de deux minutes minimum, marche entre gares voisines jusqu’à 600 m à 1,25 m/s. Le calcul suppose une place disponible à bord même si la simulation affiche une rame pleine.',
              )}
            </p>
            <p>
              {t(
                'Every published final network is compared with the original 2026 timetable. The districts view averages the change per station within Île-de-France. Uncolored areas have no original station. Station access excludes the origin.',
                'Chaque réseau publié de 2055 est comparé aux horaires initiaux de 2026. La carte des communes affiche la variation moyenne par gare en Île-de-France. Les zones sans gare initiale restent sans couleur. La gare de départ est exclue du total.',
              )}
            </p>
          </details>
        </section>
        <TripMap
          {...{
            tab,
            chosen: ready ? chosen : null,
            base,
            from,
            to,
            paths,
            areas,
            selected: area,
            pick,
            compare,
            toggle: () => update({ compare: !compare }),
          }}
        />
      </div>
    </div>
  )
}
