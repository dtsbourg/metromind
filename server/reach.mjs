import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { schedule } from '../lib/commute.mjs'
import baseline from '../baseline.json' with { type: 'json' }
import legacy from './reach.json' with { type: 'json' }

// Invalidate both saved and precomputed values when routing semantics change.
export const reachVersion = 'v1-0830-30min-' + baseline.railSHA256
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
let rail
export function networkProjection(plan) {
  if (!plan) return null
  const { open, building, frequency, designs, gpe } = plan
  return { open, building, frequency, designs, gpe }
}

export function networkKey(plan) {
  return hash(JSON.stringify(networkProjection(plan)))
}

export function computeReach(plan) {
  if (!rail) {
    const data = readFileSync('public/rail.bin')
    if (hash(data) !== baseline.railSHA256)
      throw Error('Rail baseline mismatch')
    rail = JSON.parse(gunzipSync(data))
  }
  const counts = schedule(rail, networkProjection(plan), 30600).access()
  return counts.reduce((sum, count) => sum + count, 0) / counts.length
}

// Older results have no saved reach. Seed their timetable hashes so even a
// cold server can render them without scanning routes or rewriting any game.
const warm = new Map()
export function stationReach(plan) {
  // Work progress and locked designs do not change service until opening.
  const key = networkKey(
    plan?.modern
      ? {
          ...plan,
          designs: Object.fromEntries(
            plan.open
              .filter((k) => plan.designs[k])
              .map((k) => [k, plan.designs[k]]),
          ),
          building: plan.building.filter((k) => k.startsWith('rail')),
        }
      : plan,
  )
  if (legacy.version === reachVersion && Object.hasOwn(legacy.values, key))
    return legacy.values[key]
  if (!warm.has(key)) {
    if (warm.size >= 512) warm.delete(warm.keys().next().value)
    warm.set(key, computeReach(plan))
  }
  return warm.get(key)
}
