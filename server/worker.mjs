const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Cache-Control': 'no-store',
}

const json = (data, status = 200) => Response.json(data, { status, headers })

async function authorized(request, token) {
  if (!token || token.length < 32 || request.headers.get('Authorization')?.length !== token.length + 7) return false
  const encode = new TextEncoder()
  const hashes = await Promise.all([
    crypto.subtle.digest('SHA-256', encode.encode(request.headers.get('Authorization'))),
    crypto.subtle.digest('SHA-256', encode.encode('Bearer ' + token)),
  ])
  const first = new Uint8Array(hashes[0])
  const second = new Uint8Array(hashes[1])
  return first.reduce((difference, value, index) => difference | (value ^ second[index]), 0) === 0
}

const modes = {
  chat: 'You are GharBolo, a friendly household assistant. Reply clearly and briefly. Handle English, Hinglish and Tanglish naturally. Never claim to have changed tasks, sent a message, or made a payment.',
  studio: 'Write a practical, ready-to-use household draft from the request. Return the draft only.',
  household: 'Prepare a household instruction for human review. Follow the requested output structure. Never infer an unspecified money amount.',
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    if (!await authorized(request, env.APP_ACCESS_TOKEN)) return json({ error: 'Check your app access token.' }, 401)
    const path = new URL(request.url).pathname
    if (path === '/health' && request.method === 'GET') {
      return json({ chat: !!env.ANTHROPIC_API_KEY, voice: !!(env.ELEVENLABS_API_KEY && env.ELEVENLABS_AGENT_ID) })
    }
    if (request.method !== 'POST') return json({ error: 'Unknown endpoint.' }, 404)

    try {
      if (path === '/voice') {
        if (!env.ELEVENLABS_API_KEY || !env.ELEVENLABS_AGENT_ID) return json({ error: 'Add ElevenLabs credentials to the server.' }, 503)
        const url = new URL('https://api.elevenlabs.io/v1/convai/conversation/get-signed-url')
        url.searchParams.set('agent_id', env.ELEVENLABS_AGENT_ID)
        const response = await fetch(url, {
          headers: { 'xi-api-key': env.ELEVENLABS_API_KEY },
          signal: AbortSignal.timeout(12_000),
        })
        if (!response.ok) return json({ error: 'ElevenLabs could not open a session. Check your agent ID, credentials, and credits.' }, 502)
        const { signed_url: signedUrl } = await response.json()
        if (typeof signedUrl !== 'string' || new URL(signedUrl).protocol !== 'wss:') return json({ error: 'ElevenLabs did not return a usable session.' }, 502)
        return json({ signedUrl })
      }

      if (path === '/chat') {
        if (!env.ANTHROPIC_API_KEY) return json({ error: 'Add the Anthropic API key to the server.' }, 503)
        const reader = request.body?.getReader()
        const decoder = new TextDecoder()
        let body = ''
        let bytes = 0
        if (!reader) return json({ error: 'A message is required.' }, 400)
        while (true) {
          const { value, done } = await reader.read()
          if (done) break
          bytes += value.byteLength
          if (bytes > 160_000) {
            await reader.cancel()
            return json({ error: 'Conversation is too long.' }, 413)
          }
          body += decoder.decode(value, { stream: true })
        }
        let input
        try {
          input = JSON.parse(body + decoder.decode())
        } catch {
          return json({ error: 'A JSON message is required.' }, 400)
        }
        const { mode, messages } = input ?? {}
        if (!Object.hasOwn(modes, mode) || !Array.isArray(messages) || messages.length < 1 || messages.length > 21 ||
          messages[0]?.role !== 'user' || messages.at(-1)?.role !== 'user' ||
          !messages.every((message) => message && ['user', 'assistant'].includes(message.role) &&
            typeof message.content === 'string' && message.content.trim() && message.content.length <= 16_000)) {
          return json({ error: 'Invalid conversation.' }, 400)
        }
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
          signal: AbortSignal.timeout(35_000),
          body: JSON.stringify({
            model: env.ANTHROPIC_MODEL || 'claude-sonnet-4-6',
            system: modes[mode],
            max_tokens: mode === 'household' ? 4096 : 1024,
            messages: messages.map(({ role, content }) => ({ role, content })),
          }),
        })
        if (!response.ok) return json({ error: 'Claude could not respond. Check your Anthropic key, model, and credits.' }, 502)
        const result = await response.json()
        const text = result.content?.filter((part) => part.type === 'text').map((part) => part.text).join('\n').trim()
        return text ? json({ text }) : json({ error: 'Claude returned an empty response.' }, 502)
      }
      return json({ error: 'Unknown endpoint.' }, 404)
    } catch {
      return json({ error: 'The assistant service could not complete the request. Try again.' }, 502)
    }
  },
}
