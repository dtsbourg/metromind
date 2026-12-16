import { dynamic, playerCases, hasExpress } from '../../../sim/cases.mjs'
import { initial, advance } from '../../../sim/network.mjs'
import { simulate } from '../../../sim/dispatch.mjs'
import { league, railEngine } from '../../../server/core.mjs'
import { guard, throttle, json } from '../../../server/transport.mjs'
import { session } from '../../../sim/world.mjs'
export const runtime = 'nodejs'

// Replay a short prefix instead of trusting client balances or sharing mutable sessions.
export async function POST(request) {
  const invalid = guard(request) || (await throttle(request, 'operate', 60))
  if (invalid) return invalid
  let plans, seed, annual, ledger, summary
  try {
    const body = await json(request)
    plans = body.plans
    seed = body.seed ?? 11
    if (!playerCases.includes(seed)) throw Error()
    summary = body.summary === true
    annual = body.horizon === 'annual'
    if (!annual && (dynamic(seed) || hasExpress(seed))) throw Error()
    if (!Array.isArray(plans) || plans.length > (annual ? 30 : 4)) throw Error()
    if (annual) {
      if (!plans.length) throw Error()
      if (dynamic(seed)) {
        // The selected year's demand depends on observed service. Use the
        // original authorized ledger, never a client-supplied demand multiplier.
        if (body.replay !== true) throw Error()
        const run = await league().browser('', {
          action: 'watch',
          entry: body.entry,
          spectator: body.spectator,
        })
        if (run.scenario !== seed || plans.length > run.history.length)
          throw Error()
        ledger = run.history[plans.length - 1].ledger
      } else {
        let state = initial(seed)
        if (body.replay === true && body.legacyExpress === true)
          delete state.gpeDemand
        for (const p of plans) {
          // Read-only visual replays can include names accepted before V0.10.
          const r = advance(state, p, { historical: body.replay === true })
          state = r.next
          ledger = r.ledger
        }
      }
    } else if (JSON.stringify(body).length > 18000) throw Error()
  } catch {
    return Response.json(
      { error: 'Invalid scenario or decisions.' },
      { status: 400 },
    )
  }
  const { world, day } = railEngine(seed)
  if (annual) {
    const result = simulate(world, day, ledger, plans.length - 1, !summary)
    return Response.json(
      { ...result, ledger },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  }
  const run = session(world, day)
  try {
    for (const plan of plans) run.step(plan)
  } catch (e) {
    if (
      /^(Expected actions|Unknown or|Duplicate action|Insufficient)/.test(
        e.message,
      )
    )
      return Response.json({ error: e.message }, { status: 422 })
    throw e
  }
  const next = run.inspect()
  if (next.done) next.snapshot = run.snapshot()
  return Response.json(next, { headers: { 'Cache-Control': 'no-store' } })
}
