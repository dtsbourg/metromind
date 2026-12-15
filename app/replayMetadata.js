import { league } from '../server/core.mjs'
import { share } from './share'
export async function replayMetadata(params, fr) {
  const { entry } = await params
  // Never interpolate a spectator token, query string or private player name.
  if (typeof entry === 'string' && /^[a-f0-9]{24}$/.test(entry)) {
    try {
      const result = await league().publishedScore(entry)
      if (result) {
        const points = Math.round(result.score).toLocaleString(
          fr ? 'fr-FR' : 'en-US',
        )
        return share('map', fr, {
          id: entry,
          title:
            (fr ? 'Partie ' : 'Replay ') +
            '#' +
            entry.slice(0, 6).toUpperCase() +
            ' · ' +
            points +
            ' points',
        })
      }
    } catch {
      /* A missing result must not prevent loading the map. */
    }
  }
  return share('map', fr)
}
