import { defaultCase, playerCases } from '../sim/cases.mjs'
import { league } from '../server/core.mjs'
import SiteNav from './SiteNav'
import Results from './Results'
import Footer from './Footer'
import './results.css'

export default async function ResultsPage({ searchParams, fr = false }) {
  const params = await searchParams
  const seed = playerCases.includes(Number(params.case))
    ? Number(params.case)
    : defaultCase
  let data
  try {
    data = await league().results(seed)
    // Show the populated Classic board until the first Dynamic publication.
    if (!params.case && !data.entries.length) data = await league().results(11)
  } catch {
    data = { seed, entries: [], baselines: [], error: true }
  }
  return (
    <div className="site">
      <SiteNav />
      <Results
        initial={data}
        initialWeights={params.weights}
        panel={
          ['priorities', 'research'].includes(params.board)
            ? params.board
            : 'official'
        }
        initialView={
          ['score', 'scatter'].includes(params.view) ? params.view : 'time'
        }
      />
      <Footer fr={fr} />
    </div>
  )
}
