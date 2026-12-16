// Each row is one public run. Measures share a common direction after scaling.
export const mixes = {
  balanced: [40, 15, 15, 15, 5, 10],
  rider: [15, 30, 25, 25, 0, 5],
  network: [20, 5, 5, 5, 25, 40],
}
export function parseWeights(value) {
  if (typeof value !== 'string' || !/^\d{1,3}(,\d{1,3}){5}$/.test(value))
    return mixes.balanced
  const weights = value.split(',').map(Number)
  return weights.every((v) => v <= 100) && weights.some(Boolean)
    ? weights
    : mixes.balanced
}
export function measuresFor(run, reach) {
  const total = (i) => run.points.reduce((s, p) => s + p[i], 0)
  const attempts = total(0) + total(7)
  return [
    run.score,
    total(2) / run.points.length,
    (60 * total(6)) / attempts,
    (100 * total(1)) / attempts,
    run.events.reduce((n, e) => n + e.open.length, 0),
    reach,
  ]
}
export function personalize(runs, weights, access = {}) {
  const rows = runs.map((run) => ({
    run,
    values: measuresFor(run, access[run.id]),
  }))
  const scales = weights.map((weight, i) => {
    if (!weight) return null
    let min = Infinity,
      max = -Infinity
    for (const row of rows) {
      const x = row.values[i]
      if (!Number.isFinite(x)) throw Error('Incomplete measurements')
      min = Math.min(min, x)
      max = Math.max(max, x)
    }
    return { min, max, weight }
  })
  const total = weights.reduce((a, b) => a + b, 0)
  if (!total) return []
  for (const row of rows) {
    row.parts = scales.map((scale, i) => {
      if (!scale) return 0
      const { min, max, weight } = scale
      const raw = min === max ? 0.5 : (row.values[i] - min) / (max - min)
      return ((100 * weight) / total) * ([1, 2, 3].includes(i) ? 1 - raw : raw)
    })
    row.value = Math.round(row.parts.reduce((s, p) => s + p, 0) * 100) / 100
  }
  rows.sort((a, b) => b.value - a.value || a.run.position - b.run.position)
  return rank(rows)
}
function rank(rows) {
  let place = 0
  for (const [i, row] of rows.entries()) {
    if (i === 0 || row.value !== rows[i - 1].value) place = i + 1
    row.place = place
  }
  return rows
}

// Average repeated plays inside each case before giving each case equal weight.
export function modelBoard(cases) {
  const groups = new Map()
  for (const [index, runs] of cases.entries()) {
    for (const { agent, model, reasoning, score } of runs) {
      if (!model || !Number.isFinite(score)) continue
      const key = JSON.stringify([agent, model, reasoning]).toLowerCase()
      if (!groups.has(key))
        groups.set(key, {
          key,
          agent,
          model,
          reasoning,
          samples: cases.map(() => []),
        })
      groups.get(key).samples[index].push(score)
    }
  }
  const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length
  const rows = Array.from(groups.values(), ({ samples, ...profile }) => {
    const cells = samples.map((xs) =>
      xs.length
        ? {
            n: xs.length,
            avg: mean(xs),
            min: Math.min(...xs),
            max: Math.max(...xs),
          }
        : null,
    )
    const coverage = cells.filter(Boolean).length
    return {
      ...profile,
      cells,
      coverage,
      value:
        coverage === 3
          ? Math.round(mean(cells.map((c) => c.avg)) * 1000) / 1000
          : null,
    }
  })
  const full = rows
    .filter((r) => r.value !== null)
    .sort((a, b) => b.value - a.value)
  return [
    ...rank(full),
    ...rows
      .filter((r) => r.value === null)
      .sort((a, b) => b.coverage - a.coverage || a.key.localeCompare(b.key)),
  ]
}
