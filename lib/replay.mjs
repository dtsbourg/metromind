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
