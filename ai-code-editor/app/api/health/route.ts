// Health check endpoint for AI services

import { NextRequest, NextResponse } from 'next/server'
import { validateEnvironment } from '@/lib/api-validation'

export async function GET(request: NextRequest) {
  try {
    const envValidation = validateEnvironment()
    
    const health = {
      status: envValidation.isValid ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      providers: envValidation.providers,
      services: {
        chat: envValidation.isValid,
        complete: envValidation.isValid,
        edit: envValidation.isValid,
      },
      environment: {
        node_env: process.env.NODE_ENV,
        has_anthropic_key: !!process.env.ANTHROPIC_API_KEY,
        has_openai_key: !!process.env.OPENAI_API_KEY,
        has_redis_config: !!(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN),
      }
    }

    if (!envValidation.isValid) {
      return NextResponse.json(
        { ...health, error: envValidation.error },
        { status: 503 }
      )
    }

    return NextResponse.json(health)

  } catch (error) {
    console.error('Health check error:', error)
    
    return NextResponse.json(
      {
        status: 'error',
        timestamp: new Date().toISOString(),
        error: 'Health check failed'
      },
      { status: 500 }
    )
  }
}

export async function HEAD(request: NextRequest) {
  const envValidation = validateEnvironment()
  return new Response(null, {
    status: envValidation.isValid ? 200 : 503
  })
}