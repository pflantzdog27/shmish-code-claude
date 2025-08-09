"use client"

import { useEffect, useRef, useCallback } from "react"
import Editor, { Monaco } from "@monaco-editor/react"
import { useTheme } from "next-themes"
import { editor } from "monaco-editor"
import { cn } from "@/lib/utils"
import { InlineCompletionProvider } from "./inline-completion"

interface MonacoEditorProps {
  value: string
  onChange: (value: string) => void
  language: string
  path?: string
  className?: string
  fontSize?: number
  wordWrap?: boolean
  onSave?: () => void
  onMount?: (editor: editor.IStandaloneCodeEditor, monaco: Monaco) => void
}

const getLanguageFromPath = (path: string): string => {
  const ext = path.split('.').pop()?.toLowerCase()
  
  switch (ext) {
    case 'js':
    case 'jsx':
      return 'javascript'
    case 'ts':
    case 'tsx':
      return 'typescript'
    case 'py':
      return 'python'
    case 'html':
      return 'html'
    case 'css':
      return 'css'
    case 'json':
      return 'json'
    case 'md':
      return 'markdown'
    case 'yml':
    case 'yaml':
      return 'yaml'
    case 'xml':
      return 'xml'
    case 'sql':
      return 'sql'
    case 'sh':
      return 'shell'
    default:
      return 'plaintext'
  }
}

export function MonacoEditor({
  value,
  onChange,
  language,
  path = '',
  className,
  fontSize = 14,
  wordWrap = false,
  onSave,
  onMount,
}: MonacoEditorProps) {
  const { theme } = useTheme()
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null)
  const monacoRef = useRef<Monaco | null>(null)
  
  const actualLanguage = path ? getLanguageFromPath(path) : language

  const handleEditorDidMount = useCallback((editorInstance: editor.IStandaloneCodeEditor, monaco: Monaco) => {
    editorRef.current = editorInstance
    monacoRef.current = monaco

    // Configure themes
    monaco.editor.defineTheme('dark-theme', {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#020817',
        'editor.foreground': '#f8fafc',
        'editor.lineHighlightBackground': '#1e293b',
        'editorLineNumber.foreground': '#64748b',
        'editorLineNumber.activeForeground': '#f8fafc',
        'editor.selectionBackground': '#334155',
        'editor.inactiveSelectionBackground': '#1e293b',
      }
    })

    monaco.editor.defineTheme('light-theme', {
      base: 'vs',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#ffffff',
        'editor.foreground': '#0f172a',
        'editor.lineHighlightBackground': '#f1f5f9',
        'editorLineNumber.foreground': '#64748b',
        'editorLineNumber.activeForeground': '#0f172a',
        'editor.selectionBackground': '#e2e8f0',
        'editor.inactiveSelectionBackground': '#f1f5f9',
      }
    })

    // Set initial theme
    monaco.editor.setTheme(theme === 'dark' ? 'dark-theme' : 'light-theme')

    // Add keyboard shortcuts
    editorInstance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      onSave?.()
    })

    // Command palette shortcut
    editorInstance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyP, () => {
      editorInstance.trigger('', 'editor.action.quickCommand', {})
    })

    // Configure editor options
    editorInstance.updateOptions({
      fontSize,
      wordWrap: wordWrap ? 'on' : 'off',
      minimap: { enabled: true },
      scrollBeyondLastLine: false,
      automaticLayout: true,
      tabSize: 2,
      insertSpaces: true,
      detectIndentation: true,
      folding: true,
      lineNumbers: 'on',
      glyphMargin: true,
      smoothScrolling: true,
      cursorBlinking: 'smooth',
      renderWhitespace: 'boundary',
      bracketPairColorization: {
        enabled: true,
      },
    })

    onMount?.(editorInstance, monaco)
  }, [theme, fontSize, wordWrap, onSave, onMount])

  useEffect(() => {
    if (editorRef.current) {
      import('monaco-editor').then(({ editor }) => {
        editor.setTheme(theme === 'dark' ? 'dark-theme' : 'light-theme')
      })
    }
  }, [theme])

  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.updateOptions({
        fontSize,
        wordWrap: wordWrap ? 'on' : 'off',
      })
    }
  }, [fontSize, wordWrap])

  return (
    <div className={cn("h-full w-full relative", className)}>
      <Editor
        height="100%"
        language={actualLanguage}
        value={value}
        onChange={(newValue) => onChange(newValue || '')}
        onMount={handleEditorDidMount}
        theme={theme === 'dark' ? 'dark-theme' : 'light-theme'}
        options={{
          fontSize,
          wordWrap: wordWrap ? 'on' : 'off',
          minimap: { enabled: true },
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2,
          insertSpaces: true,
          detectIndentation: true,
          folding: true,
          lineNumbers: 'on',
          glyphMargin: true,
          smoothScrolling: true,
          cursorBlinking: 'smooth',
          renderWhitespace: 'boundary',
          bracketPairColorization: {
            enabled: true,
          },
        }}
      />
      <InlineCompletionProvider
        editor={editorRef.current}
        monaco={monacoRef.current}
        language={actualLanguage}
        filePath={path}
      />
    </div>
  )
}