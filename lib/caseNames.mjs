import {
  playerCases,
  baseCase,
  hasExpress,
  tier,
  lab,
  defaultCase,
} from '../sim/cases.mjs'

const labels = {
  11: ['Base case', 'Référence'],
  29: ['Funding squeeze', 'Baisse des financements'],
  47: ['Construction shock', 'Hausse des coûts'],
}

// Keep the version menu independent of the historical ordering of case IDs.
const modes = {
  800: ['Standard v0.24', 'Standard v0.24'],
  1000: ['Planning Lab v0.24', 'Labo v0.24'],
  400: ['Standard v0.23', 'Standard v0.23'],
  600: ['Planning Lab v0.23', 'Labo v0.23'],
  200: ['Dynamic', 'Dynamique'],
  0: ['Classic', 'Classique'],
}
// A display scope only. Never use it as a simulation seed.
export const globalBoard = 'global'
export const boardModes = [800, 400, 200, 0]
export const newGameCase = (id) => defaultCase + (hasExpress(id) ? 100 : 0)
export const boardSeed = (value) =>
  playerCases.includes(Number(value)) && !lab(Number(value))
    ? Number(value)
    : globalBoard
export const modeName = (id, fr) => modes[tier(id)][Number(!!fr)]
export const scenarioName = (id, fr) => labels[baseCase(id)][Number(!!fr)]
export const scenarios = Object.fromEntries(
  playerCases.map((id) => [
    id,
    [false, true].map((fr) =>
      [modeName(id, fr), hasExpress(id) && 'GPE', scenarioName(id, fr)]
        .filter(Boolean)
        .join(' · '),
    ),
  ]),
)
export const caseName = (id, fr) => scenarios[id][Number(!!fr)]
