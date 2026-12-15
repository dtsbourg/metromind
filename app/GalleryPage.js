import { cache } from 'react'
import { notFound } from 'next/navigation'
import { league } from '../server/core.mjs'
import { validEntry, validStory } from '../server/gallery.mjs'
import { storyText, picture } from '../lib/gallery.mjs'
import SiteNav from './SiteNav'
import Footer from './Footer'
import Gallery from './Gallery'
import { share, origin } from './share'
import './gallery.css'

const select = cache(async (id, story, page) => {
  if (
    (id !== undefined && !validEntry(id)) ||
    (story !== undefined && (!id || !validStory(story)))
  )
    return null
  const data = await league().gallery(id ?? null, page * 48)
  const run = data.entries[0]
  const focus = story
    ? run?.stories.find((s) => s.key === story)
    : run?.stories[0]
  if (id && !focus) return null
  return { data, focus }
})
export async function metadataFor(params, fr) {
  const { entry, story } = await params
  if (entry === undefined) return share('gallery', fr)
  const found = await select(entry, story, 0)
  if (!found) return { ...share('gallery', fr), robots: { index: false } }
  const s = found.focus,
    c = storyText(s, fr)
  return share('gallery', fr, {
    id: entry,
    story: s.key,
    title: c.title + ' · ' + s.year,
    description: c.draft.replaceAll('\n', ' '),
    image: origin + picture(entry, s.key, fr),
    alt:
      c.title +
      ' · ' +
      c.stats.map(([n, label]) => label + ' ' + n).join(' · '),
  })
}
export default async function GalleryPage({ searchParams, fr = false }) {
  const { entry, story, page } = await searchParams
  const index =
    !entry && typeof page === 'string' && /^[0-9]{1,4}$/.test(page)
      ? Number(page)
      : 0
  const result = await select(entry, story, index)
  if (!result) notFound()
  return (
    <div className="site">
      <SiteNav gallery />
      <Gallery
        entries={result.data.entries}
        focus={entry ? result.focus.key : null}
        page={index}
        more={!!result.data.next}
      />
      <Footer fr={fr} />
    </div>
  )
}
