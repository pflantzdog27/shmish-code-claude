"use client"

import { useState, useRef, useEffect, useCallback } from 'react'
import { 
  Send, 
  Plus, 
  MoreVertical,
  Trash2,
  Download,
  Upload,
  Settings,
  History,
  MessageSquare,
  X
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { ChatMessageComponent } from './chat-message'
import { ModelSelector } from './model-selector'
import { TokenUsageIndicator } from './token-usage-indicator'
import { ResizeHandle } from './resize-handle'
import { useChatStore } from '@/store/chat-store'
import { aiClient } from '@/lib/ai-client'
import { cn } from '@/lib/utils'
import type { ChatMessage } from '@/lib/chat-types'

interface AIChatPanelProps {
  className?: string
  onResize?: (width: number) => void
}

export function AIChatPanel({ className, onResize }: AIChatPanelProps) {
  const {
    currentSession,
    sessions,
    isStreaming,
    streamingMessageId,
    chatWidth,
    selectedModel,
    createNewSession,
    loadSession,
    deleteSession,
    clearCurrentSession,
    addMessage,
    updateMessage,
    deleteMessage,
    startStreaming,
    stopStreaming,
    setModel,
    setChatWidth,
    loadSessions,
    exportSession,
    exportAllSessions,
    getCurrentModel,
    getSessionStats
  } = useChatStore()

  const [input, setInput] = useState('')
  const [isSessionsOpen, setIsSessionsOpen] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Load sessions on mount
  useEffect(() => {
    loadSessions()
  }, [loadSessions])

  // Auto-scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [currentSession?.messages, scrollToBottom])

  // Handle chat width resize
  const handleResize = useCallback((width: number) => {
    setChatWidth(width)
    onResize?.(width)
  }, [setChatWidth, onResize])

  // Send message
  const handleSendMessage = useCallback(async () => {
    if (!input.trim() || isStreaming) return

    const userMessage = input.trim()
    setInput('')

    // Add user message
    addMessage({
      role: 'user',
      content: userMessage,
      model: selectedModel
    })

    // Create assistant message placeholder
    const assistantMessage: Omit<ChatMessage, 'id' | 'timestamp'> = {
      role: 'assistant',
      content: '',
      isStreaming: true,
      model: selectedModel
    }

    addMessage(assistantMessage)
    const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    startStreaming(messageId)

    try {
      // Prepare messages for API
      const messages = currentSession?.messages
        .filter(m => !m.isStreaming)
        .map(m => ({
          role: m.role,
          content: m.content
        })) || []

      messages.push({ role: 'user', content: userMessage })

      let accumulatedContent = ''
      const model = getCurrentModel()

      // Stream response
      for await (const chunk of aiClient.streamChat(messages, {
        provider: model?.provider,
        maxTokens: 4000,
        temperature: 0.7
      })) {
        accumulatedContent += chunk.content

        // Update the streaming message
        updateMessage(messageId, {
          content: accumulatedContent,
          isStreaming: !chunk.done,
          usage: chunk.usage
        })

        if (chunk.done) {
          break
        }
      }

    } catch (error) {
      console.error('Chat error:', error)
      
      // Update message with error
      updateMessage(messageId, {
        content: `Error: ${error instanceof Error ? error.message : 'Failed to get response'}`,
        isStreaming: false
      })
    } finally {
      stopStreaming()
    }
  }, [
    input,
    isStreaming,
    selectedModel,
    currentSession,
    addMessage,
    updateMessage,
    startStreaming,
    stopStreaming,
    getCurrentModel
  ])

  // Handle key press
  const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }, [handleSendMessage])

  // Create new session
  const handleNewSession = useCallback(() => {
    createNewSession()
    setIsSessionsOpen(false)
  }, [createNewSession])

  // Load session
  const handleLoadSession = useCallback((sessionId: string) => {
    loadSession(sessionId)
    setIsSessionsOpen(false)
  }, [loadSession])

  // Clear current chat
  const handleClearChat = useCallback(() => {
    if (currentSession && window.confirm('Clear all messages in this chat?')) {
      clearCurrentSession()
    }
  }, [currentSession, clearCurrentSession])

  // Export current session
  const handleExportSession = useCallback(() => {
    exportSession()
  }, [exportSession])

  const stats = getSessionStats()
  const model = getCurrentModel()

  return (
    <div className={cn("flex h-full", className)}>
      {/* Resize handle */}
      <ResizeHandle
        direction="horizontal"
        onResize={handleResize}
        minSize={300}
        maxSize={800}
        className="hover:bg-primary/20"
      />

      {/* Chat panel */}
      <div 
        className="flex flex-col h-full bg-background border-l border-border"
        style={{ width: `${chatWidth}px` }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center space-x-2">
            <MessageSquare className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-semibold">AI Assistant</h2>
          </div>

          <div className="flex items-center space-x-2">
            {/* Sessions dialog */}
            <Dialog open={isSessionsOpen} onOpenChange={setIsSessionsOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="sm">
                  <History className="w-4 h-4" />
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Chat Sessions</DialogTitle>
                </DialogHeader>
                <div className="space-y-2">
                  <Button
                    onClick={handleNewSession}
                    className="w-full justify-start"
                    variant="outline"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    New Chat
                  </Button>
                  <ScrollArea className="h-[300px]">
                    <div className="space-y-1">
                      {sessions.map((session) => (
                        <div
                          key={session.id}
                          className={cn(
                            "flex items-center justify-between p-2 rounded-lg cursor-pointer hover:bg-muted/50",
                            currentSession?.id === session.id && "bg-muted"
                          )}
                          onClick={() => handleLoadSession(session.id)}
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">
                              {session.title}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {session.messages.length} messages • {session.totalTokens} tokens
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={(e) => {
                              e.stopPropagation()
                              if (window.confirm('Delete this chat session?')) {
                                deleteSession(session.id)
                              }
                            }}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              </DialogContent>
            </Dialog>

            {/* Chat actions */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleClearChat}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Clear Chat
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleExportSession}>
                  <Download className="w-4 h-4 mr-2" />
                  Export Session
                </DropdownMenuItem>
                <DropdownMenuItem onClick={exportAllSessions}>
                  <Download className="w-4 h-4 mr-2" />
                  Export All Sessions
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Model selector and usage */}
        <div className="px-4 py-3 border-b border-border space-y-3">
          <ModelSelector
            selectedModel={selectedModel}
            onModelChange={setModel}
            disabled={isStreaming}
          />
          
          {currentSession && (
            <TokenUsageIndicator
              session={currentSession}
              className="justify-between"
              showCost={true}
              showTrend={true}
            />
          )}
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1">
          <div className="space-y-0">
            {currentSession?.messages.map((message) => (
              <ChatMessageComponent
                key={message.id}
                message={message}
                onDelete={deleteMessage}
              />
            ))}
            
            {currentSession?.messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <MessageSquare className="w-12 h-12 text-muted-foreground/50 mb-4" />
                <h3 className="text-lg font-medium mb-2">Start a conversation</h3>
                <p className="text-sm text-muted-foreground max-w-sm">
                  Ask me anything about your code, request explanations, or get help with programming tasks.
                </p>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Input */}
        <div className="p-4 border-t border-border">
          <div className="flex space-x-2">
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={
                isStreaming 
                  ? "AI is responding..." 
                  : "Ask me anything about your code..."
              }
              disabled={isStreaming}
              className="flex-1"
            />
            <Button
              onClick={handleSendMessage}
              disabled={!input.trim() || isStreaming}
              className="px-3"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
          
          {/* Stats */}
          <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
            <span>
              {stats.totalSessions} sessions • {stats.totalMessages} messages
            </span>
            <span>
              {model?.name}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}