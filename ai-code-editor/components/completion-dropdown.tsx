"use client"

import { useEffect, useRef, useState, useCallback } from 'react'
import * as monaco from 'monaco-editor'
import { cn } from '@/lib/utils'

export interface CompletionItem {
  text: string
  description?: string
  priority: number
  insertText: string
}

interface CompletionDropdownProps {
  editor: monaco.editor.IStandaloneCodeEditor | null
  position: monaco.IPosition | null
  suggestions: CompletionItem[]
  onSelect: (item: CompletionItem) => void
  onDismiss: () => void
  isVisible: boolean
}

export function CompletionDropdown({
  editor: editorInstance,
  position,
  suggestions,
  onSelect,
  onDismiss,
  isVisible
}: CompletionDropdownProps) {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const [coordinates, setCoordinates] = useState<{ x: number; y: number } | null>(null)

  // Calculate dropdown position
  useEffect(() => {
    if (!editorInstance || !position || !isVisible) {
      setCoordinates(null)
      return
    }

    const editorDom = editorInstance.getDomNode()
    if (!editorDom) return

    // Get the pixel coordinates of the cursor position
    const pixelPosition = editorInstance.getScrolledVisiblePosition(position)
    if (!pixelPosition) return

    const editorRect = editorDom.getBoundingClientRect()
    const x = editorRect.left + pixelPosition.left
    const y = editorRect.top + pixelPosition.top + pixelPosition.height + 4

    setCoordinates({ x, y })
  }, [editorInstance, position, isVisible])

  // Handle keyboard navigation
  useEffect(() => {
    if (!isVisible || suggestions.length === 0) return

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault()
          e.stopPropagation()
          setSelectedIndex(prev => Math.min(prev + 1, suggestions.length - 1))
          break
        case 'ArrowUp':
          e.preventDefault()
          e.stopPropagation()
          setSelectedIndex(prev => Math.max(prev - 1, 0))
          break
        case 'Enter':
          e.preventDefault()
          e.stopPropagation()
          if (suggestions[selectedIndex]) {
            onSelect(suggestions[selectedIndex])
          }
          break
        case 'Escape':
          e.preventDefault()
          e.stopPropagation()
          onDismiss()
          break
        case 'Tab':
          e.preventDefault()
          e.stopPropagation()
          if (suggestions[selectedIndex]) {
            onSelect(suggestions[selectedIndex])
          }
          break
      }
    }

    document.addEventListener('keydown', handleKeyDown, { capture: true })
    return () => document.removeEventListener('keydown', handleKeyDown, { capture: true })
  }, [isVisible, suggestions, selectedIndex, onSelect, onDismiss])

  // Reset selected index when suggestions change
  useEffect(() => {
    setSelectedIndex(0)
  }, [suggestions])

  // Handle clicks outside to dismiss
  useEffect(() => {
    if (!isVisible) return

    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        onDismiss()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isVisible, onDismiss])

  if (!isVisible || suggestions.length === 0 || !coordinates) {
    return null
  }

  return (
    <div
      ref={dropdownRef}
      className="fixed z-50 bg-background border border-border rounded-lg shadow-lg max-w-md max-h-64 overflow-auto"
      style={{
        left: coordinates.x,
        top: coordinates.y,
      }}
    >
      <div className="p-1">
        {suggestions.map((suggestion, index) => (
          <div
            key={index}
            className={cn(
              "px-3 py-2 cursor-pointer rounded-md text-sm transition-colors",
              "hover:bg-accent hover:text-accent-foreground",
              index === selectedIndex && "bg-accent text-accent-foreground"
            )}
            onClick={() => onSelect(suggestion)}
            onMouseEnter={() => setSelectedIndex(index)}
          >
            <div className="font-mono text-foreground">
              {suggestion.text.length > 50 
                ? suggestion.text.slice(0, 50) + '...' 
                : suggestion.text
              }
            </div>
            {suggestion.description && (
              <div className="text-xs text-muted-foreground mt-1">
                {suggestion.description}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="border-t border-border px-3 py-2 text-xs text-muted-foreground bg-muted/50">
        <div className="flex justify-between items-center">
          <span>Use ↑↓ to navigate, Tab/Enter to accept, Esc to dismiss</span>
          <span>{selectedIndex + 1}/{suggestions.length}</span>
        </div>
      </div>
    </div>
  )
}

// Enhanced inline completion provider with dropdown support
export function useCompletionDropdown() {
  const [isVisible, setIsVisible] = useState(false)
  const [suggestions, setSuggestions] = useState<CompletionItem[]>([])
  const [position, setPosition] = useState<monaco.IPosition | null>(null)

  const showDropdown = useCallback((
    newSuggestions: CompletionItem[],
    newPosition: monaco.IPosition
  ) => {
    if (newSuggestions.length === 0) {
      setIsVisible(false)
      return
    }

    // Sort suggestions by priority
    const sortedSuggestions = [...newSuggestions].sort((a, b) => b.priority - a.priority)
    
    setSuggestions(sortedSuggestions)
    setPosition(newPosition)
    setIsVisible(true)
  }, [])

  const hideDropdown = useCallback(() => {
    setIsVisible(false)
    setSuggestions([])
    setPosition(null)
  }, [])

  return {
    isVisible,
    suggestions,
    position,
    showDropdown,
    hideDropdown
  }
}