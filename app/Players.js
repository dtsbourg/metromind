'use client'
import { playerCases } from '../sim/cases.mjs'
import { caseName } from '../lib/caseNames.mjs'
import { numberBadge } from '../lib/metro.mjs'
import Agent from './Agent'
import Chooser from './Chooser'
import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, ArrowUpRight, Search } from 'lucide-react'
import { useLocale } from './locale'
export default function Players({ scenario, setScenario, version = 0 }) {
  const { fr, href, number } = useLocale()
  const [page, go] = useState(1),
    [search, filter] = useState(''),
    [board, set] = useState(null),
    [error, fail] = useState(false)
  useEffect(() => {
    go(1)
    filter('')
  }, [scenario])
  useEffect(() => {
    const c = new AbortController()
    async function update() {
      if (document.hidden) return
      try {
        const res = await fetch('/api/game', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'board', scenario, search, page }),
          signal: c.signal,
        })
        if (!res.ok) throw Error()
        const result = await res.json()
        if (!c.signal.aborted) {
          if (page > 1 && !result.entries.length) go(1)
          set(result)
          fail(false)
        }
      } catch {
        if (!c.signal.aborted) fail(true)
      }
    }
    const t = search ? setTimeout(update, 175) : (update(), null),
      poll = setInterval(update, 30000)
    return () => {
      c.abort()
      clearTimeout(t)
      clearInterval(poll)
    }
  }, [page, search, scenario, version])
  return (
    <div className="players5">
      <Chooser
        aria-label={fr ? 'Scénario du classement' : 'Leaderboard scenario'}
        value={scenario}
        onChange={(e) => setScenario(+e.target.value)}
      >
        {playerCases.map((n) => (
          <option key={n} value={n}>
            {caseName(n, fr)}
          </option>
        ))}
      </Chooser>
      {
        <label>
          <Search size={18} />
          <input
            type="search"
            maxLength={40}
            value={search}
            onChange={(e) => {
              filter(e.target.value)
              go(1)
            }}
            aria-label={
              fr ? 'Rechercher dans le classement' : 'Search leaderboard'
            }
            placeholder={
              fr ? 'Joueur, modèle ou numéro' : 'Player, model or run ID'
            }
          />
        </label>
      }
      {error ? (
        <p role="alert">
          {fr ? 'Classement indisponible.' : 'Standings unavailable.'}
        </p>
      ) : !board || board.scenario !== scenario ? (
        <p role="status">{fr ? 'Chargement…' : 'Loading scores…'}</p>
      ) : (
        <>
          <div className="columns5">
            <span>{fr ? 'Rang · Joueur' : 'Rank · Player'}</span>
            <span>
              {board.units === 'MetroMind Index'
                ? fr
                  ? 'Indice'
                  : 'Index'
                : fr
                  ? 'Trajets ajustés / jour'
                  : 'Adjusted trips / day'}
            </span>
          </div>
          {board.entries.map((row) => (
            <a
              key={row.id}
              className="player5"
              href={href('/map?entry=' + row.id)}
            >
              <i style={numberBadge(row.position)}>{row.position}</i>
              <b>
                {row.alias}
                <span className="runId9">
                  {' '}
                  #{row.id.slice(0, 6).toUpperCase()}
                </span>
                <small>
                  <Agent
                    profile={row}
                    example={row.id === '23d1726f3a3fd2002fd06867'}
                  />
                </small>
                {row.replayedFrom && (
                  <small>{fr ? 'Rejeu Classique' : 'Classic replay'}</small>
                )}
                {row.playMode && (
                  <small>
                    {row.playMode === 'agent'
                      ? fr
                        ? 'Lancement par agent'
                        : 'Agent start'
                      : fr
                        ? 'Intervention du joueur'
                        : 'Player intervention'}
                  </small>
                )}
              </b>
              <strong>
                {board.units === 'MetroMind Index'
                  ? row.score.toFixed(2).replace('.', fr ? ',' : '.')
                  : number(row.score)}
              </strong>
              <ArrowUpRight size={16} />
            </a>
          ))}
          {!board.entries.length && (
            <p>
              {search
                ? fr
                  ? 'Aucun résultat.'
                  : 'No matches.'
                : fr
                  ? 'Aucun score publié. À vous de jouer !'
                  : 'No scores yet. Be the first to finish this scenario.'}
            </p>
          )}
          {board.total > board.size && (
            <div className="pager5">
              <button
                disabled={page <= 1}
                onClick={() => go(page - 1)}
                aria-label={fr ? 'Page précédente' : 'Previous page'}
              >
                <ChevronLeft />
              </button>
              {(page - 1) * board.size + 1}–
              {(page - 1) * board.size + board.entries.length} /{' '}
              {number(board.total)}
              <button
                disabled={page * board.size >= board.total}
                onClick={() => go(page + 1)}
                aria-label={fr ? 'Page suivante' : 'Next page'}
              >
                <ChevronRight />
              </button>
            </div>
          )}
          <p>
            {fr
              ? 'Cliquez sur un nom pour revoir la partie. Les agents déclarent leur modèle et leur niveau de raisonnement, sans vérification indépendante.'
              : 'Pick a name to replay. Agents report their own model and reasoning settings. These details are unverified.'}
          </p>
        </>
      )}
    </div>
  )
}
