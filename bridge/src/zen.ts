const ZEN_BASE_URL = 'https://opencode.ai/zen/v1'

export interface ZenMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface ZenRequest {
  model: string
  messages: ZenMessage[]
  max_tokens?: number
  temperature?: number
  stream?: boolean
  top_p?: number
}

export interface ZenResponse {
  id: string
  object: string
  created: number
  model: string
  choices: ZenChoice[]
  usage?: ZenUsage
  cost?: string
}

export interface ZenChoice {
  index: number
  message: ZenMessageData
  finish_reason: string | null
  logprobs?: unknown
}

export interface ZenMessageData {
  role: string
  content: string | null
  reasoning_content?: string
  reasoning?: string
  reasoning_details?: unknown[]
}

export interface ZenUsage {
  prompt_tokens: number
  completion_tokens: number
  total_tokens: number
}

function getApiKey(): string | undefined {
  const fromEnv = process.env.OPENCODE_API_KEY
  if (fromEnv) return fromEnv
  return undefined
}

export async function callZen(req: ZenRequest): Promise<ZenResponse> {
  const apiKey = getApiKey()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`

  const body = { ...req }

  const res = await fetch(`${ZEN_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Zen API error ${res.status}: ${text}`)
  }

  return res.json()
}

export async function* callZenStream(req: ZenRequest): AsyncGenerator<string> {
  const apiKey = getApiKey()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`

  const body = { ...req, stream: true }

  const res = await fetch(`${ZEN_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Zen API error ${res.status}: ${text}`)
  }

  const reader = res.body?.getReader()
  if (!reader) throw new Error('No response body from Zen API')

  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed) continue
      if (trimmed.startsWith(':')) continue
      if (!trimmed.startsWith('data: ')) continue
      const data = trimmed.slice(6)
      if (data === '[DONE]') return
      yield data
    }
  }
}
