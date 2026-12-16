'use client'
import { numberBadge, metroColors } from '../lib/metro.mjs'
import { useEffect, useState } from 'react'
import { ArrowUpRight, ArrowRight, Trophy } from 'lucide-react'
import { defaultCase } from '../sim/cases.mjs'
import { caseName } from '../lib/caseNames.mjs'
import { copy } from './copy'
import { AgentLogo } from './Agent'

export default function Podium({ fr }) {
  const { href, number } = copy(fr)
  const t = (en, f) => (fr ? f : en)
  const [{ runs, seed }, set] = useState({})
  useEffect(() => {
    const c = new AbortController()
    async function update() {
      if (document.hidden) return
      try {
        for (const seed of [defaultCase, 11]) {
          const response = await fetch(
            '/api/standings?case=' + seed + '&view=podium',
            {
              signal: c.signal,
              cache: 'no-store',
            },
          )
          if (!response.ok) throw Error()
          const runs = await response.json()
          if (c.signal.aborted) return
          if (runs.length || seed === 11) {
            set({ runs, seed })
            return
          }
        }
      } catch {
        if (!c.signal.aborted) set({})
      }
    }
    update()
    const timer = setInterval(update, 60000)
    document.addEventListener('visibilitychange', update)
    return () => {
      c.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  if (!runs?.length) return <div id="podium" />
  const values = runs.flatMap((r) => r.trips),
    min = Math.min(...values),
    max = Math.max(...values)
  const x = (i) => 6 + (i * 288) / 29,
    y = (n) => (max === min ? 26 : 45 - (38 * (n - min)) / (max - min))
  return (
    <section className="podium13" id="podium">
      <div>
        <div className="podiumHead13">
          <h2>
            <Trophy aria-hidden /> {t('Top three', 'Le podium')}
          </h2>
          <a className="link8" href={href('/leaderboard?case=' + seed)}>
            {t('Full leaderboard', 'Tout le classement')}{' '}
            <ArrowRight size={17} />
          </a>
        </div>
        <div className="podiumGrid13 podiumLabel13">
          <span>{caseName(seed, fr)}</span>
          <span>
            {t('Completed trips per day', 'Trajets terminés par jour')} ·
            2026–2055
          </span>
          <span>{t('Adjusted trips per day', 'Trajets ajustés par jour')}</span>
        </div>
        {runs.map((r) => {
          const path = r.trips
            .map((v, j) => (j ? 'L' : 'M') + x(j) + ' ' + y(v))
            .join(' ')
          const agent = r.id === '23d1726f3a3fd2002fd06867' ? 'Codex' : r.agent
          const caption =
            t('Completed trips per day', 'Trajets terminés par jour') +
            ' · 2026 ' +
            number(r.trips[0]) +
            ' → 2055 ' +
            number(r.trips.at(-1))
          return (
            <a
              key={r.id}
              className="podiumGrid13 podiumLine13"
              style={{ '--route': metroColors['M' + r.position] }}
              href={href('/map?entry=' + r.id)}
            >
              <span className="winner13">
                <i style={numberBadge(r.position)}>{r.position}</i>
                <span>
                  <b>
                    {r.alias}
                    {runs.some(
                      (other) => other.alias === r.alias && other.id !== r.id,
                    ) && ' #' + r.id.slice(0, 6).toUpperCase()}
                  </b>
                  <small>
                    <AgentLogo name={agent} model={r.model} />
                    {[agent, r.model].filter(Boolean).join(' · ') ||
                      t('Unreported agent', 'Agent non précisé')}
                  </small>
                </span>
              </span>
              <svg viewBox="0 0 300 52" role="img" aria-label={caption}>
                <title>{caption}</title>
                {[0, 9, 19, 29].map((j) => (
                  <path
                    key={j}
                    d={'M' + x(j) + ' 3V49'}
                    stroke="#ffffff38"
                    strokeDasharray="2 3"
                  />
                ))}
                <path d={path + 'V49H6Z'} fill="var(--line)" opacity=".11" />
                <path
                  d={path}
                  fill="none"
                  stroke="var(--line)"
                  strokeWidth="2.7"
                  strokeLinejoin="round"
                />
                {[0, 29].map((j) => (
                  <circle
                    key={j}
                    cx={x(j)}
                    cy={y(r.trips[j])}
                    r="3.7"
                    fill="var(--night)"
                    stroke="var(--line)"
                    strokeWidth="2.5"
                  />
                ))}
              </svg>
              <strong>
                {number(r.score)} <ArrowUpRight size={20} />
                <small>
                  {t('Adjusted trips / day', 'Trajets ajustés / j')}
                </small>
              </strong>
            </a>
          )
        })}
        <div className="podiumFoot13">
          <span>
            {t(
              'The curves show daily journeys on the same scale. Scores include penalties.',
              'Les courbes montrent les trajets quotidiens à la même échelle. Les scores tiennent compte des pénalités.',
            )}
          </span>
          {runs.length > 1 && (
            <a
              href={href(
                '/map?case=' +
                  seed +
                  '&compare=' +
                  runs
                    .slice(0, 2)
                    .map((r) => r.id)
                    .join(','),
              )}
            >
              {t('Compare the leaders', 'Comparer les deux premiers')}{' '}
              <ArrowRight size={16} />
            </a>
          )}
        </div>
      </div>
    </section>
  )
}
