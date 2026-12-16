import { replayReport } from './replayVersions.mjs'
import { api } from './client.mjs'
import { createInterface } from 'node:readline'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { isDeepStrictEqual } from 'node:util'
import {
  compile,
  inputs,
  scenario,
  seeds,
  session,
  contract,
  hash,
} from './world.mjs'
import { policies } from './policies.mjs'

const [cmd = 'compare', param, extra] = process.argv.slice(2)
const engine = compile(inputs())
const rules =
  'You operate regional rail. Make one decision for this window. Use only listed action IDs, respect all limits and keep the remaining budget nonnegative. Return a JSON object only. Give a brief operational justification and a measurable forecast. Retain cash for later windows when useful. No other tools are available.'
const promptID = hash(JSON.stringify([rules, contract]))
const roundScore = (n) => Math.round(n * 100) / 100
const print = (x) => console.log(JSON.stringify(x))
function summary(runs) {
  if (runs.length !== seeds.length || runs.some((r, i) => r.seed !== seeds[i]))
    throw Error('Incomplete suite')
  return {
    meanScore: roundScore(runs.reduce((a, b) => a + b.score, 0) / runs.length),
    scores: runs.map((r) => roundScore(r.score)),
    seeds,
  }
}
async function episode(seed, act) {
  const sc = scenario(seed),
    s = session(engine, sc),
    attempts = []
  for (let r = 0; r < 4; r++) {
    const obs = s.inspect()
    for (let retry = 0; retry <= 1; retry++) {
      const req = {
        rules,
        contract,
        observation: obs,
        correction: retry ? attempts.at(-1).error : null,
      }
      const reply = await act(req)
      const item = {
        round: r + 1,
        attempt: retry + 1,
        observationHash: hash(JSON.stringify(req)),
        ...reply,
      }
      attempts.push(item)
      try {
        if (typeof reply.content !== 'string' || reply.content.length > 8192)
          throw Error('Invalid response length')
        s.step(JSON.parse(reply.content))
        break
      } catch (e) {
        if (
          !/^(Expected actions|Unknown or|Duplicate action|Insufficient|Invalid response)/.test(
            e.message,
          ) &&
          !(e instanceof SyntaxError)
        )
          throw e
        item.error =
          e instanceof SyntaxError ? 'Expected one JSON object' : e.message
        if (retry)
          throw Error('Two rejected responses in a window. Run is unscorable.')
      }
    }
  }
  return { report: { ...s.report(), attempts }, sim: s }
}
const scripted = (fn) => (req) => ({
  content: JSON.stringify(fn(req.observation)),
})
async function verify(run) {
  let index = 0
  const { report } = await episode(run.seed, async () => {
    const attempt = run.attempts[index++]
    if (!attempt) throw Error('Missing decision')
    const { round, attempt: number, observationHash, error, ...reply } = attempt
    return reply
  })
  if (!isDeepStrictEqual(replayReport(report, run), run))
    throw Error('Replayed prompts, decisions or ledger differ')
}
async function interactive() {
  const seed = Number(param || 11)
  const lines = createInterface({ input: process.stdin, crlfDelay: Infinity })[
    Symbol.asyncIterator
  ]()
  const { report } = await episode(seed, async (req) => {
    print({ type: 'decision', ...req })
    const { done, value } = await lines.next()
    if (done) throw Error('Episode incomplete')
    return { content: value }
  })
  print({ type: 'result', report })
  process.stdin.destroy()
}
async function verifiedFile(param) {
  const file = JSON.parse(readFileSync(param))
  if (file.promptID !== promptID) throw Error('Wrong task protocol')
  for (const r of file.runs) await verify(r)
  const result = summary(file.runs)
  if (!isDeepStrictEqual(file.summary, result)) throw Error('Summary mismatch')
  return file
}
if (cmd === 'play') await interactive()
else if (cmd === 'replay') {
  const file = await verifiedFile(param)
  print({ verified: true, ...file.summary })
} else if (cmd === 'rank') {
  const rows = []
  for (const path of [
    ...Object.keys(policies).map((n) => 'sim/' + n + '.json'),
    ...process.argv.slice(3),
  ]) {
    const { name, summary, runs } = await verifiedFile(path)
    const mean = (fn) =>
      Math.round(runs.reduce((a, r) => a + fn(r), 0) / runs.length)
    rows.push({
      name,
      score: summary.meanScore,
      delta: roundScore(
        summary.meanScore - (rows[0]?.score ?? summary.meanScore),
      ),
      completed: mean((r) => r.totals.completed),
      denied: mean((r) => r.totals.peopleDenied),
      queueHours: mean((r) => r.totals.queueSeconds / 3600),
      walkHours: mean((r) => r.totals.walkSeconds / 3600),
      euros: mean((r) => r.spent),
      retries: runs.reduce((a, r) => a + r.attempts.length - 4, 0),
    })
  }
  console.table(rows.sort((a, b) => b.score - a.score))
} else if (cmd === 'compare' || cmd === 'publish' || cmd === 'model') {
  const names = cmd === 'model' ? [param] : Object.keys(policies)
  const published = {
    calibration: JSON.parse(readFileSync('sim/calibration.json')),
    policies: {},
    variants: { 29: {}, 47: {} },
  }
  for (const name of names) {
    if (!name) throw Error('Specify the model ID')
    const act =
      cmd === 'model' ? (req) => api(name, req) : scripted(policies[name])
    const runs = []
    for (const seed of seeds) {
      const { report, sim } = await episode(seed, act)
      runs.push(report)
      if (cmd === 'publish') {
        const { attempts, ...record } = report
        const group =
          seed === 11 ? published.policies : published.variants[seed]
        group[name] = record
        writeFileSync(
          'public/' + name + (seed === 11 ? '' : '-' + seed) + '.bin',
          gzipSync(JSON.stringify(sim.snapshot())),
        )
      }
    }
    const result = { name, promptID, summary: summary(runs), runs }
    print({ name, ...result.summary })
    if (cmd === 'publish') {
      published.policies[name].summary = result.summary
      writeFileSync(
        'sim/' + name + '.json',
        JSON.stringify(result, null, 2) + '\n',
      )
    }
    if (cmd === 'model') {
      mkdirSync('runs', { recursive: true })
      const file = 'runs/' + Date.now() + '-' + hash(name).slice(0, 8) + '.json'
      writeFileSync(file, JSON.stringify(result, null, 2) + '\n', {
        flag: 'wx',
      })
      console.error('Saved ' + file)
    }
  }
  if (cmd === 'publish')
    writeFileSync('public/benchmark.json', JSON.stringify(published))
} else
  throw Error(
    'Use compare, rank [files...], publish, play [seed], model <model-id> or replay <file>',
  )
