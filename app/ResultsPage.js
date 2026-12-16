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
    if (!params.case)
      for (const fallback of [611, 211, 11]) {
        if (data.entries.length) break
        data = await league().results(fallback)
      }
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
          ['profiles', 'family', 'priorities', 'research'].includes(
            params.board,
          )
            ? params.board
            : params.view || ['official', 'analysis'].includes(params.board)
              ? 'analysis'
              : 'profiles'
        }
        initialView={
          ['score', 'scatter'].includes(params.view) ? params.view : 'time'
        }
      />
      <Footer fr={fr} />
    </div>
  )
}
