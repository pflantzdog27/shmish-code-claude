// API validation utilities

import type { AIProvider, AIProviderConfig } from './ai-types'

export interface ValidationResult {
  isValid: boolean
  error?: string
  providers: AIProvider[]
}

// Validate environment variables and API keys
export function validateEnvironment(): ValidationResult {
  const errors: string[] = []
  const providers: AIProvider[] = []

  // Check Anthropic configuration
  const anthropicKey = process.env.ANTHROPIC_API_KEY
  if (anthropicKey) {
    if (!anthropicKey.startsWith('sk-ant-')) {
      errors.push('Invalid Anthropic API key format')
    } else {
      providers.push('anthropic')
    }
  }

  // Check OpenAI configuration
  const openaiKey = process.env.OPENAI_API_KEY
  if (openaiKey) {
    if (!openaiKey.startsWith('sk-')) {
      errors.push('Invalid OpenAI API key format')
    } else {
      providers.push('openai')
    }
  }

  // Check if at least one provider is configured
  if (providers.length === 0) {
    errors.push('No AI provider configured. Set ANTHROPIC_API_KEY or OPENAI_API_KEY')
  }

  return {
    isValid: errors.length === 0,
    error: errors.length > 0 ? errors.join('; ') : undefined,
    providers
  }
}

// Get AI provider configuration from environment
export function getAIConfig(): AIProviderConfig {
  const config: AIProviderConfig = {}

  // Anthropic configuration
  const anthropicKey = process.env.ANTHROPIC_API_KEY
  if (anthropicKey) {
    config.anthropic = {
      apiKey: anthropicKey,
      baseURL: process.env.ANTHROPIC_BASE_URL,
      model: process.env.ANTHROPIC_MODEL
    }
  }

  // OpenAI configuration
  const openaiKey = process.env.OPENAI_API_KEY
  if (openaiKey) {
    config.openai = {
      apiKey: openaiKey,
      baseURL: process.env.OPENAI_BASE_URL,
      model: process.env.OPENAI_MODEL
    }
  }

  return config
}

// Validate request body for different endpoints
export function validateChatRequest(body: any): { isValid: boolean; error?: string } {
  if (!body.messages || !Array.isArray(body.messages)) {
    return { isValid: false, error: 'Messages array is required' }
  }

  if (body.messages.length === 0) {
    return { isValid: false, error: 'At least one message is required' }
  }

  for (const message of body.messages) {
    if (!message.role || !message.content) {
      return { isValid: false, error: 'Each message must have role and content' }
    }

    if (!['user', 'assistant', 'system'].includes(message.role)) {
      return { isValid: false, error: 'Message role must be user, assistant, or system' }
    }

    if (typeof message.content !== 'string') {
      return { isValid: false, error: 'Message content must be a string' }
    }
  }

  // Validate optional parameters
  if (body.maxTokens !== undefined && (typeof body.maxTokens !== 'number' || body.maxTokens <= 0)) {
    return { isValid: false, error: 'maxTokens must be a positive number' }
  }

  if (body.temperature !== undefined && (typeof body.temperature !== 'number' || body.temperature < 0 || body.temperature > 2)) {
    return { isValid: false, error: 'temperature must be a number between 0 and 2' }
  }

  if (body.provider !== undefined && !['anthropic', 'openai'].includes(body.provider)) {
    return { isValid: false, error: 'provider must be anthropic or openai' }
  }

  return { isValid: true }
}

export function validateCompletionRequest(body: any): { isValid: boolean; error?: string } {
  if (!body.prompt || typeof body.prompt !== 'string') {
    return { isValid: false, error: 'prompt is required and must be a string' }
  }

  if (body.prompt.trim().length === 0) {
    return { isValid: false, error: 'prompt cannot be empty' }
  }

  // Validate optional parameters
  if (body.language !== undefined && typeof body.language !== 'string') {
    return { isValid: false, error: 'language must be a string' }
  }

  if (body.context !== undefined && typeof body.context !== 'string') {
    return { isValid: false, error: 'context must be a string' }
  }

  if (body.maxTokens !== undefined && (typeof body.maxTokens !== 'number' || body.maxTokens <= 0)) {
    return { isValid: false, error: 'maxTokens must be a positive number' }
  }

  if (body.temperature !== undefined && (typeof body.temperature !== 'number' || body.temperature < 0 || body.temperature > 2)) {
    return { isValid: false, error: 'temperature must be a number between 0 and 2' }
  }

  if (body.provider !== undefined && !['anthropic', 'openai'].includes(body.provider)) {
    return { isValid: false, error: 'provider must be anthropic or openai' }
  }

  return { isValid: true }
}

export function validateEditRequest(body: any): { isValid: boolean; error?: string } {
  if (!body.code || typeof body.code !== 'string') {
    return { isValid: false, error: 'code is required and must be a string' }
  }

  if (!body.instruction || typeof body.instruction !== 'string') {
    return { isValid: false, error: 'instruction is required and must be a string' }
  }

  if (body.code.trim().length === 0) {
    return { isValid: false, error: 'code cannot be empty' }
  }

  if (body.instruction.trim().length === 0) {
    return { isValid: false, error: 'instruction cannot be empty' }
  }

  // Validate optional parameters
  if (body.language !== undefined && typeof body.language !== 'string') {
    return { isValid: false, error: 'language must be a string' }
  }

  if (body.maxTokens !== undefined && (typeof body.maxTokens !== 'number' || body.maxTokens <= 0)) {
    return { isValid: false, error: 'maxTokens must be a positive number' }
  }

  if (body.temperature !== undefined && (typeof body.temperature !== 'number' || body.temperature < 0 || body.temperature > 2)) {
    return { isValid: false, error: 'temperature must be a number between 0 and 2' }
  }

  if (body.provider !== undefined && !['anthropic', 'openai'].includes(body.provider)) {
    return { isValid: false, error: 'provider must be anthropic or openai' }
  }

  return { isValid: true }
}

// Check if request method is allowed
export function validateMethod(request: Request, allowedMethods: string[]): boolean {
  return allowedMethods.includes(request.method)
}

// Create error response
export function createErrorResponse(message: string, status: number = 400): Response {
  return new Response(
    JSON.stringify({ error: message }),
    {
      status,
      headers: {
        'Content-Type': 'application/json',
      },
    }
  )
}

// Create success response
export function createSuccessResponse(data: any, status: number = 200): Response {
  return new Response(
    JSON.stringify(data),
    {
      status,
      headers: {
        'Content-Type': 'application/json',
      },
    }
  )
}