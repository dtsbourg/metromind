import { read } from '../../lib/engine.mjs'
import { schedule } from '../../lib/commute.mjs'

let data, original, lastStart, originalAccess
const rail = read('rail')
let current
self.onmessage = async ({ data: request }) => {
  const { id, entries, start, from, to, area } = request
  current = id
  try {
    if (!data) {
      const base = await rail
      if (id !== current) return
      data = base
      self.postMessage({ paths: data.paths.map((p) => p[1]) })
    }
    if (lastStart !== start) {
      original = schedule(data, null, start)
      lastStart = start
      originalAccess = null
    }
    if (area) {
      originalAccess ??= original.access()
      const counts = area.network
        ? schedule(data, area.network, start).access()
        : originalAccess
      self.postMessage({ id, before: originalAccess, after: counts })
      return
    }
    const results = [{ id: 'base', ...original.journey(from, to) }]
    const byPlan = new Map()
    for (const row of entries) {
      const key = JSON.stringify(row.network)
      if (!byPlan.has(key)) {
        const plan = row.network ? schedule(data, row.network, start) : original
        byPlan.set(key, plan.journey(from, to))
      }
      results.push({ id: row.id, ...byPlan.get(key) })
    }
    self.postMessage({ id, results })
  } catch {
    self.postMessage({ id, failed: true })
  }
}
