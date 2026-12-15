import { share, origin, url } from '../share'
import { parseTrip } from '../../lib/tripTicket.mjs'
export async function commuteMetadata(search, fr) {
  const params = await search
  const trip = parseTrip(params)
  if (!trip || (params.view && params.view !== 'trip'))
    return share('commute', fr)
  const { from, to, time, seed, entry } = trip
  const q = new URLSearchParams({ case: seed, entry, from, to, at: time })
  const image =
    origin + '/api/commute-card?' + q + '&lang=' + (fr ? 'fr' : 'en')
  const metadata = share('commute', fr)
  metadata.openGraph.url = url('commute', fr) + '?' + q
  metadata.openGraph.images = [
    { url: image, width: 1200, height: 630, alt: metadata.title },
  ]
  metadata.twitter.images = [{ url: image, alt: metadata.title }]
  metadata.robots = { index: false, follow: true }
  return metadata
}
