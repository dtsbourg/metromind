// Optional local HTTP integration test. No provider credentials or external traffic.
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const expected = JSON.parse(readFileSync('sim/hold.json'))
const pass = JSON.stringify({
  actions: [],
  reason: 'Hold',
  expected_effect: 'No change in capacity.',
})
let calls = 0
const server = createServer(async (req, res) => {
  let text = ''
  for await (const part of req) text += part
  const { model, messages } = JSON.parse(text)
  assert.equal(req.url, '/v1/chat/completions')
  assert.equal(req.headers.authorization, undefined)
  assert.equal(model, 'fixture')
  const { correction, observation } = JSON.parse(messages[1].content)
  assert.equal(observation.round, 1 + (Math.max(0, calls - 1) % 4))
  if (calls === 1) assert.ok(correction)
  calls++
  res.setHeader('Content-Type', 'application/json')
  res.end(
    JSON.stringify({
      model,
      choices: [{ message: { content: calls === 1 ? 'invalid' : pass } }],
    }),
  )
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
async function run(args, input = '') {
  const child = spawn(process.execPath, ['sim/bench.mjs', ...args], {
    env: {
      BENCH_BASE_URL: 'http://127.0.0.1:' + server.address().port + '/v1',
    },
  })
  let out = '',
    err = ''
  child.stdout.on('data', (s) => (out += s))
  child.stderr.on('data', (s) => (err += s))
  child.stdin.end(input)
  const [code] = await once(child, 'close')
  assert.equal(code, 0, err)
  return { out, err }
}
try {
  const { out, err } = await run(['model', 'fixture'])
  assert.equal(calls, 13)
  assert.equal(JSON.parse(out).meanScore, expected.summary.meanScore)
  const file = err.match(/Saved (runs\/.*\.json)/)[1]
  const replay = await run(['replay', file])
  assert.ok(JSON.parse(replay.out).verified)
  const game = await run(['play', '11'], (pass + '\n').repeat(4))
  const rows = game.out
    .trim()
    .split('\n')
    .map((s) => JSON.parse(s))
  assert.equal(rows.length, 5)
  assert.equal(rows.at(-1).report.score, expected.runs[0].score)
  console.log(
    'Verified 12 model decisions, one correction, suite replay and four stdin decisions. Fixture saved to ' +
      file,
  )
} finally {
  server.close()
}
