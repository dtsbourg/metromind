import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { duration, runAge } from '../lib/duration.mjs'
import { mark, swarmModels } from '../lib/agentMarks.mjs'
test('agent and model aliases resolve exclusively to bundled marks', () => {
  for (const [name, id] of Object.entries({
    'Mistral Vibe': 'mistral',
    'mistralai/mistral-large-4-0': 'mistral',
    'Le Chat': 'mistral',
    Antigravity: 'antigravity',
    'GitHub Copilot': 'githubcopilot',
    'Claude Code': 'claude',
    Codex: 'openai',
    Ekip: 'ekip',
    Qwen3: 'qwen',
    'DeepSeek-V3': 'deepseek',
    OpenCode: 'opencode',
    'Google Gemini': 'gemini',
  })) {
    assert.equal(mark(name), id)
    assert.ok(existsSync('public/agents/' + id + '-mark.svg'))
  }
  assert.equal(mark('https://example.org/logo.svg'), undefined)
  assert.equal(mark(), undefined)
})

test('swarm rosters merge matching models and omit roles', () => {
  assert.deepEqual(
    swarmModels({
      composition: [
        { model: 'gpt-6.3-astra', count: 1, role: 'planning' },
        { model: 'GPT-6.3 Astra', count: 2, role: 'review' },
        { model: 'Gemini 4 Neon', count: 1 },
      ],
    }),
    [
      { model: 'GPT-6.3 Astra', count: 3 },
      { model: 'Gemini 4 Neon', count: 1 },
    ],
  )
  assert.deepEqual(swarmModels({ size: 1 }), [])
})
test('run age is relative in both languages', () => {
  assert.equal(runAge(0), 'just now')
  assert.equal(runAge(0, true), 'à l’instant')
  for (const minutes of [1, 59, 60, 1440, 10080, 43200, 525600]) {
    assert.match(runAge(minutes), /ago$/)
    assert.match(runAge(minutes, true), /^il y a/)
  }
})

test('compact run durations preserve the same precision as expanded timings', () => {
  assert.equal(duration(24000, true), '24 s')
  assert.equal(duration(122900, true), '2m02s')
  assert.equal(duration(3720000, true), '1h02m')
  assert.equal(duration(122900), '2 min 02 s')
})
