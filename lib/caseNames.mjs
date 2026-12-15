import { playerCases, baseCase, hasExpress } from '../sim/cases.mjs'
const labels = {
  11: ['Base case', 'Référence'],
  29: ['Funding squeeze', 'Baisse des financements'],
  47: ['Construction shock', 'Hausse des coûts'],
}
export const scenarios = Object.fromEntries(
  playerCases.map((id) => [
    id,
    labels[baseCase(id)].map((label) =>
      hasExpress(id) ? 'GPE · ' + label : label,
    ),
  ]),
)
export const caseName = (id, fr) => scenarios[id][Number(!!fr)]
