import { replayMetadata } from '../../replayMetadata'
export function generateMetadata({ searchParams }) {
  return replayMetadata(searchParams, true)
}
export { default } from '../../Explorer'
