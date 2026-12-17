import { globalBoard } from '../lib/caseNames.mjs'
import { profiles } from '../lib/profiles.mjs'

// The database pages are ordered by adjusted trips. Index winners can be
// anywhere in that order, so rank the full scenario before taking three.
export async function podium(db, seed) {
  const runs = new Map()
  let offset = 0
  do {
    const { entries, next } = await db.results(
      seed,
      offset,
      seed === globalBoard ? 3 : undefined,
    )
    for (const run of entries) runs.set(run.id, run)
    offset = next
  } while (offset && seed !== globalBoard)
  const reach = Object.fromEntries(
    [...runs].map(([id, run]) => [id, run.reach]),
  )
  return profiles([...runs.values()], reach)
    .slice(0, 3)
    .map(({ run, rank, index, axes }) => ({
      id: run.id,
      ...(seed === globalBoard
        ? {
            seed: run.seed,
            ...(run.originalOnly ? { originalOnly: true } : {}),
            ...(run.mapId
              ? { mapId: run.mapId, omittedStarts: run.omittedStarts }
              : {}),
          }
        : {}),
      position: rank,
      alias: run.alias,
      ...(run.replayedFrom ? { replayedFrom: run.replayedFrom } : {}),
      ...(run.swarm ? { swarm: run.swarm } : {}),
      agent: run.agent,
      model: run.model,
      score: run.score,
      trips: run.points.map(([n]) => n),
      index,
      axes,
    }))
}
