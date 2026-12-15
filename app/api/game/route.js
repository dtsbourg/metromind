import { NextResponse } from 'next/server'
import { throttle, guard, json, fail } from '../../../server/transport.mjs'
import { cookie, league } from '../../../server/core.mjs'
export const runtime = 'nodejs'
export async function POST(request) {
  const invalid = guard(request)
  if (invalid) return invalid
  try {
    const owner = cookie(request)
    const body = await json(request)
    const blocked = await throttle(
      request,
      body.action === 'create' ? 'create' : 'game',
      body.action === 'create' ? 10 : 180,
    )
    if (blocked) return blocked
    const data = await league().browser(owner, body)
    const result = NextResponse.json(data, {
      headers: { 'Cache-Control': 'no-store' },
    })
    if (data.game && !['board', 'watch'].includes(body.action))
      result.cookies.set('rail_owner', owner, {
        path: '/',
        httpOnly: true,
        sameSite: 'strict',
        secure:
          !!process.env.VERCEL ||
          process.env.RAIL_ORIGIN?.startsWith('https:') ||
          false,
        maxAge: 2592000,
      })
    return result
  } catch (e) {
    return fail(e)
  }
}
