import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeLeague } from '../server/core.mjs'
import { basePlan } from '../sim/finance.mjs'

test('steering needs an owner pause, explicit acknowledgment and separate revocable study consent', async (t) => {
  const path = mkdtempSync(join(tmpdir(), 'rail-steering-'))
  const l = makeLeague(path)
  t.after(() => {
    l.close()
    rmSync(path, { recursive: true, force: true })
  })
  const {
    code,
    game: { run: id, spectator },
  } = await l.browser('owner', { action: 'create', scenario: 11 })
  const { access } = await l.agent('claim_run', { code })
  const owner = (action, params = {}) =>
    l.browser('owner', { action, id, ...params })
  const read = () => l.agent('state', { access })
  const steer = () => owner('steer', { priority: 'repair' })
  const plan = (year, steering_id) =>
    l.agent('decide', {
      access,
      year,
      steering_id,
      key: String(year),
      plan: basePlan,
    })
  assert.equal((await owner('read')).research, null)
  await assert.rejects(steer, /Pause/)
  await owner('pause')
  await assert.rejects(
    () => l.browser('other', { action: 'steer', id, priority: 'repair' }),
    /unavailable/,
  )
  await assert.rejects(
    () => owner('steer', { priority: 'anything' }),
    /priority/,
  )
  await steer()
  const first = (await read()).current.steering.id
  await owner('play')
  await assert.rejects(() => plan(2026), /direction/)
  await plan(2026, first)
  assert.equal((await owner('read')).research, null)
  assert.equal((await read()).current.steering, undefined)
  await owner('research', { consent: true })
  await owner('pause')
  await steer()
  const second = (await read()).current.steering.id
  await owner('play')
  await assert.rejects(() => plan(2027, first), /direction/)
  const result = await plan(2027, second)
  assert.ok((await plan(2027, second)).alreadyApplied)
  const { research } = await owner('read')
  assert.equal(research.events.length, 1)
  assert.equal(research.events[0].after.completed, result.last.day.completed)
  assert.equal(research.events[0].priority, 'repair')
  assert.equal(result.research, undefined)
  const view = await l.browser('other', { action: 'watch', spectator })
  assert.equal(view.research, undefined)
  assert.ok(!JSON.stringify(view).includes(second))
  assert.equal((await owner('research', { consent: false })).research, null)
  await owner('pause')
  await steer()
  await owner('cancelSteer')
  assert.equal((await read()).current.steering, undefined)
  await assert.rejects(() => owner('delete'), /Confirm/)
  await assert.rejects(
    () => l.browser('other', { action: 'delete', id, confirm: id }),
    /unavailable/,
  )
  assert.equal((await owner('delete', { confirm: id })).game, null)
  await assert.rejects(read, /revoked/)
  await assert.rejects(
    () => l.browser('other', { action: 'watch', spectator }),
    /no longer/,
  )
})

test('strategy journal is optional, owner-only, idempotent and separate from the study', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'rail-notes-'))
  const db = makeLeague(dir)
  t.after(() => {
    db.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const { game, code } = await db.browser('owner', { action: 'create' })
  const id = game.run
  const { access } = await db.agent('claim_run', { code })
  const owner = (action, record) => db.browser('owner', { id, action, record })
  const decide = (year) =>
    db.agent('decide', {
      access,
      year,
      plan: basePlan,
      key: String(year),
      trace: {
        source: 'brief',
        topic: 'fares',
        summary: 'Test objective ' + year,
      },
    })
  await decide(2026)
  const first = await owner('read')
  assert.equal(first.journal, null)
  assert.ok(!JSON.stringify(first).includes('Test objective'))
  await assert.rejects(() =>
    db.browser('other', { action: 'journal', record: true, id }),
  )
  await owner('journal', true)
  assert.ok((await db.agent('state', { access })).trace_enabled)
  await decide(2027)
  await decide(2027)
  const view = await owner('read')
  assert.equal(view.research, null)
  assert.equal(view.journal.entries.length, 1)
  assert.equal(view.journal.entries[0].year, 2027)
  assert.ok(
    !JSON.stringify(await db.agent('history', { access })).includes(
      'Test objective',
    ),
  )
  await assert.rejects(() =>
    db.browser('owner', { action: 'shareNotes', id, years: [2027] }),
  )
  await owner('journal', false)
  assert.equal((await owner('read')).journal, null)
  await decide(2028)
  assert.ok(!JSON.stringify(await owner('read')).includes('Test objective'))
})
