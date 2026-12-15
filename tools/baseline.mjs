// No browser or live API access needed. Run with npm run baseline.
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import {
  prepare,
  applyReplay,
  selectNetwork,
  mode,
  modes,
  colors,
  clock,
} from '../lib/engine.mjs'
const bytes = readFileSync('public/rail.bin')
const data = JSON.parse(gunzipSync(bytes))
const n = prepare(data)
applyReplay(n, JSON.parse(gunzipSync(readFileSync('public/hold.bin'))))
const result = JSON.parse(readFileSync('public/benchmark.json')).policies.hold
const summary = {}
for (const [i, k] of [...modes, 'All'].entries()) {
  const list = Object.keys(colors).filter((l) => i === 4 || mode(l) === i)
  const s = selectNetwork(n, new Set(list))
  let count = 0,
    max = 0,
    at = 0,
    exits = 0
  const delta = new Int32Array(n.end + 1)
  for (const t of s.trains) {
    delta[t.start]++
    delta[t.end]--
    for (let j = 3; j < t.t.length; j += 4) exits += t.t[j]
  }
  for (let i = 0; i <= n.end; i++) {
    count += delta[i]
    if (count > max) {
      at = i
      max = count
    }
  }
  summary[k] = {
    runs: s.trains.length,
    stationGroups: s.places.length,
    maxConcurrentTrains: max,
    peakFirstOccurs: clock(at, true),
    alightingsIncludingTransfers: exits,
  }
}
console.log(
  JSON.stringify(
    {
      date: data.date,
      railSHA256: createHash('sha256').update(bytes).digest('hex'),
      source: 'Île-de-France Mobilités GTFS',
      timeZone: 'Europe/Paris',
      scenario:
        'Calibrated station entries, modeled destinations. No interventions, scenario 11.',
      totals: result.totals,
      score: result.score,
      summary,
    },
    null,
    2,
  ),
)
