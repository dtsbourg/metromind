// Scenario assumptions, not measured Île-de-France mode shares. Each segment
// has fixed outside options. Rail utility varies with fare and service memory.
// [share of potential trips, rail, bus, car, walking, fare sensitivity, time sensitivity]
const groups = [
  [0.25, 0.36, 0.2, 0.08, 0.36, 0.95, 0.085],
  [0.45, 0.58, 0.19, 0.18, 0.05, 0.75, 0.065],
  [0.3, 0.32, 0.12, 0.55, 0.01, 0.6, 0.045],
]
const reference = groups.reduce((s, g) => s + g[0] * g[1], 0)
const round = (n) => Math.round(n * 1e6) / 1e6
export function modeChoice(priceIndex, memory) {
  const shares = { rail: 0, bus: 0, car: 0, walk: 0 }
  for (const [weight, rail, bus, car, walk, price, time] of groups) {
    const attractiveness =
      rail * Math.exp(price * (1 - priceIndex) - time * memory)
    const scale = weight / (attractiveness + bus + car + walk)
    shares.rail += scale * attractiveness
    shares.bus += scale * bus
    shares.car += scale * car
    shares.walk += scale * walk
  }
  const factor = round(shares.rail / reference)
  for (const key in shares) shares[key] = round(shares[key])
  return { shares, factor, memory }
}

// Generalized minutes per attempted trip relative to the reference weekday.
// A failed boarding is counted once per trip. An abandonment costs more.
// Riders respond quickly to worsening service and regain trust more slowly.
export function remember(memory, day) {
  const n = day.entered
  if (!(n > 0)) throw Error('Missing passenger observations')
  const minutes =
    (60 * day.queueHours +
      30 * day.walkHours +
      10 * day.denied +
      35 * day.abandoned) /
    n
  const observed = Math.max(-5, Math.min(12, minutes - 10))
  return round(memory + (observed - memory) * (observed > memory ? 0.7 : 0.3))
}
