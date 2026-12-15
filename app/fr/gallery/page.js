import GalleryPage, { metadataFor } from '../../GalleryPage'
export const dynamic = 'force-dynamic'
export function generateMetadata({ searchParams }) {
  return metadataFor(searchParams, true)
}
export default function Page({ searchParams }) {
  return <GalleryPage searchParams={searchParams} fr={true} />
}
