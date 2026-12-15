import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { measures, baselines } from '../server/results.mjs'
import { badges, findings, presets, value, eventAt } from '../lib/insights.mjs'
import { initial, advance } from '../sim/network.mjs'
const replay = JSON.parse(readFileSync('tests/codex-base.json'))
const player = { ...measures(replay), id: 'codex', score: replay.summary.score }

test('current state and legacy summary both recover the published score', () => {
  const state = replay.history.reduce(
    (s, h) => advance(s, h.plan).next,
    initial(11),
  )
  const actual = measures({ state, history: replay.history })
  assert.deepEqual(actual, measures(replay))
  for (const r of [player, ...[11, 29, 47].flatMap(baselines)]) {
    assert.equal(r.points.length, 30)
    assert.equal(r.events.length, 30)
    assert.ok(Math.abs(r.mean - r.loss - r.score) < 0.002)
    const penalty = Object.values(r.costs).reduce((sum, a) => sum + a[1], 0)
    assert.ok(Math.abs(penalty - r.loss) < 0.1)
    for (const [, , cols] of Object.values(presets))
      for (const k of cols) {
        if (
          ['firstMs', 'totalMs', 'executionMs', 'previews', 'quotes'].includes(
            k,
          )
        )
          assert.equal(value(r, k), undefined)
        else assert.ok(Number.isFinite(value(r, k)), k)
      }
  }
})
test('findings compare the selected scenario and never infer a missing opponent', () => {
  const refs = baselines(11)
  const entries = [...refs, player]
  const first = findings(entries)[0]
  assert.equal(first.kind, 'finish')
  assert.equal(first.delta, 519)
  assert.equal(first.gap, 1704620)
  assert.equal(findings(entries)[1].cause, 'liquidity')
  assert.deepEqual(findings(entries), findings(entries.reverse()))
  assert.deepEqual(findings([]), [])
  assert.deepEqual(
    findings([player]).map((f) => f.kind),
    ['growth', 'peak'],
  )
})
test('project milestones count completion once and badges use actual fare changes', () => {
  const r = baselines(11)[1]
  assert.equal(r.cuts, 30)
  assert.equal(r.reductions, 12)
  assert.equal(eventAt(r, 29, 'fares'), false)
  assert.ok(badges(r).includes('fares'))
  assert.ok(!badges({ ...r, reductions: 4 }).includes('fares'))
  assert.deepEqual(
    player.events.filter((e) => e.open.includes('control')).length,
    1,
  )
  assert.ok(eventAt(player, 2, 'works'))
  assert.ok(!eventAt(player, 29, 'works'))
})
test('private plans, names, notes and forecasts never enter public statistics', () => {
  const data = structuredClone(replay)
  const first = data.history[0]
  first.plan.line = { name: 'private' }
  first.plan.memo = 'private'
  first.plan.frequency = { M1: 25 }
  first.worksForecast = { name: 'private' }
  data.journal = {
    entries: [
      { year: 2026, topic: 'access', summary: 'private' },
      { year: 2027, topic: 'finance', summary: 'private' },
    ],
    shared: [2027],
  }
  const stats = measures(data)
  assert.equal(JSON.stringify(stats).includes('private'), false)
  assert.equal(eventAt(stats, 0, 'service'), true)
  assert.equal(eventAt(stats, 0, 'notes'), false)
  assert.equal(eventAt(stats, 1, 'notes'), true)
  assert.ok(stats.events[0].start.includes('C1'))
  assert.ok(badges(stats).includes('designer'))
})
