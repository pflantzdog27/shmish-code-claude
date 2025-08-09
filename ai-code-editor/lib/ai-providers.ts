// AI provider implementations

import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'
import type {
  AIProvider,
  ChatMessage,
  ChatRequest,
  CompletionRequest,
  EditRequest,
  AIResponse,
  StreamResponse,
  AIProviderConfig
} from './ai-types'
import { AIError, DEFAULT_MODELS } from './ai-types'

export class AIProviders {
  private anthropic?: Anthropic
  private openai?: OpenAI
  private config: AIProviderConfig

  constructor(config: AIProviderConfig) {
    this.config = config

    if (config.anthropic?.apiKey) {
      this.anthropic = new Anthropic({
        apiKey: config.anthropic.apiKey,
        baseURL: config.anthropic.baseURL
      })
    }

    if (config.openai?.apiKey) {
      this.openai = new OpenAI({
        apiKey: config.openai.apiKey,
        baseURL: config.openai.baseURL
      })
    }
  }

  private getProvider(preferredProvider?: AIProvider): AIProvider {
    if (preferredProvider && this.isProviderAvailable(preferredProvider)) {
      return preferredProvider
    }

    // Default fallback order
    if (this.anthropic) return 'anthropic'
    if (this.openai) return 'openai'

    throw new AIError('No AI provider configured', 500)
  }

  private isProviderAvailable(provider: AIProvider): boolean {
    switch (provider) {
      case 'anthropic':
        return !!this.anthropic
      case 'openai':
        return !!this.openai
      default:
        return false
    }
  }

  private getModel(provider: AIProvider): string {
    switch (provider) {
      case 'anthropic':
        return this.config.anthropic?.model || DEFAULT_MODELS.anthropic
      case 'openai':
        return this.config.openai?.model || DEFAULT_MODELS.openai
      default:
        throw new AIError(`Unsupported provider: ${provider}`, 400)
    }
  }

  async chat(request: ChatRequest): Promise<AIResponse> {
    const provider = this.getProvider(request.provider)
    const model = this.getModel(provider)

    try {
      switch (provider) {
        case 'anthropic':
          return await this.chatWithAnthropic(request, model)
        case 'openai':
          return await this.chatWithOpenAI(request, model)
        default:
          throw new AIError(`Unsupported provider: ${provider}`, 400, provider)
      }
    } catch (error) {
      if (error instanceof AIError) throw error
      throw new AIError(
        `Chat request failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        500,
        provider
      )
    }
  }

  async *chatStream(request: ChatRequest): AsyncGenerator<StreamResponse> {
    const provider = this.getProvider(request.provider)
    const model = this.getModel(provider)

    try {
      switch (provider) {
        case 'anthropic':
          yield* this.chatStreamWithAnthropic(request, model)
          break
        case 'openai':
          yield* this.chatStreamWithOpenAI(request, model)
          break
        default:
          throw new AIError(`Unsupported provider: ${provider}`, 400, provider)
      }
    } catch (error) {
      if (error instanceof AIError) throw error
      throw new AIError(
        `Chat stream failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        500,
        provider
      )
    }
  }

  async complete(request: CompletionRequest): Promise<AIResponse> {
    const provider = this.getProvider(request.provider)
    const model = this.getModel(provider)

    const systemPrompt = `You are an expert code completion assistant. Complete the following code based on the context and language. Only provide the completion, not the full code.

Language: ${request.language || 'auto-detect'}
${request.context ? `Context: ${request.context}` : ''}`

    const chatRequest: ChatRequest = {
      provider,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: request.prompt }
      ],
      maxTokens: request.maxTokens,
      temperature: request.temperature
    }

    return await this.chat(chatRequest)
  }

  async edit(request: EditRequest): Promise<AIResponse> {
    const provider = this.getProvider(request.provider)
    const model = this.getModel(provider)

    const systemPrompt = `You are an expert code editor. Modify the provided code according to the instruction. Return only the modified code, maintaining the original structure and style.

Language: ${request.language || 'auto-detect'}
Instruction: ${request.instruction}`

    const chatRequest: ChatRequest = {
      provider,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Code to modify:\n\n${request.code}` }
      ],
      maxTokens: request.maxTokens,
      temperature: request.temperature
    }

    return await this.chat(chatRequest)
  }

  private async chatWithAnthropic(request: ChatRequest, model: string): Promise<AIResponse> {
    if (!this.anthropic) {
      throw new AIError('Anthropic client not initialized', 500, 'anthropic')
    }

    const systemMessage = request.messages.find(m => m.role === 'system')
    const messages = request.messages.filter(m => m.role !== 'system')

    const response = await this.anthropic.messages.create({
      model,
      max_tokens: request.maxTokens || 4000,
      temperature: request.temperature || 0.7,
      system: systemMessage?.content,
      messages: messages.map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content
      }))
    })

    const content = response.content
      .filter(block => block.type === 'text')
      .map(block => (block as any).text)
      .join('')

    return {
      content,
      usage: {
        promptTokens: response.usage.input_tokens,
        completionTokens: response.usage.output_tokens,
        totalTokens: response.usage.input_tokens + response.usage.output_tokens
      }
    }
  }

  private async *chatStreamWithAnthropic(
    request: ChatRequest,
    model: string
  ): AsyncGenerator<StreamResponse> {
    if (!this.anthropic) {
      throw new AIError('Anthropic client not initialized', 500, 'anthropic')
    }

    const systemMessage = request.messages.find(m => m.role === 'system')
    const messages = request.messages.filter(m => m.role !== 'system')

    const stream = await this.anthropic.messages.create({
      model,
      max_tokens: request.maxTokens || 4000,
      temperature: request.temperature || 0.7,
      system: systemMessage?.content,
      messages: messages.map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content
      })),
      stream: true
    })

    let usage: any = null
    for await (const chunk of stream) {
      if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
        yield {
          content: chunk.delta.text,
          done: false
        }
      } else if (chunk.type === 'message_stop') {
        yield {
          content: '',
          done: true,
          usage: usage ? {
            promptTokens: usage.input_tokens,
            completionTokens: usage.output_tokens,
            totalTokens: usage.input_tokens + usage.output_tokens
          } : undefined
        }
      } else if (chunk.type === 'message_start') {
        usage = chunk.message.usage
      }
    }
  }

  private async chatWithOpenAI(request: ChatRequest, model: string): Promise<AIResponse> {
    if (!this.openai) {
      throw new AIError('OpenAI client not initialized', 500, 'openai')
    }

    const response = await this.openai.chat.completions.create({
      model,
      messages: request.messages.map(m => ({
        role: m.role,
        content: m.content
      })),
      max_tokens: request.maxTokens || 4000,
      temperature: request.temperature || 0.7
    })

    const choice = response.choices[0]
    if (!choice?.message?.content) {
      throw new AIError('No content in OpenAI response', 500, 'openai')
    }

    return {
      content: choice.message.content,
      usage: response.usage ? {
        promptTokens: response.usage.prompt_tokens,
        completionTokens: response.usage.completion_tokens,
        totalTokens: response.usage.total_tokens
      } : undefined
    }
  }

  private async *chatStreamWithOpenAI(
    request: ChatRequest,
    model: string
  ): AsyncGenerator<StreamResponse> {
    if (!this.openai) {
      throw new AIError('OpenAI client not initialized', 500, 'openai')
    }

    const stream = await this.openai.chat.completions.create({
      model,
      messages: request.messages.map(m => ({
        role: m.role,
        content: m.content
      })),
      max_tokens: request.maxTokens || 4000,
      temperature: request.temperature || 0.7,
      stream: true
    })

    let usage: any = null
    for await (const chunk of stream) {
      const choice = chunk.choices[0]
      if (choice?.delta?.content) {
        yield {
          content: choice.delta.content,
          done: false
        }
      } else if (choice?.finish_reason) {
        yield {
          content: '',
          done: true,
          usage: usage ? {
            promptTokens: usage.prompt_tokens,
            completionTokens: usage.completion_tokens,
            totalTokens: usage.total_tokens
          } : undefined
        }
      }
      
      // Capture usage data if available
      if (chunk.usage) {
        usage = chunk.usage
      }
    }
  }
}