import type { ZenResponse, ZenChoice, ZenMessageData } from './zen.js'

export interface OpenAIChoice {
  index: number
  message: {
    role: string
    content: string | null
  }
  finish_reason: string | null
  logprobs?: unknown
}

export interface OpenAIChatResponse {
  id: string
  object: string
  created: number
  model: string
  choices: OpenAIChoice[]
  usage: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

export interface OpenAIStreamChunk {
  id: string
  object: 'chat.completion.chunk'
  created: number
  model: string
  choices: {
    index: number
    delta: {
      role?: string
      content?: string | null
    }
    finish_reason: string | null
  }[]
}

export function toOpenAI(zen: ZenResponse): OpenAIChatResponse {
  return {
    id: zen.id,
    object: 'chat.completion',
    created: zen.created,
    model: zen.model,
    choices: zen.choices.map(toOpenAIChoice),
    usage: {
      prompt_tokens: zen.usage?.prompt_tokens ?? 0,
      completion_tokens: zen.usage?.completion_tokens ?? 0,
      total_tokens: zen.usage?.total_tokens ?? 0,
    },
  }
}

function toOpenAIChoice(choice: ZenChoice): OpenAIChoice {
  return {
    index: choice.index,
    message: toOpenAIMessage(choice.message),
    finish_reason: choice.finish_reason,
    logprobs: choice.logprobs,
  }
}

function toOpenAIMessage(msg: ZenMessageData) {
  return {
    role: msg.role,
    content: msg.content,
  }
}

export function toOpenAIStreamChunk(
  raw: string,
  model: string,
): string | null {
  try {
    const parsed = JSON.parse(raw)

    const chunk: OpenAIStreamChunk = {
      id: parsed.id,
      object: 'chat.completion.chunk',
      created: parsed.created,
      model,
      choices: [
        {
          index: 0,
          delta: {},
          finish_reason: parsed.choices?.[0]?.finish_reason ?? null,
        },
      ],
    }

    const delta = parsed.choices?.[0]?.delta
    if (delta) {
      if (delta.role) chunk.choices[0].delta.role = delta.role
      if (delta.content) chunk.choices[0].delta.content = delta.content
      if (!delta.content && !delta.role && chunk.choices[0].finish_reason === null) {
        return null
      }
    }

    return `data: ${JSON.stringify(chunk)}\n\n`
  } catch {
    return null
  }
}

export function formatStreamDone(): string {
  return 'data: [DONE]\n\n'
}
