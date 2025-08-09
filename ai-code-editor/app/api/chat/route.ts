// API route for AI chat with streaming support

import { NextRequest, NextResponse } from 'next/server'
import { AIProviders } from '@/lib/ai-providers'
import { createRateLimitMiddleware } from '@/lib/rate-limit'
import {
  validateEnvironment,
  getAIConfig,
  validateChatRequest,
  validateMethod,
  createErrorResponse,
} from '@/lib/api-validation'
import { RATE_LIMITS } from '@/lib/ai-types'

export async function POST(request: NextRequest) {
  try {
    // Validate request method
    if (!validateMethod(request, ['POST'])) {
      return createErrorResponse('Method not allowed', 405)
    }

    // Validate environment configuration
    const envValidation = validateEnvironment()
    if (!envValidation.isValid) {
      console.error('Environment validation failed:', envValidation.error)
      return createErrorResponse('AI service not configured', 500)
    }

    // Check rate limit
    const rateLimitCheck = createRateLimitMiddleware('chat', RATE_LIMITS.chat)
    const rateLimitResponse = await rateLimitCheck(request)
    if (rateLimitResponse) {
      return rateLimitResponse
    }

    // Parse request body
    let body
    try {
      body = await request.json()
    } catch (error) {
      return createErrorResponse('Invalid JSON in request body', 400)
    }

    // Validate request body
    const validation = validateChatRequest(body)
    if (!validation.isValid) {
      return createErrorResponse(validation.error!, 400)
    }

    // Initialize AI providers
    const aiConfig = getAIConfig()
    const aiProviders = new AIProviders(aiConfig)

    // Check if streaming is requested
    const isStreaming = body.stream !== false // Default to streaming

    if (isStreaming) {
      // Return streaming response
      const stream = new ReadableStream({
        async start(controller) {
          try {
            const encoder = new TextEncoder()
            
            // Send initial connection message
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ type: 'start' })}\\n\\n`)
            )

            // Stream the AI response
            for await (const chunk of aiProviders.chatStream(body)) {
              const data = JSON.stringify({
                type: 'chunk',
                content: chunk.content,
                done: chunk.done,
                usage: chunk.usage
              })
              
              controller.enqueue(encoder.encode(`data: ${data}\\n\\n`))
              
              if (chunk.done) {
                break
              }
            }

            // Send completion message
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ type: 'end' })}\\n\\n`)
            )
            
            controller.close()
          } catch (error) {
            console.error('Streaming error:', error)
            
            const errorData = JSON.stringify({
              type: 'error',
              error: error instanceof Error ? error.message : 'Unknown error'
            })
            
            controller.enqueue(
              new TextEncoder().encode(`data: ${errorData}\\n\\n`)
            )
            
            controller.close()
          }
        }
      })

      return new Response(stream, {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      })
    } else {
      // Return non-streaming response
      const response = await aiProviders.chat(body)
      return NextResponse.json(response)
    }

  } catch (error) {
    console.error('Chat API error:', error)
    
    if (error instanceof Error && error.name === 'AIError') {
      const aiError = error as any
      return createErrorResponse(aiError.message, aiError.statusCode || 500)
    }

    return createErrorResponse('Internal server error', 500)
  }
}

export async function OPTIONS(request: NextRequest) {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
    },
  })
}