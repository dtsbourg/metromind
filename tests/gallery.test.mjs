import test from 'node:test'
import assert from 'node:assert/strict'
import { highlights, validEntry, validStory } from '../server/gallery.mjs'
import { storyText, arrange, intent, highlightUrl } from '../lib/gallery.mjs'
import { poster } from '../server/poster.mjs'
import stations from '../sim/stations.json' with { type: 'json' }

const line = {
  name: 'Méridienne',
  color: '#603bc7',
  cost: 1000,
  forecast: 'not public',
  points: [233, 15, 103, 102, 189, 288, 133].map((id) => {
    const [name, x, y] = stations[id]
    return { id, name, x, y, access: [id], private: 'not public' }
  }),
}
const history = Array.from({ length: 30 }, (_, i) => ({
  year: 2026 + i,
  plan: { memo: 'not public' },
  ledger: {
    ticket: i === 17 ? 1.78 : 2.55,
    delivered: i >= 8 ? ['C3'] : [],
    network: { designs: { C3: line } },
    bills: i >= 5 && i < 8 ? { C3: 395 } : {},
  },
  day: {
    lineTrips: { C3: i === 8 ? 5701 : 8000 },
    changes: i === 1 ? { M13: -213, MC3: 762 } : { M4: 100 },
    denied: i * 5,
    completed: 8777123,
  },
}))

test('gallery projects public station geometry and opening counts, using actual bills', () => {
  assert.deepEqual(highlights(history.slice(1)), [])
  const all = highlights(history)
  assert.equal(all.length, 4)
  assert(!JSON.stringify(all).includes('not public'))
  const s = all[0]
  assert.equal(s.year, 2034)
  assert.equal(s.parallel, 'M5')
  assert.equal(s.cost, 1185)
  assert.equal(s.boardings, 5701)
  assert.equal(s.detour, 1.6)
  assert.equal(all.find((s) => s.kind === 'fare').year, 2043)
  assert.equal(all.find((s) => s.kind === 'service').change, -213)
  assert.equal(all.find((s) => s.kind === 'crowding').year, 2055)
  assert.match(storyText(s).text, /Line 5/)
  assert.match(storyText(s, true).draft, /via Invalides/)
  const rows = all.map((s) => ({ s, id: 'a' }))
  const other = { s: all.at(-1), id: 'b' }
  assert.equal(arrange([...rows, other], 'all', 'picks')[1].id, 'b')
  for (const sort of ['cost', 'quiet', 'detour'])
    assert.equal(arrange(rows, 'line', sort).length, 1)
  assert.equal(arrange(rows, 'overlap', 'picks').length, 1)
})
test('localized share links contain only a validated public run ID and a story key', () => {
  const id = 'a'.repeat(24)
  for (const v of [undefined, {}, [id], '#watch=secret', '../', 'a'.repeat(43)])
    assert(!validEntry(v))
  assert(validStory('C4'))
  for (const v of ['../', 'C0', 'c2', '__proto__', ['C1']])
    assert(!validStory(v))
  for (const s of highlights(history))
    for (const fr of [true, false]) {
      assert(validStory(s.key))
      const url = highlightUrl(id, s.key, fr)
      const { draft } = storyText(s, fr)
      const x = new URL(intent(url, draft))
      assert.equal(x.searchParams.get('url'), url)
      assert.equal(x.searchParams.get('text'), draft)
      assert.equal(new URL(url).pathname, fr ? '/fr/gallery' : '/gallery')
      assert.deepEqual(
        [...new URL(url).searchParams.keys()],
        ['entry', 'story'],
      )
    }
})
test('poster and gallery thumbnail have the advertised formats and dimensions', async () => {
  const s = highlights(history)[0]
  const image = await poster(s, true, 'Codex')
  assert.equal(image.readUInt32BE(16), 1200)
  assert.equal(image.readUInt32BE(20), 630)
  assert.equal(image.toString('ascii', 1, 4), 'PNG')
  assert(image.length > 50000 && image.length < 5000000)
  assert.equal((await poster(s, false, 'Codex', true)).readUInt16BE(), 0xffd8)
})
