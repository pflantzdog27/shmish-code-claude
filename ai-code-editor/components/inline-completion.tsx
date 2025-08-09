"use client"

import { useEffect, useRef, useCallback, useState } from 'react'
import * as monaco from 'monaco-editor'
import { aiCompletionService, CompletionContext, InlineCompletion } from '@/lib/ai-completion'
import { useSettingsStore } from '@/store/settings-store'
import { CompletionDropdown, CompletionItem, useCompletionDropdown } from './completion-dropdown'

interface InlineCompletionProviderProps {
  editor: monaco.editor.IStandaloneCodeEditor | null
  monaco: typeof import('monaco-editor') | null
  language: string
  filePath?: string
}

export function InlineCompletionProvider({ 
  editor: editorInstance, 
  monaco, 
  language, 
  filePath 
}: InlineCompletionProviderProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [currentCompletion, setCurrentCompletion] = useState<InlineCompletion | null>(null)
  const completionWidgetRef = useRef<HTMLDivElement | null>(null)
  const settings = useSettingsStore()
  
  // Get settings from store
  const autoCompletionEnabled = settings.aiCompletion.enabled
  const autoTriggerEnabled = settings.aiCompletion.autoTrigger
  const showMultipleSuggestions = settings.aiCompletion.showMultipleSuggestions
  const debounceDelay = settings.aiCompletion.debounceDelay
  const maxSuggestions = settings.aiCompletion.maxSuggestions
  
  const [decorationIds, setDecorationIds] = useState<string[]>([])
  const { 
    isVisible: isDropdownVisible, 
    suggestions, 
    position: dropdownPosition,
    showDropdown, 
    hideDropdown 
  } = useCompletionDropdown()

  const clearCompletion = useCallback(() => {
    if (editorInstance && decorationIds.length > 0) {
      editorInstance.deltaDecorations(decorationIds, [])
      setDecorationIds([])
    }
    setCurrentCompletion(null)
    hideDropdown()
  }, [editorInstance, decorationIds, hideDropdown])

  const showInlineCompletion = useCallback(async (position: monaco.IPosition) => {
    if (!editorInstance || !monaco || !autoCompletionEnabled || isLoading) {
      return
    }

    setIsLoading(true)
    
    try {
      const context = aiCompletionService.buildCompletionContext(editorInstance, position, filePath)
      
      // Build the prompt for code completion
      const prompt = buildCompletionPrompt(context, language, showMultipleSuggestions ? maxSuggestions : 1)
      
      const response = await aiCompletionService.getDebouncedCompletion({
        prompt,
        language,
        context: context.nearbyCode,
        maxTokens: settings.aiCompletion.maxTokens,
        temperature: settings.aiCompletion.temperature,
        provider: settings.aiCompletion.provider
      })

      if (response.completion && response.completion.trim()) {
        // Parse multiple completions if available (assuming they're separated by newlines)
        const completionTexts = response.completion.split('\n---\n').filter(c => c.trim())
        
        if (showMultipleSuggestions && completionTexts.length > 1) {
          // Show dropdown with multiple suggestions
          const completionItems: CompletionItem[] = completionTexts.map((text, index) => ({
            text: text.trim(),
            insertText: text.trim(),
            priority: completionTexts.length - index, // First suggestion has highest priority
            description: `Suggestion ${index + 1}`
          }))
          
          showDropdown(completionItems, position)
        } else {
          // Show inline ghost text for single suggestion
          const completion = aiCompletionService.createInlineCompletion(
            completionTexts[0], 
            position
          )
          
          setCurrentCompletion(completion)
          
          // Create ghost text decoration
          const newDecorations = editorInstance.deltaDecorations(decorationIds, [
            {
              range: completion.range,
              options: {
                after: {
                  content: completion.text,
                  inlineClassName: 'inline-completion-ghost-text'
                }
              }
            }
          ])
          
          setDecorationIds(newDecorations)
        }
      }
    } catch (error) {
      console.error('Inline completion error:', error)
    } finally {
      setIsLoading(false)
    }
  }, [editorInstance, monaco, language, filePath, autoCompletionEnabled, isLoading, decorationIds, showMultipleSuggestions, maxSuggestions, settings, showDropdown])

  const acceptCompletion = useCallback(() => {
    if (!editorInstance || !currentCompletion) return

    const position = editorInstance.getPosition()
    if (!position) return

    // Insert the completion text
    editorInstance.executeEdits('inline-completion', [
      {
        range: currentCompletion.range,
        text: currentCompletion.insertText
      }
    ])

    // Move cursor to end of insertion
    const newPosition = {
      lineNumber: position.lineNumber,
      column: position.column + currentCompletion.insertText.length
    }
    editorInstance.setPosition(newPosition)
    
    clearCompletion()
  }, [editorInstance, currentCompletion, clearCompletion])

  const handleDropdownSelect = useCallback((item: CompletionItem) => {
    if (!editorInstance || !dropdownPosition) return

    // Insert the selected completion
    editorInstance.executeEdits('inline-completion', [
      {
        range: {
          startLineNumber: dropdownPosition.lineNumber,
          startColumn: dropdownPosition.column,
          endLineNumber: dropdownPosition.lineNumber,
          endColumn: dropdownPosition.column
        },
        text: item.insertText
      }
    ])

    // Move cursor to end of insertion
    const newPosition = {
      lineNumber: dropdownPosition.lineNumber,
      column: dropdownPosition.column + item.insertText.length
    }
    editorInstance.setPosition(newPosition)
    
    clearCompletion()
  }, [editorInstance, dropdownPosition, clearCompletion])

  const triggerManualCompletion = useCallback(() => {
    if (!editorInstance) return
    
    const position = editorInstance.getPosition()
    if (position) {
      clearCompletion()
      showInlineCompletion(position)
    }
  }, [editorInstance, showInlineCompletion, clearCompletion])

  useEffect(() => {
    if (!editorInstance || !monaco) return

    const disposables: monaco.IDisposable[] = []

    // Add CSS for ghost text
    const style = document.createElement('style')
    style.textContent = `
      .inline-completion-ghost-text {
        color: #64748b !important;
        font-style: italic;
        opacity: 0.6;
      }
      .monaco-editor.vs-dark .inline-completion-ghost-text {
        color: #64748b !important;
      }
      .monaco-editor.vs .inline-completion-ghost-text {
        color: #64748b !important;
      }
    `
    document.head.appendChild(style)

    // Listen for content changes
    disposables.push(
      editorInstance.onDidChangeModelContent((e) => {
        if (autoCompletionEnabled && autoTriggerEnabled) {
          const position = editorInstance.getPosition()
          if (position) {
            clearCompletion()
            // Only trigger if typing (not pasting large content)
            if (e.changes.some(change => change.text.length <= 3)) {
              showInlineCompletion(position)
            }
          }
        }
      })
    )

    // Listen for cursor position changes
    disposables.push(
      editorInstance.onDidChangeCursorPosition((e) => {
        if (currentCompletion && 
            (e.position.lineNumber !== currentCompletion.range.startLineNumber ||
             e.position.column !== currentCompletion.range.startColumn)) {
          clearCompletion()
        }
      })
    )

    // Add keyboard event handlers
    disposables.push(
      editorInstance.onKeyDown((e) => {
        if (e.keyCode === monaco.KeyCode.Tab && (currentCompletion || isDropdownVisible)) {
          if (currentCompletion && !isDropdownVisible) {
            e.preventDefault()
            e.stopPropagation()
            acceptCompletion()
          }
          // If dropdown is visible, let it handle the Tab key
        } else if (e.keyCode === monaco.KeyCode.Escape && (currentCompletion || isDropdownVisible)) {
          e.preventDefault()
          e.stopPropagation()
          clearCompletion()
        } else if (e.keyCode === monaco.KeyCode.Space && e.ctrlKey && !isDropdownVisible) {
          e.preventDefault()
          e.stopPropagation()
          triggerManualCompletion()
        }
      })
    )

    // Clean up on unmount
    return () => {
      disposables.forEach(d => d.dispose())
      clearCompletion()
      document.head.removeChild(style)
    }
  }, [editorInstance, monaco, autoCompletionEnabled, autoTriggerEnabled, currentCompletion, isDropdownVisible, showInlineCompletion, clearCompletion, acceptCompletion, triggerManualCompletion])

  return (
    <CompletionDropdown
      editor={editorInstance}
      position={dropdownPosition}
      suggestions={suggestions}
      onSelect={handleDropdownSelect}
      onDismiss={hideDropdown}
      isVisible={isDropdownVisible}
    />
  )
}

function buildCompletionPrompt(context: CompletionContext, language: string, maxSuggestions = 1): string {
  let prompt = `Complete the following ${language} code:\n\n`
  
  if (context.imports && context.imports.length > 0) {
    prompt += `Imports:\n${context.imports.join('\n')}\n\n`
  }
  
  prompt += `Context:\n${context.precedingText}`
  
  // Add cursor marker
  prompt += '<CURSOR>'
  
  if (context.followingText.trim()) {
    prompt += `\n\n${context.followingText.slice(0, 200)}`
  }
  
  if (maxSuggestions > 1) {
    prompt += `\n\nProvide ${maxSuggestions} different code completions for the cursor position. Separate each completion with "---" on a new line. Each completion should be different and contextually appropriate. Do not include explanations or markdown formatting.`
  } else {
    prompt += `\n\nProvide only the code that should be inserted at the cursor position. Do not include explanations or markdown formatting. Keep the completion concise and contextually appropriate.`
  }
  
  return prompt
}

// Hook to use inline completion in Monaco Editor
export function useInlineCompletion(
  editor: monaco.editor.IStandaloneCodeEditor | null,
  monacoInstance: typeof import('monaco-editor') | null,
  language: string,
  filePath?: string
) {
  return {
    InlineCompletionProvider: () => (
      <InlineCompletionProvider 
        editor={editor}
        monaco={monacoInstance}
        language={language}
        filePath={filePath}
      />
    )
  }
}