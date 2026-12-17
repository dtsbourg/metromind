// Only local artwork. A self-reported label is never an image URL.
const marks = [
  [/^ekip\b/, 'ekip'],
  [/^(?:codex|openai|chatgpt|gpt)\b/, 'openai'],
  [/^(?:claude|anthropic)\b/, 'claude'],
  [/^(?:google )?antigravity\b/, 'antigravity'],
  [/^(?:google[ /])?gemini\b/, 'gemini'],
  [/^(?:mistral(?:ai)?|codestral|devstral|le chat|vibe)\b/, 'mistral'],
  [/^(?:github[ /-]?copilot|gh copilot)\b/, 'githubcopilot'],
  [/^(?:microsoft )?copilot\b/, 'copilot'],
  [/^(?:alibaba[ /])?qwen/, 'qwen'],
  [/^(?:xai[ /])?grok/, 'grok'],
  [/^(?:moonshot(?:ai)?[ /])?kimi/, 'kimi'],
  [/^(?:meta|llama)\b/, 'meta'],
  [/^(?:z\.?ai\b|glm[-\d])/, 'zai'],
  [/^open ?code\b/, 'opencode'],
  [/^(cursor|pi|deepseek|perplexity|windsurf|minimax|ollama|cline)\b/],
]
export function mark(label) {
  const value = label?.trim().toLowerCase().replaceAll('_', ' ')
  for (const [prefix, name] of marks) {
    const match = prefix.exec(value)
    if (match) return name ?? match[1]
  }
}

// Keep the original model ID in the published result. Only format known labels.
const modelLabels = new Map([
  ['claude-fable-5-2', 'Claude Fable 5.2'],
  ['gpt-6.3-astra', 'GPT-6.3 Astra'],
  ['gpt-6.2-sol', 'GPT-6.2 Sol'],
  ['claude-opus-5-5', 'Claude Opus 5.5'],
  ['claude-sonnet-5-5', 'Claude Sonnet 5.5'],
  ['mistral-large-4-0', 'Mistral Large 4.0'],
  ['qwen4-35b-a3b-fp8', 'Qwen4 35B A3B FP8'],
  ['gemini 4 neon', 'Gemini 4 Neon'],
])

export function modelLabel({ model, agent, swarm }, fr = false) {
  if (swarm) {
    return fr
      ? 'Essaim de ' + swarm.size + (swarm.size === 1 ? ' agent' : ' agents')
      : swarm.size + '-agent swarm'
  }
  const id = model?.trim() || ''
  if (/^codex$/i.test(id || agent?.trim() || ''))
    return fr ? 'GPT (version inconnue)' : 'GPT (version unknown)'
  return modelLabels.get(id.toLowerCase()) || id
}

// A single model may appear in multiple groups in older agent reports.
export function swarmModels(swarm, fr = false) {
  const counts = new Map()
  for (const member of swarm?.composition || []) {
    const label = modelLabel(member, fr)
    counts.set(label, (counts.get(label) ?? 0) + member.count)
  }
  return [...counts].map(([model, count]) => ({ model, count }))
}
