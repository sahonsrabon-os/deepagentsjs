export interface ToolDefinition {
  name: string
  description: string
  parameters: {
    type: 'object'
    properties: Record<string, any>
    required?: string[]
  }
  permission: 'allow' | 'deny' | 'ask'
  category?: 'code' | 'web' | 'file' | 'system' | 'mcp'
  handler?: (args: any, context?: any) => Promise<any>
}

export interface ToolExecutionResult {
  success: boolean
  result?: any
  error?: string
  duration: number
}

class ToolRegistry {
  private tools: Map<string, ToolDefinition> = new Map()
  private executionStats: Map<string, { count: number; success: number; failure: number; totalTime: number }> = new Map()

  register(tool: ToolDefinition): void {
    this.tools.set(tool.name, tool)
    this.executionStats.set(tool.name, { count: 0, success: 0, failure: 0, totalTime: 0 })
  }

  unregister(name: string): boolean {
    return this.tools.delete(name)
  }

  get(name: string): ToolDefinition | undefined {
    return this.tools.get(name)
  }

  getAll(): ToolDefinition[] {
    return Array.from(this.tools.values())
  }

  getByCategory(category: string): ToolDefinition[] {
    return this.getAll().filter(tool => tool.category === category)
  }

  async execute(name: string, args: any, context?: any): Promise<ToolExecutionResult> {
    const startTime = Date.now()
    const tool = this.get(name)

    if (!tool) {
      return {
        success: false,
        error: `Tool not found: ${name}`,
        duration: Date.now() - startTime
      }
    }

    if (tool.permission === 'deny') {
      return {
        success: false,
        error: `Tool ${name} is not allowed`,
        duration: Date.now() - startTime
      }
    }

    if (tool.permission === 'ask') {
      // In a real implementation, this would prompt the user
      return {
        success: false,
        error: `Tool ${name} requires user approval`,
        duration: Date.now() - startTime
      }
    }

    if (!tool.handler) {
      return {
        success: false,
        error: `Tool ${name} has no handler`,
        duration: Date.now() - startTime
      }
    }

    try {
      const result = await tool.handler(args, context)
      const duration = Date.now() - startTime

      // Update stats
      const stats = this.executionStats.get(name)!
      stats.count++
      stats.success++
      stats.totalTime += duration

      return {
        success: true,
        result,
        duration
      }
    } catch (error) {
      const duration = Date.now() - startTime

      // Update stats
      const stats = this.executionStats.get(name)!
      stats.count++
      stats.failure++
      stats.totalTime += duration

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        duration
      }
    }
  }

  getStats(name?: string) {
    if (name) {
      return this.executionStats.get(name)
    }
    
    const stats: Record<string, any> = {}
    for (const [toolName, toolStats] of this.executionStats.entries()) {
      stats[toolName] = {
        ...toolStats,
        avgDuration: toolStats.count > 0 ? toolStats.totalTime / toolStats.count : 0,
        successRate: toolStats.count > 0 ? (toolStats.success / toolStats.count) * 100 : 0
      }
    }
    return stats
  }

  clearStats(): void {
    this.executionStats.clear()
    this.tools.forEach((_, name) => {
      this.executionStats.set(name, { count: 0, success: 0, failure: 0, totalTime: 0 })
    })
  }
}

// Export singleton instance
export const toolRegistry = new ToolRegistry()

// Register built-in tools
toolRegistry.register({
  name: 'web_search',
  description: 'Search the web for information',
  parameters: {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'Search query' },
      num_results: { type: 'number', description: 'Number of results to return' }
    },
    required: ['query']
  },
  permission: 'allow',
  category: 'web',
  handler: async (args) => {
    // Placeholder implementation
    return { results: [`Web search results for: ${args.query}`] }
  }
})

toolRegistry.register({
  name: 'file_read',
  description: 'Read file contents',
  parameters: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'File path' },
      offset: { type: 'number', description: 'Starting line number' },
      limit: { type: 'number', description: 'Number of lines to read' }
    },
    required: ['path']
  },
  permission: 'ask',
  category: 'file',
  handler: async (args) => {
    // Placeholder implementation
    return { content: `File contents from ${args.path}` }
  }
})

toolRegistry.register({
  name: 'file_write',
  description: 'Write content to a file',
  parameters: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'File path' },
      content: { type: 'string', description: 'Content to write' }
    },
    required: ['path', 'content']
  },
  permission: 'ask',
  category: 'file',
  handler: async (args) => {
    // Placeholder implementation
    return { success: true, path: args.path }
  }
})

toolRegistry.register({
  name: 'bash_execute',
  description: 'Execute shell commands',
  parameters: {
    type: 'object',
    properties: {
      command: { type: 'string', description: 'Shell command to execute' },
      timeout: { type: 'number', description: 'Timeout in milliseconds' }
    },
    required: ['command']
  },
  permission: 'ask',
  category: 'system',
  handler: async (args) => {
    // Placeholder implementation
    return { stdout: `Command output: ${args.command}`, stderr: '', exitCode: 0 }
  }
})

toolRegistry.register({
  name: 'code_edit',
  description: 'Edit code using exact string replacement',
  parameters: {
    type: 'object',
    properties: {
      filePath: { type: 'string', description: 'Path to file' },
      oldString: { type: 'string', description: 'String to replace' },
      newString: { type: 'string', description: 'Replacement string' }
    },
    required: ['filePath', 'oldString', 'newString']
  },
  permission: 'ask',
  category: 'code',
  handler: async (args) => {
    // Placeholder implementation
    return { success: true, filePath: args.filePath }
  }
})