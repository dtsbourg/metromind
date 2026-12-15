// The financial and demand seeds stay identical for both networks.
// Only the player case ID is stored in the leaderboard partition.
import { seeds } from './finance.mjs'

export const playerCases = [...seeds, ...seeds.map((n) => n + 100)]
export const hasExpress = (id) => playerCases.includes(id) && id > 100
export const baseCase = (id) => (hasExpress(id) ? id - 100 : id)
export const caseId = (seed, express) => baseCase(seed) + (express ? 100 : 0)
