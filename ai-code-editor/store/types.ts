// Store types and interfaces

export interface EditorFile {
  id: string
  name: string
  path: string
  content: string
  originalContent: string
  language: string
  isUnsaved: boolean
  lastModified: Date
  handle?: FileSystemFileHandle
}

export interface EditorPane {
  id: string
  fileId: string | null
  type: 'editor' | 'welcome'
}

export interface SplitLayout {
  direction: 'horizontal' | 'vertical'
  panes: EditorPane[]
  activePaneId: string
  sizes: number[] // percentage sizes for each pane
}

export interface UndoRedoState {
  past: string[]
  present: string
  future: string[]
}

export interface FileHistory {
  [fileId: string]: UndoRedoState
}

export interface EditorSettings {
  theme: 'light' | 'dark' | 'auto'
  fontSize: number
  fontFamily: string
  wordWrap: boolean
  lineNumbers: boolean
  minimap: boolean
  tabSize: number
  insertSpaces: boolean
  autoSave: boolean
  autoSaveDelay: number
  formatOnSave: boolean
  cursorBlinking: 'blink' | 'smooth' | 'phase' | 'expand' | 'solid'
  renderWhitespace: 'none' | 'boundary' | 'all'
  smoothScrolling: boolean
  
  // AI Completion Settings
  aiCompletion: {
    enabled: boolean
    autoTrigger: boolean
    debounceDelay: number
    maxSuggestions: number
    showMultipleSuggestions: boolean
    provider: string
    temperature: number
    maxTokens: number
  }
}

export interface SidebarState {
  isFileExplorerOpen: boolean
  isChatOpen: boolean
  isSearchOpen: boolean
  isExtensionsOpen: boolean
  fileExplorerWidth: number
  chatWidth: number
  searchWidth: number
  extensionsWidth: number
}

export interface RecentFile {
  id: string
  name: string
  path: string
  lastOpened: Date
  pinned: boolean
}

export interface Workspace {
  id: string
  name: string
  path: string
  lastOpened: Date
  files: string[] // file IDs
  settings: Partial<EditorSettings>
}

// Action types for undo/redo
export type EditorAction = 
  | { type: 'SET_CONTENT'; content: string }
  | { type: 'INSERT_TEXT'; text: string; position: number }
  | { type: 'DELETE_TEXT'; text: string; position: number; length: number }
  | { type: 'REPLACE_TEXT'; oldText: string; newText: string; position: number }

// Persistence configuration
export interface PersistenceConfig {
  name: string
  version: number
  partialize?: (state: any) => any
  onRehydrateStorage?: () => (state?: any) => void
}