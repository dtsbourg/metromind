import { share } from '../../share'
export const metadata = share('leaderboard', true)
import ResultsPage from '../../ResultsPage'
export const dynamic = 'force-dynamic'
export default function Page({ searchParams }) {
  return <ResultsPage fr searchParams={searchParams} />
}
