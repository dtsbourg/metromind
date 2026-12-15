import test from 'node:test'
import assert from 'node:assert/strict'
import { record, activityView, totals } from '../server/activity.mjs'
import { duration } from '../lib/duration.mjs'

test('time excludes explicit pauses, disconnected periods and expired credentials', () => {
  const d = { history: [] },
    g = { until: 10000 }
  record(d, g, 'claim', 1000)
  record(d, g, 'preview', 2000)
  record(d, g, 'preview', 2010)
  record(d, { ...g, paused: 'owner' }, 'pause', 2500)
  assert.equal(activityView(d.activity, 2999).totalMs, 1500)
  record(d, g, 'play', 3000)
  record(d, { until: null }, 'disconnect', 3500)
  record(d, g, 'claim', 5000)
  d.history.push({})
  record(d, g, 'decide', 8000)
  assert.equal(activityView(d.activity, 12000).totalMs, 7000)
  assert.equal(d.activity.first, 5000)
  assert.equal(d.activity.previews, 2)
  assert.equal(d.activity.events[1].n, 2)
  g.until = 50000
  record(d, g, 'claim', 13000)
  record(d, g, 'quote_line', 13500)
  for (let i = 1; i < 30; i++) {
    d.history.push({})
    record(d, g, 'decide', 13000 + i * 1000)
  }
  const view = activityView(d.activity, 100000)
  assert.deepEqual(view.years[0], {
    year: 2026,
    ms: 5000,
    previews: 2,
    quotes: 0,
  })
  assert.deepEqual(view.years[1], {
    year: 2027,
    ms: 3000,
    previews: 0,
    quotes: 1,
  })
  assert.deepEqual(totals(d.activity), {
    firstMs: 5000,
    executionMs: 31000,
    totalMs: 36000,
    previews: 2,
    quotes: 1,
  })
  assert.equal(
    view.years.reduce((sum, y) => sum + y.ms, 0),
    view.totalMs,
  )
  assert.ok(!('events' in d.activity))
  assert.equal(record(d, g, 'state', 44000), false)
  assert.deepEqual(activityView(d.activity, 500000), view)
})
test('older runs never acquire invented times and repeated reads are bounded', () => {
  const d = { history: [{}] },
    g = { until: 30000 }
  assert.equal(activityView(d.activity), null)
  assert.equal(record(d, { ...g, score: 12 }, 'state', 1), false)
  record(d, g, 'state', 100)
  assert.equal(record(d, g, 'state', 200), false)
  for (let i = 1; i < 20; i++)
    record(d, g, i % 2 ? 'preview' : 'quote_line', 200 + i)
  const v = activityView(d.activity, 500)
  assert.equal(v.events.length, 8)
  assert.ok(v.partial)
  assert.equal(v.firstMs, null)
  assert.equal(totals({ ...d.activity, finished: true }), null)
  assert.equal(duration(null), '—')
  assert.equal(duration(60123), '1 min 00 s')
  assert.equal(duration(0), '0 s')
})
