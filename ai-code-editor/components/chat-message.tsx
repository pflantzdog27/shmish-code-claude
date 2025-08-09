"use client"

import { memo, useState, useCallback } from 'react'
import { format } from 'date-fns'
import { MarkdownRenderer } from './markdown-renderer'
import { Button } from '@/components/ui/button'
import { Copy, Check, User, Bot, MoreVertical, Trash2 } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import type { ChatMessage } from '@/lib/chat-types'

interface ChatMessageProps {
  message: ChatMessage
  onDelete?: (messageId: string) => void
  className?: string
}

interface TypingIndicatorProps {
  className?: string
}

export function TypingIndicator({ className }: TypingIndicatorProps) {
  return (
    <div className={cn("flex items-center space-x-1", className)}>
      <div className="flex space-x-1">
        <div className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
        <div className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
        <div className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-bounce"></div>
      </div>
      <span className="text-xs text-muted-foreground ml-2">AI is typing...</span>
    </div>
  )
}

export const ChatMessageComponent = memo(({ 
  message, 
  onDelete, 
  className 
}: ChatMessageProps) => {
  const [isCopied, setIsCopied] = useState(false)
  const isUser = message.role === 'user'
  const isSystem = message.role === 'system'

  const copyMessage = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(message.content)
      setIsCopied(true)
      setTimeout(() => setIsCopied(false), 2000)
    } catch (error) {
      console.error('Failed to copy message:', error)
    }
  }, [message.content])

  const handleDelete = useCallback(() => {
    if (onDelete) {
      onDelete(message.id)
    }
  }, [message.id, onDelete])

  if (isSystem) {
    return (
      <div className={cn("px-4 py-2 text-center", className)}>
        <div className="inline-flex items-center px-3 py-1 rounded-full bg-muted text-xs text-muted-foreground">
          {message.content}
        </div>
      </div>
    )
  }

  if (message.isStreaming) {
    return (
      <div className={cn("flex items-start space-x-3 px-4 py-4", className)}>
        {/* Avatar */}
        <div className="flex-shrink-0">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
            <Bot className="w-4 h-4 text-primary" />
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="bg-muted/50 rounded-2xl rounded-tl-md px-4 py-3">
            {message.content ? (
              <MarkdownRenderer content={message.content} />
            ) : (
              <TypingIndicator />
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn(
        "group flex items-start space-x-3 px-4 py-4 hover:bg-muted/20 transition-colors",
        className
      )}
    >
      {/* Avatar */}
      <div className="flex-shrink-0">
        <div className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center",
          isUser 
            ? "bg-primary text-primary-foreground" 
            : "bg-primary/10 text-primary"
        )}>
          {isUser ? (
            <User className="w-4 h-4" />
          ) : (
            <Bot className="w-4 h-4" />
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className={cn(
          "rounded-2xl px-4 py-3 relative",
          isUser 
            ? "bg-primary text-primary-foreground rounded-tr-md ml-8" 
            : "bg-muted/50 rounded-tl-md"
        )}>
          {isUser ? (
            <div className="whitespace-pre-wrap text-sm leading-relaxed">
              {message.content}
            </div>
          ) : (
            <MarkdownRenderer content={message.content} />
          )}

          {/* Actions overlay */}
          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="flex items-center space-x-1">
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                onClick={copyMessage}
              >
                {isCopied ? (
                  <Check className="h-3 w-3 text-green-500" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </Button>
              
              {onDelete && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                    >
                      <MoreVertical className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={handleDelete}
                      className="text-destructive focus:text-destructive"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>
        </div>

        {/* Metadata */}
        <div className="flex items-center justify-between mt-2 px-1">
          <div className="flex items-center space-x-2 text-xs text-muted-foreground">
            <span>{format(message.timestamp, 'HH:mm')}</span>
            {message.model && (
              <>
                <span>•</span>
                <span>{message.model}</span>
              </>
            )}
          </div>
          
          {message.usage && (
            <div className="text-xs text-muted-foreground">
              {message.usage.totalTokens.toLocaleString()} tokens
            </div>
          )}
        </div>
      </div>
    </div>
  )
})

ChatMessageComponent.displayName = 'ChatMessage'