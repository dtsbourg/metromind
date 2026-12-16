import { Invalid } from '../../../server/core.mjs'
import {
  call,
  throttle,
  guard,
  json,
  fail,
} from '../../../server/transport.mjs'
export const runtime = 'nodejs'
export async function POST(request) {
  const invalid = guard(request)
  if (invalid) return invalid
  const limited = await throttle(request, 'agent', 200)
  if (limited) return limited
  try {
    const { tool, args = {}, ...extra } = await json(request)
    if (tool === 'start_run' && Object.keys(extra).length)
      throw new Invalid('Put all start_run options inside args.')
    const token = request.headers
      .get('authorization')
      ?.match(/^Bearer ([\w-]{43})$/)?.[1]
    if (
      token &&
      !['rules', 'start_run', 'claim_run', 'leaderboard'].includes(tool)
    )
      args.access = token
    return Response.json(await call(tool, args, request), {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (e) {
    return fail(e)
  }
}
