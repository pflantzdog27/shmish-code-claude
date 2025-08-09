import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import { immer } from 'zustand/middleware/immer'
import { EditorFile, EditorPane, SplitLayout, RecentFile } from './types'
import { getFileExtension, getLanguageFromPath } from '@/lib/file-utils'

interface FileStoreState {
  // Files
  files: Record<string, EditorFile>
  fileOrder: string[]
  
  // Split layout
  splitLayout: SplitLayout
  
  // Recent files
  recentFiles: RecentFile[]
  
  // Actions
  openFile: (file: Partial<EditorFile> & { id: string; name: string; path: string }) => void
  closeFile: (fileId: string) => void
  updateFileContent: (fileId: string, content: string) => void
  saveFile: (fileId: string) => void
  renameFile: (fileId: string, newName: string, newPath: string) => void
  
  // Tab management
  setActiveFile: (fileId: string, paneId?: string) => void
  moveFileToPane: (fileId: string, targetPaneId: string) => void
  
  // Split pane management
  splitPane: (paneId: string, direction: 'horizontal' | 'vertical') => void
  unsplitPane: (paneId: string) => void
  resizePanes: (sizes: number[]) => void
  setActivePaneId: (paneId: string) => void
  
  // Recent files
  addToRecentFiles: (file: Pick<EditorFile, 'id' | 'name' | 'path'>) => void
  removeFromRecentFiles: (fileId: string) => void
  togglePinRecentFile: (fileId: string) => void
  clearRecentFiles: () => void
  
  // Utility
  getActiveFile: () => EditorFile | null
  getActivePane: () => EditorPane | null
  getUnsavedFiles: () => EditorFile[]
  hasUnsavedChanges: () => boolean
}


// Helper to create a new pane
const createPane = (fileId: string | null = null): EditorPane => ({
  id: `pane_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  fileId,
  type: fileId ? 'editor' : 'welcome'
})

// Helper to create initial split layout
const createInitialSplitLayout = (): SplitLayout => ({
  direction: 'horizontal',
  panes: [createPane()],
  activePaneId: '',
  sizes: [100]
})

export const useFileStore = create<FileStoreState>()(
  devtools(
    persist(
      immer((set, get) => {
        const initialLayout = createInitialSplitLayout()
        initialLayout.activePaneId = initialLayout.panes[0].id
        
        return {
          // Initial state
          files: {},
          fileOrder: [],
          splitLayout: initialLayout,
          recentFiles: [],
          
          // File management actions
          openFile: (fileData) => {
            set((state) => {
              const existingFile = state.files[fileData.id]
              
              if (existingFile) {
                // File already open, just activate it
                const activePane = state.splitLayout.panes.find(
                  p => p.id === state.splitLayout.activePaneId
                )
                if (activePane) {
                  activePane.fileId = fileData.id
                  activePane.type = 'editor'
                }
              } else {
                // Create new file
                const newFile: EditorFile = {
                  id: fileData.id,
                  name: fileData.name,
                  path: fileData.path,
                  content: fileData.content || '',
                  originalContent: fileData.content || '',
                  language: getLanguageFromPath(fileData.path),
                  isUnsaved: false,
                  lastModified: new Date(),
                  handle: fileData.handle
                }
                
                state.files[fileData.id] = newFile
                state.fileOrder.push(fileData.id)
                
                // Open in active pane
                const activePane = state.splitLayout.panes.find(
                  p => p.id === state.splitLayout.activePaneId
                )
                if (activePane) {
                  activePane.fileId = fileData.id
                  activePane.type = 'editor'
                }
              }
              
              // Add to recent files
              get().addToRecentFiles(fileData)
            })
          },
          
          closeFile: (fileId) => {
            set((state) => {
              // Remove from files
              delete state.files[fileId]
              state.fileOrder = state.fileOrder.filter(id => id !== fileId)
              
              // Remove from all panes
              state.splitLayout.panes.forEach(pane => {
                if (pane.fileId === fileId) {
                  pane.fileId = null
                  pane.type = 'welcome'
                }
              })
            })
          },
          
          updateFileContent: (fileId, content) => {
            set((state) => {
              const file = state.files[fileId]
              if (file) {
                file.content = content
                file.isUnsaved = content !== file.originalContent
                file.lastModified = new Date()
              }
            })
          },
          
          saveFile: (fileId) => {
            set((state) => {
              const file = state.files[fileId]
              if (file) {
                file.originalContent = file.content
                file.isUnsaved = false
                file.lastModified = new Date()
              }
            })
          },
          
          renameFile: (fileId, newName, newPath) => {
            set((state) => {
              const file = state.files[fileId]
              if (file) {
                file.name = newName
                file.path = newPath
                file.language = getLanguageFromPath(newPath)
              }
            })
          },
          
          // Tab management
          setActiveFile: (fileId, paneId) => {
            set((state) => {
              const targetPaneId = paneId || state.splitLayout.activePaneId
              const pane = state.splitLayout.panes.find(p => p.id === targetPaneId)
              
              if (pane && state.files[fileId]) {
                pane.fileId = fileId
                pane.type = 'editor'
                state.splitLayout.activePaneId = targetPaneId
              }
            })
          },
          
          moveFileToPane: (fileId, targetPaneId) => {
            set((state) => {
              const targetPane = state.splitLayout.panes.find(p => p.id === targetPaneId)
              if (targetPane && state.files[fileId]) {
                // Remove from current panes
                state.splitLayout.panes.forEach(pane => {
                  if (pane.fileId === fileId) {
                    pane.fileId = null
                    pane.type = 'welcome'
                  }
                })
                
                // Add to target pane
                targetPane.fileId = fileId
                targetPane.type = 'editor'
                state.splitLayout.activePaneId = targetPaneId
              }
            })
          },
          
          // Split pane management
          splitPane: (paneId, direction) => {
            set((state) => {
              const paneIndex = state.splitLayout.panes.findIndex(p => p.id === paneId)
              if (paneIndex === -1) return
              
              const newPane = createPane()
              const currentSizes = state.splitLayout.sizes
              const currentSize = currentSizes[paneIndex]
              const newSize = currentSize / 2
              
              // Insert new pane after current pane
              state.splitLayout.panes.splice(paneIndex + 1, 0, newPane)
              
              // Update sizes
              const newSizes = [...currentSizes]
              newSizes[paneIndex] = newSize
              newSizes.splice(paneIndex + 1, 0, newSize)
              
              state.splitLayout.sizes = newSizes
              state.splitLayout.direction = direction
              state.splitLayout.activePaneId = newPane.id
            })
          },
          
          unsplitPane: (paneId) => {
            set((state) => {
              if (state.splitLayout.panes.length <= 1) return
              
              const paneIndex = state.splitLayout.panes.findIndex(p => p.id === paneId)
              if (paneIndex === -1) return
              
              // Remove pane
              const removedPane = state.splitLayout.panes[paneIndex]
              state.splitLayout.panes.splice(paneIndex, 1)
              
              // Distribute size to remaining panes
              const removedSize = state.splitLayout.sizes[paneIndex]
              state.splitLayout.sizes.splice(paneIndex, 1)
              
              if (state.splitLayout.sizes.length > 0) {
                const sizePerPane = removedSize / state.splitLayout.sizes.length
                state.splitLayout.sizes = state.splitLayout.sizes.map(size => size + sizePerPane)
              }
              
              // Update active pane if removed
              if (state.splitLayout.activePaneId === paneId) {
                state.splitLayout.activePaneId = state.splitLayout.panes[0]?.id || ''
              }
            })
          },
          
          resizePanes: (sizes) => {
            set((state) => {
              state.splitLayout.sizes = sizes
            })
          },
          
          setActivePaneId: (paneId) => {
            set((state) => {
              if (state.splitLayout.panes.some(p => p.id === paneId)) {
                state.splitLayout.activePaneId = paneId
              }
            })
          },
          
          // Recent files management
          addToRecentFiles: (file) => {
            set((state) => {
              // Remove existing entry
              state.recentFiles = state.recentFiles.filter(rf => rf.id !== file.id)
              
              // Add to beginning
              state.recentFiles.unshift({
                id: file.id,
                name: file.name,
                path: file.path,
                lastOpened: new Date(),
                pinned: false
              })
              
              // Keep only last 50 recent files
              state.recentFiles = state.recentFiles.slice(0, 50)
            })
          },
          
          removeFromRecentFiles: (fileId) => {
            set((state) => {
              state.recentFiles = state.recentFiles.filter(rf => rf.id !== fileId)
            })
          },
          
          togglePinRecentFile: (fileId) => {
            set((state) => {
              const recentFile = state.recentFiles.find(rf => rf.id === fileId)
              if (recentFile) {
                recentFile.pinned = !recentFile.pinned
              }
            })
          },
          
          clearRecentFiles: () => {
            set((state) => {
              // Keep only pinned files
              state.recentFiles = state.recentFiles.filter(rf => rf.pinned)
            })
          },
          
          // Utility functions
          getActiveFile: () => {
            const state = get()
            const activePane = state.splitLayout.panes.find(
              p => p.id === state.splitLayout.activePaneId
            )
            return activePane?.fileId ? state.files[activePane.fileId] || null : null
          },
          
          getActivePane: () => {
            const state = get()
            return state.splitLayout.panes.find(
              p => p.id === state.splitLayout.activePaneId
            ) || null
          },
          
          getUnsavedFiles: () => {
            const state = get()
            return Object.values(state.files).filter(file => file.isUnsaved)
          },
          
          hasUnsavedChanges: () => {
            const state = get()
            return Object.values(state.files).some(file => file.isUnsaved)
          }
        }
      }),
      {
        name: 'file-store',
        partialize: (state) => ({
          files: state.files,
          fileOrder: state.fileOrder,
          splitLayout: state.splitLayout,
          recentFiles: state.recentFiles.slice(0, 20), // Only persist last 20 recent files
        }),
      }
    ),
    { name: 'FileStore' }
  )
)