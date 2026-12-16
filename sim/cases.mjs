// Keep the original six leaderboards and all saved seeds addressable.
import { seeds } from './finance.mjs'

export const playerCases = [0, 100, 200, 300].flatMap((offset) =>
  seeds.map((n) => offset + n),
)
export const defaultCase = 211
export const dynamic = (id) => playerCases.includes(id) && id >= 200
export const hasExpress = (id) => playerCases.includes(id) && id % 200 >= 100
export const baseCase = (id) => (playerCases.includes(id) ? id % 100 : id)
export const caseId = (seed, express, adaptive = dynamic(seed)) =>
  baseCase(seed) + (express ? 100 : 0) + (adaptive ? 200 : 0)
export const family = (seed) =>
  seeds.map((id) => caseId(id, hasExpress(seed), dynamic(seed)))
