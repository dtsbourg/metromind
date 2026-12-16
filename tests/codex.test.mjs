import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initial, advance, scorecard, years } from '../sim/finance.mjs'
import { railEngine } from '../server/core.mjs'
import { simulate } from '../sim/annual.mjs'

test('the published Codex player run reproduces all 30 budgets and network outcomes', () => {
  const { scenario, history, summary } = JSON.parse(
    readFileSync(new URL('./codex-base.json', import.meta.url)),
  )
  assert.equal(scenario, 11)
  assert.equal(history.length, years)
  const { world, day } = railEngine(scenario)
  const metrics = []
  let state = initial(scenario)
  for (const [i, result] of history.entries()) {
    const { ledger, next } = advance(state, result.plan)
    assert.equal(result.year, ledger.year)
    assert.deepEqual(ledger, result.ledger)
    const outcome = simulate(world, day, ledger, i).metrics
    assert.deepEqual(outcome, result.day)
    metrics.push(outcome)
    state = next
  }
  assert.deepEqual(scorecard(state, metrics), summary)
  assert.equal(summary.score, 8484910.433)
})

test('only the confirmed legacy Codex entry gets the Astra version', async (t) => {
  const { mkdtempSync, rmSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { DatabaseSync } = await import('node:sqlite')
  const { makeLeague } = await import('../server/core.mjs')
  const dir = mkdtempSync(join(tmpdir(), 'metro-label-'))
  const league = makeLeague(dir)
  const db = new DatabaseSync(join(dir, 'league.sqlite'))
  t.after(() => {
    db.close()
    league.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const version = JSON.parse(readFileSync('public/strategies.json'))[0].version
  const insert = db.prepare(
    "INSERT INTO games (id, owner, version, created, seed, result, alias, score) VALUES (?, 'test', ?, 0, 11, ?, 'Codex', ?)",
  )
  const original = '23d1726f3a3fd2002fd06867'
  const result = JSON.stringify({ publicStats11: { points: [] } })
  insert.run(original, version, result, 8484910.433)
  insert.run('012345678901234567890123', version, result, 100)
  const { entries } = await league.results(11)
  assert.equal(entries[0].agent, 'Codex')
  assert.equal(entries[0].model, 'gpt-6.3-astra')
  assert.equal(entries[0].score, 8484910.433)
  assert.equal(entries[1].model, null)
})
