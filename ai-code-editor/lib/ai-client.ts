// Client-side utilities for calling AI APIs

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface AIClientConfig {
  baseUrl?: string
  provider?: 'anthropic' | 'openai'
}

export class AIClient {
  private baseUrl: string

  constructor(config: AIClientConfig = {}) {
    this.baseUrl = config.baseUrl || ''
  }

  // Stream chat responses
  async *streamChat(
    messages: ChatMessage[],
    options: {
      provider?: 'anthropic' | 'openai'
      maxTokens?: number
      temperature?: number
    } = {}
  ): AsyncGenerator<{ content: string; done: boolean; usage?: any }> {
    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages,
        stream: true,
        ...options,
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Chat request failed')
    }

    const reader = response.body?.getReader()
    if (!reader) throw new Error('No response body')

    const decoder = new TextDecoder()
    let buffer = ''

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6)
            if (data.trim() === '') continue

            try {
              const parsed = JSON.parse(data)
              if (parsed.type === 'chunk') {
                yield {
                  content: parsed.content,
                  done: parsed.done,
                  usage: parsed.usage
                }
              } else if (parsed.type === 'error') {
                throw new Error(parsed.error)
              }
            } catch (e) {
              console.warn('Failed to parse SSE data:', data)
            }
          }
        }
      }
    } finally {
      reader.releaseLock()
    }
  }

  // Non-streaming chat
  async chat(
    messages: ChatMessage[],
    options: {
      provider?: 'anthropic' | 'openai'
      maxTokens?: number
      temperature?: number
    } = {}
  ) {
    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages,
        stream: false,
        ...options,
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Chat request failed')
    }

    return await response.json()
  }

  // Code completion
  async complete(
    prompt: string,
    options: {
      provider?: 'anthropic' | 'openai'
      language?: string
      context?: string
      maxTokens?: number
      temperature?: number
    } = {}
  ) {
    const response = await fetch(`${this.baseUrl}/api/complete`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt,
        ...options,
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Completion request failed')
    }

    return await response.json()
  }

  // Code editing
  async edit(
    code: string,
    instruction: string,
    options: {
      provider?: 'anthropic' | 'openai'
      language?: string
      maxTokens?: number
      temperature?: number
    } = {}
  ) {
    const response = await fetch(`${this.baseUrl}/api/edit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        code,
        instruction,
        ...options,
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Edit request failed')
    }

    return await response.json()
  }
}

// Default export for convenience
export const aiClient = new AIClient()