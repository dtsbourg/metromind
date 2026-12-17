import { DatabaseSync } from 'node:sqlite'
import { initial } from '../sim/network.mjs'
import { lab } from '../sim/cases.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeLeague } from '../server/core.mjs'
import { basePlan } from '../sim/finance.mjs'
import { profiles } from '../lib/profiles.mjs'

async function setup(t, scenario) {
  const dir = mkdtempSync(join(tmpdir(), 'mm-planning-'))
  const db = makeLeague(dir)
  t.after(() => {
    db.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const { game, code } = await db.browser('owner', {
    action: 'create',
    scenario: lab(scenario) ? 411 : scenario,
  })
  // Simulate a previously issued invitation without reopening Lab creation.
  if (lab(scenario)) {
    const sql = new DatabaseSync(join(dir, 'league.sqlite'))
    const stored = JSON.parse(
      sql.prepare('SELECT result FROM games WHERE id=?').get(game.run).result,
    )
    stored.state = initial(scenario)
    sql
      .prepare('UPDATE games SET seed=?,result=? WHERE id=?')
      .run(scenario, JSON.stringify(stored), game.run)
    sql.close()
  }
  const claim = await db.agent('claim_run', { code })
  return {
    db,
    game,
    claim,
    call: (tool, args = {}) =>
      db.agent(tool, { ...args, access: claim.access }),
  }
}
test('Standard observes actual passenger results but cannot branch', async (t) => {
  const { claim, call } = await setup(t)
  assert.equal(claim.contract.mode, 'Standard')
  assert.equal(claim.planning.evaluationsLeft, 0)
  await assert.rejects(call('evaluate', {}), /Planning Lab/)
  await assert.rejects(call('forecast', {}), /Planning Lab/)
  assert.equal((await call('scorecard')).card, null)
  const reference = await call('bottlenecks')
  assert.equal(reference.source, 'reference')
  const station = await call('inspect_station', {
    station: reference.stations[0].id,
  })
  assert.equal(station.refusalAttempts, reference.stations[0].refusalAttempts)
  assert.ok(station.meanWaitSeconds > 0)
  assert.ok(
    (await call('demand', { sort: 'refusals' })).flows[0].refusalAttempts > 0,
  )
  const d = await call('decide', { year: 2026, key: 'one', plan: basePlan })
  assert.equal((await call('bottlenecks')).source, 'committed')
  assert.equal((await call('inspect_line', { line: 'M13' })).windows.length, 4)
  assert.equal((await call('scorecard')).card.index, d.summary.score)
  assert.equal(d.summary.adjustedTrips, 7516594)
})
test('Lab matches the committed engine, isolates quotas, retries and publishes the same Index as Profiles', async (t) => {
  const { db, game, call } = await setup(t, 611)
  const variant = { frequency: { M13: 25 } }
  const a = { year: 2026, key: 'private-key', candidates: [variant] }
  const before = await call('state')
  await assert.rejects(
    call('evaluate', { ...a, candidates: [{}, { price: 6 }] }),
  )
  await db.browser('owner', { id: game.run, action: 'pause' })
  await assert.rejects(call('evaluate', a), /Paused/)
  await db.browser('owner', { id: game.run, action: 'play' })
  const r = await call('evaluate', a)
  assert.equal(r.results[0].delta[0].denied, -2470)
  assert.equal(r.results[0].delta[0].operating, 32)
  assert.equal(r.remaining.evaluationsLeft, 4)
  assert.deepEqual(await call('evaluate', a), r)
  await assert.rejects(call('evaluate', { ...a, candidates: [{}] }), /new key/)
  await assert.rejects(
    call('evaluate', { ...a, key: 'more', candidates: Array(5).fill({}) }),
    /budget/,
  )
  assert.deepEqual((await call('state')).current, before.current)
  assert.deepEqual(await call('history'), [])
  let d
  for (let year = 2026; year <= 2055; year++) {
    d = await call('decide', {
      year,
      key: 'y' + year,
      plan: year === 2026 ? { ...basePlan, ...variant } : basePlan,
    })
    if (year === 2026) {
      assert.equal(d.planning.evaluationsLeft, 5)
      assert.equal(d.summary.score, r.results[0].scorecard.index)
    }
  }
  const card = (await call('scorecard')).card
  assert.equal(card.provisional, false)
  assert.equal(card.index, d.summary.score)
  await db.browser('owner', {
    id: game.run,
    action: 'publish',
    alias: 'Lab operator',
  })
  const { entries } = await db.results(611)
  assert.equal(entries[0].exploration.evaluations, 1)
  assert.equal(
    profiles(entries, { [game.run]: entries[0].reach })[0].index,
    card.index,
  )
  assert.equal(
    (await call('leaderboard', { scenario: 611 })).entries[0].score,
    card.index,
  )
  assert.equal((await call('leaderboard')).total, 0)
  const watch = await db.browser('viewer', { action: 'watch', entry: game.run })
  assert.equal(watch.exploration.alternatives[0].actual, 7516594)
  assert.equal(watch.exploration.alternatives[0].chosen, true)
  assert.ok(!JSON.stringify(watch).includes('private-key'))
})
test('five-year forecast masks future shocks and holds projects and fares', async (t) => {
  const { call } = await setup(t, 629)
  const args = {
    year: 2026,
    key: 'forecast',
    candidate: { price: -3, start: ['rail13'] },
  }
  const r = await call('forecast', args)
  assert.equal(r.remaining.forecastsLeft, 5)
  assert.equal(r.remaining.evaluationsLeft, 5)
  assert.equal(r.results[0].years.length, 5)
  assert.equal(new Set(r.results[0].years.map((v) => v.ticket)).size, 1)
  assert.ok(r.results[0].years.at(-1).open.includes('rail13'))
  assert.deepEqual(await call('forecast', args), r)
  assert.equal((await call('state')).current.year, 2026)
  const actual = await call('preview', { year: 2026, plan: basePlan })
  assert.equal(actual.projection.publicFunds, r.reference.years[0].publicFunds)
  assert.equal(
    r.reference.years[3].publicFunds,
    Math.round(actual.projection.publicFunds * 1.018 * 1000) / 1000,
  )
  assert.deepEqual(
    r.reference.years.map((y) => y.shock),
    Array(5).fill('Base conditions'),
  )
})
