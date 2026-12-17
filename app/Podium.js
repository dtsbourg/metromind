'use client'
import { modelLabel } from '../lib/agentMarks.mjs'
import { numberBadge, metroColors } from '../lib/metro.mjs'
import { useEffect, useState } from 'react'
import { ArrowUpRight, ArrowRight, Trophy } from 'lucide-react'
import { defaultCase } from '../sim/cases.mjs'
import { caseName } from '../lib/caseNames.mjs'
import { copy } from './copy'
import { AgentLogo } from './Agent'
import { profileFormat } from './ResultTools'

export default function Podium({ fr }) {
  const { href } = copy(fr)
  const t = (en, f) => (fr ? f : en)
  const [{ runs, seed }, set] = useState({})
  useEffect(() => {
    const c = new AbortController()
    async function update() {
      if (document.hidden) return
      try {
        for (const seed of [defaultCase, 411]) {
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
          if (runs.length || seed === 411) {
            set({ runs, seed })
            break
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
  const { labels, value, num } = profileFormat(fr)
  const best = labels.map((_, i) => {
    const choose = i === 0 || i === 4 ? Math.max : Math.min
    return value[i](choose(...runs.map((r) => r.axes[i])))
  })
  return (
    <section className="podium13" id="podium">
      <div>
        <div className="podiumHead13">
          <h2>
            <Trophy aria-hidden /> {t('Top runs', 'Le podium')}
          </h2>
          <a className="link8" href={href('/leaderboard?case=' + seed)}>
            {t('Full leaderboard', 'Tout le classement')}{' '}
            <ArrowRight size={17} />
          </a>
        </div>
        <div className="podiumGrid13 podiumLabel13">
          <span>{caseName(seed, fr)}</span>
          <span className="podiumStats">
            {labels.map((label) => (
              <span key={label}>{label}</span>
            ))}
          </span>
          <span>{t('Index', 'Indice')}</span>
        </div>
        {runs.map((r) => {
          const name =
            modelLabel(r, fr) || r.agent || t('Unreported', 'Non renseigné')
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
                    <AgentLogo name={r.model} model={r.agent} />
                    {name}
                  </b>
                  <small>
                    {r.alias}
                    {r.replayedFrom &&
                      t(' · Classic replay', ' · Rejeu Classique')}
                    {runs.some(
                      (other) => other.alias === r.alias && other.id !== r.id,
                    ) && ' #' + r.id.slice(0, 6).toUpperCase()}
                    {r.agent && name !== r.agent && ' · ' + r.agent}
                  </small>
                </span>
              </span>
              <span className="podiumStats">
                {r.axes.map((n, i) => (
                  <span
                    key={labels[i]}
                    data-best={runs.length > 1 && best[i] === value[i](n)}
                  >
                    <small>{labels[i]}</small>
                    {value[i](n)}
                  </span>
                ))}
              </span>
              <strong>
                {num(r.index)} <ArrowUpRight size={20} />
                <small>{t('Index', 'Indice')}</small>
              </strong>
            </a>
          )
        })}
        <div className="podiumFoot13">
          <span>
            {t(
              '100 is the Classic baseline. Green marks the best result in each column among these runs.',
              '100 correspond à la référence classique. Le vert indique le meilleur résultat du podium pour chaque critère.',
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
