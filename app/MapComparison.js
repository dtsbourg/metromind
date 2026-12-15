import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronsLeftRight } from 'lucide-react'
import { comparisonNetwork, read } from '../lib/engine.mjs'
import { baseCase } from '../sim/cases.mjs'
import { useLocale } from './locale'

export default function MapComparison({
  map,
  data,
  baseline,
  scenario,
  year,
  onClose,
}) {
  const { fr } = useLocale()
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let cancelled = false
    async function start() {
      const seed = baseCase(scenario)
      const snapshot = seed === 11 ? baseline : await read('hold-' + seed)
      if (cancelled) return
      map.compare(comparisonNetwork(data, snapshot))
      setStatus('ready')
    }
    start().catch(() => {
      if (!cancelled) setStatus('failed')
    })
    return () => {
      cancelled = true
      map.compare(null)
    }
  }, [map, data, baseline, scenario])
  return <Divider map={map} status={status} year={year} onClose={onClose} />
}
export function Divider({ map, status = 'ready', year, onClose }) {
  const { fr } = useLocale()
  const [value, setValue] = useState(50)
  const area = useRef(null)
  useLayoutEffect(() => {
    map.split(value)
  }, [map, value])
  function move(x) {
    setValue(Math.max(0, Math.min(100, Math.round(x))))
  }
  function drag(e) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const { left, width } = area.current.getBoundingClientRect()
    move((100 * (e.clientX - left)) / width)
  }
  function keys(e) {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onClose()
      return
    }
    const step = e.shiftKey ? 10 : 1
    const next = {
      ArrowRight: value + step,
      ArrowUp: value + step,
      ArrowDown: value - step,
      ArrowLeft: value - step,
      Home: 0,
      End: 100,
      PageUp: value + 10,
      PageDown: value - 10,
    }[e.key]
    if (next === undefined) return
    e.preventDefault()
    e.stopPropagation()
    move(next)
  }
  const left = fr ? 'Avant' : 'Before'
  const right = fr ? 'Après' : 'After'
  return (
    <div ref={area} className="mapSplit" style={{ '--split': value + '%' }}>
      {status !== 'ready' ? (
        <span role="status">
          {status === 'loading'
            ? fr
              ? 'Chargement du réseau initial…'
              : 'Loading original network…'
            : fr
              ? 'Réseau initial indisponible'
              : 'Original network unavailable'}
        </span>
      ) : (
        <div
          role="slider"
          tabIndex={0}
          aria-label={
            fr
              ? 'Comparer le réseau initial et la partie'
              : 'Compare original network and replay'
          }
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={value}
          aria-valuetext={
            left +
            ' 2026, ' +
            value +
            ' % · ' +
            right +
            ' ' +
            year +
            ', ' +
            (100 - value) +
            ' %'
          }
          onKeyDown={keys}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return
            e.currentTarget.focus({ preventScroll: true })
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={drag}
        >
          <span className="splitGrip" aria-hidden="true">
            <ChevronsLeftRight size={26} />
          </span>
          {value >= 12 && (
            <span
              className="splitYear original"
              data-narrow={value < 26}
              data-edge={value < 35}
              aria-hidden="true"
            >
              {left} <b>2026</b>
            </span>
          )}
          {value <= 88 && (
            <span
              className="splitYear result"
              data-narrow={value > 74}
              data-edge={value > 65}
              aria-hidden="true"
            >
              {right} <b>{year}</b>
            </span>
          )}
        </div>
      )}
    </div>
  )
}
