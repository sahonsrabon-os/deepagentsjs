import { logger } from '../logger.js'
import { toolRegistry } from '../tools/registry.js'

export type AgentMode = 'primary' | 'subagent'

export interface AgentConfig {
  name: string
  mode: AgentMode
  description: string
  model?: string
  temperature?: number
  maxSteps?: number
  permissions: {
    edit: 'allow' | 'deny' | 'ask'
    bash: 'allow' | 'deny' | 'ask'
    read: 'allow' | 'deny' | 'ask'
    tools?: 'allow' | 'deny' | 'ask'
  }
  capabilities?: string[]
}

export interface Task {
  id: string
  description: string
  agent?: string
  steps?: TaskStep[]
  status: 'pending' | 'in_progress' | 'completed' | 'failed'
  result?: any
  error?: string
  createdAt: Date
  startedAt?: Date
  completedAt?: Date
}

export interface TaskStep {
  id: string
  description: string
  type: 'llm' | 'tool' | 'subagent'
  agent?: string
  model?: string
  tool?: string
  toolArgs?: any
  subagent?: string
  subagentTask?: string
  status: 'pending' | 'in_progress' | 'completed' | 'failed'
  result?: any
  error?: string
}

class DeepAgentIntegration {
  private agents: Map<string, AgentConfig> = new Map()
  private tasks: Map<string, Task> = new Map()
  private activeTask: string | null = null

  constructor() {
    this.initializeBuiltInAgents()
  }

  private initializeBuiltInAgents(): void {
    // Primary Agents
    this.registerAgent({
      name: 'build',
      mode: 'primary',
      description: 'Full development access with all tools enabled',
      permissions: {
        edit: 'allow',
        bash: 'allow',
        read: 'allow',
        tools: 'allow'
      },
      capabilities: ['code', 'files', 'commands', 'web']
    })

    this.registerAgent({
      name: 'plan',
      mode: 'primary',
      description: 'Planning and analysis only, restricted from making changes',
      permissions: {
        edit: 'deny',
        bash: 'deny',
        read: 'allow',
        tools: 'deny'
      },
      capabilities: ['analysis', 'planning', 'code-reading']
    })

    // Subagents
    this.registerAgent({
      name: 'general',
      mode: 'subagent',
      description: 'General-purpose agent for multi-step tasks',
      permissions: {
        edit: 'allow',
        bash: 'allow',
        read: 'allow',
        tools: 'allow'
      },
      capabilities: ['multi-step', 'parallel', 'full-access']
    })

    this.registerAgent({
      name: 'explore',
      mode: 'subagent',
      description: 'Fast read-only agent for codebase exploration',
      permissions: {
        edit: 'deny',
        bash: 'deny',
        read: 'allow',
        tools: 'deny'
      },
      capabilities: ['fast', 'read-only', 'search']
    })

    this.registerAgent({
      name: 'scout',
      mode: 'subagent',
      description: 'Read-only agent for external docs and dependency research',
      permissions: {
        edit: 'deny',
        bash: 'deny',
        read: 'allow',
        tools: 'deny'
      },
      capabilities: ['research', 'docs', 'dependencies']
    })
  }

  registerAgent(config: AgentConfig): void {
    this.agents.set(config.name, config)
    logger.info(`Agent registered: ${config.name}`, { mode: config.mode, capabilities: config.capabilities })
  }

  unregisterAgent(name: string): boolean {
    return this.agents.delete(name)
  }

  getAgent(name: string): AgentConfig | undefined {
    return this.agents.get(name)
  }

  getAllAgents(): AgentConfig[] {
    return Array.from(this.agents.values())
  }

  getPrimaryAgents(): AgentConfig[] {
    return this.getAllAgents().filter(agent => agent.mode === 'primary')
  }

  getSubagents(): AgentConfig[] {
    return this.getAllAgents().filter(agent => agent.mode === 'subagent')
  }

  async createTask(description: string, agentName?: string): Promise<string> {
    const taskId = `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    
    const task: Task = {
      id: taskId,
      description,
      agent: agentName,
      status: 'pending',
      createdAt: new Date(),
      steps: []
    }

    this.tasks.set(taskId, task)
    logger.info(`Task created: ${taskId}`, { description, agent: agentName })
    
    return taskId
  }

  async executeTask(taskId: string, context?: any): Promise<Task> {
    const task = this.tasks.get(taskId)
    if (!task) {
      throw new Error(`Task not found: ${taskId}`)
    }

    this.activeTask = taskId
    task.status = 'in_progress'
    task.startedAt = new Date()
    
    logger.agentAction(task.agent || 'default', 'started_task', taskId)

    try {
      // 1. Plan the task
      const plan = await this.createPlan(task.description, task.agent, context)
      task.steps = plan.steps

      // 2. Execute each step
      for (const step of task.steps) {
        step.status = 'in_progress'
        logger.agentAction(task.agent || 'default', `executing_step: ${step.description}`, taskId)
        
        try {
          step.result = await this.executeStep(step, context)
          step.status = 'completed'
        } catch (error) {
          step.status = 'failed'
          step.error = error instanceof Error ? error.message : 'Unknown error'
          logger.error(`Step failed: ${step.description}`, { error: step.error }, taskId)
          throw error
        }
      }

      task.status = 'completed'
      task.completedAt = new Date()
      task.result = { success: true, stepsCompleted: task.steps.length }
      
      logger.agentAction(task.agent || 'default', 'completed_task', taskId)
      
    } catch (error) {
      task.status = 'failed'
      task.error = error instanceof Error ? error.message : 'Unknown error'
      task.completedAt = new Date()
      
      logger.error(`Task failed: ${task.description}`, { error: task.error }, taskId)
    }

    this.activeTask = null
    return task
  }

  private async createPlan(description: string, agentName?: string, context?: any): Promise<{ steps: TaskStep[] }> {
    const agent = agentName ? this.getAgent(agentName) : this.getPrimaryAgents()[0]
    
    logger.agentAction(agent?.name || 'default', 'creating_plan', this.activeTask || 'unknown')

    // Placeholder for plan creation using LLM
    const steps: TaskStep[] = [
      {
        id: `step_${Date.now()}_1`,
        description: 'Analyze the request',
        type: 'llm',
        status: 'pending'
      },
      {
        id: `step_${Date.now()}_2`,
        description: 'Execute necessary actions',
        type: 'tool',
        tool: 'web_search',
        toolArgs: { query: description },
        status: 'pending'
      }
    ]

    return { steps }
  }

  private async executeStep(step: TaskStep, context?: any): Promise<any> {
    switch (step.type) {
      case 'llm':
        return await this.executeLLMStep(step, context)
      case 'tool':
        return await this.executeToolStep(step, context)
      case 'subagent':
        return await this.executeSubagentStep(step, context)
      default:
        throw new Error(`Unknown step type: ${step.type}`)
    }
  }

  private async executeLLMStep(step: TaskStep, context?: any): Promise<any> {
    // Placeholder for LLM call
    logger.agentAction(step.agent || 'default', `llm_call: ${step.description}`, this.activeTask || 'unknown')
    
    return {
      response: `LLM response for: ${step.description}`
    }
  }

  private async executeToolStep(step: TaskStep, context?: any): Promise<any> {
    if (!step.tool) {
      throw new Error('Tool step missing tool name')
    }

    logger.agentAction(step.agent || 'default', `tool_call: ${step.tool}`, this.activeTask || 'unknown')
    
    const result = await toolRegistry.execute(step.tool, step.toolArgs || {}, context)
    
    if (!result.success) {
      throw new Error(result.error)
    }
    
    return result.result
  }

  private async executeSubagentStep(step: TaskStep, context?: any): Promise<any> {
    if (!step.subagent) {
      throw new Error('Subagent step missing subagent name')
    }

    if (!step.subagentTask) {
      throw new Error('Subagent step missing task description')
    }

    logger.agentAction(step.agent || 'default', `subagent_call: ${step.subagent}`, this.activeTask || 'unknown')
    
    const taskId = await this.createTask(step.subagentTask, step.subagent)
    return await this.executeTask(taskId, context)
  }

  getTask(taskId: string): Task | undefined {
    return this.tasks.get(taskId)
  }

  getAllTasks(): Task[] {
    return Array.from(this.tasks.values())
  }

  getActiveTask(): Task | undefined {
    return this.activeTask ? this.tasks.get(this.activeTask) : undefined
  }

  async cancelTask(taskId: string): Promise<boolean> {
    const task = this.tasks.get(taskId)
    if (!task) return false

    if (task.status === 'completed' || task.status === 'failed') {
      return false
    }

    task.status = 'failed'
    task.error = 'Task cancelled by user'
    task.completedAt = new Date()
    
    logger.agentAction(task.agent || 'default', 'cancelled_task', taskId)
    
    return true
  }
}

// Export singleton instance
export const deepAgentIntegration = new DeepAgentIntegration()