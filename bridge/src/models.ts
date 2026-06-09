export interface BackendRoute {
  backend: 'zen' | 'local'
  zenModel?: string
  needsApiKey: boolean
  capabilities?: string[]
}

export interface ModelInfo {
  id: string
  name: string
  description: string
  backend: 'zen' | 'local'
  needsApiKey: boolean
  capabilities: string[]
  contextWindow?: number
  maxOutput?: number
  category?: 'frontier' | 'image' | 'realtime' | 'open-weight' | 'embedding' | 'other'
}

// OpenAI Frontier Models (mapped to Zen equivalents)
const OPENAI_FRONTIER_MODELS: Record<string, { zenModel: string; needsApiKey: boolean; info: Partial<ModelInfo> }> = {
  'gpt-5.5': { zenModel: 'gpt-5.5', needsApiKey: true, info: { name: 'GPT-5.5', description: 'A new class of intelligence for coding and professional work', category: 'frontier', capabilities: ['code', 'reasoning', 'tools'] } },
  'gpt-5.5-pro': { zenModel: 'gpt-5.5-pro', needsApiKey: true, info: { name: 'GPT-5.5 Pro', description: 'Version of GPT-5.5 that produces smarter and more precise responses', category: 'frontier', capabilities: ['code', 'reasoning', 'tools'] } },
  'gpt-5.4': { zenModel: 'gpt-5.4', needsApiKey: true, info: { name: 'GPT-5.4', description: 'A more affordable model for coding and professional work', category: 'frontier', capabilities: ['code', 'reasoning', 'tools'] } },
  'gpt-5.4-pro': { zenModel: 'gpt-5.4-pro', needsApiKey: true, info: { name: 'GPT-5.4 Pro', description: 'Version of GPT-5.4 that produces smarter and more precise responses', category: 'frontier', capabilities: ['code', 'reasoning', 'tools'] } },
  'gpt-5.4-mini': { zenModel: 'gpt-5.4-mini', needsApiKey: true, info: { name: 'GPT-5.4 mini', description: 'Our strongest mini model yet for coding, computer use, and subagents', category: 'frontier', capabilities: ['code', 'tools', 'fast'] } },
  'gpt-5.4-nano': { zenModel: 'gpt-5.4-nano', needsApiKey: true, info: { name: 'GPT-5.4 nano', description: 'Our cheapest GPT-5.4-class model for simple high-volume tasks', category: 'frontier', capabilities: ['general', 'fast', 'lightweight'] } },
}

// OpenAI Other Models
const OPENAI_OTHER_MODELS: Record<string, { zenModel: string; needsApiKey: boolean; info: Partial<ModelInfo> }> = {
  'gpt-5.3-codex': { zenModel: 'gpt-5.3-codex', needsApiKey: true, info: { name: 'GPT-5.3-Codex', description: 'The most capable agentic coding model to date', category: 'other', capabilities: ['code', 'agentic'] } },
  'gpt-5.2': { zenModel: 'gpt-5.2', needsApiKey: true, info: { name: 'GPT-5.2', description: 'Previous frontier model for professional work with configurable reasoning effort', category: 'other', capabilities: ['code', 'reasoning'] } },
  'gpt-5.2-pro': { zenModel: 'gpt-5.2-pro', needsApiKey: true, info: { name: 'GPT-5.2 Pro', description: 'Previous pro model for professional work that produces smarter and more precise responses', category: 'other', capabilities: ['code', 'reasoning'] } },
  'gpt-5.1': { zenModel: 'gpt-5.1', needsApiKey: true, info: { name: 'GPT-5.1', description: 'The best model for coding and agentic tasks with configurable reasoning effort', category: 'other', capabilities: ['code', 'agentic', 'reasoning'] } },
  'gpt-5': { zenModel: 'gpt-5', needsApiKey: true, info: { name: 'GPT-5', description: 'Previous intelligent reasoning model for coding and agentic tasks with configurable reasoning effort', category: 'other', capabilities: ['code', 'reasoning'] } },
  'gpt-5-mini': { zenModel: 'gpt-5-mini', needsApiKey: true, info: { name: 'GPT-5 mini', description: 'Near-frontier intelligence for cost sensitive, low latency, high volume workloads', category: 'other', capabilities: ['fast', 'lightweight'] } },
  'gpt-5-nano': { zenModel: 'gpt-5-nano', needsApiKey: true, info: { name: 'GPT-5 nano', description: 'Fastest, most cost-efficient version of GPT-5', category: 'other', capabilities: ['fast', 'lightweight'] } },
  'gpt-5-pro': { zenModel: 'gpt-5-pro', needsApiKey: true, info: { name: 'GPT-5 Pro', description: 'Version of GPT-5 that produces smarter and more precise responses', category: 'other', capabilities: ['code', 'reasoning'] } },
  'gpt-4.1': { zenModel: 'gpt-4.1', needsApiKey: true, info: { name: 'GPT-4.1', description: 'Smartest non-reasoning model', category: 'other', capabilities: ['general'] } },
  'gpt-4.1-mini': { zenModel: 'gpt-4.1-mini', needsApiKey: true, info: { name: 'GPT-4.1 mini', description: 'Smaller, faster version of GPT-4.1', category: 'other', capabilities: ['fast', 'lightweight'] } },
  'gpt-4o-mini': { zenModel: 'gpt-4o-mini', needsApiKey: true, info: { name: 'GPT-4o mini', description: 'Fast, affordable small model for focused tasks', category: 'other', capabilities: ['fast', 'lightweight'] } },
}

// Anthropic Models
const ANTHROPIC_MODELS: Record<string, { zenModel: string; needsApiKey: boolean; info: Partial<ModelInfo> }> = {
  'claude-opus-4-8': { zenModel: 'claude-opus-4-8', needsApiKey: true, info: { name: 'Claude Opus 4.8', description: 'Anthropic\'s most capable model for complex reasoning and agentic coding', capabilities: ['reasoning', 'code', 'agentic'], contextWindow: 1000000, maxOutput: 128000 } },
  'claude-sonnet-4-6': { zenModel: 'claude-sonnet-4-6', needsApiKey: true, info: { name: 'Claude Sonnet 4.6', description: 'The best combination of speed and intelligence', capabilities: ['code', 'reasoning', 'tools'], contextWindow: 1000000, maxOutput: 64000 } },
  'claude-haiku-4-5': { zenModel: 'claude-haiku-4-5', needsApiKey: true, info: { name: 'Claude Haiku 4.5', description: 'The fastest model with near-frontier intelligence', capabilities: ['fast', 'lightweight'], contextWindow: 200000, maxOutput: 64000 } },
  'claude-opus-4-7': { zenModel: 'claude-opus-4-7', needsApiKey: true, info: { name: 'Claude Opus 4.7', description: 'Previous version of Opus', capabilities: ['reasoning', 'code'] } },
  'claude-opus-4-6': { zenModel: 'claude-opus-4-6', needsApiKey: true, info: { name: 'Claude Opus 4.6', description: 'Previous version of Opus', capabilities: ['reasoning', 'code'] } },
  'claude-opus-4-5': { zenModel: 'claude-opus-4-5', needsApiKey: true, info: { name: 'Claude Opus 4.5', description: 'Previous version of Opus', capabilities: ['reasoning', 'code'] } },
  'claude-opus-4-1': { zenModel: 'claude-opus-4-1', needsApiKey: true, info: { name: 'Claude Opus 4.1', description: 'Previous version of Opus', capabilities: ['reasoning', 'code'] } },
  'claude-sonnet-4-5': { zenModel: 'claude-sonnet-4-5', needsApiKey: true, info: { name: 'Claude Sonnet 4.5', description: 'Previous version of Sonnet', capabilities: ['code', 'reasoning'] } },
  'claude-sonnet-4': { zenModel: 'claude-sonnet-4', needsApiKey: true, info: { name: 'Claude Sonnet 4', description: 'Previous version of Sonnet', capabilities: ['code', 'reasoning'] } },
}

// Zen Free Models (mapped from popular model names)
const ZEN_FREE_MODELS: Record<string, { zenModel: string; needsApiKey: boolean; info: Partial<ModelInfo> }> = {
  'big-pickle': { zenModel: 'big-pickle', needsApiKey: false, info: { name: 'Big Pickle', description: 'General purpose free model', capabilities: ['general', 'streaming'] } },
  'deepseek-v4-flash-free': { zenModel: 'deepseek-v4-flash-free', needsApiKey: false, info: { name: 'DeepSeek V4 Flash Free', description: 'Fast coding model', capabilities: ['code', 'tools', 'streaming'] } },
  'mimo-v2.5-free': { zenModel: 'mimo-v2.5-free', needsApiKey: false, info: { name: 'MIMO v2.5 Free', description: 'Analysis model', capabilities: ['analysis', 'tools'] } },
  'minimax-m2.5': { zenModel: 'minimax-m2.5', needsApiKey: false, info: { name: 'Minimax M2.5', description: 'General purpose model', capabilities: ['general'] } },
  'minimax-m2.7': { zenModel: 'minimax-m2.7', needsApiKey: false, info: { name: 'Minimax M2.7', description: 'General purpose model', capabilities: ['general'] } },
  'minimax-m3-free': { zenModel: 'minimax-m3-free', needsApiKey: false, info: { name: 'Minimax M3 Free', description: 'Fast lightweight model', capabilities: ['fast', 'lightweight'] } },
  'nemotron-3-ultra-free': { zenModel: 'nemotron-3-ultra-free', needsApiKey: false, info: { name: 'Nemotron 3 Ultra Free', description: 'Capable free model', capabilities: ['general', 'reasoning'] } },
  'nemotron-3-super-free': { zenModel: 'nemotron-3-super-free', needsApiKey: false, info: { name: 'Nemotron 3 Super Free', description: 'Fast free model', capabilities: ['fast', 'lightweight'] } },
  'qwen3.6-plus-free': { zenModel: 'qwen3.6-plus-free', needsApiKey: false, info: { name: 'Qwen 3.6 Plus Free', description: 'Advanced free model', capabilities: ['reasoning', 'code'] } },
}

// Popular model name mappings to Zen free models
const POPULAR_MODEL_MAPPINGS: Record<string, string> = {
  // OpenAI popular names → Zen free models
  'gpt-4': 'deepseek-v4-flash-free',
  'gpt-4-turbo': 'big-pickle',
  'gpt-3.5-turbo': 'nemotron-3-super-free',
  'gpt-4o': 'mimo-v2.5-free',
  'gpt-4o-mini': 'minimax-m3-free',
  
  // Anthropic popular names → Zen free models
  'claude-3-opus': 'qwen3.6-plus-free',
  'claude-3-sonnet': 'mimo-v2.5-free',
  'claude-3-haiku': 'minimax-m3-free',
  'claude-2': 'nemotron-3-ultra-free',
}

export function resolveModel(model: string): BackendRoute {
  const lower = model.toLowerCase()

  // Check popular model mappings first
  if (lower in POPULAR_MODEL_MAPPINGS) {
    const mappedModel = POPULAR_MODEL_MAPPINGS[lower]
    const zenModel = ZEN_FREE_MODELS[mappedModel]
    if (zenModel) {
      return {
        backend: 'zen',
        zenModel: zenModel.zenModel,
        needsApiKey: zenModel.needsApiKey,
        capabilities: zenModel.info.capabilities
      }
    }
  }

  // Check Zen free models
  if (lower in ZEN_FREE_MODELS) {
    const modelData = ZEN_FREE_MODELS[lower]
    return {
      backend: 'zen',
      zenModel: modelData.zenModel,
      needsApiKey: modelData.needsApiKey,
      capabilities: modelData.info.capabilities
    }
  }

  // Check OpenAI frontier models
  if (lower in OPENAI_FRONTIER_MODELS) {
    const modelData = OPENAI_FRONTIER_MODELS[lower]
    return {
      backend: 'zen',
      zenModel: modelData.zenModel,
      needsApiKey: modelData.needsApiKey,
      capabilities: modelData.info.capabilities
    }
  }

  // Check OpenAI other models
  if (lower in OPENAI_OTHER_MODELS) {
    const modelData = OPENAI_OTHER_MODELS[lower]
    return {
      backend: 'zen',
      zenModel: modelData.zenModel,
      needsApiKey: modelData.needsApiKey,
      capabilities: modelData.info.capabilities
    }
  }

  // Check Anthropic models
  if (lower in ANTHROPIC_MODELS) {
    const modelData = ANTHROPIC_MODELS[lower]
    return {
      backend: 'zen',
      zenModel: modelData.zenModel,
      needsApiKey: modelData.needsApiKey,
      capabilities: modelData.info.capabilities
    }
  }

  // Default to local backend
  return { backend: 'local', needsApiKey: false, capabilities: ['general'] }
}

export function getAllModels(): ModelInfo[] {
  const models: ModelInfo[] = []

  // Add popular model mappings
  for (const [popularName, zenModelKey] of Object.entries(POPULAR_MODEL_MAPPINGS)) {
    const zenModel = ZEN_FREE_MODELS[zenModelKey]
    if (zenModel) {
      models.push({
        id: popularName,
        name: zenModel.info.name || popularName,
        description: `Mapped to ${zenModel.zenModel} - ${zenModel.info.description}`,
        backend: 'zen',
        needsApiKey: zenModel.needsApiKey,
        capabilities: zenModel.info.capabilities || []
      })
    }
  }

  // Add Zen free models
  for (const [id, data] of Object.entries(ZEN_FREE_MODELS)) {
    models.push({
      id,
      name: data.info.name || id,
      description: data.info.description || '',
      backend: 'zen',
      needsApiKey: data.needsApiKey,
      capabilities: data.info.capabilities || []
    })
  }

  // Add OpenAI frontier models
  for (const [id, data] of Object.entries(OPENAI_FRONTIER_MODELS)) {
    models.push({
      id,
      name: data.info.name || id,
      description: data.info.description || '',
      backend: 'zen',
      needsApiKey: data.needsApiKey,
      capabilities: data.info.capabilities || [],
      category: data.info.category
    })
  }

  // Add OpenAI other models
  for (const [id, data] of Object.entries(OPENAI_OTHER_MODELS)) {
    models.push({
      id,
      name: data.info.name || id,
      description: data.info.description || '',
      backend: 'zen',
      needsApiKey: data.needsApiKey,
      capabilities: data.info.capabilities || [],
      category: data.info.category
    })
  }

  // Add Anthropic models
  for (const [id, data] of Object.entries(ANTHROPIC_MODELS)) {
    models.push({
      id,
      name: data.info.name || id,
      description: data.info.description || '',
      backend: 'zen',
      needsApiKey: data.needsApiKey,
      capabilities: data.info.capabilities || [],
      contextWindow: data.info.contextWindow,
      maxOutput: data.info.maxOutput
    })
  }

  return models
}
