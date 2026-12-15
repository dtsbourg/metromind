'use client'
import { Calendar } from './Express'
import { phases, expressColors } from '../sim/gpe.mjs'
import { useLocale } from './locale'
import { Languages } from './locale'
import Watch from './Watch'
import MapComparison from './MapComparison'
import Gate from './Gate'
import PlayTicket from './PlayTicket'
import Badge, { ProjectName } from './LineBadge'
import { routeLabel } from '../lib/planned.mjs'
import Tournament from './Tournament'
import Strategy from './Strategy'
import Operator from './Operator'
import { useEffect, useRef, useState } from 'react'
import {
  Trophy,
  Route,
  ChevronUp,
  Search,
  X,
  Layers3,
  Columns2,
  Info,
  Play,
  Pause,
  Plus,
  Minus,
  Box,
  Map as MapIcon,
  TrainFront,
  Users,
  ChevronDown,
  SlidersHorizontal,
  ArrowUpRight,
  RotateCcw,
  RotateCw,
  LocateFixed,
  Expand,
  Compass,
} from 'lucide-react'
import {
  read,
  prepare,
  applyReplay,
  selectNetwork,
  clock,
  normalize,
  mode,
  position,
  modes,
  label,
  pad,
} from '../lib/engine.mjs'
import { atlas } from '../lib/atlas'
import { ids } from '../lib/planned.mjs'
import { timetable } from '../sim/timetable.mjs'
import { works } from '../sim/network.mjs'

const footprint = phases.flatMap((section) => section.points)
const fmt = (n) => n.toLocaleString('en-US')
function Button({ text, children, ...props }) {
  const { tr, href } = useLocale()

  return (
    <button
      type="button"
      className="icon"
      title={tr(text)}
      aria-label={tr(text)}
      {...props}
    >
      {children}
    </button>
  )
}
function panelItem(p) {
  return (
    <>
      <span>{p.name}</span>
      <span className="badges">
        {p.lines.map((l) => (
          <Badge k={l} key={l} />
        ))}
      </span>
    </>
  )
}
function Chart({ sub, end, time, seek }) {
  const { tr, href } = useLocale()

  const max = Math.max(...sub.graph, 1),
    pct = (time / end) * 100
  const points = sub.graph
    .map((v, i) => (i * 1000) / 300 + ',' + (42 - (v / max) * 40))
    .join(' ')
  return (
    <div className="chart" style={{ '--pct': pct + '%' }}>
      <svg viewBox="0 0 1000 42" preserveAspectRatio="none" aria-hidden>
        <polygon points={'0,42 ' + points + ' 1000,42'} fill="#d9d7c9" />
        <polygon
          points={'0,42 ' + points + ' 1000,42'}
          fill="#76c6c2"
          style={{ clipPath: 'inset(0 ' + (100 - pct) + '% 0 0)' }}
        />
        <polyline
          points={points}
          stroke="#183360"
          strokeWidth="1.25"
          vectorEffect="non-scaling-stroke"
          fill="none"
        />
      </svg>
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} style={{ left: ((i * 10800) / end) * 100 + '%' }}>
          {tr(pad((i * 3) % 24))}
          <em>:00</em>
        </span>
      ))}
      <i />
      <input
        aria-label={tr('Simulation time')}
        aria-valuetext={clock(time, true)}
        min="0"
        max={end}
        step="1"
        type="range"
        value={Math.floor(time)}
        onChange={(e) => seek(+e.target.value)}
      />
    </div>
  )
}
function Detail({ v, net, sub, time, select, go }) {
  const { tr, href } = useLocale()

  if (v.type === 'train') {
    const t = net.trains[v.id],
      p = position(t, time),
      before = time < t.start,
      after = time >= t.end
    return (
      <>
        <h2>
          <Badge k={t.line} />
          {tr(t.dest)}
        </h2>
        <p>
          {tr(routeLabel(t.line, net.network))} {tr('from')}{' '}
          {net.places[t.st[0]].name}
        </p>
        <div className="stat">
          {tr(
            before
              ? 'Scheduled departure'
              : after
                ? 'Arrived'
                : p.stopped
                  ? 'At station'
                  : 'Next stop',
          )}
          <strong>
            {tr(
              before
                ? clock(t.start, true)
                : after
                  ? clock(t.end, true)
                  : net.places[t.st[p.stopped ? p.i : p.i + 1]].name,
            )}
          </strong>
        </div>
        <div className="stat">
          {tr('Riders / capacity')}
          <strong>
            {tr(fmt(before || after ? 0 : p.load))} / {tr(fmt(t.capacity))}
          </strong>
        </div>
        <button
          className="reset locate"
          onClick={() => go(t, before || after ? t.start : time)}
        >
          <LocateFixed />
          {tr(before || after ? 'Jump to departure' : 'Locate train')}
        </button>
        <h3>{tr('Scheduled stops')}</h3>
        {t.st.map((id, j) => (
          <button
            className={'row ' + (time >= t.t[4 * j + 1] ? 'past' : '')}
            key={j}
            onClick={() => select({ type: 'station', id }, true)}
          >
            {net.places[id].name}
            <time>{tr(clock(t.t[j * 4 + (j ? 0 : 1)], true))}</time>
          </button>
        ))}
      </>
    )
  }
  const p = net.places[v.id],
    deps = p.departures
      .filter((d) => d.time >= time && sub.enabled.has(d.line))
      .slice(0, 12)
  return (
    <>
      <h2>{p.name}</h2>
      <div className="badges">
        {p.lines.map((k) => (
          <Badge key={k} k={k} />
        ))}
      </div>
      <h3>{tr('Next departures')}</h3>
      {deps.length === 0 && (
        <p>{tr('No more departures on the visible lines today.')}</p>
      )}
      {deps.map((d, i) => (
        <button
          key={i}
          className="row departure"
          onClick={() => select({ type: 'train', id: d.id })}
        >
          <Badge k={d.line} />
          <span>{tr(d.dest)}</span>
          <time>{tr(clock(d.time, true))}</time>
        </button>
      ))}
    </>
  )
}
export default function Page() {
  const { tr, href, fr } = useLocale()

  const viewport = useRef(null),
    engine = useRef(null),
    world = useRef(null),
    input = useRef(null)
  const [book, setBook] = useState(null),
    [active, setActive] = useState('hold')
  const [game, setGame] = useState({
    obs: null,
    plans: [],
    picks: [],
    custom: null,
    seed: 11,
  })
  const [campaign, setCampaign] = useState({
    seed: 11,
    policy: 'balance',
    index: 0,
    busy: '',
  })
  const [longTerm, setLongTerm] = useState(true)
  const [mapped, setMapped] = useState(null)
  const [board, setBoard] = useState(true)
  const [crowded, showCrowd] = useState(false)
  const [layers, setLayers] = useState({
    names: true,
    badges: true,
    trains: true,
    city: true,
    works: true,
    plan: false,
  })
  const [pin, setPin] = useState(null)
  const [expanded, expand] = useState(false)
  const pinRef = useRef(null),
    actions = useRef(null)
  function highlight(key) {
    world.current?.highlight(key || pinRef.current)
  }
  function clearPin() {
    pinRef.current = null
    setPin(null)
    highlight(null)
  }
  function frameRoute(key) {
    setTip(null)
    if (key === pinRef.current) {
      clearPin()
      return
    }
    const id = key.slice(2)
    const project =
      key.startsWith('p:') && (works[id] || net.network?.designs[id])
    const places = project
      ? project.points || project.stops.map((i) => net.places[i])
      : net.places.filter((p) => p.lines.includes(id))
    if (!places.length) return
    if (project && !layers.works) setLayers({ ...layers, works: true })
    if (enabled.size !== all.length) change(all)
    close()
    pinRef.current = key
    setPin(key)
    highlight(key)
    world.current.line(places)
    expand(false)
  }
  actions.current = frameRoute
  function spot(key) {
    return {
      'aria-pressed': key === pin,
      onMouseEnter: () => highlight(key),
      onMouseLeave: () => highlight(null),
      onFocus: () => highlight(key),
      onBlur: () => highlight(null),
      onClick: () => frameRoute(key),
    }
  }
  function traffic(mode) {
    showCrowd(mode)
    if (mode) setLayers({ ...layers, trains: true })
  }
  useEffect(() => {
    world.current?.layers(layers)
    world.current?.crowd(crowded)
  }, [layers, crowded])
  const [personal, watch] = useState(null)
  const [comparison, setComparison] = useState(false)
  const canCompare = !!(personal?.entry && mapped?.scenario)
  const compareLabel = fr ? 'Avant / après' : 'Before / after'
  function toggleComparison() {
    const url = new URL(location.href)
    if (comparison) url.searchParams.delete('compare')
    else url.searchParams.set('compare', '1')
    history.replaceState(history.state, '', url)
    setComparison(!comparison)
  }
  const pending = !!personal?.spectator && !mapped
  const baseline = useRef(null)
  useEffect(() => {
    const e = engine.current
    if (e?.waiting && !pending) {
      e.waiting = false
      e.playing = !matchMedia('(prefers-reduced-motion: reduce)').matches
      setPlaying(e.playing)
    }
  }, [pending])
  function resetMap() {
    if (!mapped || !baseline.current) return
    apply('hold', baseline.current)
  }
  function applyYear({
    snapshot,
    ledger,
    metrics,
    model,
    caseName,
    story,
    scenario,
  }) {
    const focusStory =
      story && (story.key !== engine.current.focused || !!pinRef.current)
    apply('annual', snapshot, ledger.network)
    if (story) {
      if (engine.current.focused !== story.key) {
        if (story.kind === 'line') world.current.line(story.points)
        else if (story.kind === 'service') {
          const stops = engine.current.net.places.filter((p) =>
            p.lines.includes(story.line),
          )
          if (stops.length) world.current.line(stops)
        } else if (ledger.network?.gpe) world.current.line(footprint)
        else world.current.home()
        engine.current.focused = story.key
      }
    } else {
      const project =
        ledger.network &&
        [...ledger.network.open, ...ledger.network.building].find(
          (k) => (works[k] || ledger.network.designs[k]).stock,
        )
      if (project && engine.current.focused !== project) {
        const corridor = works[project] || ledger.network.designs[project]
        world.current.line(
          corridor.points ||
            corridor.stops.map((id) => engine.current.net.places[id]),
          panel === 'ops' && window.innerWidth > 810 ? 420 : 0,
        )
        engine.current.focused = project
      } else if (!project && ledger.network?.gpe) {
        if (engine.current.focused !== 'gpe') world.current.line(footprint)
        engine.current.focused = 'gpe'
      } else if (!project) engine.current.focused = null
    }
    setMapped({
      year: ledger.year,
      scenario,
      entries: metrics.entered,
      model,
      caseName,
      changes: metrics.changes,
      network: ledger.network,
      lineTrips: snapshot.lineTrips,
      focus: focusStory && (story.line || (story.kind === 'line' && story.key)),
    })
  }
  async function horizon(years) {
    if (!years && mapped) {
      const replay = await read(
        'hold' + (game.seed === 11 ? '' : '-' + game.seed),
      )
      apply('hold', replay)
    }
    setLongTerm(years)
  }
  function apply(id, snapshot, network) {
    if (id !== 'annual') setMapped(null)
    const e = engine.current
    const enabled = [...e.sub.enabled],
      full = enabled.length === ids(e.net).length
    const replace = !!(e.net.network || network)
    const n = replace
      ? prepare(network ? timetable(e.data, network).data : e.data)
      : e.net
    applyReplay(n, snapshot)
    if (replace) {
      n.network = network
      e.net = n
      e.time = Math.min(e.time, n.end)
      setNet(n)
      setTip(null)
      setSel(null)
      setPanel((v) => (v === 'detail' ? '' : v))
      world.current.replace(n)
    }
    const available = ids(n),
      keep = enabled.filter((k) => available.includes(k))
    change(id === 'annual' && !full && keep.length ? keep : available)
    setActive(id)
    setPassengers(true)
  }
  const [passengers, setPassengers] = useState(false)
  const [net, setNet] = useState(null),
    [sub, setSub] = useState(null),
    [time, setTime] = useState(8 * 3600 + 29 * 60)
  const [playing, setPlaying] = useState(true),
    [speed, setSpeed] = useState(12),
    [panel, setPanel] = useState(''),
    [q, setQ] = useState('')
  const [sel, setSel] = useState(null),
    [view, setView] = useState({ tilt: true, bearing: 0, scale: 0.18 }),
    [tip, setTip] = useState(null),
    [error, setError] = useState('')
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const entry = params.get('entry')
    setComparison(!!entry && params.get('compare') === '1')
    const spectator = new URLSearchParams(location.hash.slice(1)).get('watch')
    if (entry || spectator) watch(entry ? { entry } : { spectator })
    else if (params.get('demo') === 'x2') watch({ demo: true })
  }, [])
  const focusedShare = useRef(false)
  useEffect(() => {
    if (!mapped || !personal?.entry || !net) return
    const explicit =
      !focusedShare.current && new URLSearchParams(location.search).get('focus')
    focusedShare.current = true
    const line = explicit || mapped.focus
    if (!line) return
    if (
      /^[CX][1-3]$/.test(line) &&
      (mapped.network?.open.includes(line) ||
        mapped.network?.building.includes(line))
    )
      frameRoute('p:' + line)
    else if (/^M[0-9]{1,2}B?$/.test(line)) frameRoute('l:' + line)
  }, [mapped, personal, net])
  function close() {
    setPanel('')
    setSel(null)
    world.current?.choose(null)
    input.current?.blur()
    setQ('')
  }
  function open(s) {
    close()
    setPanel(s)
  }
  function change(list, fit = false) {
    clearPin()
    const e = engine.current
    if (!list.length) return
    const v = selectNetwork(e.net, new Set(list))
    e.sub = v
    setSub(v)
    world.current.set(v)
    if (fit) {
      world.current.line(v.places)
      close()
    }
  }
  function select(v, focus = false) {
    close()
    clearPin()
    if (!v) return
    const n = engine.current.net
    if (
      v.type === 'station' &&
      !n.places[v.id].lines.some((k) => engine.current.sub.enabled.has(k))
    )
      change(all)
    setSel(v)
    world.current.choose(v)
    setPanel('detail')
    if (focus) world.current.focus(n.places[v.id])
  }
  function toggle() {
    const e = engine.current
    if (e && !e.waiting) setPlaying((e.playing = !e.playing))
  }
  function seek(t) {
    if (engine.current.waiting) return
    engine.current.time = t
    setTime(t)
  }
  useEffect(() => {
    let dead = false,
      id
    async function start() {
      const [data, base, reference] = await Promise.all([
        read('rail'),
        read('hold'),
        fetch('/benchmark.json').then((r) => r.json()),
      ])
      if (dead) return
      const n = prepare(data)
      baseline.current = base
      applyReplay(n, base)
      setBook(reference)
      if (dead) return
      const waiting =
        !!new URLSearchParams(location.hash.slice(1)).get('watch') &&
        !new URLSearchParams(location.search).get('entry')
      const e = (engine.current = {
        waiting,
        net: n,
        data,
        time: 8 * 3600 + 29 * 60,
        speed: 12,
        playing:
          !waiting && !matchMedia('(prefers-reduced-motion: reduce)').matches,
      })
      const map = (world.current = atlas(viewport.current, n, {
        fr,
        tooltip: setTip,
        select: (v) =>
          v?.type === 'route' ? actions.current(v.id) : select(v),
        hover: (key) => highlight(pinRef.current || key),
        view: setView,
        error: setError,
      }))
      change(ids(n))
      if (new URLSearchParams(location.search).get('gpe') === '1') {
        setLayers((v) => ({ ...v, plan: true }))
        map.line(footprint)
      }
      setNet(n)
      setPlaying(e.playing)
      let last = performance.now(),
        prev = 0,
        locked = waiting,
        at = -1
      function loop(now) {
        if (dead) return
        if (e.playing) {
          e.time += Math.min((now - last) / 1000, 0.15) * e.speed
          if (e.time > e.net.end) e.time = 0
        }
        last = now
        if (now - prev > 90) {
          setTime(e.time)
          prev = now
        }
        if (locked !== e.waiting || e.time !== at || map.changed())
          map.update(now, e.time, e.waiting ? [] : e.sub.active(e.time))
        locked = e.waiting
        at = e.time
        id = requestAnimationFrame(loop)
      }
      id = requestAnimationFrame(loop)
      document.addEventListener('keydown', keys)
    }
    function keys(ev) {
      const map = world.current
      if (ev.key === 'Escape') {
        clearPin()
        expand(false)
        close()
        return
      }
      if (
        ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') ||
        (ev.key === '/' && ev.target.tagName !== 'INPUT')
      ) {
        ev.preventDefault()
        input.current?.focus()
        return
      }
      if (
        ['INPUT', 'SELECT', 'BUTTON'].includes(ev.target.tagName) ||
        ev.metaKey ||
        ev.ctrlKey
      )
        return
      const action = {
        ' ': toggle,
        '+': () => map.zoom(1.4),
        '=': () => map.zoom(1.4),
        '-': () => map.zoom(0.72),
        ArrowLeft: () => map.rotate(-0.32),
        ArrowRight: () => map.rotate(0.32),
        r: map.region,
        h: map.home,
      }[ev.key]
      if (action) {
        ev.preventDefault()
        action()
      }
    }
    start().catch((e) => {
      if (!dead) {
        console.error(e)
        setError('The map could not load. Reload to try again.')
      }
    })
    return () => {
      dead = true
      cancelAnimationFrame(id)
      world.current?.dispose()
      document.removeEventListener('keydown', keys)
    }
  }, [])
  const all = ids(net)
  const map = world.current,
    enabled = sub?.enabled || new Set()
  const expressYear = net?.network?.gpe
  const showExpress = expressYear
    ? all.some((k) => expressColors[k] && enabled.has(k))
    : layers.plan
  function toggleExpress(on) {
    if (expressYear) {
      const rest = [...enabled].filter((k) => !expressColors[k])
      change(
        on
          ? [...rest, ...all.filter((k) => expressColors[k])]
          : rest.length
            ? rest
            : all.filter((k) => !expressColors[k]),
      )
    } else {
      setLayers({ ...layers, plan: on })
      const url = new URL(location.href)
      if (on) url.searchParams.set('gpe', '1')
      else url.searchParams.delete('gpe')
      history.replaceState(history.state, '', url)
    }
    if (on) {
      map.line(footprint)
      close()
    }
  }
  const projects = mapped?.network
    ? [...mapped.network.open, ...mapped.network.building].sort(
        (a, b) =>
          Number(!!mapped.network.designs[b]) -
          Number(!!mapped.network.designs[a]),
      )
    : []
  const edits = Object.entries(mapped?.changes || {}).filter(
    ([k, v]) => v && !/^M[CX]/.test(k),
  )
  const count = edits.length + projects.length
  const key = normalize(q),
    found =
      net?.places
        .filter((p) => (key ? p.key.includes(key) : p.lines.length >= 3))
        .sort(
          (a, b) =>
            Number(b.key.startsWith(key)) - Number(a.key.startsWith(key)) ||
            b.lines.length - a.lines.length,
        )
        .slice(0, 14) || []
  const matched = key
    ? all.filter(
        (k) =>
          normalize(label(k)) === key ||
          normalize(k) === key ||
          normalize(routeLabel(k, net.network)) === key,
      )
    : []
  function goto(region) {
    clearPin()
    close()
    if (enabled.size !== all.length) change(all)
    region ? map.region() : map.home()
  }
  function go(t, when) {
    seek(when)
    map.focus(position(t, when))
  }
  const scale = [
    50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 25,
  ].find((x) => view.scale * x <= 112)
  return (
    <main className={board ? 'withBoard' : ''}>
      <div
        ref={viewport}
        className="atlas"
        role="region"
        aria-label={tr('Interactive Paris rail map')}
      >
        <canvas />
        <canvas />
        <canvas data-before="rail" width="0" height="0" />
        <canvas data-after="rail" />
        <canvas data-before="moving" width="0" height="0" />
        <canvas data-after="moving" />
        <canvas />
        <canvas data-before="names" width="0" height="0" />
        <canvas data-after="names" />
      </div>
      {!net && <div className="loading">{tr(error || 'Building Paris…')}</div>}
      {net && (
        <>
          {canCompare && comparison && (
            <MapComparison
              map={map}
              data={engine.current.data}
              baseline={baseline.current}
              scenario={mapped.scenario}
              year={mapped.year}
              onClose={toggleComparison}
            />
          )}
          <header>
            <div className="left">
              <a
                href={href('/')}
                className="brand paper"
                aria-label={tr('MetroMind home')}
              >
                <Gate />
                <span>MetroMind</span>
              </a>
              <div
                className={
                  'search paper ' + (panel === 'search' ? 'searching' : '')
                }
              >
                <Search size={18} />
                <input
                  ref={input}
                  placeholder={tr('Find a station or line')}
                  aria-label={tr('Find a station or line')}
                  value={q}
                  onFocus={() => {
                    setPanel('search')
                    setSel(null)
                    map.choose(null)
                  }}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      if (matched.length) change(matched, true)
                      else if (found[0])
                        select({ type: 'station', id: found[0].id }, true)
                    }
                  }}
                />
                {panel === 'search' ? (
                  <Button text={tr('Close search')} onClick={close}>
                    <X />
                  </Button>
                ) : (
                  <kbd>/</kbd>
                )}
              </div>
            </div>
            <div className="right">
              <Languages />
              <PlayTicket />
              <button
                className="cup paper"
                aria-label={tr(
                  personal
                    ? board
                      ? 'Hide standings'
                      : 'Show replay'
                    : 'AI leaderboard',
                )}
                aria-pressed={board && panel !== 'ops'}
                onClick={() => {
                  if (!personal && board && panel !== 'ops') {
                    location.assign(href('/leaderboard'))
                    return
                  }
                  setBoard(panel === 'ops' || !board)
                  close()
                }}
              >
                <Trophy />
                <span>
                  {personal
                    ? tr('Replay')
                    : board && panel !== 'ops'
                      ? tr('Leaderboard')
                      : fr
                        ? 'Parties'
                        : 'Runs'}
                </span>
              </button>
              <button
                className="ops paper"
                aria-label={tr('Operations benchmark')}
                disabled={!!campaign.busy}
                aria-pressed={panel === 'ops'}
                onClick={async () => {
                  if (panel === 'ops') {
                    close()
                    return
                  }
                  if (personal)
                    history.replaceState(history.state, '', location.pathname)
                  watch(null)
                  setBoard(false)
                  if (!longTerm && mapped) await horizon(false)
                  open('ops')
                }}
              >
                <SlidersHorizontal />
                <span>{tr('Simulator')}</span>
              </button>
              <button
                className="region paper"
                aria-label={tr(view.region ? 'Central Paris' : 'Full region')}
                onClick={() => goto(!view.region)}
              >
                {view.region ? <LocateFixed /> : <Expand />}
                <span>{tr(view.region ? 'Central Paris' : 'Full region')}</span>
              </button>

              <button
                className="info paper"
                aria-label={tr('About the simulation')}
                onClick={() => (panel === 'about' ? close() : open('about'))}
              >
                <Info />
              </button>
            </div>
          </header>
          {personal ? (
            <Watch
              spot={spot}
              visible={board}
              exit={() => setBoard(false)}
              target={personal}
              apply={applyYear}
            />
          ) : (
            <Tournament
              resetMap={resetMap}
              visible={board}
              apply={applyYear}
              exit={() => setBoard(false)}
              busy={campaign.busy}
            />
          )}
          {(pin ||
            enabled.size < all.length ||
            (layers.works && count > 0)) && (
            <div className="changes12">
              {pin ? (
                <button className="clear12" onClick={clearPin}>
                  {pin.startsWith('p:') ? (
                    <ProjectName
                      id={pin.slice(2)}
                      network={net.network}
                      explain={false}
                    />
                  ) : (
                    tr(routeLabel(pin.slice(2), net.network))
                  )}{' '}
                  <X size={16} /> {fr ? 'Effacer' : 'Clear'}
                </button>
              ) : enabled.size < all.length ? (
                <button className="clear12" onClick={() => change(all)}>
                  {tr('Show all lines')} <X size={16} />
                </button>
              ) : null}
              {layers.works && count > 0 && (
                <section>
                  <button
                    className="changeHead12"
                    aria-expanded={expanded}
                    onClick={() => {
                      expand(!expanded)
                      highlight(null)
                    }}
                  >
                    <Route size={18} />
                    {fr ? 'Évolution du réseau' : 'Network changes'}
                    <b>{count}</b>
                    {expanded ? (
                      <ChevronDown size={16} />
                    ) : (
                      <ChevronUp size={16} />
                    )}
                  </button>
                  {expanded && (
                    <div className="routes12">
                      <small>
                        {fr
                          ? 'Survolez pour surligner, cliquez pour cadrer.'
                          : 'Hover to highlight. Select to frame a route.'}
                      </small>
                      {projects.map((k) => {
                        const p = works[k] || mapped.network.designs[k],
                          open = mapped.network.open.includes(k)
                        return (
                          <button key={k} {...spot('p:' + k)}>
                            <ProjectName id={k} network={mapped.network}>
                              <small>
                                {tr(
                                  open
                                    ? p.stock
                                      ? 'Open'
                                      : 'Renewed'
                                    : 'Under construction',
                                )}
                                {open && p.stock
                                  ? ' · ' +
                                    tr(fmt(mapped.lineTrips?.[k] || 0)) +
                                    ' ' +
                                    (fr ? 'montées / jour' : 'boardings / day')
                                  : ''}
                              </small>
                            </ProjectName>
                          </button>
                        )
                      })}
                      {!!edits.length && (
                        <small>
                          {fr
                            ? 'Départs par jour par rapport à 2026'
                            : 'Daily departures vs. the 2026 timetable'}
                        </small>
                      )}
                      {edits.map(([k, v]) => (
                        <button key={k} {...spot('l:' + k)}>
                          <Badge k={k} />
                          {v > 0 ? '+' : ''}
                          {v} {tr('departures')}
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </div>
          )}
          {mapped?.model && (
            <div className="mapRun">
              <span>{mapped.model}</span>
              <b>{tr(mapped.year)}</b>
              <small>{tr(mapped.caseName)}</small>
            </div>
          )}
          <div className="heat4" data-replay={canCompare}>
            {canCompare && (
              <button
                className="compareMap"
                aria-pressed={comparison}
                title={compareLabel}
                aria-label={compareLabel}
                onClick={toggleComparison}
              >
                <Columns2 size={16} />
                <span>{compareLabel}</span>
              </button>
            )}
            <button
              className="layers"
              aria-expanded={panel === 'lines'}
              title={fr ? 'Calques' : 'Layers'}
              aria-label={tr('Lines and layers')}
              onClick={() => (panel === 'lines' ? close() : open('lines'))}
            >
              <Layers3 />
              <span>
                {enabled.size === 1
                  ? routeLabel([...enabled][0], net.network)
                  : enabled.size < all.length &&
                      new Set([...enabled].map(mode)).size === 1
                    ? modes[mode([...enabled][0])]
                    : fr
                      ? 'Calques'
                      : 'Layers'}
              </span>
            </button>
            <button
              aria-pressed={!!crowded}
              aria-label={tr('Train crowding')}
              onClick={() => {
                traffic(!crowded)
              }}
            >
              <Users size={16} />
              <span>
                {crowded === 'hot'
                  ? fr
                    ? 'Saturation'
                    : 'Hotspots'
                  : tr('Crowding')}
              </span>
            </button>
            {crowded && (
              <div>
                {crowded === 'hot' ? (
                  <>
                    <i style={{ background: '#ee3755' }} />
                    {fr ? 'Trains à 85 % ou plus' : 'Trains at 85% or more'}
                  </>
                ) : (
                  <>
                    <i />
                    {tr('Under 60%')} <i />
                    60–84% <i />
                    85%+
                  </>
                )}
              </div>
            )}
          </div>
          {panel && (
            <aside className={'paper ' + panel} key={panel + (sel?.id ?? '')}>
              {panel !== 'search' && (
                <Button text={tr('Close panel')} onClick={close}>
                  <X />
                </Button>
              )}
              {panel === 'ops' && (
                <div className="horizons">
                  <button
                    disabled={!!campaign.busy}
                    aria-pressed={longTerm}
                    onClick={() => horizon(true)}
                  >
                    {tr('30 years')}
                  </button>
                  <button
                    disabled={!!campaign.busy}
                    aria-pressed={!longTerm}
                    onClick={() => horizon(false)}
                  >
                    {tr('One day')}
                  </button>
                </div>
              )}
              {panel === 'ops' && longTerm && (
                <Strategy {...{ campaign, setCampaign, applyYear }} />
              )}
              {panel === 'ops' && !longTerm && (
                <Operator
                  {...{ net, book, active, apply, game, setGame }}
                  jump={(id) => select({ type: 'station', id }, true)}
                />
              )}
              {panel === 'search' && (
                <>
                  <h3>{tr(key ? 'Search results' : 'Major interchanges')}</h3>
                  {matched.map((k) => (
                    <button
                      key={k}
                      className="row"
                      onClick={() => change([k], true)}
                    >
                      {tr(routeLabel(k, net.network))}
                      <Badge k={k} />
                    </button>
                  ))}
                  {found.map((p) => (
                    <button
                      className="row"
                      key={p.id}
                      onClick={() =>
                        select({ type: 'station', id: p.id }, true)
                      }
                    >
                      {tr(panelItem(p))}
                    </button>
                  ))}
                  {!found.length && !matched.length && (
                    <p>
                      {tr(
                        'No results. Try a station name or a line like RER B.',
                      )}
                    </p>
                  )}
                </>
              )}
              {panel === 'lines' && (
                <>
                  <h2>
                    <Layers3 size={21} />
                    {fr ? 'Calques de la carte' : 'Map layers'}
                  </h2>
                  <div className="settings12">
                    <div>
                      {[
                        [false, fr ? 'Réseau' : 'Network'],
                        [true, tr('Crowding')],
                        ['hot', fr ? 'Saturation' : 'Hotspots'],
                      ].map(([mode, title]) => (
                        <button
                          key={String(mode)}
                          aria-pressed={crowded === mode}
                          onClick={() => traffic(mode)}
                        >
                          {title}
                        </button>
                      ))}
                    </div>
                    <p>
                      {crowded === 'hot'
                        ? fr
                          ? 'Seuls les trains remplis à au moins 85 % apparaissent.'
                          : 'Only trains at least 85% full are shown.'
                        : crowded
                          ? fr
                            ? 'Taux de remplissage des trains à l’heure affichée.'
                            : 'Train occupancy at the time shown.'
                          : fr
                            ? 'Couleurs des lignes et circulation simulée.'
                            : 'Line colours and simulated service.'}
                    </p>
                    <label>
                      Grand Paris Express
                      <input
                        type="checkbox"
                        role="switch"
                        checked={showExpress}
                        onChange={(e) => toggleExpress(e.target.checked)}
                      />
                    </label>
                    {showExpress && (
                      <>
                        <p>
                          {expressYear
                            ? fr
                              ? 'En service en ' +
                                expressYear +
                                ' en trait plein, futures sections en pointillés.'
                              : 'Solid lines run in ' +
                                expressYear +
                                '. Dashed sections open later.'
                            : fr
                              ? 'Tracé indicatif en pointillés. Le trafic reste inchangé.'
                              : 'Dashed lines preview the network. Traffic stays unchanged.'}
                        </p>
                        <Calendar
                          year={expressYear}
                          legacy={!!expressYear && !net.network.gpeDemand}
                        />
                        {!expressYear && (
                          <a
                            className="demoLink7"
                            href={href('/play?case=111')}
                          >
                            {fr
                              ? 'Jouer avec le Grand Paris Express'
                              : 'Play with Grand Paris Express'}{' '}
                            ↗
                          </a>
                        )}
                      </>
                    )}
                    {[
                      ['names', fr ? 'Noms des stations' : 'Station names'],
                      ['badges', fr ? 'Numéros de ligne' : 'Line badges'],
                      ['trains', fr ? 'Trains' : 'Train markers'],
                      [
                        'works',
                        fr
                          ? 'Travaux et changements'
                          : 'Projects and service changes',
                      ],
                      ['city', fr ? 'Fond de carte' : 'Street map'],
                    ].map(([k, title]) => (
                      <label key={k}>
                        {title}
                        <input
                          type="checkbox"
                          role="switch"
                          checked={layers[k]}
                          onChange={() => {
                            if (k === 'trains') showCrowd(false)
                            clearPin()
                            setLayers({ ...layers, [k]: !layers[k] })
                          }}
                        />
                      </label>
                    ))}
                  </div>
                  <h3>{tr('Rail lines')}</h3>
                  <p>
                    {tr('Select a mode or a single line to see its service.')}
                  </p>
                  {modes.map((name, i) => {
                    const lines = all.filter((k) => mode(k) === i)
                    return (
                      <section key={i}>
                        <button
                          className="row"
                          onClick={() => change(lines, true)}
                        >
                          {tr(name)}
                          <ArrowUpRight />
                        </button>
                        <div className="badges">
                          {lines.map((k) => (
                            <button
                              aria-label={tr(routeLabel(k, net.network))}
                              aria-pressed={enabled.has(k)}
                              onMouseEnter={() => highlight('l:' + k)}
                              onMouseLeave={() => highlight(null)}
                              className="line"
                              key={k}
                              onClick={() => change([k], true)}
                            >
                              <Badge k={k} />
                            </button>
                          ))}
                        </div>
                      </section>
                    )
                  })}
                  <button
                    className="reset"
                    onClick={() => {
                      change(all)
                      close()
                    }}
                  >
                    {tr('Show all lines')}
                  </button>
                </>
              )}
              {panel === 'detail' && sel && (
                <Detail {...{ net, sub, time, select }} v={sel} go={go} />
              )}
              {panel === 'about' && (
                <>
                  <h2>MetroMind</h2>
                  <p>
                    {tr(
                      mapped
                        ? 'Strategy year ' + mapped.year + ' · 2026 timetable'
                        : 'Tuesday, 15 December 2026',
                    )}{' '}
                    {tr('· Paris time')}
                  </p>
                  <p>
                    {tr('This replay follows')} {tr(fmt(net.trains.length))}{' '}
                    {tr('scheduled train runs across')} {net.places.length}{' '}
                    {tr(
                      'station groups. Positions between stops are estimated. Services after midnight belong to the same operating day.',
                    )}
                  </p>
                  <h3>{tr('Explore')}</h3>
                  <p>
                    {tr(
                      'Drag to pan. Pinch or scroll to zoom. Shift-drag to rotate and tilt. Choose a train for its stops or a station for departures. Press Space to pause, / to search, R for the region or H for Paris.',
                    )}
                  </p>
                  <h3>{tr('Passenger simulation')}</h3>
                  <p>
                    {tr(fmt(mapped?.entries ?? book.calibration.targetEntries))}{' '}
                    {tr('entries and')} {tr(fmt(net.total))}{' '}
                    {tr(
                      'completed trips in this replay. IDFM counts from eight Tuesdays in Q2 2026 set the volumes at 719 station groups. Hourly shares come from weekday profiles. Station counts had a 9.77% weighted absolute error over three held-out Tuesdays.',
                    )}
                  </p>
                  <p>
                    {tr(
                      'Destinations and costs are modeled. New lines can replace transfer journeys. Riders queue for up to 45 minutes per boarding. Service changes use the 2026 timetable as a starting point.',
                    )}
                  </p>
                  <p>
                    <a
                      href="https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/validations-reseau-ferre-nombre-validations-par-jour-2eme-trimestre"
                      target="_blank"
                    >
                      {tr('Daily validations')}
                    </a>{' '}
                    ·{' '}
                    <a
                      href="https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/validations-reseau-ferre-profils-horaires-par-jour-type-2eme-trimestre"
                      target="_blank"
                    >
                      {tr('Hourly profiles')}
                    </a>
                  </p>
                  <h3>Sources</h3>
                  <p>
                    <a
                      href="https://prim.iledefrance-mobilites.fr/jeux-de-donnees/offre-horaires-tc-gtfs-idfm"
                      target="_blank"
                    >
                      Île-de-France Mobilités GTFS
                    </a>
                    {tr(
                      ', retrieved 14 December 2026. TER coverage follows this regional feed. Map details are simplified and landmark heights exaggerated.',
                    )}
                  </p>
                  <p>
                    {tr('Map data ©')}{' '}
                    <a
                      href="https://www.openstreetmap.org/copyright"
                      target="_blank"
                    >
                      {tr('OpenStreetMap contributors')}
                    </a>{' '}
                    via{' '}
                    <a href="https://openfreemap.org" target="_blank">
                      OpenFreeMap
                    </a>{' '}
                    {tr('and')}{' '}
                    <a href="https://openmaptiles.org" target="_blank">
                      OpenMapTiles
                    </a>
                    {tr('. Inspired by')}{' '}
                    <a
                      href="https://studio.getbasis.ai/research/subway-bench"
                      target="_blank"
                    >
                      Basis Studio
                    </a>
                    .
                  </p>
                </>
              )}
            </aside>
          )}
          <nav className="paper" aria-label={tr('Map controls')}>
            <Button text={tr('Reset north')} onClick={map.north}>
              <Compass
                style={{
                  transform: 'rotate(' + (-view.bearing - 0.785) + 'rad)',
                }}
              />
            </Button>
            <Button text={tr('Rotate left')} onClick={() => map.rotate(-0.4)}>
              <RotateCcw />
            </Button>
            <Button text={tr('Rotate right')} onClick={() => map.rotate(0.4)}>
              <RotateCw />
            </Button>
            <Button
              text={tr(view.tilt ? 'View flat map' : 'View in 3D')}
              onClick={map.tilt}
            >
              {view.tilt ? <MapIcon /> : <Box />}
            </Button>
            <Button text={tr('Zoom in')} onClick={() => map.zoom(1.45)}>
              <Plus />
            </Button>
            <Button text={tr('Zoom out')} onClick={() => map.zoom(1 / 1.45)}>
              <Minus />
            </Button>
          </nav>
          <div className="attribution">
            <span style={{ width: Math.min(130, scale * view.scale) }}>
              {tr(scale >= 1000 ? scale / 1000 + ' km' : scale + ' m')}
            </span>
            <a href="https://openfreemap.org" target="_blank">
              OpenFreeMap
            </a>{' '}
            ·{' '}
            <a href="https://www.openstreetmap.org/copyright" target="_blank">
              © OpenStreetMap
            </a>
          </div>
          {pending ? (
            <footer className="paper pending9">
              <Pause size={20} fill="currentColor" aria-hidden="true" />
              <strong>{fr ? 'Carte en attente' : 'Map on standby'}</strong>
              <span>
                {fr
                  ? 'Le trafic démarrera au premier budget.'
                  : 'Trains start with the first budget.'}
              </span>
            </footer>
          ) : (
            <footer className="paper">
              <div className="date">
                <strong>
                  {tr(clock(time))}
                  <small>:{tr(pad(time % 60))}</small>
                </strong>
                <span>
                  {tr(
                    mapped
                      ? 'Plan · ' + mapped.year
                      : (time >= 86400 ? 'Wed, 16 Dec' : 'Tue, 15 Dec') +
                          ' 2026',
                  )}
                </span>
              </div>
              <div className="playback">
                <Button
                  text={tr(playing ? 'Pause replay' : 'Play replay')}
                  onClick={toggle}
                >
                  {playing ? (
                    <Pause fill="currentColor" />
                  ) : (
                    <Play fill="currentColor" />
                  )}
                </Button>
                <label>
                  {tr(speed)}× <ChevronDown size={15} />
                  <select
                    aria-label={tr('Playback speed')}
                    value={speed}
                    onChange={(e) =>
                      setSpeed((engine.current.speed = Number(e.target.value)))
                    }
                  >
                    {[1, 5, 12, 30, 60, 120, 300].map((v) => (
                      <option value={v} key={v}>
                        {tr(v)}×
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <button
                className="status"
                aria-label={tr(
                  passengers
                    ? 'Show trains in service'
                    : 'Show simulated riders',
                )}
                title={tr(
                  passengers
                    ? 'Show trains in service'
                    : 'Show simulated riders',
                )}
                onClick={() => setPassengers(!passengers)}
              >
                <span>
                  {passengers ? <Users /> : <TrainFront />}
                  {tr(fmt(passengers ? sub.riders(time) : sub.count(time)))}
                </span>
                <span>
                  {tr(passengers ? 'Simulated riders' : 'Trains in service')}
                  <ChevronDown />
                </span>
              </button>
              <Chart
                sub={passengers ? { graph: sub.riderGraph } : sub}
                time={time}
                seek={seek}
                end={net.end}
              />
            </footer>
          )}
          {tip && !panel && (
            <div
              className="tip"
              style={{
                left: Math.max(114, Math.min(window.innerWidth - 114, tip.x)),
                top: tip.y - 22,
              }}
            >
              {tr(tip.title)}
            </div>
          )}
          {error && <div role="alert">{tr(error)}</div>}
        </>
      )}
    </main>
  )
}
