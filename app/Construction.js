import { useLocale } from './locale'

const stages = {
  planning: ['Planning', 'Études'],
  engineering: ['Engineering', 'Conception'],
  construction: ['Construction', 'Travaux'],
  commissioning: ['Testing', 'Essais'],
  open: ['Open', 'En service'],
}

export default function Construction({ history, line, index, jump }) {
  const { fr } = useLocale()
  const start = history.findIndex((h) =>
    h.ledger.network?.building.includes(line),
  )
  if (start < 0) return null
  const open = history.findIndex((h) => h.ledger.network?.open.includes(line))
  const current = history[index]
  const info = current.ledger.network?.progress?.[line]
  const expected =
    history[start].ledger.network?.progress?.[line]?.opens ??
    history[start].ledger.network?.designs?.[line]?.opens ??
    history[open]?.year
  if (!expected) return null
  const startYear = history[start].year
  const years = expected - startYear
  const progress = Math.max(0, Math.min(years, current.year - startYear))
  const phase =
    index < start
      ? fr
        ? 'Avant le projet'
        : 'Before planning'
      : stages[
          info?.stage ?? (current.year >= expected ? 'open' : 'construction')
        ][+fr]
  return (
    <div className="workTimeline">
      <div>
        <button onClick={() => jump(start)}>
          {fr ? 'Début' : 'Start'} {startYear}
        </button>
        <span>
          {phase} · {progress}/{years} {fr ? 'ans' : 'yr'}
        </span>
        {open >= 0 ? (
          <button onClick={() => jump(open)}>{expected} →</button>
        ) : (
          <span>{expected}</span>
        )}
      </div>
      <progress
        max={years}
        value={progress}
        aria-label={fr ? 'Années écoulées' : 'Years elapsed'}
      />
      {info?.trainsOrdered > 0 && current.year < expected && (
        <small>
          {info.trainsOrdered}{' '}
          {info.trainsDelivered
            ? fr
              ? 'rames livrées'
              : 'trains delivered'
            : fr
              ? 'rames commandées'
              : 'trains ordered'}
        </small>
      )}
    </div>
  )
}
