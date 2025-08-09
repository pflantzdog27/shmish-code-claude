"use client"

import { useState, useCallback, useEffect, useRef } from 'react'
import * as monaco from 'monaco-editor'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  Replace,
  Sparkles,
  Check,
  X,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  Zap
} from 'lucide-react'
import { aiCodeManipulationService } from '@/lib/ai-code-manipulation'
import { cn } from '@/lib/utils'

interface AIReplaceModeProps {
  editor: monaco.editor.IStandaloneCodeEditor | null
  language: string
  filePath?: string
  onModeChange: (isActive: boolean) => void
}

interface ReplacementSuggestion {
  id: string
  originalText: string
  replacementText: string
  range: monaco.IRange
  confidence: number
  reason: string
}

interface ActiveReplacement {
  suggestion: ReplacementSuggestion
  decorationIds: string[]
  isApplied: boolean
}

export function AIReplaceMode({
  editor,
  language,
  filePath,
  onModeChange
}: AIReplaceModeProps) {
  const [isActive, setIsActive] = useState(false)
  const [replaceQuery, setReplaceQuery] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [suggestions, setSuggestions] = useState<ReplacementSuggestion[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [activeReplacements, setActiveReplacements] = useState<Map<string, ActiveReplacement>>(new Map())
  const inputRef = useRef<HTMLInputElement>(null)

  // Toggle replace mode
  const toggleReplaceMode = useCallback(() => {
    const newIsActive = !isActive
    setIsActive(newIsActive)
    onModeChange(newIsActive)
    
    if (newIsActive) {
      // Focus input when activating
      setTimeout(() => inputRef.current?.focus(), 100)
    } else {
      // Clear everything when deactivating
      clearAllReplacements()
      setSuggestions([])
      setReplaceQuery('')
      setCurrentIndex(0)
    }
  }, [isActive, onModeChange])

  // Clear all replacement decorations and suggestions
  const clearAllReplacements = useCallback(() => {
    if (!editor) return
    
    activeReplacements.forEach(({ decorationIds }) => {
      editor.deltaDecorations(decorationIds, [])
    })
    
    setActiveReplacements(new Map())
  }, [editor, activeReplacements])

  // Find and suggest replacements
  const findReplacements = useCallback(async () => {
    if (!editor || !replaceQuery.trim()) return

    setIsLoading(true)
    
    try {
      const code = editor.getValue()
      const instruction = `Find all instances in this code that match or are similar to: "${replaceQuery}". For each match, suggest an improved version and explain why. Return results as JSON array with fields: originalText, replacementText, reason, confidence (0-1).`

      const response = await aiCodeManipulationService.manipulateCode({
        code,
        instruction,
        language,
        filePath,
        temperature: 0.3,
        maxTokens: 1000
      })

      // Parse AI response to extract suggestions
      // This is a simplified version - in practice, you'd need more robust JSON parsing
      const suggestions = parseReplacementSuggestions(response.content, code)
      setSuggestions(suggestions)
      setCurrentIndex(0)
      
      if (suggestions.length > 0) {
        highlightSuggestions(suggestions)
      }
    } catch (error) {
      console.error('Replace mode error:', error)
    } finally {
      setIsLoading(false)
    }
  }, [editor, replaceQuery, language, filePath])

  // Parse AI response into replacement suggestions
  const parseReplacementSuggestions = useCallback((aiResponse: string, code: string): ReplacementSuggestion[] => {
    const suggestions: ReplacementSuggestion[] = []
    const lines = code.split('\n')
    
    // Simple pattern matching - look for the query in the code
    // In a real implementation, you'd use more sophisticated NLP/pattern matching
    const queryLower = replaceQuery.toLowerCase()
    
    lines.forEach((line, lineIndex) => {
      const lineLower = line.toLowerCase()
      let searchIndex = 0
      
      while (true) {
        const matchIndex = lineLower.indexOf(queryLower, searchIndex)
        if (matchIndex === -1) break
        
        const matchEnd = matchIndex + replaceQuery.length
        const originalText = line.substring(matchIndex, matchEnd)
        
        // Generate a simple replacement suggestion
        const replacementText = generateReplacement(originalText, aiResponse)
        
        if (replacementText && replacementText !== originalText) {
          suggestions.push({
            id: `${lineIndex}-${matchIndex}`,
            originalText,
            replacementText,
            range: {
              startLineNumber: lineIndex + 1,
              startColumn: matchIndex + 1,
              endLineNumber: lineIndex + 1,
              endColumn: matchEnd + 1
            },
            confidence: 0.8,
            reason: 'AI suggested improvement'
          })
        }
        
        searchIndex = matchEnd
      }
    })
    
    return suggestions
  }, [replaceQuery])

  // Generate replacement suggestion based on AI response
  const generateReplacement = useCallback((original: string, aiResponse: string): string => {
    // This is a simplified implementation
    // In practice, you'd parse the AI response more carefully
    const lines = aiResponse.split('\n')
    for (const line of lines) {
      if (line.includes(original) && line.includes('->')) {
        const parts = line.split('->')
        if (parts.length > 1) {
          return parts[1].trim().replace(/['"]/g, '')
        }
      }
    }
    
    // Fallback: return a basic improvement
    return original.replace(/var /g, 'const ').replace(/==/g, '===')
  }, [])

  // Highlight replacement suggestions in the editor
  const highlightSuggestions = useCallback((suggestions: ReplacementSuggestion[]) => {
    if (!editor) return
    
    clearAllReplacements()
    
    const newActiveReplacements = new Map<string, ActiveReplacement>()
    
    suggestions.forEach((suggestion, index) => {
      const decorations = [{
        range: suggestion.range,
        options: {
          className: index === currentIndex ? 'ai-replace-current' : 'ai-replace-suggestion',
          hoverMessage: {
            value: `**Replace with:** ${suggestion.replacementText}\n\n**Reason:** ${suggestion.reason}\n\n**Confidence:** ${Math.round(suggestion.confidence * 100)}%`
          },
          glyphMarginClassName: 'ai-replace-glyph',
          after: {
            content: ` → ${suggestion.replacementText}`,
            inlineClassName: 'ai-replace-preview'
          }
        }
      }]
      
      const decorationIds = editor.deltaDecorations([], decorations)
      
      newActiveReplacements.set(suggestion.id, {
        suggestion,
        decorationIds,
        isApplied: false
      })
    })
    
    setActiveReplacements(newActiveReplacements)
  }, [editor, currentIndex, clearAllReplacements])

  // Navigate through suggestions
  const navigateToSuggestion = useCallback((direction: 'next' | 'prev') => {
    if (suggestions.length === 0) return
    
    const newIndex = direction === 'next' 
      ? (currentIndex + 1) % suggestions.length
      : (currentIndex - 1 + suggestions.length) % suggestions.length
    
    setCurrentIndex(newIndex)
    
    // Scroll to the suggestion
    const suggestion = suggestions[newIndex]
    if (editor && suggestion) {
      editor.revealLineInCenter(suggestion.range.startLineNumber)
      editor.setPosition({
        lineNumber: suggestion.range.startLineNumber,
        column: suggestion.range.startColumn
      })
    }
  }, [suggestions, currentIndex, editor])

  // Apply a specific replacement
  const applyReplacement = useCallback((suggestionId: string) => {
    if (!editor) return
    
    const activeReplacement = activeReplacements.get(suggestionId)
    if (!activeReplacement || activeReplacement.isApplied) return
    
    const { suggestion } = activeReplacement
    
    // Apply the replacement
    editor.executeEdits('ai-replace', [{
      range: suggestion.range,
      text: suggestion.replacementText
    }])
    
    // Mark as applied and remove decoration
    editor.deltaDecorations(activeReplacement.decorationIds, [])
    
    const updatedReplacements = new Map(activeReplacements)
    updatedReplacements.set(suggestionId, {
      ...activeReplacement,
      isApplied: true
    })
    setActiveReplacements(updatedReplacements)
    
    // Remove from suggestions array
    const newSuggestions = suggestions.filter(s => s.id !== suggestionId)
    setSuggestions(newSuggestions)
    
    if (newSuggestions.length === 0) {
      setCurrentIndex(0)
    } else if (currentIndex >= newSuggestions.length) {
      setCurrentIndex(newSuggestions.length - 1)
    }
  }, [editor, activeReplacements, suggestions, currentIndex])

  // Apply current suggestion
  const applyCurrentSuggestion = useCallback(() => {
    if (suggestions.length > 0) {
      const currentSuggestion = suggestions[currentIndex]
      if (currentSuggestion) {
        applyReplacement(currentSuggestion.id)
      }
    }
  }, [suggestions, currentIndex, applyReplacement])

  // Reject current suggestion
  const rejectCurrentSuggestion = useCallback(() => {
    if (suggestions.length === 0) return
    
    const currentSuggestion = suggestions[currentIndex]
    if (!currentSuggestion) return
    
    // Remove from active replacements
    const activeReplacement = activeReplacements.get(currentSuggestion.id)
    if (activeReplacement && editor) {
      editor.deltaDecorations(activeReplacement.decorationIds, [])
    }
    
    const updatedReplacements = new Map(activeReplacements)
    updatedReplacements.delete(currentSuggestion.id)
    setActiveReplacements(updatedReplacements)
    
    // Remove from suggestions
    const newSuggestions = suggestions.filter(s => s.id !== currentSuggestion.id)
    setSuggestions(newSuggestions)
    
    if (newSuggestions.length === 0) {
      setCurrentIndex(0)
    } else if (currentIndex >= newSuggestions.length) {
      setCurrentIndex(newSuggestions.length - 1)
    }
  }, [suggestions, currentIndex, activeReplacements, editor])

  // Keyboard shortcuts
  useEffect(() => {
    if (!isActive) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        toggleReplaceMode()
      } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        if (suggestions.length > 0) {
          applyCurrentSuggestion()
        } else if (replaceQuery.trim()) {
          findReplacements()
        }
      } else if (e.key === 'ArrowDown' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        navigateToSuggestion('next')
      } else if (e.key === 'ArrowUp' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        navigateToSuggestion('prev')
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isActive, toggleReplaceMode, suggestions, replaceQuery, applyCurrentSuggestion, findReplacements, navigateToSuggestion])

  // Add CSS for decorations
  useEffect(() => {
    const style = document.createElement('style')
    style.textContent = `
      .ai-replace-suggestion {
        background: rgba(59, 130, 246, 0.1);
        border: 1px solid rgba(59, 130, 246, 0.3);
      }
      .ai-replace-current {
        background: rgba(34, 197, 94, 0.15);
        border: 1px solid rgba(34, 197, 94, 0.5);
        box-shadow: 0 0 0 1px rgba(34, 197, 94, 0.3);
      }
      .ai-replace-preview {
        color: #22c55e;
        font-style: italic;
        opacity: 0.8;
      }
      .ai-replace-glyph {
        background: #3b82f6;
        width: 4px !important;
        border-radius: 2px;
      }
    `
    document.head.appendChild(style)

    return () => {
      document.head.removeChild(style)
    }
  }, [])

  if (!isActive) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              onClick={toggleReplaceMode}
              className="gap-2"
            >
              <Replace className="w-4 h-4" />
              AI Replace
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>AI-powered find and replace (Ctrl+H)</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  return (
    <div className="flex items-center gap-2 p-2 border rounded-lg bg-background">
      <div className="flex items-center gap-2 flex-1">
        <Sparkles className="w-4 h-4 text-blue-500" />
        <Input
          ref={inputRef}
          value={replaceQuery}
          onChange={(e) => setReplaceQuery(e.target.value)}
          placeholder="What would you like to replace? (e.g., 'var declarations', 'console.log', 'old pattern')"
          className="flex-1"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) {
              e.preventDefault()
              findReplacements()
            }
          }}
        />
        
        <Button
          size="sm"
          onClick={findReplacements}
          disabled={!replaceQuery.trim() || isLoading}
        >
          <Zap className="w-4 h-4" />
          {isLoading ? 'Finding...' : 'Find'}
        </Button>
      </div>

      {suggestions.length > 0 && (
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-xs">
            {currentIndex + 1} of {suggestions.length}
          </Badge>
          
          <div className="flex gap-1">
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigateToSuggestion('prev')}
              disabled={suggestions.length <= 1}
            >
              <ArrowUp className="w-3 h-3" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigateToSuggestion('next')}
              disabled={suggestions.length <= 1}
            >
              <ArrowDown className="w-3 h-3" />
            </Button>
          </div>
          
          <div className="flex gap-1">
            <Button
              size="sm"
              variant="outline"
              onClick={rejectCurrentSuggestion}
              className="text-red-600 hover:text-red-700"
            >
              <X className="w-3 h-3" />
            </Button>
            <Button
              size="sm"
              onClick={applyCurrentSuggestion}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              <Check className="w-3 h-3" />
            </Button>
          </div>
        </div>
      )}

      <Button
        size="sm"
        variant="outline"
        onClick={toggleReplaceMode}
      >
        <X className="w-4 h-4" />
      </Button>
    </div>
  )
}