import snapshot from './standard-replays.json' with { type: 'json' }
import { hash } from '../sim/world.mjs'

// Frozen v0.23 cohort. No stored player identifiers or independent publications.
// Renaming or withdrawing the original immediately affects every public read.
export function replayId(id) {
  return hash('standard-411:' + id).slice(0, 24)
}
export async function sources(read, build) {
  const rows = await read(
    'SELECT id FROM games WHERE version=? AND seed=11 AND alias IS NOT NULL AND score IS NOT NULL',
    build,
  )
  const result = new Map()
  for (const { id } of rows) {
    const key = replayId(id)
    if (snapshot[key]) result.set(key, id)
  }
  return result
}

// Rank before filtering and pagination, including on the agent endpoint.
// Both the native and historical branches still go through the publication gate.
export async function standings(
  read,
  build,
  seed,
  publicAlias,
  includeGpe = false,
) {
  const ids = seed === 411 ? await sources(read, build) : new Map()
  const meta = (id) =>
    ids.has(id) ? { replayedFrom: 11, originalId: ids.get(id) } : {}
  const args = []
  let table = 'games'
  if (ids.size) {
    const mapping = Array.from(ids, ([id, original]) => {
      args.push(original, id, snapshot[id].card.index)
      return 'SELECT CAST(? AS TEXT) AS original, CAST(? AS TEXT) AS projected, CAST(? AS DOUBLE PRECISION) AS points'
    }).join(' UNION ALL ')
    table = `(SELECT id,version,seed,alias,score,result,created FROM games WHERE seed ${includeGpe ? 'IN (411,511)' : '=411'}
      UNION ALL SELECT projected,version,411,${publicAlias},points,result,created
      FROM games JOIN (${mapping}) AS cohort ON id=original WHERE seed=11 AND score IS NOT NULL) AS pool`
  }
  return { table, args, meta }
}
export function projectedStats(id) {
  return snapshot[id]?.stats
}
export function replayWatch(id, history) {
  const { card, summary, years } = snapshot[id]
  return {
    scenario: 411,
    summary: {
      ...summary,
      score: card.index,
      units: 'MetroMind Index',
      adjustedTrips: card.metrics.adjustedTrips,
    },
    history: history.map((h, i) => ({
      ...h,
      day: years[i].day,
      ledger: { ...h.ledger, ...years[i].changes },
    })),
  }
}
export const isReplay = (id) => Object.hasOwn(snapshot, id)
