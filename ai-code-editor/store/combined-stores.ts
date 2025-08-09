import { useFileStore } from './file-store'
import { useHistoryStore } from './history-store'
import { useSettingsStore } from './settings-store'
import { useUIStore } from './ui-store'

// Combined hook for editor state
export const useEditorState = () => {
  const fileState = useFileStore()
  const historyState = useHistoryStore()
  const settingsState = useSettingsStore()
  const uiState = useUIStore()

  return {
    // File operations
    ...fileState,
    
    // History operations
    undo: historyState.undo,
    redo: historyState.redo,
    canUndo: historyState.canUndo,
    canRedo: historyState.canRedo,
    initializeFileHistory: historyState.initializeFileHistory,
    addHistoryEntry: historyState.addHistoryEntry,
    
    // Settings
    settings: {
      theme: settingsState.theme,
      fontSize: settingsState.fontSize,
      fontFamily: settingsState.fontFamily,
      wordWrap: settingsState.wordWrap,
      lineNumbers: settingsState.lineNumbers,
      minimap: settingsState.minimap,
      tabSize: settingsState.tabSize,
      autoSave: settingsState.autoSave,
      autoSaveDelay: settingsState.autoSaveDelay,
    },
    
    // Settings actions
    updateSettings: settingsState.updateSettings,
    updateTheme: settingsState.updateTheme,
    updateFontSize: settingsState.updateFontSize,
    toggleWordWrap: settingsState.toggleWordWrap,
    toggleLineNumbers: settingsState.toggleLineNumbers,
    toggleMinimap: settingsState.toggleMinimap,
    toggleAutoSave: settingsState.toggleAutoSave,
    
    // UI state
    ui: {
      isFileExplorerOpen: uiState.isFileExplorerOpen,
      isChatOpen: uiState.isChatOpen,
      isSearchOpen: uiState.isSearchOpen,
      zenMode: uiState.zenMode,
      isMobile: uiState.isMobile,
      isTablet: uiState.isTablet,
    },
    
    // UI actions
    toggleFileExplorer: uiState.toggleFileExplorer,
    toggleChat: uiState.toggleChat,
    toggleSearch: uiState.toggleSearch,
    toggleZenMode: uiState.toggleZenMode,
    
    // Combined utilities
    getEditorLayout: () => ({
      leftSidebarWidth: uiState.getLeftSidebarWidth(),
      rightSidebarWidth: uiState.getRightSidebarWidth(),
      activeSidebar: uiState.getActiveSidebar(),
    }),
    
    getEditorStats: () => {
      const activeFile = fileState.getActiveFile()
      const unsavedFiles = fileState.getUnsavedFiles()
      
      return {
        totalFiles: Object.keys(fileState.files).length,
        unsavedFiles: unsavedFiles.length,
        activeFile: activeFile?.name || null,
        hasUnsavedChanges: fileState.hasUnsavedChanges(),
        paneCount: fileState.splitLayout.panes.length,
        canUndo: activeFile ? historyState.canUndo(activeFile.id) : false,
        canRedo: activeFile ? historyState.canRedo(activeFile.id) : false,
      }
    }
  }
}

// Hook for workspace management
export const useWorkspace = () => {
  const { files, fileOrder, splitLayout } = useFileStore()
  const { theme, fontSize, wordWrap, autoSave } = useSettingsStore()
  const { isFileExplorerOpen, isChatOpen } = useUIStore()

  const getWorkspaceState = () => ({
    files: Object.values(files).map(file => ({
      id: file.id,
      name: file.name,
      path: file.path,
      isUnsaved: file.isUnsaved,
    })),
    fileOrder,
    splitLayout,
    settings: {
      theme,
      fontSize,
      wordWrap,
      autoSave,
    },
    ui: {
      isFileExplorerOpen,
      isChatOpen,
    }
  })

  const saveWorkspaceState = (name: string) => {
    const state = getWorkspaceState()
    localStorage.setItem(`workspace-${name}`, JSON.stringify({
      ...state,
      timestamp: new Date().toISOString(),
    }))
  }

  const loadWorkspaceState = (name: string) => {
    try {
      const stored = localStorage.getItem(`workspace-${name}`)
      if (stored) {
        return JSON.parse(stored)
      }
    } catch (error) {
      console.error('Failed to load workspace state:', error)
    }
    return null
  }

  const listWorkspaces = () => {
    const workspaces: Array<{ name: string; timestamp: string }> = []
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith('workspace-')) {
        const name = key.replace('workspace-', '')
        try {
          const data = JSON.parse(localStorage.getItem(key) || '{}')
          workspaces.push({
            name,
            timestamp: data.timestamp || 'Unknown'
          })
        } catch (error) {
          console.warn(`Invalid workspace data for ${name}`)
        }
      }
    }
    
    return workspaces.sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )
  }

  return {
    getWorkspaceState,
    saveWorkspaceState,
    loadWorkspaceState,
    listWorkspaces,
  }
}

// Hook for performance monitoring
export const usePerformanceMonitor = () => {
  const fileState = useFileStore()
  const historyState = useHistoryStore()
  
  const getPerformanceStats = () => {
    const totalFiles = Object.keys(fileState.files).length
    const totalHistory = Object.keys(historyState.fileHistories).reduce(
      (total, fileId) => {
        const history = historyState.fileHistories[fileId]
        return total + (history?.past.length || 0) + (history?.future.length || 0)
      },
      0
    )
    
    const memoryUsage = {
      files: totalFiles,
      historyEntries: totalHistory,
      estimatedMemoryMB: (totalFiles * 0.1) + (totalHistory * 0.05), // Rough estimate
    }
    
    return memoryUsage
  }
  
  const cleanupOldHistory = (maxAge: number = 24 * 60 * 60 * 1000) => {
    // This would require adding timestamps to history entries
    // For now, just clear history for closed files
    const openFileIds = Object.keys(fileState.files)
    const historyFileIds = Object.keys(historyState.fileHistories)
    
    historyFileIds.forEach(fileId => {
      if (!openFileIds.includes(fileId)) {
        historyState.clearHistory(fileId)
      }
    })
  }
  
  return {
    getPerformanceStats,
    cleanupOldHistory,
  }
}