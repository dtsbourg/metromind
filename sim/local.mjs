import { createRunner, suiteSummary } from './annual.mjs'
import { seeds } from './finance.mjs'
import { hash } from './world.mjs'
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { basename, resolve } from 'node:path'
const [python, ...paths] = process.argv.slice(2)
if (!paths.length)
  throw Error('Use node sim/local.mjs PYTHON SNAPSHOT_PATH [...]')
const runner = createRunner()
for (const path of paths) {
  const model = JSON.parse(readFileSync(resolve(path, 'config.json')))
  const size = { 896: '0.5B', 1536: '1.5B' }[model.hidden_size]
  if (model.model_type !== 'qwen2' || !size)
    throw Error('Expected a Qwen2.5 0.5B or 1.5B snapshot')
  const name = 'Qwen2.5-' + size + '-Instruct'
  const target = 'public/tournament/' + name + '.json'
  if (existsSync(target))
    throw Error('Archive the prior run before repeating ' + name)
  const driver = 'tools/local_driver.py'
  const child = spawn(python, [driver, resolve(path)], {
    stdio: ['pipe', 'pipe', 'inherit'],
  })
  const replies = createInterface({ input: child.stdout })[
    Symbol.asyncIterator
  ]()
  const runs = []
  try {
    for (const seed of seeds) {
      const result = await runner.episode(seed, async (req) => {
        child.stdin.write(JSON.stringify(req) + '\n')
        const { done, value } = await replies.next()
        if (done) throw Error('Local model stopped early')
        const reply = JSON.parse(value)
        console.log(name, seed, req.observation.year, reply.content)
        return reply
      })
      runs.push(result)
    }
    const data = {
      name,
      version: runner.version,
      protocol: 'MLX greedy menu v1',
      revision: basename(path),
      driverSHA256: hash(readFileSync(driver)),
      runs,
      summary: suiteSummary(runs),
    }
    writeFileSync(target, JSON.stringify(data), { flag: 'wx' })
    console.log('SUITE', name, data.summary)
  } finally {
    child.stdin.end()
  }
}
