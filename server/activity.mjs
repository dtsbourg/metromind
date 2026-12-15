// Times are server-observed milliseconds. No tool arguments or responses enter this log.
// Account only for intervals during which access was valid and play was unpaused.
function elapsed(a, now) {
  return (
    a.elapsed +
    (a.since == null ? 0 : Math.max(0, Math.min(now, a.until) - a.since))
  )
}
export function record(data, g, action, now = Date.now()) {
  if (g.score != null || data.activity?.finished) return false
  const claim = action === 'claim'
  if (!data.activity && !claim && !g.until) return false
  const a = (data.activity ??= {
    partial: !claim || data.history.length > 0,
    elapsed: 0,
    previews: 0,
    quotes: 0,
    events: [],
    years: [],
  })
  const prev = a.events.at(-1)
  // Coalesce repeated reads. Never sample budget previews, line quotes or commits.
  if (
    ['state', 'history', 'get_stations'].includes(action) &&
    prev?.action === action &&
    now - a.last < 10000
  )
    return false
  a.elapsed = elapsed(a, now)
  a.last = now
  a.until = Number(g.until)
  a.finished = action === 'decide' && data.history.length === 30
  a.since = !g.paused && a.until > now && !a.finished ? now : null
  const year = 2026 + data.history.length - (action === 'decide' ? 1 : 0)
  if (action === 'preview') a.previews++
  if (action === 'quote_line') a.quotes++
  if (action === 'decide') {
    if (!a.partial && year === 2026) a.first = a.elapsed
    a.years.push({
      year,
      ms: a.elapsed - (a.years.at(-1)?.end ?? 0),
      end: a.elapsed,
      previews: a.previews,
      quotes: a.quotes,
    })
  }
  if (prev?.action === action && prev.year === year) {
    prev.n++
    prev.at = a.elapsed
  } else {
    a.events.push({ action, year, at: a.elapsed, n: 1 })
    if (a.events.length > 8) a.events.shift()
  }
  if (a.finished) {
    delete a.events
    delete a.last
    delete a.until
    delete a.since
  }
  return true
}
export function totals(a) {
  if (!a?.finished || a.partial || a.first == null) return null
  return {
    firstMs: a.first,
    executionMs: a.elapsed - a.first,
    totalMs: a.elapsed,
    previews: a.previews,
    quotes: a.quotes,
  }
}
// Explicit projection. Even spectator links never receive wall-clock timestamps.
export function activityView(a, now = Date.now()) {
  if (!a) return null
  const totalMs = elapsed(a, now)
  return {
    partial: a.partial,
    totalMs,
    firstMs: a.first ?? null,
    executionMs: a.first == null ? null : totalMs - a.first,
    previews: a.previews,
    quotes: a.quotes,
    years: a.years.map(({ year, ms, previews, quotes }, i) => ({
      year,
      ms,
      previews: previews - (a.years[i - 1]?.previews ?? 0),
      quotes: quotes - (a.years[i - 1]?.quotes ?? 0),
    })),
    ...(!a.finished
      ? {
          age: Math.max(0, now - a.last),
          runningMs: a.since == null ? 0 : Math.max(0, a.until - now),
          events: a.events.map(({ action, year, at, n }) => ({
            action,
            year,
            at,
            n,
          })),
        }
      : {}),
  }
}
