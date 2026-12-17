import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mark } from '../lib/agentMarks.mjs'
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
