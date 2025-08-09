// API route for AI code completion

import { NextRequest, NextResponse } from 'next/server'
import { AIProviders } from '@/lib/ai-providers'
import { createRateLimitMiddleware } from '@/lib/rate-limit'
import {
  validateEnvironment,
  getAIConfig,
  validateCompletionRequest,
  validateMethod,
  createErrorResponse,
  createSuccessResponse,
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
    const rateLimitCheck = createRateLimitMiddleware('complete', RATE_LIMITS.complete)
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
    const validation = validateCompletionRequest(body)
    if (!validation.isValid) {
      return createErrorResponse(validation.error!, 400)
    }

    // Initialize AI providers
    const aiConfig = getAIConfig()
    const aiProviders = new AIProviders(aiConfig)

    // Log request for debugging
    console.log('Code completion request:', {
      prompt: body.prompt.slice(0, 100) + '...',
      language: body.language,
      provider: body.provider
    })

    // Get completion from AI
    const startTime = Date.now()
    const response = await aiProviders.complete({
      prompt: body.prompt,
      language: body.language,
      context: body.context,
      maxTokens: body.maxTokens,
      temperature: body.temperature || 0.3, // Lower temperature for code completion
      provider: body.provider
    })

    const duration = Date.now() - startTime
    console.log(`Code completion completed in ${duration}ms`)

    // Return response with additional metadata
    return createSuccessResponse({
      ...response,
      metadata: {
        duration,
        language: body.language,
        provider: body.provider,
        timestamp: new Date().toISOString()
      }
    })

  } catch (error) {
    console.error('Code completion API error:', error)
    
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