'use client'
import { useLocale } from './locale'
import { useEffect, useRef, useState } from 'react'
import { Pause, Play, ArrowUpRight } from 'lucide-react'
import { atlas } from '../lib/atlas'
import {
  read,
  prepare,
  applyReplay,
  selectNetwork,
  colors,
  clock,
} from '../lib/engine.mjs'
export default function Preview() {
  const { tr, href } = useLocale()

  const viewport = useRef(null),
    paused = useRef(false)
  const [playing, set] = useState(true),
    [label, display] = useState('08:29'),
    [error, setError] = useState('')
  useEffect(() => {
    let cancelled = false,
      frame,
      map
    paused.current = matchMedia('(prefers-reduced-motion: reduce)').matches
    set(!paused.current)
    Promise.all([read('rail'), read('hold')])
      .then(([db, load]) => {
        if (cancelled) return
        const net = prepare(db)
        applyReplay(net, load)
        const sub = selectNetwork(net, new Set(Object.keys(colors)))
        const noop = () => {}
        map = atlas(viewport.current, net, {
          view: noop,
          select: noop,
          tooltip: noop,
          error: setError,
          preview: true,
        })
        map.set(sub)
        let t = 30540,
          prev = performance.now(),
          last = ''
        function tick(now) {
          if (cancelled) return
          if (
            !paused.current &&
            !document.hidden &&
            viewport.current.getBoundingClientRect().bottom > 0
          )
            t += Math.min(0.12, (now - prev) / 1000) * 12
          prev = now
          if (t >= 36000) t = 30540
          if (
            !last ||
            (!document.hidden &&
              viewport.current.getBoundingClientRect().bottom > 0 &&
              (!paused.current || map.changed()))
          )
            map.update(now, t, sub.active(t))
          const newLabel = clock(t)
          if (newLabel !== last) display((last = newLabel))
          frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)
      })
      .catch(() => setError('Preview unavailable. Open the full map to retry.'))
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      map?.dispose()
    }
  }, [])
  return (
    <div className="previewBox">
      <div ref={viewport} className="atlas" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <canvas key={n} />
        ))}
      </div>
      <div className="previewCaption">
        <button
          aria-label={tr(playing ? 'Pause preview' : 'Play preview')}
          onClick={() => {
            paused.current = !paused.current
            set(!paused.current)
          }}
        >
          {playing ? (
            <Pause size={15} fill="currentColor" />
          ) : (
            <Play size={15} fill="currentColor" />
          )}
          {tr(label)}
        </button>
        <span>Simulation · 12×</span>
      </div>
      <a href={href('/map')} className="expandMap">
        {tr('Explore map')} <ArrowUpRight size={18} />
      </a>
      <small className="credits4">
        {tr('OpenFreeMap · © OpenStreetMap contributors')}
      </small>
      {error && <p>{tr(error)}</p>}
    </div>
  )
}
