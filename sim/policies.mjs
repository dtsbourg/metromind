// Transparent controls. These use only the same observations available to models.
export const policies = {
  hold: () => ({
    actions: [],
    reason: 'Keep the base timetable and formations.',
    expected_effect: 'No incremental spend or change from baseline.',
  }),
  reserve: (obs) => {
    const { byLine } = obs.forecast
    const pressure = (l) =>
      (byLine[l].intendedBoardings /
        Math.max(1, byLine[l].trainStarts * byLine[l].capacity)) *
      (obs.capacityIncident === l ? 4 / 3 : 1)
    const actions = []
    let cash = obs.remainingEuros / [3, 4, 1.3, 1][obs.round - 1]
    for (const l of Object.keys(byLine).sort(
      (a, b) => pressure(b) - pressure(a),
    )) {
      const id = 'reserve:' + l
      if (obs.quotes[id] <= cash && actions.length < 3) {
        actions.push(id)
        cash -= obs.quotes[id]
      }
    }
    return {
      actions,
      reason:
        'Send reserves to lines with high intended boardings per available place.',
      expected_effect: 'Reduce repeated attempts to board during this window.',
    }
  },
  staff: (obs) => ({
    actions: obs.forecast.hubs.slice(0, 3).map((h) => 'staff:' + h.id),
    reason:
      'Assign staff to the three busiest forecast transfer hubs each window.',
    expected_effect: 'Reduce walking time without adding capacity.',
  }),
  adaptive: (obs) => {
    const { byLine, hubs } = obs.forecast
    let cash = obs.remainingEuros * [0.42, 0.26, 0.85, 1][obs.round - 1]
    const actions = []
    function buy(id) {
      if (obs.quotes[id] <= cash) {
        actions.push(id)
        cash -= obs.quotes[id]
        return true
      }
    }
    const rank = (l) =>
      (obs.previous?.byLine[l].denied || 0) / 1000 +
      byLine[l].intendedBoardings /
        Math.max(1, byLine[l].trainStarts * byLine[l].capacity) +
      (obs.capacityIncident === l ? 8 : 0)
    const ranked = Object.keys(byLine).sort((a, b) => rank(b) - rank(a))
    if (obs.round === 2) buy('lease:' + ranked[0])
    for (const h of hubs.slice(0, obs.round === 2 ? 1 : 3)) buy('staff:' + h.id)
    let slots = 3
    for (const l of ranked) if (slots && buy('reserve:' + l)) slots--
    return {
      actions,
      reason:
        'Prioritize busy interchanges, active disruptions and lines with recent denials. Preserve funds for the evening peak.',
      expected_effect:
        'Shorten transfer walks and ease capacity pressures on selected services.',
    }
  },
}
