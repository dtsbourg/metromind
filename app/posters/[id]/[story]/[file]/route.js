import { league } from '../../../../../server/core.mjs'
import { validEntry, validStory } from '../../../../../server/gallery.mjs'
import { poster } from '../../../../../server/poster.mjs'

// A card is a public representation of one run. Check visibility on every
// request, even for buffered images, and never use an owner or watch token.
const images = new Map()
const missing = () =>
  new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } })
export async function GET(request, { params }) {
  const { id, story, file } = await params
  if (
    !validEntry(id) ||
    !validStory(story) ||
    !/^((en)|(fr))\.(jpg|png)$/.test(file)
  )
    return missing()
  const { entries } = await league().gallery(id)
  const run = entries[0],
    s = run?.stories.find((s) => s.key === story)
  if (!s) return missing()
  const thumb = file.endsWith('.jpg')
  const key = [id, run.revision, story, file].join('/')
  if (!images.has(key)) {
    if (images.size >= 32) images.delete(images.keys().next().value)
    images.set(
      key,
      poster(s, file.startsWith('fr'), run.agent || run.model, thumb).catch(
        (error) => {
          images.delete(key)
          throw error
        },
      ),
    )
  }
  return new Response(await images.get(key), {
    headers: {
      'Content-Type': thumb ? 'image/jpeg' : 'image/png',
      'Cache-Control': 'no-store',
      'Content-Disposition':
        'inline; filename="MetroMind-' +
        story +
        '-' +
        s.year +
        '-' +
        id.slice(0, 6) +
        '.' +
        (thumb ? 'jpg' : 'png') +
        '"',
    },
  })
}
