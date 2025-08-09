import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import { immer } from 'zustand/middleware/immer'
import { SidebarState } from './types'

interface UIStoreState extends SidebarState {
  // Panel states
  isStatusBarVisible: boolean
  isMenuBarVisible: boolean
  isToolbarVisible: boolean
  
  // Layout states
  editorLayout: 'single' | 'split-horizontal' | 'split-vertical'
  zenMode: boolean
  fullscreen: boolean
  
  // Responsive states
  isMobile: boolean
  isTablet: boolean
  
  // Actions - Sidebar toggles
  toggleFileExplorer: () => void
  toggleChat: () => void
  toggleSearch: () => void
  toggleExtensions: () => void
  
  // Actions - Sidebar sizing
  setFileExplorerWidth: (width: number) => void
  setChatWidth: (width: number) => void
  setSearchWidth: (width: number) => void
  setExtensionsWidth: (width: number) => void
  
  // Actions - Panel toggles
  toggleStatusBar: () => void
  toggleMenuBar: () => void
  toggleToolbar: () => void
  
  // Actions - Layout
  setEditorLayout: (layout: UIStoreState['editorLayout']) => void
  toggleZenMode: () => void
  toggleFullscreen: () => void
  
  // Actions - Responsive
  setDeviceType: (isMobile: boolean, isTablet: boolean) => void
  
  // Utility actions
  hideAllSidebars: () => void
  showAllSidebars: () => void
  resetLayout: () => void
  
  // Computed getters
  getLeftSidebarWidth: () => number
  getRightSidebarWidth: () => number
  getActiveSidebar: () => 'file-explorer' | 'search' | 'extensions' | 'chat' | null
}

// Default state
const defaultSidebarState: SidebarState = {
  isFileExplorerOpen: true,
  isChatOpen: true,
  isSearchOpen: false,
  isExtensionsOpen: false,
  fileExplorerWidth: 300,
  chatWidth: 350,
  searchWidth: 300,
  extensionsWidth: 300
}

// Breakpoints for responsive design
const MOBILE_BREAKPOINT = 768
const TABLET_BREAKPOINT = 1024

export const useUIStore = create<UIStoreState>()(
  devtools(
    persist(
      immer((set, get) => ({
        // Initial state
        ...defaultSidebarState,
        isStatusBarVisible: true,
        isMenuBarVisible: true,
        isToolbarVisible: true,
        editorLayout: 'single',
        zenMode: false,
        fullscreen: false,
        isMobile: false,
        isTablet: false,
        
        // Sidebar toggle actions
        toggleFileExplorer: () => {
          set((state) => {
            // If opening file explorer, close other left sidebars
            if (!state.isFileExplorerOpen) {
              state.isSearchOpen = false
              state.isExtensionsOpen = false
            }
            state.isFileExplorerOpen = !state.isFileExplorerOpen
          })
        },
        
        toggleChat: () => {
          set((state) => {
            state.isChatOpen = !state.isChatOpen
          })
        },
        
        toggleSearch: () => {
          set((state) => {
            // If opening search, close other left sidebars
            if (!state.isSearchOpen) {
              state.isFileExplorerOpen = false
              state.isExtensionsOpen = false
            }
            state.isSearchOpen = !state.isSearchOpen
          })
        },
        
        toggleExtensions: () => {
          set((state) => {
            // If opening extensions, close other left sidebars
            if (!state.isExtensionsOpen) {
              state.isFileExplorerOpen = false
              state.isSearchOpen = false
            }
            state.isExtensionsOpen = !state.isExtensionsOpen
          })
        },
        
        // Sidebar sizing actions
        setFileExplorerWidth: (width) => {
          set((state) => {
            // Clamp width between 200 and 600 pixels
            state.fileExplorerWidth = Math.max(200, Math.min(600, width))
          })
        },
        
        setChatWidth: (width) => {
          set((state) => {
            state.chatWidth = Math.max(250, Math.min(600, width))
          })
        },
        
        setSearchWidth: (width) => {
          set((state) => {
            state.searchWidth = Math.max(200, Math.min(600, width))
          })
        },
        
        setExtensionsWidth: (width) => {
          set((state) => {
            state.extensionsWidth = Math.max(200, Math.min(600, width))
          })
        },
        
        // Panel toggle actions
        toggleStatusBar: () => {
          set((state) => {
            state.isStatusBarVisible = !state.isStatusBarVisible
          })
        },
        
        toggleMenuBar: () => {
          set((state) => {
            state.isMenuBarVisible = !state.isMenuBarVisible
          })
        },
        
        toggleToolbar: () => {
          set((state) => {
            state.isToolbarVisible = !state.isToolbarVisible
          })
        },
        
        // Layout actions
        setEditorLayout: (layout) => {
          set((state) => {
            state.editorLayout = layout
          })
        },
        
        toggleZenMode: () => {
          set((state) => {
            state.zenMode = !state.zenMode
            
            // In zen mode, hide all UI elements except editor
            if (state.zenMode) {
              state.isFileExplorerOpen = false
              state.isChatOpen = false
              state.isSearchOpen = false
              state.isExtensionsOpen = false
              state.isStatusBarVisible = false
              state.isToolbarVisible = false
            } else {
              // Restore default UI
              state.isFileExplorerOpen = true
              state.isChatOpen = true
              state.isStatusBarVisible = true
              state.isToolbarVisible = true
            }
          })
        },
        
        toggleFullscreen: () => {
          set((state) => {
            state.fullscreen = !state.fullscreen
            
            // Handle fullscreen API
            if (state.fullscreen) {
              document.documentElement.requestFullscreen?.()
            } else {
              document.exitFullscreen?.()
            }
          })
        },
        
        // Responsive actions
        setDeviceType: (isMobile, isTablet) => {
          set((state) => {
            const wasDesktop = !state.isMobile && !state.isTablet
            const isDesktop = !isMobile && !isTablet
            
            state.isMobile = isMobile
            state.isTablet = isTablet
            
            // Auto-adjust layout for mobile
            if (isMobile && !state.zenMode) {
              state.isFileExplorerOpen = false
              state.isChatOpen = false
              state.isSearchOpen = false
              state.isExtensionsOpen = false
            } else if (isTablet && !wasDesktop) {
              // Tablet - show only one sidebar at a time
              if (state.isFileExplorerOpen) {
                state.isChatOpen = false
              }
            } else if (isDesktop && (state.isMobile || state.isTablet)) {
              // Switching to desktop - restore default layout
              state.isFileExplorerOpen = true
              state.isChatOpen = true
            }
          })
        },
        
        // Utility actions
        hideAllSidebars: () => {
          set((state) => {
            state.isFileExplorerOpen = false
            state.isChatOpen = false
            state.isSearchOpen = false
            state.isExtensionsOpen = false
          })
        },
        
        showAllSidebars: () => {
          set((state) => {
            if (!state.isMobile) {
              state.isFileExplorerOpen = true
              state.isChatOpen = true
            }
          })
        },
        
        resetLayout: () => {
          set((state) => {
            Object.assign(state, {
              ...defaultSidebarState,
              isStatusBarVisible: true,
              isMenuBarVisible: true,
              isToolbarVisible: true,
              editorLayout: 'single',
              zenMode: false
            })
          })
        },
        
        // Computed getters
        getLeftSidebarWidth: () => {
          const state = get()
          if (state.isFileExplorerOpen) return state.fileExplorerWidth
          if (state.isSearchOpen) return state.searchWidth
          if (state.isExtensionsOpen) return state.extensionsWidth
          return 0
        },
        
        getRightSidebarWidth: () => {
          const state = get()
          return state.isChatOpen ? state.chatWidth : 0
        },
        
        getActiveSidebar: () => {
          const state = get()
          if (state.isFileExplorerOpen) return 'file-explorer'
          if (state.isSearchOpen) return 'search'
          if (state.isExtensionsOpen) return 'extensions'
          if (state.isChatOpen) return 'chat'
          return null
        }
      })),
      {
        name: 'ui-store',
        partialize: (state) => ({
          // Persist sidebar states and sizes
          isFileExplorerOpen: state.isFileExplorerOpen,
          isChatOpen: state.isChatOpen,
          isSearchOpen: state.isSearchOpen,
          isExtensionsOpen: state.isExtensionsOpen,
          fileExplorerWidth: state.fileExplorerWidth,
          chatWidth: state.chatWidth,
          searchWidth: state.searchWidth,
          extensionsWidth: state.extensionsWidth,
          
          // Persist panel visibility
          isStatusBarVisible: state.isStatusBarVisible,
          isMenuBarVisible: state.isMenuBarVisible,
          isToolbarVisible: state.isToolbarVisible,
          
          // Persist layout preferences
          editorLayout: state.editorLayout,
          zenMode: state.zenMode
        })
      }
    ),
    { name: 'UIStore' }
  )
)

// Hook for responsive handling
export const useResponsiveUI = () => {
  const setDeviceType = useUIStore(state => state.setDeviceType)
  
  // Set up media query listeners
  if (typeof window !== 'undefined') {
    const mobileQuery = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`)
    const tabletQuery = window.matchMedia(`(max-width: ${TABLET_BREAKPOINT}px)`)
    
    const updateDeviceType = () => {
      const isMobile = mobileQuery.matches
      const isTablet = !isMobile && tabletQuery.matches
      setDeviceType(isMobile, isTablet)
    }
    
    // Initial check
    updateDeviceType()
    
    // Add listeners
    mobileQuery.addEventListener('change', updateDeviceType)
    tabletQuery.addEventListener('change', updateDeviceType)
    
    // Cleanup
    return () => {
      mobileQuery.removeEventListener('change', updateDeviceType)
      tabletQuery.removeEventListener('change', updateDeviceType)
    }
  }
  
  return () => {}
}

// Keyboard shortcut handlers
export const useUIShortcuts = () => {
  const {
    toggleFileExplorer,
    toggleChat,
    toggleSearch,
    toggleZenMode,
    toggleFullscreen
  } = useUIStore()
  
  return {
    'mod+b': toggleFileExplorer, // Cmd/Ctrl + B
    'mod+shift+e': toggleFileExplorer, // Cmd/Ctrl + Shift + E
    'mod+shift+f': toggleSearch, // Cmd/Ctrl + Shift + F
    'mod+shift+x': toggleChat, // Cmd/Ctrl + Shift + X (Extensions in VS Code, but we'll use for chat)
    'mod+k z': toggleZenMode, // Cmd/Ctrl + K, Z
    'f11': toggleFullscreen, // F11
  }
}