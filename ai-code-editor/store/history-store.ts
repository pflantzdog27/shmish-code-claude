import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import { immer } from 'zustand/middleware/immer'
import { UndoRedoState, FileHistory, EditorAction } from './types'

interface HistoryStoreState {
  // History per file
  fileHistories: FileHistory
  
  // Actions
  initializeFileHistory: (fileId: string, content: string) => void
  addHistoryEntry: (fileId: string, content: string, action?: EditorAction) => void
  undo: (fileId: string) => string | null
  redo: (fileId: string) => string | null
  canUndo: (fileId: string) => boolean
  canRedo: (fileId: string) => boolean
  clearHistory: (fileId: string) => void
  getHistoryStats: (fileId: string) => { undoCount: number; redoCount: number }
}

// Configuration
const MAX_HISTORY_SIZE = 100
const HISTORY_DEBOUNCE_TIME = 1000 // 1 second

// Helper to create initial undo/redo state
const createInitialUndoRedoState = (content: string): UndoRedoState => ({
  past: [],
  present: content,
  future: []
})

// Helper to limit history size
const limitHistorySize = (history: string[]): string[] => {
  if (history.length > MAX_HISTORY_SIZE) {
    return history.slice(-MAX_HISTORY_SIZE)
  }
  return history
}

export const useHistoryStore = create<HistoryStoreState>()(
  devtools(
    persist(
      immer((set, get) => ({
        // Initial state
        fileHistories: {},
        
        // Initialize history for a new file
        initializeFileHistory: (fileId: string, content: string) => {
          set((state) => {
            if (!state.fileHistories[fileId]) {
              state.fileHistories[fileId] = createInitialUndoRedoState(content)
            }
          })
        },
        
        // Add new history entry
        addHistoryEntry: (fileId: string, content: string, action?: EditorAction) => {
          set((state) => {
            let history = state.fileHistories[fileId]
            
            if (!history) {
              history = state.fileHistories[fileId] = createInitialUndoRedoState(content)
              return
            }
            
            // Don't add if content is the same
            if (history.present === content) {
              return
            }
            
            // Add current state to past
            const newPast = [...history.past, history.present]
            
            // Update state
            history.past = limitHistorySize(newPast)
            history.present = content
            history.future = [] // Clear future when new content is added
          })
        },
        
        // Undo operation
        undo: (fileId: string) => {
          const state = get()
          const history = state.fileHistories[fileId]
          
          if (!history || history.past.length === 0) {
            return null
          }
          
          set((draft) => {
            const fileHistory = draft.fileHistories[fileId]
            if (!fileHistory) return
            
            const previous = fileHistory.past[fileHistory.past.length - 1]
            const newPast = fileHistory.past.slice(0, -1)
            
            fileHistory.past = newPast
            fileHistory.future = [fileHistory.present, ...fileHistory.future]
            fileHistory.present = previous
          })
          
          return get().fileHistories[fileId].present
        },
        
        // Redo operation
        redo: (fileId: string) => {
          const state = get()
          const history = state.fileHistories[fileId]
          
          if (!history || history.future.length === 0) {
            return null
          }
          
          set((draft) => {
            const fileHistory = draft.fileHistories[fileId]
            if (!fileHistory) return
            
            const next = fileHistory.future[0]
            const newFuture = fileHistory.future.slice(1)
            
            fileHistory.past = [...fileHistory.past, fileHistory.present]
            fileHistory.present = next
            fileHistory.future = newFuture
          })
          
          return get().fileHistories[fileId].present
        },
        
        // Check if undo is available
        canUndo: (fileId: string) => {
          const history = get().fileHistories[fileId]
          return history ? history.past.length > 0 : false
        },
        
        // Check if redo is available
        canRedo: (fileId: string) => {
          const history = get().fileHistories[fileId]
          return history ? history.future.length > 0 : false
        },
        
        // Clear history for a file
        clearHistory: (fileId: string) => {
          set((state) => {
            const history = state.fileHistories[fileId]
            if (history) {
              state.fileHistories[fileId] = createInitialUndoRedoState(history.present)
            }
          })
        },
        
        // Get history statistics
        getHistoryStats: (fileId: string) => {
          const history = get().fileHistories[fileId]
          return {
            undoCount: history?.past.length || 0,
            redoCount: history?.future.length || 0
          }
        }
      })),
      {
        name: 'history-store',
        partialize: (state) => ({
          // Don't persist all history - only recent entries to avoid storage bloat
          fileHistories: Object.fromEntries(
            Object.entries(state.fileHistories).map(([fileId, history]) => [
              fileId,
              {
                past: history.past.slice(-10), // Keep last 10 undo states
                present: history.present,
                future: [] // Don't persist future states
              }
            ])
          )
        })
      }
    ),
    { name: 'HistoryStore' }
  )
)

// Hook for debounced history entries
export const useDebouncedHistory = () => {
  const addHistoryEntry = useHistoryStore(state => state.addHistoryEntry)
  const timeouts = new Map<string, NodeJS.Timeout>()
  
  return (fileId: string, content: string, action?: EditorAction) => {
    // Clear existing timeout for this file
    const existingTimeout = timeouts.get(fileId)
    if (existingTimeout) {
      clearTimeout(existingTimeout)
    }
    
    // Set new timeout
    const timeout = setTimeout(() => {
      addHistoryEntry(fileId, content, action)
      timeouts.delete(fileId)
    }, HISTORY_DEBOUNCE_TIME)
    
    timeouts.set(fileId, timeout)
  }
}