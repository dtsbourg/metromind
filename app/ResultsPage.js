import { boardSeed, globalBoard } from '../lib/caseNames.mjs'
import { defaultCase } from '../sim/cases.mjs'
import { league } from '../server/core.mjs'
import SiteNav from './SiteNav'
import Results from './Results'
import Footer from './Footer'
import './results.css'

export default async function ResultsPage({ searchParams, fr = false }) {
  const params = await searchParams
  const selected = boardSeed(params.case)
  const seed =
    params.board === 'research' && selected === globalBoard
      ? defaultCase
      : selected
  const original = seed === globalBoard && params.scores === 'original'
  let data
  try {
    data = await league().results(seed, 0, 60, 'version', original)
  } catch {
    data = { seed, entries: [], baselines: [], error: true }
  }
  return (
    <div className="site">
      <SiteNav />
      <Results
        initial={data}
        original={original}
        initialLive={seed === 411 && params.live === '1'}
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
