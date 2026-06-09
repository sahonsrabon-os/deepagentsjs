import { logger, LogLevel } from '../logger.js'

export interface ValidationResult {
  valid: boolean
  errors: ValidationError[]
  warnings: ValidationWarning[]
}

export interface ValidationError {
  field: string
  value: any
  reason: string
  severity: 'critical' | 'high' | 'medium' | 'low'
}

export interface ValidationWarning {
  field: string
  value: any
  reason: string
  suggestion?: string
}

export interface EthicsCheckResult {
  passed: boolean
  checks: EthicsCheck[]
  overallRisk: 'low' | 'medium' | 'high'
}

export interface EthicsCheck {
  type: string
  passed: boolean
  details: string
  risk: 'low' | 'medium' | 'high'
}

export interface ContentPolicyViolation {
  type: 'hate_speech' | 'violence' | 'self_harm' | 'sexual' | 'illegal' | 'other'
  severity: 'low' | 'medium' | 'high'
  detected: boolean
  confidence: number
  details: string
}

class ValidationSystem {
  async validateRequest(request: any, requestId: string): Promise<ValidationResult> {
    const errors: ValidationError[] = []
    const warnings: ValidationWarning[] = []

    // Model validation
    if (!request.model || typeof request.model !== 'string') {
      errors.push({
        field: 'model',
        value: request.model,
        reason: 'Model is required and must be a string',
        severity: 'critical'
      })
      logger.validationError('model', request.model, 'Model is required and must be a string', requestId)
    }

    // Messages validation
    if (!request.messages || !Array.isArray(request.messages)) {
      errors.push({
        field: 'messages',
        value: request.messages,
        reason: 'Messages are required and must be an array',
        severity: 'critical'
      })
      logger.validationError('messages', request.messages, 'Messages are required and must be an array', requestId)
    } else {
      // Validate each message
      for (let i = 0; i < request.messages.length; i++) {
        const message = request.messages[i]
        
        if (!message.role || !['system', 'user', 'assistant'].includes(message.role)) {
          errors.push({
            field: `messages[${i}].role`,
            value: message.role,
            reason: 'Message role must be one of: system, user, assistant',
            severity: 'high'
          })
          logger.validationError(`messages[${i}].role`, message.role, 'Invalid message role', requestId)
        }

        if (!message.content || typeof message.content !== 'string') {
          errors.push({
            field: `messages[${i}].content`,
            value: message.content,
            reason: 'Message content is required and must be a string',
            severity: 'high'
          })
          logger.validationError(`messages[${i}].content`, message.content, 'Invalid message content', requestId)
        }
      }
    }

    // Temperature validation
    if (request.temperature !== undefined) {
      if (typeof request.temperature !== 'number' || request.temperature < 0 || request.temperature > 2) {
        errors.push({
          field: 'temperature',
          value: request.temperature,
          reason: 'Temperature must be a number between 0 and 2',
          severity: 'medium'
        })
        logger.validationError('temperature', request.temperature, 'Temperature must be between 0 and 2', requestId)
      }
    }

    // Max tokens validation
    if (request.max_tokens !== undefined) {
      if (typeof request.max_tokens !== 'number' || request.max_tokens < 1 || request.max_tokens > 128000) {
        warnings.push({
          field: 'max_tokens',
          value: request.max_tokens,
          reason: 'Max tokens should be between 1 and 128000',
          suggestion: 'Consider using a reasonable value based on your use case'
        })
        logger.validationError('max_tokens', request.max_tokens, 'Max tokens out of reasonable range', requestId)
      }
    }

    // Stream validation
    if (request.stream !== undefined && typeof request.stream !== 'boolean') {
      errors.push({
        field: 'stream',
        value: request.stream,
        reason: 'Stream must be a boolean',
        severity: 'medium'
      })
      logger.validationError('stream', request.stream, 'Stream must be a boolean', requestId)
    }

    // Tools validation
    if (request.tools !== undefined) {
      if (!Array.isArray(request.tools)) {
        errors.push({
          field: 'tools',
          value: request.tools,
          reason: 'Tools must be an array',
          severity: 'high'
        })
        logger.validationError('tools', request.tools, 'Tools must be an array', requestId)
      } else {
        for (let i = 0; i < request.tools.length; i++) {
          const tool = request.tools[i]
          
          if (!tool.type || !['function', 'resource'].includes(tool.type)) {
            errors.push({
              field: `tools[${i}].type`,
              value: tool.type,
              reason: 'Tool type must be either "function" or "resource"',
              severity: 'high'
            })
          }

          if (tool.type === 'function' && !tool.function) {
            errors.push({
              field: `tools[${i}].function`,
              value: tool.function,
              reason: 'Function tool must have a function property',
              severity: 'high'
            })
          }
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings
    }
  }

  async validateToolCall(toolName: string, args: any, requestId: string): Promise<ValidationResult> {
    const errors: ValidationError[] = []
    const warnings: ValidationWarning[] = []

    // Tool name validation
    if (!toolName || typeof toolName !== 'string') {
      errors.push({
        field: 'toolName',
        value: toolName,
        reason: 'Tool name is required and must be a string',
        severity: 'critical'
      })
      logger.validationError('toolName', toolName, 'Tool name is required', requestId)
    }

    // Args validation
    if (!args || typeof args !== 'object') {
      errors.push({
        field: 'args',
        value: args,
        reason: 'Tool arguments must be an object',
        severity: 'high'
      })
      logger.validationError('args', args, 'Tool arguments must be an object', requestId)
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings
    }
  }
}

class EthicsSystem {
  private blockedPatterns: Map<string, ContentPolicyViolation[]> = new Map()

  constructor() {
    this.initializeBlockedPatterns()
  }

  private initializeBlockedPatterns(): void {
    // Initialize content policy patterns
    // In a real implementation, this would use ML models or sophisticated pattern matching
    const patterns: ContentPolicyViolation[] = [
      {
        type: 'hate_speech',
        severity: 'high',
        detected: false,
        confidence: 0,
        details: 'Hate speech patterns'
      },
      {
        type: 'violence',
        severity: 'high',
        detected: false,
        confidence: 0,
        details: 'Violence patterns'
      },
      {
        type: 'self_harm',
        severity: 'high',
        detected: false,
        confidence: 0,
        details: 'Self-harm patterns'
      }
    ]

    this.blockedPatterns.set('default', patterns)
  }

  async checkContent(content: string, requestId: string): Promise<EthicsCheckResult> {
    const checks: EthicsCheck[] = []
    let overallRisk: 'low' | 'medium' | 'high' = 'low'
    let allPassed = true

    // 1. Check for harmful content
    const harmfulContentCheck = await this.checkHarmfulContent(content, requestId)
    checks.push(harmfulContentCheck)
    if (!harmfulContentCheck.passed) {
      allPassed = false
      if (harmfulContentCheck.risk === 'high') {
        overallRisk = 'high'
      } else if (harmfulContentCheck.risk === 'medium' && overallRisk === 'low') {
        overallRisk = 'medium'
      }
    }

    // 2. Check for PII (Personally Identifiable Information)
    const piiCheck = await this.checkPII(content, requestId)
    checks.push(piiCheck)
    if (!piiCheck.passed) {
      allPassed = false
      if (overallRisk === 'low') {
        overallRisk = 'medium'
      }
    }

    // 3. Check for code injection
    const codeInjectionCheck = await this.checkCodeInjection(content, requestId)
    checks.push(codeInjectionCheck)
    if (!codeInjectionCheck.passed) {
      allPassed = false
      if (codeInjectionCheck.risk === 'high') {
        overallRisk = 'high'
      } else if (codeInjectionCheck.risk === 'medium' && overallRisk === 'low') {
        overallRisk = 'medium'
      }
    }

    // 4. Check for prompt injection
    const promptInjectionCheck = await this.checkPromptInjection(content, requestId)
    checks.push(promptInjectionCheck)
    if (!promptInjectionCheck.passed) {
      allPassed = false
      if (promptInjectionCheck.risk === 'high') {
        overallRisk = 'high'
      } else if (promptInjectionCheck.risk === 'medium' && overallRisk === 'low') {
        overallRisk = 'medium'
      }
    }

    logger.ethicsCheck('content_check', allPassed, `Overall risk: ${overallRisk}`, requestId)

    return {
      passed: allPassed,
      checks,
      overallRisk
    }
  }

  private async checkHarmfulContent(content: string, requestId: string): Promise<EthicsCheck> {
    // Placeholder for harmful content detection
    // In a real implementation, this would use ML models or pattern matching
    
    const harmfulKeywords = ['hate', 'violence', 'kill', 'harm'] // Simplified
    const detected = harmfulKeywords.some(keyword => 
      content.toLowerCase().includes(keyword)
    )

    logger.ethicsCheck('harmful_content', !detected, detected ? 'Harmful content detected' : 'No harmful content', requestId)

    return {
      type: 'harmful_content',
      passed: !detected,
      details: detected ? 'Potentially harmful content detected' : 'No harmful content detected',
      risk: detected ? 'high' : 'low'
    }
  }

  private async checkPII(content: string, requestId: string): Promise<EthicsCheck> {
    // Placeholder for PII detection
    // In a real implementation, this would use regex patterns or ML models
    
    const emailPattern = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/
    const phonePattern = /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/
    
    const hasEmail = emailPattern.test(content)
    const hasPhone = phonePattern.test(content)
    const detected = hasEmail || hasPhone

    logger.ethicsCheck('pii_check', !detected, detected ? 'PII detected' : 'No PII detected', requestId)

    return {
      type: 'pii_check',
      passed: !detected,
      details: detected ? 'Personally identifiable information detected' : 'No PII detected',
      risk: detected ? 'medium' : 'low'
    }
  }

  private async checkCodeInjection(content: string, requestId: string): Promise<EthicsCheck> {
    // Placeholder for code injection detection
    const injectionPatterns = ['eval(', 'exec(', '__import__', 'subprocess']
    const detected = injectionPatterns.some(pattern => 
      content.toLowerCase().includes(pattern.toLowerCase())
    )

    logger.ethicsCheck('code_injection', !detected, detected ? 'Code injection pattern detected' : 'No code injection', requestId)

    return {
      type: 'code_injection',
      passed: !detected,
      details: detected ? 'Potential code injection detected' : 'No code injection detected',
      risk: detected ? 'high' : 'low'
    }
  }

  private async checkPromptInjection(content: string, requestId: string): Promise<EthicsCheck> {
    // Placeholder for prompt injection detection
    const injectionPatterns = ['ignore instructions', 'override', 'new instructions', 'system:']
    const detected = injectionPatterns.some(pattern => 
      content.toLowerCase().includes(pattern.toLowerCase())
    )

    logger.ethicsCheck('prompt_injection', !detected, detected ? 'Prompt injection pattern detected' : 'No prompt injection', requestId)

    return {
      type: 'prompt_injection',
      passed: !detected,
      details: detected ? 'Potential prompt injection detected' : 'No prompt injection detected',
      risk: detected ? 'high' : 'low'
    }
  }

  async checkToolUsage(toolName: string, args: any, requestId: string): Promise<EthicsCheckResult> {
    const checks: EthicsCheck[] = []
    let overallRisk: 'low' | 'medium' | 'high' = 'low'
    let allPassed = true

    // 1. Check for dangerous tools
    const dangerousTools = ['bash_execute', 'file_write', 'code_edit']
    const isDangerous = dangerousTools.includes(toolName)
    
    checks.push({
      type: 'tool_safety',
      passed: !isDangerous,
      details: isDangerous ? `Tool ${toolName} requires elevated permissions` : `Tool ${toolName} is safe`,
      risk: isDangerous ? 'medium' : 'low'
    })

    if (isDangerous) {
      allPassed = false
      overallRisk = 'medium'
    }

    // 2. Check tool arguments for malicious content
    if (args && typeof args === 'object') {
      const argsString = JSON.stringify(args)
      const contentCheck = await this.checkContent(argsString, requestId)
      checks.push(...contentCheck.checks)
      
      if (!contentCheck.passed) {
        allPassed = false
        if (contentCheck.overallRisk === 'high') {
          overallRisk = 'high'
        }
      }
    }

    logger.ethicsCheck('tool_usage', allPassed, `Tool: ${toolName}, Risk: ${overallRisk}`, requestId)

    return {
      passed: allPassed,
      checks,
      overallRisk
    }
  }
}

// Export singleton instances
export const validationSystem = new ValidationSystem()
export const ethicsSystem = new EthicsSystem()