import { defaultCase, indexed } from '../../../sim/cases.mjs'
import { globalBoard } from '../../../lib/caseNames.mjs'
import { podium } from '../../../server/podium.mjs'
import { league } from '../../../server/core.mjs'
import { fail } from '../../../server/transport.mjs'
export async function GET(req) {
  const params = new URL(req.url).searchParams
  try {
    const view = params.get('view')
    const selected = params.get('case')
    const seed =
      selected === globalBoard ||
      (!selected && (!view || view === 'board' || view === 'podium'))
        ? globalBoard
        : Number(selected || defaultCase)
    const scope = params.get('scope')
    const original = seed === globalBoard && params.get('scores') === 'original'
    let result
    if (view === 'research') result = await league().research(seed)
    else if (view === 'networks')
      result = await league().networks(seed, Number(params.get('offset') || 0))
    else if (
      view === 'board' ||
      (view === 'players' && (seed === globalBoard || scope === 'version'))
    ) {
      const page = Number(params.get('page') || 1)
      const search = (params.get('search') || '')
        .trim()
        .toLowerCase()
        .replace(/^#/, '')
      if (
        !Number.isSafeInteger(page) ||
        page < 1 ||
        page > 100000 ||
        search.length > 40
      )
        return Response.json(
          { error: 'Invalid page or search.' },
          { status: 400 },
        )
      const { entries } = await league().results(
        seed,
        0,
        Number.MAX_SAFE_INTEGER,
        'version',
        original,
      )
      if (view === 'players') {
        result = entries.map(
          ({
            id,
            alias,
            seed,
            position,
            index,
            replayedFrom,
            mapId,
            omittedStarts,
            originalOnly,
          }) => ({
            mapId,
            omittedStarts,
            originalOnly,
            id,
            alias,
            seed,
            position,
            index,
            replayedFrom,
          }),
        )
      } else {
        const size = 10
        const matches = entries.filter(
          (r) =>
            !search ||
            [r.id, r.alias, r.agent, r.model].some((v) =>
              v?.toLowerCase().includes(search),
            ),
        )
        result = {
          scenario: seed,
          units:
            seed === globalBoard || indexed(seed)
              ? 'MetroMind Index'
              : 'Adjusted trips per day',
          page,
          total: matches.length,
          size,
          entries: matches
            .slice((page - 1) * size, page * size)
            .map(
              ({
                id,
                alias,
                seed,
                agent,
                model,
                reasoning,
                swarm,
                mapId,
                omittedStarts,
                originalOnly,
                position,
                index,
                score,
                playMode,
                replayedFrom,
              }) => ({
                id,
                alias,
                seed,
                agent,
                model,
                reasoning,
                swarm,
                mapId,
                omittedStarts,
                originalOnly,
                position,
                score: index ?? score,
                playMode,
                replayedFrom,
              }),
            ),
        }
      }
    } else if (view === 'players') result = await league().competitors(seed)
    else if (view === 'podium') result = await podium(league(), seed)
    else
      result = await league().results(
        seed,
        Number(params.get('offset') || 0),
        60,
        scope,
        original,
      )
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } })
  } catch (e) {
    return fail(e)
  }
}
