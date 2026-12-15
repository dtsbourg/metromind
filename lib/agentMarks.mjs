// Only local artwork. A self-reported label is never an image URL.
const marks = [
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
