import { compactEuros } from '../lib/insights.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, basePlan, initial } from '../sim/finance.mjs'
import {
  navigoPrices,
  profileColumns,
  orderProfiles,
  opening,
  annualProfile,
  familyGroups,
  modelFamily,
  profiles,
} from '../lib/profiles.mjs'

const base = {
  id: 'a',
  position: 1,
  model: 'gpt-6',
  score: 8056923.867,
  points: [[90, 5, 2.55, 12000, 0, 340, 10, 10]],
  events: [{ open: [], price: 0 }],
}
test('annual profiles use raw trips and count abandoned attempts in wait and refusal rates', () => {
  assert.deepEqual(annualProfile(base.points[0]), [90, 2.55, 6, 5, 12000, 340])
})
test('index uses adjusted daily trips and fixed weights independent of other players', () => {
  const runs = [
    base,
    { ...base, id: 'b', model: 'Qwen4-35B', score: base.score * 1.1 },
    { ...base, id: 'c', position: 3 },
  ]
  const reach = { a: 155.715584, b: 155.715584, c: 155.715584 }
  const rows = profiles(runs, reach)
  assert.deepEqual(
    rows.map((r) => r.rank),
    [1, 2, 2],
  )
  assert.equal(rows[1].index, profiles([base], reach)[0].index)
  assert.ok(Math.abs(rows[0].index - rows[1].index - 5) < 1e-8)
  assert.equal(rows[1].axes[0], base.score)
  assert.throws(() => profiles([base], {}), /Incomplete profile/)
})
test('family groups use reported model names and medians, including even-sized groups', () => {
  assert.equal(modelFamily('openai/GPT-6.3-Astra'), 'GPT')
  assert.equal(modelFamily('Qwen4-35B'), 'Qwen')
  assert.equal(modelFamily(null), '')
  const groups = familyGroups([
    { family: '', index: 120 },
    { family: 'GPT', index: 110 },
    { family: 'Claude', index: 101 },
    { family: 'GPT', index: 90 },
  ])
  assert.deepEqual(
    groups.map((g) => [g.name, g.median]),
    [
      ['Claude', 101],
      ['GPT', 100],
      ['', 120],
    ],
  )
})
test('2026 comparison starts before any player fare or debt decisions', () => {
  const [trips, ticket, minutes, rate, debt, investment, pass] = opening
  assert.equal(trips, 7516594)
  assert.equal(Math.round(minutes * 60), 364)
  assert.equal(rate.toFixed(2), '1.53')
  assert.deepEqual(
    [ticket, debt, investment, pass],
    [2.55, 13243.1, 4040.34, 90.8],
  )
})
test('Navigo tracks annual price decisions including caps and reversals without a second score contribution', () => {
  for (const change of [3, -3]) {
    const events = Array.from({ length: 30 }, (_, i) => ({
      price: i < 17 ? change : -change,
      open: [],
    }))
    let state = initial(11)
    const expected = events.map(({ price }) => {
      const step = advance(state, { ...basePlan, price })
      state = step.next
      return step.ledger.pass
    })
    assert.deepEqual(navigoPrices(events), expected)
    const [profile] = profiles([{ ...base, events }], { a: 155.715584 })
    assert.equal(
      profile.pass,
      expected.reduce((s, v) => s + v, 0) / expected.length,
    )
    assert.equal(profile.parts.length, 5)
    assert.equal(profile.parts[1], 0)
  }
})

test('Codex with an unknown version contributes to the GPT median without a guessed model', () => {
  const run = { ...base, agent: 'Codex', model: null }
  const [row] = profiles([run], { a: 156 })
  assert.equal(row.name, 'GPT (version unknown)')
  assert.equal(row.family, 'GPT')
  assert.equal(row.run.model, null)
  assert.equal(modelFamily('Codex'), 'GPT')
  const other = {
    ...run,
    id: 'b',
    model: 'gpt-6.3-astra',
    score: base.score * 1.1,
  }
  const third = { ...run, id: 'c', model: 'claude-opus-5-5' }
  const rows = profiles([run, other, third], { a: 156, b: 156, c: 156 }, true)
  assert.deepEqual(
    rows.map((r) => r.name),
    ['GPT-6.3 Astra', 'GPT (version inconnue)', 'Claude Opus 5.5'],
  )
  const groups = familyGroups(rows)
  assert.deepEqual(
    groups.map((g) => [g.name, g.list.length]),
    [
      ['GPT', 2],
      ['Claude', 1],
    ],
  )
  assert.equal(groups[0].median, (rows[0].index + rows[1].index) / 2)
})

test('column order uses best result first, keeps ties and preserves index rank on reversal', () => {
  const rows = [
    base,
    {
      ...base,
      id: 'b',
      score: 7000000,
      points: [[80, 2, 2, 9000, 0, 200, 6, 20]],
      events: [{ price: -3, open: [] }],
    },
    { ...base, id: 'c', score: 7000000 },
  ]
  const ranked = profiles(rows, { a: 156, b: 155, c: 154 })
  const expected = ['a', 'a', 'b', 'b', 'b', 'b', 'a', 'b', 'a']
  for (const [i, [key]] of profileColumns.entries()) {
    const best = orderProfiles(ranked, key)
    const reversed = orderProfiles(ranked, key, true)
    assert.equal(best[0].run.id, expected[i])
    assert.equal(reversed.at(-1).rank, 1)
    for (const r of reversed)
      assert.equal(r.indexRank, ranked.find((x) => x.run === r.run).rank)
  }
  const debt = orderProfiles(ranked, 'debt')
  assert.deepEqual(
    debt.map((r) => [r.run.id, r.rank, r.indexRank]),
    [
      ['b', 1, 2],
      ['a', 2, 1],
      ['c', 2, 3],
    ],
  )
  assert.equal(ranked[0].run.id, 'a')
})

test('financial values in millions use local euro notation and stable precision', () => {
  assert.equal(compactEuros(12900, false), '€12.90B')
  assert.equal(compactEuros(-342.2, false), '−€342.2M')
  assert.equal(compactEuros(12900, true), '12,90 Md€')
  assert.equal(compactEuros(-342.2, true), '−342,2 M€')
})

test('a swarm keeps its own identity even with a top-level model and effort', () => {
  const team = {
    ...base,
    id: 'b',
    agent: 'Ekip',
    reasoning: 'high',
    swarm: { size: 4 },
  }
  const rows = profiles([base, team], { a: 156, b: 156 })
  assert.deepEqual(rows.map((row) => row.family), ['GPT', 'Swarms'])
  assert.equal(familyGroups(rows).length, 2)
  assert.equal(rows[1].name, '4-agent swarm')
  assert.equal(rows[0].index, rows[1].index)
  const [fr] = profiles([team], { b: 156 }, true)
  assert.equal(fr.name, 'Essaim de 4 agents')
  assert.equal(fr.family, 'Essaims')
})
