// AI provider types and interfaces

export type AIProvider = 'anthropic' | 'openai'

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface CompletionRequest {
  provider?: AIProvider
  prompt: string
  language?: string
  context?: string
  maxTokens?: number
  temperature?: number
}

export interface ChatRequest {
  provider?: AIProvider
  messages: ChatMessage[]
  maxTokens?: number
  temperature?: number
  stream?: boolean
}

export interface EditRequest {
  provider?: AIProvider
  code: string
  instruction: string
  language?: string
  maxTokens?: number
  temperature?: number
}

export interface AIResponse {
  content: string
  usage?: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
}

export interface StreamResponse {
  content: string
  done: boolean
  usage?: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
}

export interface AIProviderConfig {
  anthropic?: {
    apiKey: string
    baseURL?: string
    model?: string
  }
  openai?: {
    apiKey: string
    baseURL?: string
    model?: string
  }
}

export interface RateLimitConfig {
  requests: number
  window: string
  identifier: string
}

export class AIError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
    public provider?: AIProvider
  ) {
    super(message)
    this.name = 'AIError'
  }
}

// Default models for each provider
export const DEFAULT_MODELS = {
  anthropic: 'claude-3-5-sonnet-20241022',
  openai: 'gpt-4o-mini'
} as const

// Default configurations
export const DEFAULT_CONFIG = {
  maxTokens: 4000,
  temperature: 0.7,
  stream: true
} as const

// Rate limit configurations
export const RATE_LIMITS = {
  chat: { requests: 20, window: '1m' },
  complete: { requests: 30, window: '1m' },
  edit: { requests: 15, window: '1m' }
} as const