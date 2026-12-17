import { seeds } from './finance.mjs'

// Hundreds encode the campaign rules. The next hundred in each pair adds GPE.
// Preserve the original Classic and Dynamic IDs, including unfinished runs.
export const playerCases = [
  0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100,
].flatMap((offset) => seeds.map((n) => offset + n))
export const defaultCase = 811
export const modern = (id) => playerCases.includes(id) && id >= 800
export const dynamic = (id) => playerCases.includes(id) && id >= 200
export const indexed = (id) => playerCases.includes(id) && id >= 400
export const lab = (id) =>
  playerCases.includes(id) && (tier(id) === 600 || tier(id) === 1000)
export const hasExpress = (id) => playerCases.includes(id) && id % 200 >= 100
export const baseCase = (id) => (playerCases.includes(id) ? id % 100 : id)
export const tier = (id) => (playerCases.includes(id) ? id - (id % 200) : 0)
export const caseId = (seed, express, adaptive = dynamic(seed)) =>
  baseCase(seed) +
  (express ? 100 : 0) +
  (adaptive ? Math.max(200, tier(seed)) : 0)
export const family = (seed) => seeds.map((id) => seed - baseCase(seed) + id)
