import { read } from '../lib/engine.mjs'
import { schedule } from '../lib/commute.mjs'

// Only fetch public timetable projections. Reuse equal network scans.
self.onmessage = async ({ data: seed }) => {
  try {
    const base = await read('rail'),
      cache = new Map(),
      measures = {}
    let offset = 0
    do {
      const response = await fetch(
        '/api/standings?view=networks&case=' + seed + '&offset=' + offset,
        { cache: 'no-store' },
      )
      if (!response.ok) throw Error()
      const { entries, next } = await response.json()
      for (const { id, network } of entries) {
        const key = JSON.stringify(network)
        if (!cache.has(key)) {
          const counts = schedule(base, network, 30600).access()
          cache.set(key, counts.reduce((s, n) => s + n, 0) / counts.length)
        }
        measures[id] = cache.get(key)
      }
      offset = next
    } while (offset)
    self.postMessage({ measures })
  } catch {
    self.postMessage({ error: true })
  }
}
