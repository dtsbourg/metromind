import { lineColor } from '../sim/construction.mjs'
import { expressColors, expressLines } from '../sim/gpe.mjs'
import { colors as classic, label } from './engine.mjs'
import { works } from '../sim/network.mjs'
export const colors = {
  ...classic,
  ...expressColors,
  MX1: works.X1.color,
  MX2: works.X2.color,
  MX3: works.X3.color,
  ...Object.fromEntries(
    Array.from({ length: 30 }, (_, i) => ['MC' + (i + 1), lineColor(i)]),
  ),
}
export const ids = (net) => [
  ...Object.keys(classic),
  ...expressLines(net?.network?.gpe),
  ...(net?.network?.open || [])
    .filter((k) => (works[k] || net.network.designs[k]).stock)
    .map((k) => 'M' + k),
]

export function routeLabel(key, network) {
  const id = key.slice(1)
  if (/^MC[1-9][0-9]?$/.test(key) && network?.designs?.[id])
    return network.designs[id].name + ' · ' + id
  if (/^MX[1-3]$/.test(key)) return works[id].name
  return label(key)
}
