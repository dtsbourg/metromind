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

export function RunTags({ seed, version = false }) {
  const { fr } = useLocale()
  if (!seed || seed === globalBoard) return null
  return (
    <>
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
