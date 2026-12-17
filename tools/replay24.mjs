// Offline snapshot builder. Reads public originals only. Run from the project
// root with Node 24. No aliases, credentials, notes or plans in the snapshot.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { once } from 'node:events'
import { Worker, isMainThread, parentPort } from 'node:worker_threads'
import { initial, scorecard } from '../sim/network.mjs'
import { replayKey, replayStep, watch24 } from '../server/replay24.mjs'
import { railEngine } from '../server/core.mjs'
import { indexCard, observedDay } from '../server/planning.mjs'
import { measures } from '../server/results.mjs'

function project(source) {
  const engine = railEngine(811)
  let state = initial(811)
  let omitted = 0
  const history = source.map(({ year, plan: input }, i) => {
    assert.equal(year, 2026 + i)
    const { plan, step, omitted: skipped } = replayStep(state, input)
    omitted += skipped
    const { day } = observedDay(engine, step, plan)
    state = step.next
    return { year, plan, ledger: step.ledger, day }
  })
  const card = indexCard(history, state)
  const days = history.map((h) => h.day)
  const summary = scorecard(state, days)
  const stats = measures({ state, history })
  delete stats.notes
  stats.reach = card.metrics.reach
  stats.adjustedTrips = card.metrics.adjustedTrips
  const data = {
    days,
    omitted,
    stats,
    summary: {
      ...summary,
      score: card.index,
      units: 'MetroMind Index',
      adjustedTrips: summary.score,
    },
  }
  assert.deepEqual(watch24(data, source).history, history)
  return data
}
if (!isMainThread) {
  parentPort.on('message', (source) => parentPort.postMessage(project(source)))
} else {
  const base = 'https://metro.dtsbourg.me'
  async function read(url, opts) {
    const response = await fetch(base + url, opts)
    assert.equal(response.status, 200)
    return response.json()
  }
  let offset = 0
  const queue = [],
    snapshot = {}
  do {
    const page = await read(
      '/api/standings?case=global&scores=original&offset=' + offset,
    )
    queue.push(
      ...page.entries.filter(
        (r) => [11, 211, 411].includes(r.seed) && !r.replayedFrom,
      ),
    )
    offset = page.next
  } while (offset)
  async function processQueue() {
    const worker = new Worker(new URL(import.meta.url))
    try {
      while (queue.length) {
        const { id, seed } = queue.shift()
        const g = await read('/api/game', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'watch', entry: id }),
        })
        assert.equal(g.scenario, seed)
        assert.equal(g.status, 'complete')
        assert.equal(g.history.length, 30)
        worker.postMessage(g.history.map(({ year, plan }) => ({ year, plan })))
        const [result] = await once(worker, 'message')
        snapshot[replayKey(id, seed)] = result
        console.log('Replayed', Object.keys(snapshot).length)
      }
    } finally {
      await worker.terminate()
    }
  }
  assert.ok(queue.length)
  await Promise.all(Array.from({ length: 6 }, processQueue))
  const ordered = Object.fromEntries(
    Object.entries(snapshot).sort(([a], [b]) => a.localeCompare(b)),
  )
  writeFileSync('server/standard24.json', JSON.stringify(ordered) + '\n')
}
