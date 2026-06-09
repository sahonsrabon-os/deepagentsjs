export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  SUCCESS = 'SUCCESS',
  WARNING = 'WARNING',
  ERROR = 'ERROR'
}

export interface LogEntry {
  timestamp: string
  level: LogLevel
  message: string
  context?: Record<string, any>
  requestId?: string
  model?: string
  duration?: number
}

class Logger {
  private logs: LogEntry[] = []
  private requestMap: Map<string, LogEntry[]> = new Map()

  private formatTimestamp(): string {
    return new Date().toISOString()
  }

  private getColorForLevel(level: LogLevel): string {
    const colors = {
      [LogLevel.DEBUG]: '\x1b[36m',      // Cyan
      [LogLevel.INFO]: '\x1b[34m',       // Blue
      [LogLevel.SUCCESS]: '\x1b[32m',    // Green
      [LogLevel.WARNING]: '\x1b[33m',    // Yellow
      [LogLevel.ERROR]: '\x1b[31m'       // Red
    }
    return colors[level] || '\x1b[0m'
  }

  private resetColor(): string {
    return '\x1b[0m'
  }

  log(level: LogLevel, message: string, context?: Record<string, any>, requestId?: string): void {
    const entry: LogEntry = {
      timestamp: this.formatTimestamp(),
      level,
      message,
      context,
      requestId
    }

    this.logs.push(entry)

    if (requestId) {
      if (!this.requestMap.has(requestId)) {
        this.requestMap.set(requestId, [])
      }
      this.requestMap.get(requestId)!.push(entry)
    }

    // Console output with colors
    const color = this.getColorForLevel(level)
    const reset = this.resetColor()
    
    let consoleMessage = `${color}[${entry.timestamp}] [${level}]${reset} ${message}`
    
    if (requestId) {
      consoleMessage += ` ${color}(Request: ${requestId})${reset}`
    }
    
    if (context) {
      consoleMessage += ` ${color}Context: ${JSON.stringify(context)}${reset}`
    }

    console.log(consoleMessage)
  }

  debug(message: string, context?: Record<string, any>, requestId?: string): void {
    this.log(LogLevel.DEBUG, message, context, requestId)
  }

  info(message: string, context?: Record<string, any>, requestId?: string): void {
    this.log(LogLevel.INFO, message, context, requestId)
  }

  success(message: string, context?: Record<string, any>, requestId?: string): void {
    this.log(LogLevel.SUCCESS, message, context, requestId)
  }

  warning(message: string, context?: Record<string, any>, requestId?: string): void {
    this.log(LogLevel.WARNING, message, context, requestId)
  }

  error(message: string, context?: Record<string, any>, requestId?: string): void {
    this.log(LogLevel.ERROR, message, context, requestId)
  }

  // Request-specific logging
  startRequest(requestId: string, model: string, method: string): void {
    this.info(`🚀 Request started`, { model, method }, requestId)
  }

  endRequest(requestId: string, success: boolean, duration: number, tokens?: { prompt: number; completion: number; total: number }): void {
    const level = success ? LogLevel.SUCCESS : LogLevel.ERROR
    const message = success ? '✅ Request completed successfully' : '❌ Request failed'
    
    this.log(level, message, { 
      duration: `${duration}ms`,
      ...(tokens && { tokens })
    }, requestId)
  }

  modelMapping(requestedModel: string, actualModel: string, backend: string, requestId: string): void {
    this.info(`🔄 Model mapping: ${requestedModel} → ${actualModel} (${backend})`, {}, requestId)
  }

  toolCall(toolName: string, args: any, requestId: string): void {
    this.info(`🔧 Tool called: ${toolName}`, { args }, requestId)
  }

  mcpAction(action: string, serverName: string, requestId: string): void {
    this.info(`🔌 MCP action: ${action} on ${serverName}`, {}, requestId)
  }

  agentAction(agentName: string, action: string, requestId: string): void {
    this.info(`🤖 Agent action: ${agentName} - ${action}`, {}, requestId)
  }

  validationError(field: string, value: any, reason: string, requestId: string): void {
    this.warning(`⚠️ Validation error: ${field}`, { value, reason }, requestId)
  }

  ethicsCheck(checkType: string, passed: boolean, details: string, requestId: string): void {
    const level = passed ? LogLevel.SUCCESS : LogLevel.WARNING
    this.log(level, `🛡️ Ethics check: ${checkType}`, { passed, details }, requestId)
  }

  // Get logs for a specific request
  getRequestLogs(requestId: string): LogEntry[] {
    return this.requestMap.get(requestId) || []
  }

  // Get all logs
  getAllLogs(): LogEntry[] {
    return this.logs
  }

  // Get recent logs
  getRecentLogs(count: number = 50): LogEntry[] {
    return this.logs.slice(-count)
  }

  // Clear logs
  clearLogs(): void {
    this.logs = []
    this.requestMap.clear()
  }

  // Get statistics
  getStats(): {
    total: number
    byLevel: Record<LogLevel, number>
    successRate: number
    avgDuration: number
  } {
    const total = this.logs.length
    const byLevel: Record<LogLevel, number> = {
      [LogLevel.DEBUG]: 0,
      [LogLevel.INFO]: 0,
      [LogLevel.SUCCESS]: 0,
      [LogLevel.WARNING]: 0,
      [LogLevel.ERROR]: 0
    }

    let successCount = 0
    let totalDuration = 0
    let durationCount = 0

    for (const log of this.logs) {
      byLevel[log.level]++
      
      if (log.level === LogLevel.SUCCESS) successCount++
      if (log.duration) {
        totalDuration += log.duration
        durationCount++
      }
    }

    return {
      total,
      byLevel,
      successRate: total > 0 ? (successCount / total) * 100 : 0,
      avgDuration: durationCount > 0 ? totalDuration / durationCount : 0
    }
  }
}

// Export singleton instance
export const logger = new Logger()