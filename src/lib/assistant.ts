export type Turn = { role: 'user' | 'assistant'; content: string }
export type AssistantConnection = { url: string; token: string }

const KEY = 'gharbolo:assistant-connection'

export function getConnection(): AssistantConnection {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (typeof value?.url === 'string' && typeof value?.token === 'string') return value
  } catch {
    // The offline app can still run if storage is unavailable.
  }
  return { url: '', token: '' }
}

export function saveConnection(connection: AssistantConnection) {
  localStorage.setItem(KEY, JSON.stringify(connection))
}

export function connectionConfigured() {
  const { url, token } = getConnection()
  return Boolean(url && token)
}

export async function assistantRequest<T>(path: 'health' | 'chat' | 'voice', body?: unknown, connection = getConnection(), signal?: AbortSignal): Promise<T> {
  if (!connection.url || !connection.token) throw new Error('Connect your AI server in Settings to get started.')
  let url: URL
  try {
    url = new URL(connection.url)
  } catch {
    throw new Error('Enter a valid HTTPS Worker URL.')
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    throw new Error('Enter a valid HTTPS Worker URL.')
  }
  url.pathname = url.pathname.replace(/\/+$/, '') + '/' + path
  const timeout = AbortSignal.timeout(path === 'chat' ? 40_000 : 16_000)
  const response = await fetch(url, {
    method: path === 'health' ? 'GET' : 'POST',
    headers: { Authorization: 'Bearer ' + connection.token, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || !result) throw new Error(result?.error || 'Could not reach your GharBolo server.')
  return result
}
