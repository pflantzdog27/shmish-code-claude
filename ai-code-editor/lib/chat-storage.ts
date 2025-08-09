// Chat history persistence utilities

import type { ChatSession, ChatMessage, ChatExport } from './chat-types'

const STORAGE_KEYS = {
  SESSIONS: 'chat-sessions',
  ACTIVE_SESSION: 'active-chat-session',
  SETTINGS: 'chat-settings'
} as const

export interface ChatSettings {
  defaultModel: string
  defaultProvider: 'anthropic' | 'openai'
  autoSave: boolean
  maxSessions: number
}

const DEFAULT_SETTINGS: ChatSettings = {
  defaultModel: 'claude-3-5-sonnet-20241022',
  defaultProvider: 'anthropic',
  autoSave: true,
  maxSessions: 50
}

export class ChatStorage {
  // Session management
  static saveSessions(sessions: ChatSession[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions))
    } catch (error) {
      console.error('Failed to save chat sessions:', error)
    }
  }

  static loadSessions(): ChatSession[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SESSIONS)
      if (!stored) return []
      return JSON.parse(stored)
    } catch (error) {
      console.error('Failed to load chat sessions:', error)
      return []
    }
  }

  static saveSession(session: ChatSession): void {
    const sessions = this.loadSessions()
    const index = sessions.findIndex(s => s.id === session.id)
    
    if (index >= 0) {
      sessions[index] = { ...session, updatedAt: Date.now() }
    } else {
      sessions.push({ ...session, updatedAt: Date.now() })
    }

    // Limit the number of sessions
    const settings = this.loadSettings()
    if (sessions.length > settings.maxSessions) {
      // Sort by updatedAt and keep the most recent
      sessions.sort((a, b) => b.updatedAt - a.updatedAt)
      sessions.splice(settings.maxSessions)
    }

    this.saveSessions(sessions)
  }

  static getSession(sessionId: string): ChatSession | null {
    const sessions = this.loadSessions()
    return sessions.find(s => s.id === sessionId) || null
  }

  static deleteSession(sessionId: string): void {
    const sessions = this.loadSessions()
    const filtered = sessions.filter(s => s.id !== sessionId)
    this.saveSessions(filtered)

    // Clear active session if it was deleted
    const activeId = this.getActiveSessionId()
    if (activeId === sessionId) {
      this.clearActiveSession()
    }
  }

  static getSessionsByProject(projectId?: string): ChatSession[] {
    const sessions = this.loadSessions()
    return sessions.filter(s => s.projectId === projectId)
  }

  // Active session management
  static setActiveSession(sessionId: string): void {
    try {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_SESSION, sessionId)
    } catch (error) {
      console.error('Failed to set active session:', error)
    }
  }

  static getActiveSessionId(): string | null {
    try {
      return localStorage.getItem(STORAGE_KEYS.ACTIVE_SESSION)
    } catch (error) {
      console.error('Failed to get active session:', error)
      return null
    }
  }

  static clearActiveSession(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_SESSION)
    } catch (error) {
      console.error('Failed to clear active session:', error)
    }
  }

  // Message management
  static addMessageToSession(sessionId: string, message: ChatMessage): void {
    const session = this.getSession(sessionId)
    if (!session) return

    session.messages.push(message)
    session.totalTokens += message.usage?.totalTokens || 0
    this.saveSession(session)
  }

  static updateMessageInSession(
    sessionId: string,
    messageId: string,
    updates: Partial<ChatMessage>
  ): void {
    const session = this.getSession(sessionId)
    if (!session) return

    const messageIndex = session.messages.findIndex(m => m.id === messageId)
    if (messageIndex >= 0) {
      const oldTokens = session.messages[messageIndex].usage?.totalTokens || 0
      session.messages[messageIndex] = { 
        ...session.messages[messageIndex], 
        ...updates 
      }
      
      // Update total tokens
      const newTokens = session.messages[messageIndex].usage?.totalTokens || 0
      session.totalTokens += (newTokens - oldTokens)
      
      this.saveSession(session)
    }
  }

  static clearSessionMessages(sessionId: string): void {
    const session = this.getSession(sessionId)
    if (!session) return

    session.messages = []
    session.totalTokens = 0
    session.updatedAt = Date.now()
    this.saveSession(session)
  }

  // Settings management
  static saveSettings(settings: ChatSettings): void {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings))
    } catch (error) {
      console.error('Failed to save chat settings:', error)
    }
  }

  static loadSettings(): ChatSettings {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS)
      if (!stored) return DEFAULT_SETTINGS
      return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) }
    } catch (error) {
      console.error('Failed to load chat settings:', error)
      return DEFAULT_SETTINGS
    }
  }

  // Export/Import
  static exportSession(sessionId: string): ChatExport | null {
    const session = this.getSession(sessionId)
    if (!session) return null

    return {
      session,
      exportedAt: Date.now(),
      version: '1.0'
    }
  }

  static exportAllSessions(): ChatExport[] {
    const sessions = this.loadSessions()
    return sessions.map(session => ({
      session,
      exportedAt: Date.now(),
      version: '1.0'
    }))
  }

  static importSession(chatExport: ChatExport): boolean {
    try {
      // Validate export format
      if (!chatExport.session || !chatExport.version) {
        throw new Error('Invalid chat export format')
      }

      // Generate new IDs to avoid conflicts
      const importedSession: ChatSession = {
        ...chatExport.session,
        id: `imported_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: Date.now(),
        updatedAt: Date.now()
      }

      this.saveSession(importedSession)
      return true
    } catch (error) {
      console.error('Failed to import chat session:', error)
      return false
    }
  }

  // Utilities
  static downloadExport(chatExport: ChatExport, filename?: string): void {
    const blob = new Blob([JSON.stringify(chatExport, null, 2)], {
      type: 'application/json'
    })
    
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    
    link.href = url
    link.download = filename || `chat-${chatExport.session.title}-${new Date().toISOString().split('T')[0]}.json`
    
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    URL.revokeObjectURL(url)
  }

  static downloadMarkdownExport(session: ChatSession): void {
    const markdown = this.sessionToMarkdown(session)
    const blob = new Blob([markdown], { type: 'text/markdown' })
    
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    
    link.href = url
    link.download = `chat-${session.title}-${new Date().toISOString().split('T')[0]}.md`
    
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    URL.revokeObjectURL(url)
  }

  static sessionToMarkdown(session: ChatSession): string {
    const lines: string[] = []
    
    lines.push(`# ${session.title}`)
    lines.push(``)
    lines.push(`**Model:** ${session.model}`)
    lines.push(`**Provider:** ${session.provider}`)
    lines.push(`**Created:** ${new Date(session.createdAt).toLocaleString()}`)
    lines.push(`**Total Tokens:** ${session.totalTokens.toLocaleString()}`)
    lines.push(``)
    lines.push(`---`)
    lines.push(``)

    session.messages.forEach(message => {
      if (message.role === 'system') return

      const role = message.role === 'user' ? '👤 **You**' : '🤖 **Assistant**'
      lines.push(`## ${role}`)
      lines.push(``)
      lines.push(message.content)
      lines.push(``)
      
      if (message.usage) {
        lines.push(`*Tokens: ${message.usage.totalTokens}*`)
        lines.push(``)
      }
      
      lines.push(`---`)
      lines.push(``)
    })

    return lines.join('\n')
  }

  // Cleanup
  static clearAllData(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.SESSIONS)
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_SESSION)
      localStorage.removeItem(STORAGE_KEYS.SETTINGS)
    } catch (error) {
      console.error('Failed to clear chat data:', error)
    }
  }
}