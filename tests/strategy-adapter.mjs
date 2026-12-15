// Optional local HTTP integration test. No provider credentials or external traffic.
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const pass = JSON.stringify({
  price: 0,
  upkeep: 100,
  fleet: 50,
  bonds: 3096.67,
  start: [],
  memo: 'Hold',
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
  assert.equal(observation.index, Math.max(0, calls - 1) % 30)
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
  const child = spawn(process.execPath, ['sim/strategy.mjs', ...args], {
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
  assert.equal(calls, 91)
  const { output, score } = JSON.parse(out)
  const { runs } = JSON.parse(readFileSync(output))
  assert.equal(runs.length, 3)
  assert.equal(runs[0].attempts.length, 31)
  const steady = JSON.parse(readFileSync('public/strategies.json'))[0]
  assert.equal(score, steady.summary.score)
  console.log(
    'Verified 90 annual calls, one correction and matching scores',
    output,
  )
} finally {
  server.close()
}
