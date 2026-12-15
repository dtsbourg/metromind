import GalleryPage, { metadataFor } from '../../GalleryPage'
export const dynamic = 'force-dynamic'
export function generateMetadata({ searchParams }) {
  return metadataFor(searchParams, false)
}
export default function Page({ searchParams }) {
  return <GalleryPage searchParams={searchParams} fr={false} />
}
