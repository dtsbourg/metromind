import { createCanvas, GlobalFonts } from '@napi-rs/canvas'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { league } from '../../../server/core.mjs'
import { throttle } from '../../../server/transport.mjs'
import { drawTicket, parseTrip } from '../../../lib/tripTicket.mjs'
import { schedule } from '../../../lib/commute.mjs'

let rail
const missing = () =>
  new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } })
export async function GET(request) {
  const params = Object.fromEntries(new URL(request.url).searchParams)
  const trip = parseTrip(params)
  if (!trip) return missing()
  const blocked = await throttle(request, 'commute-card', 45)
  if (blocked) return blocked
  const { entry, seed, time, from, to } = trip
  const { entries } = await league().networks(seed, 0, entry)
  const run = entries[0]
  if (!run) return missing()
  if (!GlobalFonts.has('Metro800'))
    GlobalFonts.registerFromPath(
      'node_modules/@fontsource/source-sans-3/files/source-sans-3-latin-800-normal.woff2',
      'Metro800',
    )
  rail ??= JSON.parse(gunzipSync(readFileSync('public/rail.bin')))
  const start = Number(time.slice(0, 2)) * 3600 + Number(time.slice(3)) * 60
  const base = schedule(rail, null, start).journey(from, to)
  const chosen = schedule(rail, run.network, start).journey(from, to)
  if (base.seconds == null || chosen.seconds == null) return missing()
  const canvas = createCanvas(1200, 630)
  drawTicket(
    canvas.getContext('2d'),
    {
      ...trip,
      run,
      base,
      chosen,
      fr: params.lang === 'fr',
      diff: chosen.seconds - base.seconds,
    },
    'SIZEpx Metro800',
  )
  return new Response(await canvas.encode('png'), {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' },
  })
}
