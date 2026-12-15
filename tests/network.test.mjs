import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import {
  prepare,
  applyReplay,
  selectNetwork,
  colors,
  mode,
  position,
  clock,
  normalize,
} from '../lib/engine.mjs'
const data = JSON.parse(gunzipSync(readFileSync('public/rail.bin')))
const n = prepare(data)
applyReplay(n, JSON.parse(gunzipSync(readFileSync('public/hold.bin'))))
const all = selectNetwork(n, new Set(Object.keys(colors)))
test('all regional rail services survive import', () => {
  assert.equal(n.places.length, 770)
  assert.equal(n.trains.length, 16853)
  assert.equal(data.patterns.length, 605)
  assert.deepEqual(
    [0, 1, 2, 3].map(
      (i) => all.trains.filter((t) => mode(t.line) === i).length,
    ),
    [11818, 2617, 1971, 447],
  )
  assert.equal(new Set(n.trains.map((t) => t.line)).size, 31)
  assert.equal(clock(n.end, true), '01:16:40')
  assert.equal(normalize('Châtelet – Les Halles'), 'chateletleshalles')
})
test('every train advances along its route and all passengers exit', () => {
  let board = 0,
    exit = 0
  for (const t of n.trains) {
    assert.ok(t.start < t.end)
    assert.equal(t.st.length * 4, t.t.length)
    assert.equal(t.st.length, t.ds.length)
    for (let i = 0; i < t.st.length; i++) {
      assert.ok(n.places[t.st[i]].lines.includes(t.line))
      assert.ok(t.loads[i] >= 0 && t.loads[i] <= t.capacity)
      if (i > 0) {
        assert.ok(t.ds[i] > t.ds[i - 1])
        assert.ok(t.t[i * 4] > t.t[i * 4 - 3])
      }
      if (i < t.st.length - 1) assert.ok(t.t[i * 4 + 1] >= t.t[i * 4])
      board += t.t[i * 4 + 2]
      exit += t.t[i * 4 + 3]
    }
    assert.equal(t.loads.at(-1), 0)
    assert.ok(Math.abs(position(t, t.end).dist - t.ds.at(-1)) < 0.001)
    assert.ok(Math.abs(position(t, t.start).dist - t.ds[0]) < 0.001)
  }
  assert.equal(board, exit)
  const totals = JSON.parse(readFileSync('public/benchmark.json')).policies.hold
    .totals
  assert.equal(exit, totals.alightings)
  assert.equal(n.total, totals.completed)
  assert.ok(exit > n.total)
})
test('active sets, passenger totals and arbitrary playback seeks agree', () => {
  for (const sub of [
    all,
    selectNetwork(n, new Set(['B'])),
    selectNetwork(n, new Set(['TER'])),
  ]) {
    for (const time of [
      30540,
      0,
      15500,
      86399,
      41601,
      88777,
      72119,
      n.end,
      29,
      7850,
    ]) {
      const active = sub.active(time)
      assert.equal(
        active.length,
        sub.trains.filter((t) => t.start <= time && t.end > time).length,
      )
      assert.equal(active.length, sub.count(time))
      assert.equal(
        active.reduce((sum, t) => sum + position(t, time).load, 0),
        sub.riders(time),
      )
    }
  }
})
test('30 trains in the southbound tunnel match the pilot benchmark', () => {
  const station = n.places.find((p) => p.name === 'Gare du Nord')
  const tunnel = station.departures.filter((d) => {
    const t = n.trains[d.id]
    return (
      d.time >= 28800 &&
      d.time < 32400 &&
      n.places[t.st[t.st.indexOf(station.id) + 1]]?.name ===
        'Châtelet - Les Halles'
    )
  })
  assert.deepEqual(
    ['B', 'D'].map((k) => tunnel.filter((d) => d.line === k).length),
    [20, 10],
  )
  assert.equal(tunnel.length, 30)
})
