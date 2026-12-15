import { expressColors, expressLines } from '../sim/gpe.mjs'
import { colors as classic } from './engine.mjs'
import { works } from '../sim/network.mjs'
export const colors = {
  ...classic,
  ...expressColors,
  MX1: works.X1.color,
  MX2: works.X2.color,
  MX3: works.X3.color,
  MC1: '#d72f48',
  MC2: '#007567',
  MC3: '#603bc7',
}
export const ids = (net) => [
  ...Object.keys(classic),
  ...expressLines(net?.network?.gpe),
  ...(net?.network?.open || [])
    .filter((k) => (works[k] || net.network.designs[k]).stock)
    .map((k) => 'M' + k),
]
