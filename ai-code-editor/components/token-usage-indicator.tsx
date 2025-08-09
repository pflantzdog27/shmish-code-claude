"use client"

import { useMemo } from 'react'
import { Activity, DollarSign, TrendingUp, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatTokens, formatCost, estimateCost, getModelById } from '@/lib/chat-types'
import type { ChatSession } from '@/lib/chat-types'

interface TokenUsageIndicatorProps {
  session?: ChatSession | null
  className?: string
  showCost?: boolean
  showTrend?: boolean
}

interface UsageStats {
  totalTokens: number
  estimatedCost: number
  averagePerMessage: number
  lastMessageTokens: number
  trend: 'up' | 'down' | 'stable'
}

export function TokenUsageIndicator({ 
  session, 
  className,
  showCost = true,
  showTrend = false
}: TokenUsageIndicatorProps) {
  const stats: UsageStats | null = useMemo(() => {
    if (!session || session.messages.length === 0) {
      return null
    }

    const model = getModelById(session.model)
    if (!model) return null

    const messagesWithUsage = session.messages.filter(m => m.usage)
    const totalTokens = session.totalTokens
    const estimatedCost = estimateCost(totalTokens, model)
    const averagePerMessage = messagesWithUsage.length > 0 
      ? totalTokens / messagesWithUsage.length 
      : 0

    const lastMessage = session.messages[session.messages.length - 1]
    const lastMessageTokens = lastMessage?.usage?.totalTokens || 0

    // Calculate trend based on last few messages
    let trend: 'up' | 'down' | 'stable' = 'stable'
    if (messagesWithUsage.length >= 2) {
      const recentMessages = messagesWithUsage.slice(-3)
      const avgRecent = recentMessages.reduce((sum, m) => sum + (m.usage?.totalTokens || 0), 0) / recentMessages.length
      const avgOverall = averagePerMessage

      if (avgRecent > avgOverall * 1.2) {
        trend = 'up'
      } else if (avgRecent < avgOverall * 0.8) {
        trend = 'down'
      }
    }

    return {
      totalTokens,
      estimatedCost,
      averagePerMessage,
      lastMessageTokens,
      trend
    }
  }, [session])

  if (!stats) {
    return (
      <div className={cn("flex items-center space-x-2 text-muted-foreground", className)}>
        <Zap className="w-4 h-4" />
        <span className="text-sm">No usage data</span>
      </div>
    )
  }

  const getTrendIcon = () => {
    switch (stats.trend) {
      case 'up':
        return <TrendingUp className="w-3 h-3 text-red-500" />
      case 'down':
        return <TrendingUp className="w-3 h-3 text-green-500 rotate-180" />
      default:
        return null
    }
  }

  const getUsageColor = () => {
    if (stats.totalTokens > 50000) return 'text-red-500'
    if (stats.totalTokens > 20000) return 'text-orange-500'
    if (stats.totalTokens > 5000) return 'text-yellow-500'
    return 'text-green-500'
  }

  return (
    <div className={cn("flex items-center space-x-4", className)}>
      {/* Total Tokens */}
      <div className="flex items-center space-x-1">
        <Activity className="w-4 h-4 text-muted-foreground" />
        <span className={cn("text-sm font-medium", getUsageColor())}>
          {formatTokens(stats.totalTokens)}
        </span>
        {showTrend && stats.trend !== 'stable' && getTrendIcon()}
      </div>

      {/* Estimated Cost */}
      {showCost && (
        <div className="flex items-center space-x-1">
          <DollarSign className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            {formatCost(stats.estimatedCost)}
          </span>
        </div>
      )}

      {/* Average per message (tooltip info) */}
      <div 
        className="text-xs text-muted-foreground hidden sm:block"
        title={`Average: ${formatTokens(Math.round(stats.averagePerMessage))} tokens per message`}
      >
        avg {formatTokens(Math.round(stats.averagePerMessage))}
      </div>
    </div>
  )
}

interface CompactTokenUsageProps {
  totalTokens: number
  modelId?: string
  className?: string
}

export function CompactTokenUsage({ 
  totalTokens, 
  modelId,
  className 
}: CompactTokenUsageProps) {
  const model = modelId ? getModelById(modelId) : null
  const cost = model ? estimateCost(totalTokens, model) : 0

  return (
    <div className={cn("flex items-center space-x-2 text-xs text-muted-foreground", className)}>
      <Activity className="w-3 h-3" />
      <span>{formatTokens(totalTokens)}</span>
      {cost > 0 && (
        <>
          <span>•</span>
          <span>{formatCost(cost)}</span>
        </>
      )}
    </div>
  )
}

interface RealtimeTokenCounterProps {
  tokens: number
  className?: string
}

export function RealtimeTokenCounter({ 
  tokens, 
  className 
}: RealtimeTokenCounterProps) {
  return (
    <div className={cn("flex items-center space-x-1 text-xs", className)}>
      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
      <span className="tabular-nums font-mono">
        {tokens.toLocaleString()} tokens
      </span>
    </div>
  )
}