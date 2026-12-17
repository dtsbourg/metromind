import {
  indexed,
  modern,
  lab,
  dynamic,
  playerCases,
  baseCase,
  hasExpress,
} from '../sim/cases.mjs'
const labels = {
  11: ['Base case', 'Référence'],
  29: ['Funding squeeze', 'Baisse des financements'],
  47: ['Construction shock', 'Hausse des coûts'],
}
export const scenarios = Object.fromEntries(
  playerCases.map((id) => [
    id,
    labels[baseCase(id)].map(
      (label, fr) =>
        (lab(id)
          ? fr
            ? 'Labo'
            : 'Planning Lab'
          : indexed(id)
            ? 'Standard'
            : dynamic(id)
              ? fr
                ? 'Dynamique'
                : 'Dynamic'
              : fr
                ? 'Classique'
                : 'Classic') +
        (indexed(id) ? (modern(id) ? ' v0.24' : ' v0.23') : '') +
        ' · ' +
        (hasExpress(id) ? 'GPE · ' : '') +
        label,
    ),
  ]),
)
export const caseName = (id, fr) => scenarios[id][Number(!!fr)]
