import { replayMetadata } from '../../replayMetadata'
export function generateMetadata({ searchParams }) {
  return replayMetadata(searchParams, false)
}
export { default } from '../../Explorer'
