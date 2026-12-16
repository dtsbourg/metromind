import { compatibleAnnual } from './replayVersions.mjs'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import { createInterface } from 'node:readline'
import { createRunner, controls, suiteSummary } from './annual.mjs'
import { seeds } from './finance.mjs'
import { api } from './client.mjs'
import { hash } from './world.mjs'
const [command = 'rank', ...args] = process.argv.slice(2)
const file = 'public/strategies.json'
const print = (x) => console.log(JSON.stringify(x))
const runner = createRunner()
async function verify(data) {
  if (!compatibleAnnual(runner.version, data.version))
    throw Error('Wrong simulator build')
  suiteSummary(data.runs)
  for (const run of data.runs) {
    let i = 0
    const result = await runner.episode(run.seed, async () => {
      const { year, request, error, ...reply } = run.attempts[i++]
      return reply
    })
    if (!isDeepStrictEqual(result, run))
      throw Error('Replay mismatch for case ' + run.seed)
  }
  if (!isDeepStrictEqual(suiteSummary(data.runs), data.summary))
    throw Error('Summary mismatch')
  return { policy: data.name, ...data.summary }
}
async function run(name, act) {
  const runs = []
  for (const seed of seeds) {
    const r = await runner.episode(seed, act)
    console.error(name, seed, r.summary.score)
    runs.push(r)
  }
  return { name, version: runner.version, runs, summary: suiteSummary(runs) }
}
if (command === 'publish') {
  const policies = []
  for (const [name, fn] of Object.entries(controls)) {
    const result = await run(name, (req) => ({
      content: JSON.stringify(fn(req.observation)),
    }))
    policies.push(result)
  }
  writeFileSync(file, JSON.stringify(policies))
  console.table(policies.map((p) => ({ policy: p.name, ...p.summary })))
} else if (command === 'rank' || command === 'replay') {
  const rows = []
  if (command === 'rank') {
    for (const p of JSON.parse(readFileSync(file))) {
      if (!compatibleAnnual(runner.version, p.version))
        throw Error('Refresh scripted runs')
      rows.push({ policy: p.name, ...suiteSummary(p.runs) })
    }
  } else if (!args.length)
    throw Error('Specify a run or public/strategies.json')
  for (const arg of args) {
    const data = JSON.parse(readFileSync(arg))
    for (const entry of Array.isArray(data) ? data : [data])
      rows.push(await verify(entry))
  }
  console.table(rows.sort((a, b) => b.score - a.score))
} else if (command === 'model' && args[0]) {
  const log = await run(args[0], (req) => api(args[0], req))
  mkdirSync('runs', { recursive: true })
  const output =
    'runs/strategy-' + Date.now() + '-' + hash(log.name).slice(0, 8) + '.json'
  writeFileSync(output, JSON.stringify(log, null, 2), { flag: 'wx' })
  print({ output, ...log.summary })
} else if (command === 'play') {
  const lines = createInterface({ input: process.stdin, crlfDelay: Infinity })[
    Symbol.asyncIterator
  ]()
  const result = await runner.episode(Number(args[0] || 11), async (req) => {
    print({ type: 'decision', ...req })
    const row = await lines.next()
    if (row.done) throw Error('Incomplete campaign')
    return { content: row.value }
  })
  print({ type: 'result', result })
  process.stdin.destroy()
} else
  throw Error(
    'Use publish, rank [logs], replay <log>, play [seed] or model <name>.',
  )
