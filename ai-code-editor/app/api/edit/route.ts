// API route for AI code editing/modification

import { NextRequest, NextResponse } from 'next/server'
import { AIProviders } from '@/lib/ai-providers'
import { createRateLimitMiddleware } from '@/lib/rate-limit'
import {
  validateEnvironment,
  getAIConfig,
  validateEditRequest,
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
    const rateLimitCheck = createRateLimitMiddleware('edit', RATE_LIMITS.edit)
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
    const validation = validateEditRequest(body)
    if (!validation.isValid) {
      return createErrorResponse(validation.error!, 400)
    }

    // Initialize AI providers
    const aiConfig = getAIConfig()
    const aiProviders = new AIProviders(aiConfig)

    // Log request for debugging (truncate long code)
    console.log('Code edit request:', {
      codeLength: body.code.length,
      instruction: body.instruction.slice(0, 100) + '...',
      language: body.language,
      provider: body.provider
    })

    // Get edit from AI
    const startTime = Date.now()
    const response = await aiProviders.edit({
      code: body.code,
      instruction: body.instruction,
      language: body.language,
      maxTokens: body.maxTokens,
      temperature: body.temperature || 0.2, // Lower temperature for code editing
      provider: body.provider
    })

    const duration = Date.now() - startTime
    console.log(`Code edit completed in ${duration}ms`)

    // Calculate simple diff statistics
    const originalLines = body.code.split('\n').length
    const editedLines = response.content.split('\n').length
    const lineDiff = editedLines - originalLines

    // Return response with additional metadata
    return createSuccessResponse({
      ...response,
      metadata: {
        duration,
        language: body.language,
        provider: body.provider,
        timestamp: new Date().toISOString(),
        originalLines,
        editedLines,
        lineDiff,
        instruction: body.instruction
      }
    })

  } catch (error) {
    console.error('Code edit API error:', error)
    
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