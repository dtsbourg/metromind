export async function api(model, req) {
  const base = new URL(
    process.env.BENCH_BASE_URL || 'https://api.openai.com/v1/',
  )
  if (
    base.protocol !== 'https:' &&
    !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)
  )
    throw Error('Use HTTPS for remote endpoints')
  const key = process.env.BENCH_API_KEY
  if (!key && !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname))
    throw Error('Set BENCH_API_KEY explicitly')
  const url = new URL(base.href.replace(/\/$/, '') + '/chat/completions')
  const response = await fetch(url, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(120000),
    headers: {
      'Content-Type': 'application/json',
      ...(key ? { Authorization: 'Bearer ' + key } : {}),
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: req.rules },
        {
          role: 'user',
          content: JSON.stringify({
            contract: req.contract,
            observation: req.observation,
            correction: req.correction,
          }),
        },
      ],
      max_completion_tokens: 2048,
    }),
  })
  if (!response.ok) throw Error('Model endpoint HTTP ' + response.status)
  const data = await response.json()
  return {
    content: data.choices?.[0]?.message?.content,
    model: data.model,
    usage: data.usage,
    id: data.id,
  }
}
