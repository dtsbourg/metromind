import { commuteMetadata } from '../../commute/metadata'
export function generateMetadata({ searchParams }) {
  return commuteMetadata(searchParams, true)
}
export { default } from '../../commute/Commute'
