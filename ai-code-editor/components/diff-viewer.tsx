"use client"

import { useState, useEffect, useRef, useCallback } from 'react'
import * as monaco from 'monaco-editor'
import { useTheme } from 'next-themes'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Check,
  X,
  Copy,
  Download,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Info
} from 'lucide-react'
import { aiCodeManipulationService, DiffResult } from '@/lib/ai-code-manipulation'
import { cn } from '@/lib/utils'

interface DiffViewerProps {
  isOpen: boolean
  onClose: () => void
  originalCode: string
  modifiedCode: string
  language: string
  actionTitle: string
  onAccept: (code: string) => void
  onReject: () => void
  filePath?: string
}

interface DiffEditorState {
  original: monaco.editor.IStandaloneCodeEditor | null
  modified: monaco.editor.IStandaloneCodeEditor | null
  diffEditor: monaco.editor.IStandaloneDiffEditor | null
}

export function DiffViewer({
  isOpen,
  onClose,
  originalCode,
  modifiedCode,
  language,
  actionTitle,
  onAccept,
  onReject,
  filePath
}: DiffViewerProps) {
  const { theme } = useTheme()
  const diffContainerRef = useRef<HTMLDivElement>(null)
  const editorsRef = useRef<DiffEditorState>({
    original: null,
    modified: null,
    diffEditor: null
  })
  const [diffResult, setDiffResult] = useState<DiffResult | null>(null)
  const [showStats, setShowStats] = useState(false)
  const [currentModified, setCurrentModified] = useState(modifiedCode)

  // Calculate diff statistics
  useEffect(() => {
    if (originalCode && modifiedCode) {
      const result = aiCodeManipulationService.calculateDiff(originalCode, modifiedCode)
      setDiffResult(result)
    }
  }, [originalCode, modifiedCode])

  // Update modified code when prop changes
  useEffect(() => {
    setCurrentModified(modifiedCode)
  }, [modifiedCode])

  // Initialize diff editor
  useEffect(() => {
    if (!isOpen || !diffContainerRef.current) return

    const initializeDiffEditor = async () => {
      // Dynamically import monaco-editor to avoid SSR issues
      const { editor } = await import('monaco-editor')
      
      if (!diffContainerRef.current) return

      // Clean up existing editors
      if (editorsRef.current.diffEditor) {
        editorsRef.current.diffEditor.dispose()
      }

      // Configure themes
      const darkTheme = {
        base: 'vs-dark' as const,
        inherit: true,
        rules: [],
        colors: {
          'editor.background': '#020817',
          'diffEditor.insertedTextBackground': '#22c55e1a',
          'diffEditor.removedTextBackground': '#ef44441a',
          'diffEditor.insertedLineBackground': '#22c55e0d',
          'diffEditor.removedLineBackground': '#ef44440d',
        }
      }

      const lightTheme = {
        base: 'vs' as const,
        inherit: true,
        rules: [],
        colors: {
          'editor.background': '#ffffff',
          'diffEditor.insertedTextBackground': '#22c55e1a',
          'diffEditor.removedTextBackground': '#ef44441a',
          'diffEditor.insertedLineBackground': '#22c55e0d',
          'diffEditor.removedLineBackground': '#ef44440d',
        }
      }

      editor.defineTheme('diff-dark', darkTheme)
      editor.defineTheme('diff-light', lightTheme)

      // Create diff editor
      const diffEditor = editor.createDiffEditor(diffContainerRef.current, {
        theme: theme === 'dark' ? 'diff-dark' : 'diff-light',
        fontSize: 14,
        renderSideBySide: true,
        scrollBeyondLastLine: false,
        automaticLayout: true,
        readOnly: false,
        minimap: { enabled: false },
        wordWrap: 'on',
        lineNumbers: 'on',
        folding: true,
        glyphMargin: true,
        scrollbar: {
          vertical: 'auto',
          horizontal: 'auto'
        }
      })

      // Create models
      const originalModel = editor.createModel(originalCode, language)
      const modifiedModel = editor.createModel(currentModified, language)

      // Set models
      diffEditor.setModel({
        original: originalModel,
        modified: modifiedModel
      })

      // Store references
      editorsRef.current = {
        original: diffEditor.getOriginalEditor(),
        modified: diffEditor.getModifiedEditor(),
        diffEditor
      }

      // Listen for modified editor changes
      modifiedModel.onDidChangeContent(() => {
        const newContent = modifiedModel.getValue()
        setCurrentModified(newContent)
        
        // Recalculate diff
        const result = aiCodeManipulationService.calculateDiff(originalCode, newContent)
        setDiffResult(result)
      })
    }

    initializeDiffEditor()

    return () => {
      if (editorsRef.current.diffEditor) {
        editorsRef.current.diffEditor.dispose()
        editorsRef.current = {
          original: null,
          modified: null,
          diffEditor: null
        }
      }
    }
  }, [isOpen, originalCode, language, theme, currentModified])

  // Update theme
  useEffect(() => {
    if (editorsRef.current.diffEditor) {
      import('monaco-editor').then(({ editor }) => {
        editor.setTheme(theme === 'dark' ? 'diff-dark' : 'diff-light')
      })
    }
  }, [theme])

  const handleAccept = useCallback(() => {
    onAccept(currentModified)
    onClose()
  }, [currentModified, onAccept, onClose])

  const handleReject = useCallback(() => {
    onReject()
    onClose()
  }, [onReject, onClose])

  const handleReset = useCallback(() => {
    if (editorsRef.current.diffEditor) {
      const modifiedModel = editorsRef.current.diffEditor.getModifiedEditor().getModel()
      if (modifiedModel) {
        modifiedModel.setValue(modifiedCode)
        setCurrentModified(modifiedCode)
      }
    }
  }, [modifiedCode])

  const copyToClipboard = useCallback((code: string) => {
    navigator.clipboard.writeText(code)
    // TODO: Show success toast
  }, [])

  const downloadCode = useCallback((code: string, filename: string) => {
    const blob = new Blob([code], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        handleAccept()
      } else if (e.key === 'r' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        handleReject()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose, handleAccept, handleReject])

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl h-[80vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <ArrowLeft className="w-5 h-5" />
            <span>{actionTitle}</span>
            <ArrowRight className="w-5 h-5" />
            {diffResult && (
              <Badge 
                variant={diffResult.hasChanges ? "default" : "secondary"}
                onClick={() => setShowStats(!showStats)}
                className="cursor-pointer"
              >
                {diffResult.totalChanges} changes
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription>
            Review the AI-generated changes. Use Ctrl+Enter to accept or Ctrl+R to reject.
            {filePath && <span className="block font-mono text-xs mt-1">{filePath}</span>}
          </DialogDescription>
        </DialogHeader>

        {/* Statistics Panel */}
        {showStats && diffResult && (
          <div className="bg-muted/50 rounded-lg p-3 text-sm space-y-2">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4" />
              <span className="font-medium">Diff Statistics</span>
            </div>
            <div className="grid grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-muted-foreground">Total Changes:</span>
                <span className="ml-2 font-mono">{diffResult.totalChanges}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Original Lines:</span>
                <span className="ml-2 font-mono">{originalCode.split('\n').length}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Modified Lines:</span>
                <span className="ml-2 font-mono">{currentModified.split('\n').length}</span>
              </div>
            </div>
          </div>
        )}

        {/* Diff Editor */}
        <div className="flex-1 border rounded-lg overflow-hidden">
          <div 
            ref={diffContainerRef} 
            className="h-full w-full"
          />
        </div>

        {/* Action Buttons */}
        <DialogFooter className="flex-shrink-0">
          <div className="flex justify-between w-full">
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(originalCode)}
                title="Copy original code"
              >
                <Copy className="w-4 h-4 mr-1" />
                Original
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(currentModified)}
                title="Copy modified code"
              >
                <Copy className="w-4 h-4 mr-1" />
                Modified
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleReset}
                title="Reset to original AI suggestion"
              >
                <RotateCcw className="w-4 h-4 mr-1" />
                Reset
              </Button>
              {filePath && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => downloadCode(currentModified, filePath.split('/').pop() || 'code.txt')}
                  title="Download modified code"
                >
                  <Download className="w-4 h-4 mr-1" />
                  Download
                </Button>
              )}
            </div>
            
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={handleReject}
                className="text-destructive hover:text-destructive"
              >
                <X className="w-4 h-4 mr-1" />
                Reject
              </Button>
              <Button
                onClick={handleAccept}
                className="bg-green-600 hover:bg-green-700"
                disabled={!diffResult?.hasChanges}
              >
                <Check className="w-4 h-4 mr-1" />
                Accept Changes
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}