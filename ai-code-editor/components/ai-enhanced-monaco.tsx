"use client"

import { useState, useRef, useCallback } from 'react'
import * as monaco from 'monaco-editor'
import { MonacoEditor } from './monaco-editor'
import { AICodeContextMenu } from './ai-code-context-menu'
import { DiffViewer } from './diff-viewer'
import { AIReplaceMode } from './ai-replace-mode'
import { SmartImports } from './smart-imports'
import { AIFileGenerator } from './ai-file-generator'
import { InlineCompletionProvider } from './inline-completion'
import { cn } from '@/lib/utils'

interface AIEnhancedMonacoProps {
  value: string
  onChange: (value: string) => void
  language: string
  path?: string
  className?: string
  fontSize?: number
  wordWrap?: boolean
  onSave?: () => void
}

interface DiffViewState {
  isOpen: boolean
  originalCode: string
  modifiedCode: string
  actionTitle: string
}

export function AIEnhancedMonaco({
  value,
  onChange,
  language,
  path = '',
  className,
  fontSize = 14,
  wordWrap = false,
  onSave,
}: AIEnhancedMonacoProps) {
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null)
  const monacoRef = useRef<typeof monaco | null>(null)
  const [showExplanationDialog, setShowExplanationDialog] = useState(false)
  const [explanation, setExplanation] = useState('')
  const [explainedCode, setExplainedCode] = useState('')
  const [diffView, setDiffView] = useState<DiffViewState>({
    isOpen: false,
    originalCode: '',
    modifiedCode: '',
    actionTitle: ''
  })
  const [isReplaceModeActive, setIsReplaceModeActive] = useState(false)

  const handleEditorMount = useCallback((editor: monaco.editor.IStandaloneCodeEditor, monaco: typeof import('monaco-editor')) => {
    editorRef.current = editor
    monacoRef.current = monaco
  }, [])

  const handleShowDiff = useCallback((original: string, modified: string, action: string) => {
    setDiffView({
      isOpen: true,
      originalCode: original,
      modifiedCode: modified,
      actionTitle: action
    })
  }, [])

  const handleAcceptChanges = useCallback((newCode: string) => {
    onChange(newCode)
    setDiffView(prev => ({ ...prev, isOpen: false }))
  }, [onChange])

  const handleRejectChanges = useCallback(() => {
    setDiffView(prev => ({ ...prev, isOpen: false }))
  }, [])

  const handleCloseDiff = useCallback(() => {
    setDiffView(prev => ({ ...prev, isOpen: false }))
  }, [])

  const handleShowExplanation = useCallback((explanation: string, code: string) => {
    setExplanation(explanation)
    setExplainedCode(code)
    setShowExplanationDialog(true)
  }, [])

  const handleImportsAdded = useCallback((imports: string[]) => {
    console.log('Added imports:', imports)
    // The SmartImports component already updates the editor directly
  }, [])

  const handleFileGenerated = useCallback((file: { name: string; content: string; language: string }) => {
    // For now, just replace the current editor content
    // In a real app, you might want to create a new tab or file
    onChange(file.content)
  }, [onChange])

  return (
    <div className={cn("h-full w-full flex flex-col", className)}>
      {/* AI Tools Toolbar */}
      <div className="flex-shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex items-center gap-2 p-2">
          <SmartImports
            editor={editorRef.current}
            language={language}
            filePath={path}
            onImportsAdded={handleImportsAdded}
          />
          
          <AIFileGenerator
            onFileGenerated={handleFileGenerated}
          />
          
          <div className="h-4 w-px bg-border" />
          
          <AIReplaceMode
            editor={editorRef.current}
            language={language}
            filePath={path}
            onModeChange={setIsReplaceModeActive}
          />
        </div>
        
        {/* Replace mode toolbar - shown when active */}
        {isReplaceModeActive && (
          <div className="border-t bg-muted/50">
            <div className="px-2 py-1 text-xs text-muted-foreground">
              AI Replace Mode Active - Use Ctrl+Enter to apply, Ctrl+↑/↓ to navigate, Esc to exit
            </div>
          </div>
        )}
      </div>

      {/* Monaco Editor with AI Context Menu */}
      <div className="flex-1 relative">
        <AICodeContextMenu
          editor={editorRef.current}
          language={language}
          filePath={path}
          onCodeChange={onChange}
          onShowDiff={handleShowDiff}
          onShowExplanation={handleShowExplanation}
          className="h-full w-full"
        >
          <MonacoEditor
            value={value}
            onChange={onChange}
            language={language}
            path={path}
            className="h-full"
            fontSize={fontSize}
            wordWrap={wordWrap}
            onSave={onSave}
            onMount={handleEditorMount}
          />
        </AICodeContextMenu>
        
        {/* Inline Completion Provider */}
        <InlineCompletionProvider
          editor={editorRef.current}
          monaco={monacoRef.current}
          language={language}
          filePath={path}
        />
      </div>

      {/* Diff Viewer Dialog */}
      <DiffViewer
        isOpen={diffView.isOpen}
        onClose={handleCloseDiff}
        originalCode={diffView.originalCode}
        modifiedCode={diffView.modifiedCode}
        language={language}
        actionTitle={diffView.actionTitle}
        onAccept={handleAcceptChanges}
        onReject={handleRejectChanges}
        filePath={path}
      />
    </div>
  )
}