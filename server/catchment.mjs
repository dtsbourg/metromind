// INSEE Filosofi 2021, persons in fiscal households (including imputed cells).
// Each point counts at most once even where station catchments overlap.
import cells from './population.json' with { type: 'json' }
import stations from '../sim/stations.json' with { type: 'json' }

const tile = (x, y) => Math.floor(x / 600) * 1000 + Math.floor(y / 600)
let grid
function nearby(x, y, visit) {
  const center = tile(x, y)
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      for (const cell of grid.get(center + i * 1000 + j) ?? []) {
        if ((x - cell[0]) ** 2 + (y - cell[1]) ** 2 <= 600 ** 2) visit(cell)
      }
    }
}

export function population(points) {
  if (!grid) {
    grid = new Map()
    for (const cell of cells) {
      const key = tile(cell[0], cell[1])
      if (!grid.has(key)) grid.set(key, [])
      grid.get(key).push(cell)
    }
    for (const [, x, y] of stations) nearby(x, y, (cell) => covered.add(cell))
  }
  let total = 0,
    extra = 0
  const counted = new Set()
  for (const { x, y } of points)
    nearby(x, y, (cell) => {
      if (counted.has(cell)) return
      counted.add(cell)
      total += cell[2]
      if (!covered.has(cell)) extra += cell[2]
    })
  return {
    source:
      'INSEE Filosofi 2021 · 200 m cell centres · 600 m straight-line radius',
    residents: Math.round(total / 10),
    outsideOriginalCatchment: Math.round(extra / 10),
  }
}
const covered = new Set()
