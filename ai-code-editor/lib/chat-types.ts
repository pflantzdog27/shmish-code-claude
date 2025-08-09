// Chat message types and utilities

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: number
  isStreaming?: boolean
  usage?: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
  model?: string
  provider?: 'anthropic' | 'openai'
}

export interface ChatSession {
  id: string
  title: string
  messages: ChatMessage[]
  createdAt: number
  updatedAt: number
  projectId?: string
  model: string
  provider: 'anthropic' | 'openai'
  totalTokens: number
}

export interface ChatExport {
  session: ChatSession
  exportedAt: number
  version: '1.0'
}

export interface ModelOption {
  id: string
  name: string
  provider: 'anthropic' | 'openai'
  description: string
  contextLength: number
  costPer1kTokens: {
    input: number
    output: number
  }
}

// Available AI models
export const AVAILABLE_MODELS: ModelOption[] = [
  {
    id: 'claude-3-5-sonnet-20241022',
    name: 'Claude 3.5 Sonnet',
    provider: 'anthropic',
    description: 'Most capable Claude model for coding and analysis',
    contextLength: 200000,
    costPer1kTokens: { input: 0.003, output: 0.015 }
  },
  {
    id: 'claude-3-haiku-20240307',
    name: 'Claude 3 Haiku',
    provider: 'anthropic',
    description: 'Fast and cost-effective for simple tasks',
    contextLength: 200000,
    costPer1kTokens: { input: 0.00025, output: 0.00125 }
  },
  {
    id: 'gpt-4o',
    name: 'GPT-4o',
    provider: 'openai',
    description: 'Latest GPT-4 with improved capabilities',
    contextLength: 128000,
    costPer1kTokens: { input: 0.005, output: 0.015 }
  },
  {
    id: 'gpt-4o-mini',
    name: 'GPT-4o Mini',
    provider: 'openai',
    description: 'Affordable and intelligent small model',
    contextLength: 128000,
    costPer1kTokens: { input: 0.00015, output: 0.0006 }
  },
  {
    id: 'gpt-3.5-turbo',
    name: 'GPT-3.5 Turbo',
    provider: 'openai',
    description: 'Fast and capable for most tasks',
    contextLength: 16385,
    costPer1kTokens: { input: 0.0005, output: 0.0015 }
  }
]

// Utility functions
export function generateMessageId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

export function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

export function createMessage(
  role: ChatMessage['role'],
  content: string,
  options: Partial<ChatMessage> = {}
): ChatMessage {
  return {
    id: generateMessageId(),
    role,
    content,
    timestamp: Date.now(),
    ...options
  }
}

export function createSession(
  title: string,
  model: string,
  provider: 'anthropic' | 'openai',
  projectId?: string
): ChatSession {
  return {
    id: generateSessionId(),
    title,
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    projectId,
    model,
    provider,
    totalTokens: 0
  }
}

export function calculateSessionTokens(session: ChatSession): number {
  return session.messages.reduce((total, message) => {
    return total + (message.usage?.totalTokens || 0)
  }, 0)
}

export function estimateCost(tokens: number, model: ModelOption): number {
  // Simple estimation assuming equal input/output split
  const avgCost = (model.costPer1kTokens.input + model.costPer1kTokens.output) / 2
  return (tokens / 1000) * avgCost
}

export function formatTokens(tokens: number): string {
  if (tokens < 1000) {
    return tokens.toString()
  }
  return (tokens / 1000).toFixed(1) + 'K'
}

export function formatCost(cost: number): string {
  if (cost < 0.001) {
    return '<$0.001'
  }
  return '$' + cost.toFixed(3)
}

export function generateChatTitle(firstMessage: string): string {
  // Generate a title from the first user message
  const cleaned = firstMessage.trim().replace(/\n/g, ' ')
  if (cleaned.length <= 50) {
    return cleaned
  }
  return cleaned.substring(0, 47) + '...'
}

export function exportChatSession(session: ChatSession): ChatExport {
  return {
    session,
    exportedAt: Date.now(),
    version: '1.0'
  }
}

export function getModelById(modelId: string): ModelOption | undefined {
  return AVAILABLE_MODELS.find(model => model.id === modelId)
}

export function getModelsByProvider(provider: 'anthropic' | 'openai'): ModelOption[] {
  return AVAILABLE_MODELS.filter(model => model.provider === provider)
}