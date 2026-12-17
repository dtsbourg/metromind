'use client'
import { baseCase, hasExpress, tier } from '../sim/cases.mjs'
import {
  boardModes,
  globalBoard,
  modeName,
  scenarioName,
} from '../lib/caseNames.mjs'
import Chooser from './Chooser'
import { useLocale } from './locale'
import './casePicker.css'

export default function CasePicker({ seed, change }) {
  const { fr } = useLocale()
  const base = seed === globalBoard ? 11 : seed - tier(seed)
  return (
    <Chooser
      aria-label={fr ? 'Version du classement' : 'Leaderboard version'}
      value={seed}
      onChange={(e) =>
        change(
          e.target.value === globalBoard ? globalBoard : Number(e.target.value),
        )
      }
    >
      <option value={globalBoard}>
        {fr ? 'Classement général' : 'All versions'}
      </option>
      {boardModes.map((mode) => (
        <option key={mode} value={mode + base}>
          {modeName(mode + base, fr)}
        </option>
      ))}
    </Chooser>
  )
}

export function RunTags({ seed, version = false, run, showSwarm = true }) {
  const { fr } = useLocale()
  if (!seed || seed === globalBoard) return null
  return (
    <>
      {run?.originalOnly && (
        <span
          className="runVersion"
          title={
            fr
              ? 'Cette partie n’a pas encore de rejeu v0.24.'
              : 'No v0.24 replay is available for this run yet.'
          }
        >
          {fr ? 'Score d’origine' : 'Original score'}
        </span>
      )}
      {run?.omittedStarts > 0 && (
        <span
          className="runVersion adjusted24"
          title={
            fr
              ? 'Rejeu v0.24 · ' +
                run.omittedStarts +
                (run.omittedStarts === 1
                  ? ' projet écarté'
                  : ' projets écartés')
              : 'v0.24 replay · ' +
                run.omittedStarts +
                (run.omittedStarts === 1
                  ? ' project start omitted'
                  : ' project starts omitted')
          }
        >
          {fr ? 'Ajustée' : 'Adjusted'}
        </span>
      )}
      {showSwarm && run?.swarm && (
        <span className="runVersion swarm24">
          {fr ? 'Essaim' : 'Swarm'} · {run.swarm.size}
        </span>
      )}
      {version && <span className="runVersion">{modeName(seed, fr)}</span>}
      {baseCase(seed) !== 11 && (
        <span className="runVersion">{scenarioName(seed, fr)}</span>
      )}
      {hasExpress(seed) && (
        <span
          className="runGpe"
          title="Grand Paris Express"
          aria-label="Grand Paris Express"
        >
          GPE
        </span>
      )}
    </>
  )
}
