import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import { immer } from 'zustand/middleware/immer'
import type { ChatSession, ChatMessage, ModelOption } from '@/lib/chat-types'
import { ChatStorage } from '@/lib/chat-storage'
import { 
  createSession, 
  createMessage, 
  generateChatTitle,
  getModelById,
  AVAILABLE_MODELS 
} from '@/lib/chat-types'

interface ChatStoreState {
  // Current session state
  currentSession: ChatSession | null
  sessions: ChatSession[]
  
  // UI state
  isStreaming: boolean
  streamingMessageId: string | null
  chatWidth: number
  
  // Settings
  selectedModel: string
  selectedProvider: 'anthropic' | 'openai'
  
  // Actions - Session Management
  createNewSession: (title?: string, projectId?: string) => ChatSession
  loadSession: (sessionId: string) => void
  deleteSession: (sessionId: string) => void
  updateSessionTitle: (sessionId: string, title: string) => void
  clearCurrentSession: () => void
  
  // Actions - Message Management  
  addMessage: (message: Omit<ChatMessage, 'id' | 'timestamp'>) => void
  updateMessage: (messageId: string, updates: Partial<ChatMessage>) => void
  deleteMessage: (messageId: string) => void
  startStreaming: (messageId: string) => void
  stopStreaming: () => void
  
  // Actions - Settings
  setModel: (modelId: string) => void
  setChatWidth: (width: number) => void
  
  // Actions - Data Management
  loadSessions: () => void
  exportSession: (sessionId?: string) => void
  exportAllSessions: () => void
  importSession: (sessionData: any) => boolean
  
  // Utilities
  getSessionStats: () => {
    totalSessions: number
    totalMessages: number
    totalTokens: number
  }
  getCurrentModel: () => ModelOption | undefined
}

export const useChatStore = create<ChatStoreState>()(
  devtools(
    persist(
      immer((set, get) => ({
        // Initial state
        currentSession: null,
        sessions: [],
        isStreaming: false,
        streamingMessageId: null,
        chatWidth: 400,
        selectedModel: AVAILABLE_MODELS[0]?.id || 'claude-3-5-sonnet-20241022',
        selectedProvider: 'anthropic',

        // Session Management
        createNewSession: (title?: string, projectId?: string) => {
          const state = get()
          const model = getModelById(state.selectedModel)
          const provider = model?.provider || state.selectedProvider
          
          const session = createSession(
            title || 'New Chat',
            state.selectedModel,
            provider,
            projectId
          )
          
          set((draft) => {
            draft.currentSession = session
            draft.sessions.unshift(session)
          })

          // Persist to storage
          ChatStorage.saveSession(session)
          ChatStorage.setActiveSession(session.id)
          
          return session
        },

        loadSession: (sessionId: string) => {
          const session = ChatStorage.getSession(sessionId)
          if (session) {
            set((draft) => {
              draft.currentSession = session
              // Update sessions list if not present
              const index = draft.sessions.findIndex(s => s.id === sessionId)
              if (index === -1) {
                draft.sessions.unshift(session)
              } else {
                draft.sessions[index] = session
              }
            })
            ChatStorage.setActiveSession(sessionId)
          }
        },

        deleteSession: (sessionId: string) => {
          set((draft) => {
            draft.sessions = draft.sessions.filter(s => s.id !== sessionId)
            if (draft.currentSession?.id === sessionId) {
              draft.currentSession = null
            }
          })
          
          ChatStorage.deleteSession(sessionId)
        },

        updateSessionTitle: (sessionId: string, title: string) => {
          set((draft) => {
            const session = draft.sessions.find(s => s.id === sessionId)
            if (session) {
              session.title = title
              session.updatedAt = Date.now()
            }
            
            if (draft.currentSession?.id === sessionId) {
              draft.currentSession.title = title
              draft.currentSession.updatedAt = Date.now()
            }
          })

          const session = get().sessions.find(s => s.id === sessionId)
          if (session) {
            ChatStorage.saveSession(session)
          }
        },

        clearCurrentSession: () => {
          const state = get()
          if (state.currentSession) {
            ChatStorage.clearSessionMessages(state.currentSession.id)
            
            set((draft) => {
              if (draft.currentSession) {
                draft.currentSession.messages = []
                draft.currentSession.totalTokens = 0
                draft.currentSession.updatedAt = Date.now()
                
                // Update in sessions list
                const index = draft.sessions.findIndex(s => s.id === draft.currentSession!.id)
                if (index >= 0) {
                  draft.sessions[index] = { ...draft.currentSession }
                }
              }
            })
          }
        },

        // Message Management
        addMessage: (messageData) => {
          const message = createMessage(
            messageData.role,
            messageData.content,
            messageData
          )

          set((draft) => {
            if (!draft.currentSession) {
              // Create a new session if none exists
              const model = getModelById(draft.selectedModel)
              const provider = model?.provider || draft.selectedProvider
              
              const title = messageData.role === 'user' 
                ? generateChatTitle(messageData.content)
                : 'New Chat'

              draft.currentSession = createSession(
                title,
                draft.selectedModel,
                provider
              )
              draft.sessions.unshift(draft.currentSession)
            }

            draft.currentSession.messages.push(message)
            draft.currentSession.totalTokens += message.usage?.totalTokens || 0
            draft.currentSession.updatedAt = Date.now()

            // Update in sessions list
            const index = draft.sessions.findIndex(s => s.id === draft.currentSession!.id)
            if (index >= 0) {
              draft.sessions[index] = { ...draft.currentSession }
            }
          })

          const state = get()
          if (state.currentSession) {
            ChatStorage.saveSession(state.currentSession)
          }
        },

        updateMessage: (messageId, updates) => {
          set((draft) => {
            if (draft.currentSession) {
              const message = draft.currentSession.messages.find(m => m.id === messageId)
              if (message) {
                const oldTokens = message.usage?.totalTokens || 0
                Object.assign(message, updates)
                
                // Update session token count
                const newTokens = message.usage?.totalTokens || 0
                draft.currentSession.totalTokens += (newTokens - oldTokens)
                draft.currentSession.updatedAt = Date.now()
                
                // Update in sessions list
                const index = draft.sessions.findIndex(s => s.id === draft.currentSession!.id)
                if (index >= 0) {
                  draft.sessions[index] = { ...draft.currentSession }
                }
              }
            }
          })

          const state = get()
          if (state.currentSession) {
            ChatStorage.saveSession(state.currentSession)
          }
        },

        deleteMessage: (messageId) => {
          set((draft) => {
            if (draft.currentSession) {
              const messageIndex = draft.currentSession.messages.findIndex(m => m.id === messageId)
              if (messageIndex >= 0) {
                const message = draft.currentSession.messages[messageIndex]
                draft.currentSession.totalTokens -= message.usage?.totalTokens || 0
                draft.currentSession.messages.splice(messageIndex, 1)
                draft.currentSession.updatedAt = Date.now()
                
                // Update in sessions list
                const index = draft.sessions.findIndex(s => s.id === draft.currentSession!.id)
                if (index >= 0) {
                  draft.sessions[index] = { ...draft.currentSession }
                }
              }
            }
          })

          const state = get()
          if (state.currentSession) {
            ChatStorage.saveSession(state.currentSession)
          }
        },

        startStreaming: (messageId) => {
          set((draft) => {
            draft.isStreaming = true
            draft.streamingMessageId = messageId
          })
        },

        stopStreaming: () => {
          set((draft) => {
            draft.isStreaming = false
            draft.streamingMessageId = null
          })
        },

        // Settings
        setModel: (modelId) => {
          const model = getModelById(modelId)
          if (model) {
            set((draft) => {
              draft.selectedModel = modelId
              draft.selectedProvider = model.provider
            })
          }
        },

        setChatWidth: (width) => {
          set((draft) => {
            draft.chatWidth = Math.max(300, Math.min(800, width))
          })
        },

        // Data Management
        loadSessions: () => {
          const sessions = ChatStorage.loadSessions()
          const activeSessionId = ChatStorage.getActiveSessionId()
          
          set((draft) => {
            draft.sessions = sessions
            draft.currentSession = sessions.find(s => s.id === activeSessionId) || null
          })
        },

        exportSession: (sessionId) => {
          const state = get()
          const session = sessionId 
            ? state.sessions.find(s => s.id === sessionId)
            : state.currentSession
            
          if (session) {
            const exportData = ChatStorage.exportSession(session.id)
            if (exportData) {
              ChatStorage.downloadExport(exportData)
            }
          }
        },

        exportAllSessions: () => {
          const sessions = ChatStorage.exportAllSessions()
          if (sessions.length > 0) {
            const blob = new Blob([JSON.stringify(sessions, null, 2)], {
              type: 'application/json'
            })
            
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            
            link.href = url
            link.download = `all-chats-${new Date().toISOString().split('T')[0]}.json`
            
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            
            URL.revokeObjectURL(url)
          }
        },

        importSession: (sessionData) => {
          try {
            const success = ChatStorage.importSession(sessionData)
            if (success) {
              // Reload sessions
              const sessions = ChatStorage.loadSessions()
              set((draft) => {
                draft.sessions = sessions
              })
            }
            return success
          } catch (error) {
            console.error('Failed to import session:', error)
            return false
          }
        },

        // Utilities
        getSessionStats: () => {
          const state = get()
          const totalSessions = state.sessions.length
          const totalMessages = state.sessions.reduce((sum, s) => sum + s.messages.length, 0)
          const totalTokens = state.sessions.reduce((sum, s) => sum + s.totalTokens, 0)
          
          return { totalSessions, totalMessages, totalTokens }
        },

        getCurrentModel: () => {
          const state = get()
          return getModelById(state.selectedModel)
        }
      })),
      {
        name: 'chat-store',
        partialize: (state) => ({
          selectedModel: state.selectedModel,
          selectedProvider: state.selectedProvider,
          chatWidth: state.chatWidth,
        }),
      }
    ),
    { name: 'ChatStore' }
  )
)