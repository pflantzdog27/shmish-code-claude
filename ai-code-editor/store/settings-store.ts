import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import { immer } from 'zustand/middleware/immer'
import { EditorSettings } from './types'

interface SettingsStoreState extends EditorSettings {
  // Actions
  updateSettings: (settings: Partial<EditorSettings>) => void
  resetSettings: () => void
  updateTheme: (theme: EditorSettings['theme']) => void
  updateFontSize: (fontSize: number) => void
  updateFontFamily: (fontFamily: string) => void
  toggleWordWrap: () => void
  toggleLineNumbers: () => void
  toggleMinimap: () => void
  toggleAutoSave: () => void
  updateTabSize: (tabSize: number) => void
  updateAutoSaveDelay: (delay: number) => void
  toggleFormatOnSave: () => void
  updateCursorBlinking: (blinking: EditorSettings['cursorBlinking']) => void
  updateRenderWhitespace: (whitespace: EditorSettings['renderWhitespace']) => void
  toggleSmoothScrolling: () => void
  
  // AI Completion actions
  toggleAICompletion: () => void
  toggleAutoTrigger: () => void
  updateDebounceDelay: (delay: number) => void
  updateMaxSuggestions: (count: number) => void
  toggleMultipleSuggestions: () => void
  updateAIProvider: (provider: string) => void
  updateAITemperature: (temperature: number) => void
  updateAIMaxTokens: (tokens: number) => void
  
  // Presets
  loadPreset: (presetName: string) => void
  saveAsPreset: (presetName: string) => void
  getPresets: () => Record<string, Partial<EditorSettings>>
  deletePreset: (presetName: string) => void
}

// Default settings
const defaultSettings: EditorSettings = {
  theme: 'dark',
  fontSize: 14,
  fontFamily: 'Monaco, "Courier New", monospace',
  wordWrap: false,
  lineNumbers: true,
  minimap: true,
  tabSize: 2,
  insertSpaces: true,
  autoSave: true,
  autoSaveDelay: 2000,
  formatOnSave: false,
  cursorBlinking: 'smooth',
  renderWhitespace: 'boundary',
  smoothScrolling: true,
  
  // AI Completion default settings
  aiCompletion: {
    enabled: true,
    autoTrigger: true,
    debounceDelay: 300,
    maxSuggestions: 3,
    showMultipleSuggestions: false,
    provider: 'claude',
    temperature: 0.3,
    maxTokens: 100
  }
}

// Common presets
const defaultPresets: Record<string, Partial<EditorSettings>> = {
  'VS Code': {
    fontSize: 14,
    fontFamily: 'Consolas, "Courier New", monospace',
    tabSize: 4,
    wordWrap: false,
    minimap: true,
    cursorBlinking: 'blink',
    renderWhitespace: 'boundary'
  },
  'Sublime Text': {
    fontSize: 13,
    fontFamily: '"Source Code Pro", monospace',
    tabSize: 4,
    wordWrap: false,
    minimap: true,
    cursorBlinking: 'solid',
    renderWhitespace: 'none'
  },
  'Vim': {
    fontSize: 12,
    fontFamily: '"DejaVu Sans Mono", monospace',
    tabSize: 8,
    wordWrap: false,
    minimap: false,
    cursorBlinking: 'solid',
    renderWhitespace: 'all'
  },
  'Minimal': {
    fontSize: 16,
    fontFamily: '"SF Mono", Monaco, monospace',
    tabSize: 2,
    wordWrap: true,
    minimap: false,
    lineNumbers: false,
    cursorBlinking: 'smooth',
    renderWhitespace: 'none'
  }
}

export const useSettingsStore = create<SettingsStoreState>()(
  devtools(
    persist(
      immer((set, get) => ({
        // Initial settings (will be overridden by persisted state if available)
        ...defaultSettings,
        
        // Update multiple settings at once
        updateSettings: (newSettings) => {
          set((state) => {
            Object.assign(state, newSettings)
          })
        },
        
        // Reset to default settings
        resetSettings: () => {
          set((state) => {
            Object.assign(state, defaultSettings)
          })
        },
        
        // Individual setting updates
        updateTheme: (theme) => {
          set((state) => {
            state.theme = theme
          })
        },
        
        updateFontSize: (fontSize) => {
          set((state) => {
            // Clamp font size between 8 and 32
            state.fontSize = Math.max(8, Math.min(32, fontSize))
          })
        },
        
        updateFontFamily: (fontFamily) => {
          set((state) => {
            state.fontFamily = fontFamily
          })
        },
        
        toggleWordWrap: () => {
          set((state) => {
            state.wordWrap = !state.wordWrap
          })
        },
        
        toggleLineNumbers: () => {
          set((state) => {
            state.lineNumbers = !state.lineNumbers
          })
        },
        
        toggleMinimap: () => {
          set((state) => {
            state.minimap = !state.minimap
          })
        },
        
        toggleAutoSave: () => {
          set((state) => {
            state.autoSave = !state.autoSave
          })
        },
        
        updateTabSize: (tabSize) => {
          set((state) => {
            // Clamp tab size between 1 and 8
            state.tabSize = Math.max(1, Math.min(8, tabSize))
          })
        },
        
        updateAutoSaveDelay: (delay) => {
          set((state) => {
            // Clamp delay between 500ms and 10s
            state.autoSaveDelay = Math.max(500, Math.min(10000, delay))
          })
        },
        
        toggleFormatOnSave: () => {
          set((state) => {
            state.formatOnSave = !state.formatOnSave
          })
        },
        
        updateCursorBlinking: (blinking) => {
          set((state) => {
            state.cursorBlinking = blinking
          })
        },
        
        updateRenderWhitespace: (whitespace) => {
          set((state) => {
            state.renderWhitespace = whitespace
          })
        },
        
        toggleSmoothScrolling: () => {
          set((state) => {
            state.smoothScrolling = !state.smoothScrolling
          })
        },
        
        // AI Completion actions
        toggleAICompletion: () => {
          set((state) => {
            state.aiCompletion.enabled = !state.aiCompletion.enabled
          })
        },
        
        toggleAutoTrigger: () => {
          set((state) => {
            state.aiCompletion.autoTrigger = !state.aiCompletion.autoTrigger
          })
        },
        
        updateDebounceDelay: (delay) => {
          set((state) => {
            state.aiCompletion.debounceDelay = Math.max(100, Math.min(2000, delay))
          })
        },
        
        updateMaxSuggestions: (count) => {
          set((state) => {
            state.aiCompletion.maxSuggestions = Math.max(1, Math.min(10, count))
          })
        },
        
        toggleMultipleSuggestions: () => {
          set((state) => {
            state.aiCompletion.showMultipleSuggestions = !state.aiCompletion.showMultipleSuggestions
          })
        },
        
        updateAIProvider: (provider) => {
          set((state) => {
            state.aiCompletion.provider = provider
          })
        },
        
        updateAITemperature: (temperature) => {
          set((state) => {
            state.aiCompletion.temperature = Math.max(0, Math.min(2, temperature))
          })
        },
        
        updateAIMaxTokens: (tokens) => {
          set((state) => {
            state.aiCompletion.maxTokens = Math.max(50, Math.min(500, tokens))
          })
        },
        
        // Preset management
        loadPreset: (presetName) => {
          const presets = get().getPresets()
          const preset = presets[presetName]
          
          if (preset) {
            set((state) => {
              Object.assign(state, preset)
            })
          }
        },
        
        saveAsPreset: (presetName) => {
          const currentSettings = get()
          const settingsToSave: Partial<EditorSettings> = {
            fontSize: currentSettings.fontSize,
            fontFamily: currentSettings.fontFamily,
            wordWrap: currentSettings.wordWrap,
            lineNumbers: currentSettings.lineNumbers,
            minimap: currentSettings.minimap,
            tabSize: currentSettings.tabSize,
            insertSpaces: currentSettings.insertSpaces,
            cursorBlinking: currentSettings.cursorBlinking,
            renderWhitespace: currentSettings.renderWhitespace,
            smoothScrolling: currentSettings.smoothScrolling
          }
          
          // Save to localStorage
          try {
            const presets = get().getPresets()
            presets[presetName] = settingsToSave
            localStorage.setItem('editor-presets', JSON.stringify(presets))
          } catch (error) {
            console.error('Failed to save preset:', error)
          }
        },
        
        getPresets: () => {
          try {
            const stored = localStorage.getItem('editor-presets')
            const customPresets = stored ? JSON.parse(stored) : {}
            return { ...defaultPresets, ...customPresets }
          } catch (error) {
            console.error('Failed to load presets:', error)
            return defaultPresets
          }
        },
        
        deletePreset: (presetName) => {
          // Don't allow deletion of default presets
          if (defaultPresets[presetName]) {
            return
          }
          
          try {
            const presets = get().getPresets()
            delete presets[presetName]
            
            // Remove default presets before saving
            const customPresets = { ...presets }
            Object.keys(defaultPresets).forEach(key => {
              delete customPresets[key]
            })
            
            localStorage.setItem('editor-presets', JSON.stringify(customPresets))
          } catch (error) {
            console.error('Failed to delete preset:', error)
          }
        }
      })),
      {
        name: 'settings-store',
        partialize: (state) => {
          // Persist all settings except functions
          const { 
            updateSettings, 
            resetSettings, 
            updateTheme,
            updateFontSize,
            updateFontFamily,
            toggleWordWrap,
            toggleLineNumbers,
            toggleMinimap,
            toggleAutoSave,
            updateTabSize,
            updateAutoSaveDelay,
            toggleFormatOnSave,
            updateCursorBlinking,
            updateRenderWhitespace,
            toggleSmoothScrolling,
            toggleAICompletion,
            toggleAutoTrigger,
            updateDebounceDelay,
            updateMaxSuggestions,
            toggleMultipleSuggestions,
            updateAIProvider,
            updateAITemperature,
            updateAIMaxTokens,
            loadPreset,
            saveAsPreset,
            getPresets,
            deletePreset,
            ...settings 
          } = state
          return settings
        }
      }
    ),
    { name: 'SettingsStore' }
  )
)

// Computed values hook
export const useComputedSettings = () => {
  const settings = useSettingsStore()
  
  return {
    ...settings,
    // Monaco editor options
    monacoOptions: {
      fontSize: settings.fontSize,
      fontFamily: settings.fontFamily,
      wordWrap: settings.wordWrap ? 'on' : 'off',
      lineNumbers: settings.lineNumbers ? 'on' : 'off',
      minimap: { enabled: settings.minimap },
      tabSize: settings.tabSize,
      insertSpaces: settings.insertSpaces,
      cursorBlinking: settings.cursorBlinking,
      renderWhitespace: settings.renderWhitespace,
      smoothScrolling: settings.smoothScrolling,
      automaticLayout: true,
      scrollBeyondLastLine: false,
      folding: true,
      bracketPairColorization: { enabled: true }
    }
  }
}