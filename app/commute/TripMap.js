import { useRef, useState, useEffect, useMemo } from 'react'
import { Plus, Minus, LocateFixed, Columns2 } from 'lucide-react'
import { atlas } from '../../lib/atlas'
import { Divider } from '../MapComparison'
import { drawMap, frame, outline, reachColors, gains } from './paint'
import { useLocale } from '../locale'

export default function TripMap({
  tab,
  chosen,
  base,
  from,
  to,
  areas,
  selected,
  pick,
  paths,
  compare,
  toggle,
}) {
  const { fr } = useLocale(),
    t = (en, f) => (fr ? f : en)
  const root = useRef(),
    world = useRef(),
    state = useRef(),
    onPick = useRef(),
    split = useRef(50)
  const [tip, hover] = useState(null)
  const controls = useMemo(
    () => ({
      split(value) {
        split.current = value
        world.current?.invalidate()
      },
    }),
    [],
  )
  const tracks = useMemo(() => paths && outline(paths), [paths])
  const active = compare && tab !== 'areas' && chosen?.id !== 'base'
  useEffect(() => {
    let raf, hit
    const map = (world.current = atlas(
      root.current,
      { places: [{ x: 0, y: 0 }], routes: [] },
      {
        paint(view) {
          hit = drawMap(
            view,
            state.current && { ...state.current, divider: split.current },
          )
        },
        locate: (x, y) => hit?.(x, y),
        select: (item) => {
          if (item) onPick.current(item)
        },
        tooltip: hover,
        error: () => {},
      },
    ))
    function loop() {
      if (map.changed()) map.update(performance.now(), 0, [])
      raf = requestAnimationFrame(loop)
    }
    loop()
    return () => {
      cancelAnimationFrame(raf)
      map.dispose()
    }
  }, [])
  useEffect(() => {
    onPick.current = pick
  })
  useEffect(() => {
    state.current = chosen && {
      chosen,
      base,
      from,
      to,
      tab,
      areas,
      selected,
      tracks,
      compare: active,
      fr,
    }
    hover(null)
    world.current.invalidate()
  }, [chosen, base, from, to, tab, areas, selected, tracks, active, fr])
  function fit() {
    if (state.current) world.current.line(frame(state.current))
  }
  useEffect(() => {
    fit()
  }, [chosen, from, to, tab, active])
  useEffect(() => {
    if (tab !== 'areas' || !selected) return
    const a = areas.find((a) => a.code === selected)
    if (!a) return
    const [x, y] = a.center
    world.current.line([
      { x: x - 4600, y: y - 3600 },
      { x: x + 4600, y: y + 3600 },
    ])
  }, [selected, tab, areas])
  return (
    <div className="rideMap">
      <div
        className="atlas"
        ref={root}
        role="region"
        aria-label={t('Journey map', 'Carte des trajets')}
      >
        <canvas />
        <canvas />
        <canvas />
        <canvas />
        <canvas />
        <canvas />
      </div>
      {active && <Divider map={controls} year={2055} onClose={toggle} />}
      {chosen && tab !== 'areas' && chosen.id !== 'base' && (
        <button className="rideCompare" onClick={toggle} aria-pressed={active}>
          <Columns2 size={16} />
          {t('Before / after', 'Avant / après')}
        </button>
      )}
      <div className="rideZoom">
        {[
          [LocateFixed, t('Recenter', 'Recentrer'), fit],
          [Plus, t('Zoom in', 'Zoom avant'), () => world.current.zoom(1.5)],
          [
            Minus,
            t('Zoom out', 'Zoom arrière'),
            () => world.current.zoom(0.67),
          ],
        ].map(([Icon, label, action]) => (
          <button aria-label={label} title={label} key={label} onClick={action}>
            <Icon size={18} />
          </button>
        ))}
      </div>
      {tab !== 'trip' && (
        <div className="rideLegend">
          {tab === 'reach' ? (
            ['≤10', '≤20', '≤30 min'].map((s, i) => (
              <span key={s}>
                <i style={{ background: reachColors[i] }} />
                {s}
              </span>
            ))
          ) : (
            <>
              {t('Fewer', 'Perte')}
              {gains.map((c) => (
                <i key={c} style={{ background: c }} />
              ))}
              {t('More stations', 'Gain de gares')}
            </>
          )}
        </div>
      )}
      <small className="rideCredits">
        OpenFreeMap · © OpenStreetMap
        {tab === 'areas' ? ' · geo.api.gouv.fr' : ''}
      </small>
      {tip && (
        <div
          className="rideTip"
          style={{
            left: Math.min(innerWidth - 224, tip.x + 12),
            top: tip.y - 42,
          }}
        >
          {tip.title}
        </div>
      )}
    </div>
  )
}
