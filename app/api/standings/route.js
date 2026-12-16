import { defaultCase } from '../../../sim/cases.mjs'
import { podium } from '../../../server/podium.mjs'
import { league } from '../../../server/core.mjs'
import { fail } from '../../../server/transport.mjs'
export async function GET(req) {
  const params = new URL(req.url).searchParams
  try {
    const seed = Number(params.get('case') || defaultCase)
    const view = params.get('view')
    let result
    if (view === 'research') result = await league().research(seed)
    else if (view === 'networks')
      result = await league().networks(seed, Number(params.get('offset') || 0))
    else if (view === 'players') result = await league().competitors(seed)
    else if (view === 'podium') result = await podium(league(), seed)
    else
      result = await league().results(seed, Number(params.get('offset') || 0))
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } })
  } catch (e) {
    return fail(e)
  }
}
