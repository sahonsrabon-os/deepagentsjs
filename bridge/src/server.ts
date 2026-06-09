import express from 'express'
import { randomUUID } from 'crypto'
import { resolveModel, getAllModels } from './models.js'
import { callZen, callZenStream } from './zen.js'
import { toOpenAI, toOpenAIStreamChunk, formatStreamDone } from './transform.js'
import { logger, LogLevel } from './logger.js'
import { validationSystem, ethicsSystem } from './validation/ethics.js'
import { toolRegistry } from './tools/registry.js'
import { mcpHandler } from './mcp/handler.js'
import { deepAgentIntegration } from './agents/integration.js'

const PORT = parseInt(process.env.BRIDGE_PORT || '5000', 10)

const app = express()

app.use(express.json())

// Request tracking middleware
app.use((req, res, next) => {
  const requestId = req.headers['x-request-id'] as string || randomUUID()
  req.requestId = requestId
  res.setHeader('X-Request-ID', requestId)
  next()
})

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      requestId: string
    }
  }
}

// Health check endpoint
app.get('/health', (req, res) => {
  logger.info('Health check requested', {}, req.requestId)
  res.json({ 
    status: 'ok', 
    port: PORT,
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  })
})

// Models endpoint
app.get('/v1/models', async (req, res) => {
  logger.info('Models list requested', {}, req.requestId)
  
  try {
    const allModels = getAllModels()
    const modelList = allModels.map(model => ({
      id: model.id,
      object: 'model',
      created: Math.floor(Date.now() / 1000),
      owned_by: model.backend === 'zen' ? 'opencode' : 'local'
    }))

    logger.success(`Models list returned: ${modelList.length} models`, {}, req.requestId)
    res.json({
      object: 'list',
      data: modelList
    })
  } catch (error) {
    logger.error('Failed to get models list', { error: error instanceof Error ? error.message : 'Unknown error' }, req.requestId)
    res.status(500).json({ error: 'Failed to retrieve models list' })
  }
})

// Tools endpoint
app.get('/v1/tools', async (req, res) => {
  logger.info('Tools list requested', {}, req.requestId)
  
  try {
    const tools = toolRegistry.getAll()
    const toolList = tools.map(tool => ({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters
      }
    }))

    logger.success(`Tools list returned: ${toolList.length} tools`, {}, req.requestId)
    res.json({
      object: 'list',
      data: toolList
    })
  } catch (error) {
    logger.error('Failed to get tools list', { error: error instanceof Error ? error.message : 'Unknown error' }, req.requestId)
    res.status(500).json({ error: 'Failed to retrieve tools list' })
  }
})

// Tool execution endpoint
app.post('/v1/tools/:toolName/execute', async (req, res) => {
  const { toolName } = req.params
  const args = req.body
  const requestId = req.requestId

  logger.info(`Tool execution requested: ${toolName}`, { args }, requestId)

  try {
    // Validate tool call
    const validationResult = await validationSystem.validateToolCall(toolName, args, requestId)
    if (!validationResult.valid) {
      logger.warning(`Tool validation failed: ${toolName}`, { errors: validationResult.errors }, requestId)
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validationResult.errors 
      })
    }

    // Ethics check
    const ethicsResult = await ethicsSystem.checkToolUsage(toolName, args, requestId)
    if (!ethicsResult.passed) {
      logger.warning(`Tool ethics check failed: ${toolName}`, { risk: ethicsResult.overallRisk }, requestId)
      return res.status(403).json({ 
        error: 'Ethics check failed', 
        risk: ethicsResult.overallRisk,
        details: ethicsResult.checks 
      })
    }

    // Execute tool
    const result = await toolRegistry.execute(toolName, args, { requestId })
    
    if (result.success) {
      logger.success(`Tool executed successfully: ${toolName}`, { duration: result.duration }, requestId)
      res.json({ 
        success: true, 
        result: result.result,
        duration: result.duration 
      })
    } else {
      logger.error(`Tool execution failed: ${toolName}`, { error: result.error }, requestId)
      res.status(500).json({ 
        success: false, 
        error: result.error,
        duration: result.duration 
      })
    }
  } catch (error) {
    logger.error(`Tool execution error: ${toolName}`, { error: error instanceof Error ? error.message : 'Unknown error' }, requestId)
    res.status(500).json({ error: 'Tool execution failed' })
  }
})

// MCP endpoints
app.get('/v1/mcp/servers', async (req, res) => {
  logger.info('MCP servers list requested', {}, req.requestId)
  
  try {
    const servers = mcpHandler.getAllServers()
    logger.success(`MCP servers list returned: ${servers.length} servers`, {}, req.requestId)
    res.json({
      object: 'list',
      data: servers.map(server => ({
        name: server.name,
        type: server.config.type,
        status: server.status,
        toolCount: server.tools.length
      }))
    })
  } catch (error) {
    logger.error('Failed to get MCP servers list', { error: error instanceof Error ? error.message : 'Unknown error' }, req.requestId)
    res.status(500).json({ error: 'Failed to retrieve MCP servers list' })
  }
})

app.post('/v1/mcp/servers', async (req, res) => {
  const { name, config } = req.body
  const requestId = req.requestId

  logger.info(`MCP server addition requested: ${name}`, { config }, requestId)

  try {
    const success = await mcpHandler.addServer(name, config)
    if (success) {
      logger.success(`MCP server added successfully: ${name}`, {}, requestId)
      res.json({ success: true })
    } else {
      logger.error(`Failed to add MCP server: ${name}`, {}, requestId)
      res.status(500).json({ success: false, error: 'Failed to add MCP server' })
    }
  } catch (error) {
    logger.error(`MCP server addition error: ${name}`, { error: error instanceof Error ? error.message : 'Unknown error' }, requestId)
    res.status(500).json({ error: 'Failed to add MCP server' })
  }
})

app.delete('/v1/mcp/servers/:serverName', async (req, res) => {
  const { serverName } = req.params
  const requestId = req.requestId

  logger.info(`MCP server removal requested: ${serverName}`, {}, requestId)

  try {
    const success = await mcpHandler.removeServer(serverName)
    if (success) {
      logger.success(`MCP server removed successfully: ${serverName}`, {}, requestId)
      res.json({ success: true })
    } else {
      logger.error(`Failed to remove MCP server: ${serverName}`, {}, requestId)
      res.status(500).json({ success: false, error: 'Failed to remove MCP server' })
    }
  } catch (error) {
    logger.error(`MCP server removal error: ${serverName}`, { error: error instanceof Error ? error.message : 'Unknown error' }, requestId)
    res.status(500).json({ error: 'Failed to remove MCP server' })
  }
})

// Agent endpoints
app.get('/v1/agents', async (req, res) => {
  logger.info('Agents list requested', {}, req.requestId)
  
  try {
    const agents = deepAgentIntegration.getAllAgents()
    logger.success(`Agents list returned: ${agents.length} agents`, {}, req.requestId)
    res.json({
      object: 'list',
      data: agents.map(agent => ({
        name: agent.name,
        mode: agent.mode,
        description: agent.description,
        capabilities: agent.capabilities
      }))
    })
  } catch (error) {
    logger.error('Failed to get agents list', { error: error instanceof Error ? error.message : 'Unknown error' }, req.requestId)
    res.status(500).json({ error: 'Failed to retrieve agents list' })
  }
})

app.post('/v1/agents/tasks', async (req, res) => {
  const { description, agent } = req.body
  const requestId = req.requestId

  logger.info(`Task creation requested`, { description, agent }, requestId)

  try {
    const taskId = await deepAgentIntegration.createTask(description, agent)
    logger.success(`Task created successfully: ${taskId}`, {}, requestId)
    res.json({ success: true, taskId })
  } catch (error) {
    logger.error('Task creation failed', { error: error instanceof Error ? error.message : 'Unknown error' }, requestId)
    res.status(500).json({ success: false, error: 'Failed to create task' })
  }
})

app.post('/v1/agents/tasks/:taskId/execute', async (req, res) => {
  const { taskId } = req.params
  const { context } = req.body
  const requestId = req.requestId

  logger.info(`Task execution requested: ${taskId}`, {}, requestId)

  try {
    const task = await deepAgentIntegration.executeTask(taskId, context)
    logger.success(`Task executed successfully: ${taskId}`, { status: task.status }, requestId)
    res.json({ success: true, task })
  } catch (error) {
    logger.error(`Task execution failed: ${taskId}`, { error: error instanceof Error ? error.message : 'Unknown error' }, requestId)
    res.status(500).json({ success: false, error: 'Failed to execute task' })
  }
})

// Logging and stats endpoints
app.get('/v1/logs', async (req, res) => {
  logger.info('Logs requested', {}, req.requestId)
  
  try {
    const logs = logger.getRecentLogs(100)
    res.json({
      object: 'list',
      data: logs
    })
  } catch (error) {
    logger.error('Failed to get logs', { error: error instanceof Error ? error.message : 'Unknown error' }, req.requestId)
    res.status(500).json({ error: 'Failed to retrieve logs' })
  }
})

app.get('/v1/logs/request/:requestId', async (req, res) => {
  const { requestId } = req.params
  logger.info(`Request logs requested: ${requestId}`, {}, req.requestId)
  
  try {
    const logs = logger.getRequestLogs(requestId)
    res.json({
      object: 'list',
      data: logs
    })
  } catch (error) {
    logger.error('Failed to get request logs', { error: error instanceof Error ? error.message : 'Unknown error' }, req.requestId)
    res.status(500).json({ error: 'Failed to retrieve request logs' })
  }
})

app.get('/v1/stats', async (req, res) => {
  logger.info('Stats requested', {}, req.requestId)
  
  try {
    const stats = logger.getStats()
    const toolStats = toolRegistry.getStats()
    
    res.json({
      logs: stats,
      tools: toolStats,
      uptime: process.uptime(),
      memory: process.memoryUsage()
    })
  } catch (error) {
    logger.error('Failed to get stats', { error: error instanceof Error ? error.message : 'Unknown error' }, req.requestId)
    res.status(500).json({ error: 'Failed to retrieve stats' })
  }
})

// Main chat completions endpoint
app.post('/v1/chat/completions', async (req, res) => {
  const { model, messages, max_tokens, temperature, stream, top_p, tools } = req.body
  const requestId = req.requestId
  const startTime = Date.now()

  logger.startRequest(requestId, model || 'unknown', 'POST /v1/chat/completions')

  try {
    // Validate request
    const validationResult = await validationSystem.validateRequest(req.body, requestId)
    if (!validationResult.valid) {
      logger.error('Request validation failed', { errors: validationResult.errors }, requestId)
      logger.endRequest(requestId, false, Date.now() - startTime)
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validationResult.errors,
        warnings: validationResult.warnings
      })
    }

    if (validationResult.warnings.length > 0) {
      logger.warning('Request validation warnings', { warnings: validationResult.warnings }, requestId)
    }

    // Ethics check for content
    const content = messages.map((m: any) => m.content).join('\n')
    const ethicsResult = await ethicsSystem.checkContent(content, requestId)
    if (!ethicsResult.passed) {
      logger.error('Ethics check failed', { risk: ethicsResult.overallRisk }, requestId)
      logger.endRequest(requestId, false, Date.now() - startTime)
      return res.status(403).json({ 
        error: 'Content policy violation', 
        risk: ethicsResult.overallRisk,
        details: ethicsResult.checks 
      })
    }

    // Resolve model
    const route = resolveModel(model)
    logger.modelMapping(model, route.zenModel || model, route.backend, requestId)

    if (route.backend === 'zen') {
      const zenModel = route.zenModel || model

      if (route.needsApiKey && !process.env.OPENCODE_API_KEY) {
        logger.error('API key required but not provided', { model }, requestId)
        logger.endRequest(requestId, false, Date.now() - startTime)
        return res.status(401).json({
          error: `Model "${model}" requires OPENCODE_API_KEY. Add it to .env or api.md`,
        })
      }

      try {
        if (stream) {
          res.setHeader('Content-Type', 'text/event-stream')
          res.setHeader('Cache-Control', 'no-cache')
          res.setHeader('Connection', 'keep-alive')
          res.setHeader('X-Request-ID', requestId)
          res.flushHeaders()

          const gen = callZenStream({
            model: zenModel,
            messages,
            max_tokens,
            temperature,
            top_p,
          })

          let chunkCount = 0
          for await (const chunk of gen) {
            const transformed = toOpenAIStreamChunk(chunk, model)
            if (transformed) {
              res.write(transformed)
              chunkCount++
            }
          }

          res.write(formatStreamDone())
          res.end()

          logger.success(`Streaming request completed`, { 
            chunks: chunkCount, 
            duration: Date.now() - startTime 
          }, requestId)
          logger.endRequest(requestId, true, Date.now() - startTime)

        } else {
          const zen = await callZen({
            model: zenModel,
            messages,
            max_tokens,
            temperature,
            top_p,
          })

          const openai = toOpenAI(zen)
          
          logger.success(`Non-streaming request completed`, { 
            tokens: zen.usage,
            duration: Date.now() - startTime 
          }, requestId)
          logger.endRequest(requestId, true, Date.now() - startTime, {
            prompt: zen.usage?.prompt_tokens || 0,
            completion: zen.usage?.completion_tokens || 0,
            total: zen.usage?.total_tokens || 0
          })

          return res.json(openai)
        }
      } catch (err: any) {
        logger.error('Zen API error', { error: err.message }, requestId)
        logger.endRequest(requestId, false, Date.now() - startTime)
        return res.status(502).json({ error: `Zen API error: ${err.message}` })
      }
    } else if (route.backend === 'local') {
      const localBase = process.env.LOCAL_BASE_URL || 'http://localhost:5001/v1'
      const localKey = process.env.LOCAL_API_KEY || ''

      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'X-Request-ID': requestId
        }
        if (localKey) headers['Authorization'] = `Bearer ${localKey}`

        const localRes = await fetch(`${localBase}/chat/completions`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ model, messages, max_tokens, temperature, stream, top_p, tools }),
        })

        if (!localRes.ok) {
          const text = await localRes.text()
          logger.error('Local API error', { status: localRes.status, text }, requestId)
          logger.endRequest(requestId, false, Date.now() - startTime)
          return res.status(localRes.status).json({ error: `Local API error: ${text}` })
        }

        if (stream) {
          res.setHeader('Content-Type', 'text/event-stream')
          res.setHeader('Cache-Control', 'no-cache')
          res.setHeader('Connection', 'keep-alive')
          res.setHeader('X-Request-ID', requestId)
          res.flushHeaders()

          const reader = localRes.body?.getReader()
          if (!reader) throw new Error('No response body')

          const decoder = new TextDecoder()
          let buffer = ''

          while (true) {
            const { done, value } = await reader.read()
            if (done) break
            buffer += decoder.decode(value, { stream: true })
            
            // Parse SSE format
            const lines = buffer.split('\n')
            buffer = lines.pop() || ''
            
            for (const line of lines) {
              if (line.trim().startsWith('data: ')) {
                res.write(line + '\n\n')
              }
            }
          }
          res.end()

          logger.success(`Local streaming request completed`, { duration: Date.now() - startTime }, requestId)
          logger.endRequest(requestId, true, Date.now() - startTime)

        } else {
          const data = await localRes.json()
          
          logger.success(`Local non-streaming request completed`, { duration: Date.now() - startTime }, requestId)
          logger.endRequest(requestId, true, Date.now() - startTime)

          return res.json(data)
        }
      } catch (err: any) {
        logger.error('Local API error', { error: err.message }, requestId)
        logger.endRequest(requestId, false, Date.now() - startTime)
        return res.status(502).json({ error: `Local API error: ${err.message}` })
      }
    } else {
      logger.error('Unknown model', { model }, requestId)
      logger.endRequest(requestId, false, Date.now() - startTime)
      return res.status(400).json({ error: `Unknown model: ${model}` })
    }
  } catch (error) {
    logger.error('Unexpected error', { error: error instanceof Error ? error.message : 'Unknown error' }, requestId)
    logger.endRequest(requestId, false, Date.now() - startTime)
    return res.status(500).json({ error: 'Internal server error' })
  }
})

// Start server
app.listen(PORT, () => {
  logger.info('🚀 Zen Bridge Server started', { port: PORT }, 'system')
  console.log(`\x1b[32m[bridge] 🚀 Enhanced Zen Bridge running on http://localhost:${PORT}\x1b[0m`)
  console.log(`\x1b[36m[bridge] 📊 Logging: Enabled with color-coded output\x1b[0m`)
  console.log(`\x1b[36m[bridge] 🛡️ Validation & Ethics: Enabled\x1b[0m`)
  console.log(`\x1b[36m[bridge] 🔧 Tool Registry: ${toolRegistry.getAll().length} tools registered\x1b[0m`)
  console.log(`\x1b[36m[bridge] 🔌 MCP Integration: Ready\x1b[0m`)
  console.log(`\x1b[36m[bridge] 🤖 DeepAgent Integration: ${deepAgentIntegration.getAllAgents().length} agents available\x1b[0m`)
  console.log(`\x1b[36m[bridge] 📋 Available Models: ${getAllModels().length} models\x1b[0m`)
  console.log(`\x1b[36m[bridge] 🎯 Model Mapping: Popular names → Zen free models\x1b[0m`)
  console.log(`\x1b[36m[bridge] 🌐 OpenAI Compatible: Full API spec compliance\x1b[0m`)
  console.log(`\x1b[33m[bridge] 📝 Request Tracking: Each request gets unique ID\x1b[0m`)
  console.log(`\x1b[33m[bridge] ⚡ Streaming: SSE format supported\x1b[0m`)
  console.log(`\x1b[33m[bridge] 🔐 Security: Content validation and ethics checks\x1b[0m`)
  console.log(`\x1b[32m[bridge] ✅ All systems operational\x1b[0m`)
  console.log()
})