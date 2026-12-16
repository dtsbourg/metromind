import { league } from '../../../server/core.mjs'
import { fail } from '../../../server/transport.mjs'
export async function GET(req) {
  const params = new URL(req.url).searchParams
  try {
    const seed = Number(params.get('case') || 11)
    const view = params.get('view')
    let result
    if (view === 'research') result = await league().research(seed)
    else if (view === 'networks')
      result = await league().networks(seed, Number(params.get('offset') || 0))
    else if (view === 'players') result = await league().competitors(seed)
    else if (view === 'podium') {
      const { entries } = await league().results(seed, 0, 3)
      result = entries.map(
        ({ id, position, alias, agent, model, score, points }) => ({
          id,
          position,
          alias,
          agent,
          model,
          score,
          trips: points.map((p) => p[0]),
        }),
      )
    } else
      result = await league().results(seed, Number(params.get('offset') || 0))
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } })
  } catch (e) {
    return fail(e)
  }
}
