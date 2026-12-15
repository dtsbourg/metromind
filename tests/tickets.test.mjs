import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeLeague } from '../server/core.mjs'
import { ticketPrint } from '../lib/souvenir.mjs'
import { stationKeys, signPosition } from '../lib/signs.mjs'
import { basePlan } from '../sim/finance.mjs'

test('the first validation stays on the owner’s ticket across pairing and deletion removes it', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'metromind-ticket-'))
  const db = makeLeague(dir)
  t.after(() => {
    db.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const owner = (action, options = {}) =>
    db.browser('one', { action, ...options })
  const { game, code } = await owner('create')
  const id = game.run
  assert.equal(game.validatedAt, null)
  const claimed = await db.agent('claim_run', { code, agent: 'Codex' })
  assert.ok(!('validatedAt' in claimed))
  const stamp = (await owner('read', { id })).game.validatedAt
  assert.ok(stamp > 0)
  const { code: next } = await owner('pair', { id })
  const { access } = await db.agent('claim_run', {
    code: next,
    agent: 'Claude',
  })
  await db.agent('decide', { access, year: 2026, key: '2026', plan: basePlan })
  assert.deepEqual(
    (await db.browser('other', { action: 'carnet' })).tickets,
    [],
  )
  const book = await owner('carnet')
  const ticket = book.tickets[0]
  assert.equal(ticket.validatedAt, stamp)
  assert.equal(ticket.agent, 'Claude')
  assert.equal(ticket.fare, 2.55)
  assert.equal(ticket.year, 2026)
  assert.ok(!JSON.stringify(book).includes(access))
  const replay = await db.browser('other', {
    action: 'watch',
    spectator: game.spectator,
  })
  assert.ok(!('validatedAt' in replay))
  await owner('delete', { id, confirm: id })
  assert.equal((await owner('carnet')).tickets.length, 0)
})

test('souvenirs print the final fare and a highlight, omitting private fields', () => {
  const data = {
    validatedAt: 12345678,
    agent: 'Codex',
    pendingAlias: 'private',
    scenario: 11,
    summary: { score: 1234567.23 },
    history: [
      { ledger: { ticket: 2.55 } },
      { ledger: { ticket: 1.78 }, plan: { memo: 'private' } },
    ],
    ticketStory: { kind: 'service', year: 2042, line: 'M4', change: 175 },
  }
  const t = ticketPrint(data, true)
  assert.equal(t.name, 'MetroMind')
  assert.match(t.event, /Ligne 4.*175/)
  assert.match(t.fare, /1,78/)
  assert.equal(t.year, 2042)
  assert.doesNotMatch(JSON.stringify(t), /private|12345678/)
  assert.equal(ticketPrint({ ...data, alias: 'Ada' }, false).name, 'Ada')
})

test('only new, open stations receive plaques and signs avoid occupied space', () => {
  const network = {
    open: [],
    designs: {
      C1: {
        points: [
          { x: 3, y: 4, id: 0 },
          { x: 5, y: 6 },
        ],
      },
    },
  }
  assert.equal(stationKeys(network).size, 0)
  network.open.push('C1')
  assert.deepEqual([...stationKeys(network)], ['5,6'])
  const taken = []
  const place = (x, y) => signPosition(x, y, 100, taken, 620, 380)
  assert.equal(place(5, 10), undefined)
  assert.equal(place(210, 200).y, 172)
  assert.equal(place(211, 200).y, 229)
  assert.equal(place(212, 200), undefined)
})
