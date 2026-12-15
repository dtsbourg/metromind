// Delivered assets accumulate. Only the first year in service is an opening.
export function events(history) {
  return history.flatMap(({ year, ledger, plan }, index) => {
    const prev = history[index - 1]
    const rows = []
    const add = (type, detail) => rows.push({ index, year, type, detail })
    const begun = new Set(plan.start || [])
    for (const key of ledger.network?.building || [])
      if (!prev?.ledger.network?.building.includes(key)) begun.add(key)
    for (const key of begun) add('start', key)
    for (const key of ledger.delivered || [])
      if (!prev?.ledger.delivered.includes(key)) add('open', key)
    const frequency = plan.frequency || {},
      before = prev?.plan.frequency || {}
    const changes = [
      ...new Set([...Object.keys(frequency), ...Object.keys(before)]),
    ]
      .filter((k) => (frequency[k] || 0) !== (before[k] || 0))
      .map((k) => [k, frequency[k] || 0])
    if (changes.length) add('frequency', changes)
    if (plan.price || (prev && prev.ledger.ticket !== ledger.ticket))
      add('fare', ledger.ticket)
    if (
      prev &&
      (plan.upkeep !== prev.plan.upkeep || plan.fleet !== prev.plan.fleet)
    )
      add('care', [plan.upkeep, plan.fleet])
    return rows
  })
}

export const storyMetric = {
  line: 'trips',
  fare: 'ticket',
  service: 'departures',
  crowding: 'denied',
}

// Explicit chart and year links from comparisons take precedence over the tour.
export function replayStart(history, stories, params) {
  const year = history.findIndex((h) => h.year === Number(params.get('year')))
  const metric = params.get('metric')
  const focus = params.get('focus')
  const story =
    stories.find((s) => s.key === params.get('story')) ||
    (focus && stories.find((s) => s.key === focus || s.line === focus)) ||
    stories.find(
      (s) =>
        s.year === history[year]?.year &&
        (!metric || storyMetric[s.kind] === metric),
    ) ||
    stories.find((s) => storyMetric[s.kind] === metric) ||
    stories[0]
  const index =
    year >= 0
      ? year
      : story && (!metric || focus || params.has('story'))
        ? history.findIndex((h) => h.year === story.year)
        : -1
  return {
    index: index >= 0 ? index : history.length - 1,
    story: story?.key,
    metric: metric || storyMetric[story?.kind],
  }
}

export function checkpoints(history, story) {
  const at = history.findIndex((h) => h.year === story.year)
  if (at < 0) return []
  return [
    [at - 1, 'before'],
    [at, 'event'],
    [history.length - 1, 'final'],
  ].filter(([i, key]) => i >= 0 && (key !== 'final' || i !== at))
}
