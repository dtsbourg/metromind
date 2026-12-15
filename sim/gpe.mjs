// Frozen scenario calendar, https://www.grandparisexpress.fr/gpe-headway
// IDs reuse snapshot interchanges. New stops use schematic offsets in metres
// from the same origin as stations.json. These are not surveyed alignments.
import stations from './stations.json' with { type: 'json' }
export const expressColors = {
  M15: '#b90845',
  M16: '#f3b4c8',
  M17: '#d2d200',
  M18: '#00a88f',
}
function stop(s) {
  if (Array.isArray(s)) {
    const [name, x, y] = s
    const access = stations.flatMap(([, a, b], i) =>
      Math.hypot(x - a, y - b) <= 600 ? [i] : [],
    )
    return { name, x, y, access }
  }
  const [name, x, y] = stations[s]
  // The Pleyel footbridge links the M14 station to Stade de France–Saint-Denis (RER D).
  return { id: s, name, x, y, access: s === 266 ? [266, 546] : [s] }
}
const champigny = ['Champigny Centre', 11330, 4850]
const trunk = [266, ['La Courneuve Six Routes', 3650, -8170], 372]
export const sharedTrunk = trunk.map(stop)
const airport = ['Le Bourget Aéroport', 6640, -10060]
const saclay = ['Christ de Saclay', -13350, 14320]
// The two arcs share platforms at Pont de Sèvres and Champigny Centre.
// A through service across those junctions is not assumed.
const sections = [
  [
    2026,
    '18',
    [
      358,
      ['Polytechnique', -9600, 16100],
      ['Université Paris-Saclay', -11900, 16600],
      saclay,
    ],
  ],
  [
    2027,
    '15',
    [
      84,
      394,
      341,
      241,
      315,
      434,
      274,
      156,
      ['Mairie de Vitry-sur-Seine', 2930, 8040],
      425,
      544,
      122,
      714,
      champigny,
      ['Villiers – Champigny – Bry', 13470, 4070],
      727,
    ],
  ],
  [
    2027,
    '18',
    [
      278,
      ['Antonypole – Wissous Centre', -3490, 14910],
      ['Massy Opéra', -4610, 14290],
      358,
    ],
  ],
  [2028, '16', [...trunk, ['Parc du Blanc-Mesnil', 8050, -9700]]],
  [2028, '17', [...trunk, airport]],
  [
    2029,
    '16',
    [
      ['Parc du Blanc-Mesnil', 8050, -9700],
      ['Aulnay Val Francilia', 10430, -10220],
      466,
      431,
      ['Clichy – Montfermeil', 14140, -4640],
      499,
      727,
    ],
  ],
  [2029, '17', [airport, ['Gonesse', 8290, -12660], 468]],
  [2030, '17', [468, 470, ['Le Mesnil-Amelot', 17860, -17520]]],
  [
    2030,
    '18',
    [saclay, ['Guyancourt', -19370, 8850], ['Satory', -17670, 8100], 335],
  ],
  [
    2031,
    '15N',
    [
      84,
      504,
      ['Rueil – Suresnes Mont-Valérien', -10860, -740],
      ['Nanterre La Boule', -10470, -2600],
      509,
      164,
      763,
      626,
      264,
      418,
      266,
      370,
      207,
      154,
      ['Drancy – Bobigny', 6440, -6130],
      240,
      ['Pont de Bondy', 8750, -4980],
      559,
      63,
      513,
      521,
      champigny,
    ],
  ],
]
export const phases = sections.map(([year, key, stops]) => ({
  year,
  key,
  line: 'M' + key.slice(0, 2),
  points: stops.map(stop),
}))
export const schedule = phases.map(({ year, line, points }) => ({
  year,
  line,
  from: points[0].name,
  to: points.at(-1).name,
  ...(year === 2031 ? { via: stations[266][0] } : {}),
}))
export function expressLines(year) {
  return [
    ...new Set(phases.filter((p) => p.year <= year).map((p) => p.line)),
  ].sort()
}
export function expressServices(year) {
  const routes = {}
  for (const { year: opens, key, line, points } of phases) {
    if (opens > year) continue
    const route = (routes[key] ??= {
      line,
      stock: 'M14',
      trains_per_hour: 10,
      points: [],
    })
    if (!route.points.length) route.points = points
    else if (route.points[0].name === points.at(-1).name)
      route.points = [...points.slice(0, -1), ...route.points]
    else {
      if (route.points.at(-1).name !== points[0].name)
        throw Error('Disconnected GPE section')
      route.points = [...route.points, ...points.slice(1)]
    }
  }
  return routes
}
