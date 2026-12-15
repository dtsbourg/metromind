import { commuteMetadata } from '../../commute/metadata'
export function generateMetadata({ searchParams }) {
  return commuteMetadata(searchParams, false)
}
export { default } from '../../commute/Commute'
