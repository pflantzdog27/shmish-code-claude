// Rate limiting utilities using Upstash Redis

import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'
import type { RateLimitConfig } from './ai-types'

// Initialize Redis client if environment variables are set
let redis: Redis | undefined

if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
  redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  })
}

// Rate limiters for different endpoints
const rateLimiters = new Map<string, Ratelimit>()

function getRateLimiter(key: string, config: { requests: number; window: string }): Ratelimit | null {
  if (!redis) {
    console.warn('Redis not configured, rate limiting disabled')
    return null
  }

  if (!rateLimiters.has(key)) {
    // Parse window string to appropriate format for Upstash
    const limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(config.requests, config.window as any),
      analytics: true,
      prefix: `ai-editor-${key}`
    })
    rateLimiters.set(key, limiter)
  }

  return rateLimiters.get(key) || null
}

export async function checkRateLimit(
  identifier: string,
  endpoint: string,
  config: { requests: number; window: string }
): Promise<{
  success: boolean
  limit: number
  remaining: number
  reset: number
}> {
  const limiter = getRateLimiter(endpoint, config)
  
  if (!limiter) {
    // Rate limiting disabled
    return {
      success: true,
      limit: config.requests,
      remaining: config.requests,
      reset: Date.now() + 60000 // 1 minute from now
    }
  }

  try {
    const result = await limiter.limit(identifier)
    
    return {
      success: result.success,
      limit: result.limit,
      remaining: result.remaining,
      reset: result.reset
    }
  } catch (error) {
    console.error('Rate limit check failed:', error)
    // Allow request if rate limiting fails
    return {
      success: true,
      limit: config.requests,
      remaining: config.requests - 1,
      reset: Date.now() + 60000
    }
  }
}

// Get identifier from request (IP address or user ID)
export function getIdentifier(request: Request): string {
  // Try to get user identifier from headers or use IP
  const userAgent = request.headers.get('user-agent') || ''
  const forwarded = request.headers.get('x-forwarded-for')
  const realIp = request.headers.get('x-real-ip')
  
  // Use the first available identifier
  const ip = forwarded?.split(',')[0] || realIp || '127.0.0.1'
  
  // Create a simple hash of IP + User Agent for better identification
  return `${ip}-${userAgent.slice(0, 50)}`
}

// Rate limit middleware for API routes
export function createRateLimitMiddleware(
  endpoint: string,
  config: { requests: number; window: string }
) {
  return async (request: Request): Promise<Response | null> => {
    const identifier = getIdentifier(request)
    const result = await checkRateLimit(identifier, endpoint, config)

    if (!result.success) {
      return new Response(
        JSON.stringify({
          error: 'Rate limit exceeded',
          limit: result.limit,
          remaining: result.remaining,
          reset: result.reset
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'X-RateLimit-Limit': result.limit.toString(),
            'X-RateLimit-Remaining': result.remaining.toString(),
            'X-RateLimit-Reset': result.reset.toString(),
            'Retry-After': Math.ceil((result.reset - Date.now()) / 1000).toString()
          }
        }
      )
    }

    return null // Allow request to continue
  }
}