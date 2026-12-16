import test from 'node:test'
import assert from 'node:assert/strict'
import study from '../public/x2-study.json' with { type: 'json' }

test('X2 chart reproduces both 30-year summaries and opens in 2031', () => {
  const days = study.comparison
  assert.equal(days.length, 30)
  for (const [i, day] of days.entries()) {
    assert.equal(day.year, 2026 + i)
    assert.equal(day.difference, day.withLine - day.withoutLine)
    assert.equal(day.boardings > 0, day.year >= 2031)
    assert.equal(day.deniedWithout > day.deniedWith, day.year >= 2031)
    assert.equal(day.waitWithout > day.waitWith, day.year >= 2031)
  }
  for (const side of ['With', 'Without']) {
    const summary = study[side.toLowerCase() + 'Line']
    const mean = key => days.reduce((s, d) => s + d[key + side], 0) / days.length
    assert.ok(Math.abs(mean('denied') - summary.meanDenied) < 0.001)
    assert.ok(Math.abs(mean('wait') - summary.meanQueueHours) < 0.001)
  }
})
