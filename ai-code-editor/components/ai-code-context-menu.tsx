"use client"

import { useState, useCallback } from 'react'
import * as monaco from 'monaco-editor'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  MessageSquare,
  Bug,
  RefreshCw,
  MessageCircle,
  TestTube,
  Zap,
  Shuffle,
  Code,
  Sparkles,
  FileText,
  Upload,
  Download,
  Settings
} from 'lucide-react'
import { 
  AI_CODE_ACTIONS, 
  aiCodeManipulationService, 
  CodeManipulationResponse,
  AICodeAction 
} from '@/lib/ai-code-manipulation'
import { useSettingsStore } from '@/store/settings-store'
import { cn } from '@/lib/utils'

interface AICodeContextMenuProps {
  children: React.ReactNode
  editor: monaco.editor.IStandaloneCodeEditor | null
  language: string
  filePath?: string
  onCodeChange?: (newCode: string) => void
  onShowDiff?: (original: string, modified: string, action: string) => void
  onShowExplanation?: (explanation: string, code: string) => void
  className?: string
}

type DialogType = 'none' | 'explanation' | 'customPrompt' | 'generateFile' | 'loading'

const getActionIcon = (iconName: string) => {
  const icons = {
    'info': MessageSquare,
    'bug': Bug,
    'refresh': RefreshCw,
    'message': MessageCircle,
    'test-tube': TestTube,
    'zap': Zap,
    'shuffle': Shuffle,
    'code': Code,
    'sparkles': Sparkles
  }
  return icons[iconName as keyof typeof icons] || Code
}

export function AICodeContextMenu({
  children,
  editor,
  language,
  filePath,
  onCodeChange,
  onShowDiff,
  onShowExplanation,
  className,
}: AICodeContextMenuProps) {
  const [dialogType, setDialogType] = useState<DialogType>('none')
  const [customPrompt, setCustomPrompt] = useState('')
  const [filePrompt, setFilePrompt] = useState('')
  const [fileName, setFileName] = useState('')
  const [explanation, setExplanation] = useState('')
  const [selectedCode, setSelectedCode] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [loadingAction, setLoadingAction] = useState('')
  
  const settings = useSettingsStore()

  const getSelectedCode = useCallback((): { code: string; selection?: monaco.IRange } => {
    if (!editor) return { code: '' }
    
    const selection = editor.getSelection()
    if (!selection || selection.isEmpty()) {
      return { code: editor.getValue() }
    }
    
    const selectedText = editor.getModel()?.getValueInRange(selection)
    return { 
      code: selectedText || '', 
      selection: {
        startLineNumber: selection.startLineNumber,
        startColumn: selection.startColumn,
        endLineNumber: selection.endLineNumber,
        endColumn: selection.endColumn
      }
    }
  }, [editor])

  const handleAIAction = useCallback(async (action: AICodeAction) => {
    if (!editor) return

    const { code, selection } = getSelectedCode()
    if (!code.trim()) return

    setIsLoading(true)
    setLoadingAction(action.label)
    
    try {
      let response: CodeManipulationResponse | string

      switch (action.id) {
        case 'explain':
          response = await aiCodeManipulationService.explainCode(code, language, filePath)
          setExplanation(response as string)
          setSelectedCode(code)
          setDialogType('explanation')
          break

        case 'fix':
          response = await aiCodeManipulationService.fixBugs(code, language, filePath)
          if (selection) {
            onShowDiff?.(code, (response as CodeManipulationResponse).content, 'Fix Bugs')
          } else {
            onCodeChange?.((response as CodeManipulationResponse).content)
          }
          break

        case 'refactor':
          response = await aiCodeManipulationService.refactorCode(code, language, filePath)
          if (selection) {
            onShowDiff?.(code, (response as CodeManipulationResponse).content, 'Refactor')
          } else {
            onCodeChange?.((response as CodeManipulationResponse).content)
          }
          break

        case 'comment':
          response = await aiCodeManipulationService.addComments(code, language, filePath)
          if (selection) {
            onShowDiff?.(code, (response as CodeManipulationResponse).content, 'Add Comments')
          } else {
            onCodeChange?.((response as CodeManipulationResponse).content)
          }
          break

        case 'test':
          response = await aiCodeManipulationService.generateTests(code, language, filePath)
          onShowDiff?.('', (response as CodeManipulationResponse).content, 'Generate Tests')
          break

        case 'optimize':
          response = await aiCodeManipulationService.optimizeCode(code, language, filePath)
          if (selection) {
            onShowDiff?.(code, (response as CodeManipulationResponse).content, 'Optimize')
          } else {
            onCodeChange?.((response as CodeManipulationResponse).content)
          }
          break

        default:
          console.warn('Unknown AI action:', action.id)
      }
    } catch (error) {
      console.error('AI action error:', error)
      // TODO: Show error toast/notification
    } finally {
      setIsLoading(false)
      setLoadingAction('')
    }
  }, [editor, language, filePath, onCodeChange, onShowDiff, getSelectedCode])

  const handleCustomPrompt = useCallback(async () => {
    if (!editor || !customPrompt.trim()) return

    const { code, selection } = getSelectedCode()
    if (!code.trim()) return

    setIsLoading(true)
    
    try {
      const response = await aiCodeManipulationService.manipulateCode({
        code,
        instruction: customPrompt,
        language,
        filePath,
        temperature: 0.4,
        maxTokens: 1500
      })

      if (selection) {
        onShowDiff?.(code, response.content, 'Custom Request')
      } else {
        onCodeChange?.(response.content)
      }
      
      setDialogType('none')
      setCustomPrompt('')
    } catch (error) {
      console.error('Custom prompt error:', error)
    } finally {
      setIsLoading(false)
    }
  }, [editor, customPrompt, language, filePath, onCodeChange, onShowDiff, getSelectedCode])

  const handleGenerateFile = useCallback(async () => {
    if (!filePrompt.trim()) return

    setIsLoading(true)
    
    try {
      const response = await aiCodeManipulationService.generateFileFromPrompt(
        filePrompt,
        language,
        fileName || undefined
      )

      onShowDiff?.('', response.content, `Generate ${fileName || 'New File'}`)
      
      setDialogType('none')
      setFilePrompt('')
      setFileName('')
    } catch (error) {
      console.error('File generation error:', error)
    } finally {
      setIsLoading(false)
    }
  }, [filePrompt, fileName, language, onShowDiff])

  const handleSmartImports = useCallback(async () => {
    if (!editor) return

    const code = editor.getValue()
    setIsLoading(true)
    setLoadingAction('Adding Smart Imports')
    
    try {
      const imports = await aiCodeManipulationService.suggestImports(code, language)
      
      if (imports.length > 0) {
        const existingImports = aiCodeManipulationService.extractImports(code, language)
        const newImports = imports.filter(imp => 
          !existingImports.some(existing => existing.includes(imp.importStatement))
        )
        
        if (newImports.length > 0) {
          const importBlock = newImports.map(imp => imp.importStatement).join('\n') + '\n'
          const newCode = importBlock + code
          onCodeChange?.(newCode)
        }
      }
    } catch (error) {
      console.error('Smart imports error:', error)
    } finally {
      setIsLoading(false)
      setLoadingAction('')
    }
  }, [editor, language, onCodeChange])

  const closeDialog = () => {
    setDialogType('none')
    setCustomPrompt('')
    setFilePrompt('')
    setFileName('')
    setExplanation('')
    setSelectedCode('')
  }

  const hasSelection = editor?.getSelection && !editor.getSelection()?.isEmpty()

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger className={className}>
          {children}
        </ContextMenuTrigger>
        <ContextMenuContent className="w-64">
          <ContextMenuSub>
            <ContextMenuSubTrigger>
              <Sparkles className="w-4 h-4 mr-2" />
              Ask AI
            </ContextMenuSubTrigger>
            <ContextMenuSubContent className="w-56">
              {AI_CODE_ACTIONS.map((action) => {
                const Icon = getActionIcon(action.icon || 'code')
                const isDisabled = action.requiresSelection && !hasSelection
                
                return (
                  <ContextMenuItem
                    key={action.id}
                    onClick={() => !isDisabled && handleAIAction(action)}
                    disabled={isDisabled}
                    className={cn(
                      isDisabled && 'opacity-50 cursor-not-allowed'
                    )}
                  >
                    <Icon className="w-4 h-4 mr-2" />
                    <div className="flex flex-col">
                      <span>{action.label}</span>
                      <span className="text-xs text-muted-foreground">
                        {action.description}
                      </span>
                    </div>
                  </ContextMenuItem>
                )
              })}
              
              <ContextMenuSeparator />
              
              <ContextMenuItem
                onClick={() => {
                  setCustomPrompt('')
                  setDialogType('customPrompt')
                }}
              >
                <MessageSquare className="w-4 h-4 mr-2" />
                Custom Request...
              </ContextMenuItem>
            </ContextMenuSubContent>
          </ContextMenuSub>
          
          <ContextMenuSeparator />
          
          <ContextMenuItem onClick={() => setDialogType('generateFile')}>
            <FileText className="w-4 h-4 mr-2" />
            Generate File from Prompt
          </ContextMenuItem>
          
          <ContextMenuItem onClick={handleSmartImports}>
            <Upload className="w-4 h-4 mr-2" />
            Add Smart Imports
          </ContextMenuItem>
          
          <ContextMenuSeparator />
          
          <ContextMenuItem 
            onClick={() => {/* TODO: Open AI settings */}}
          >
            <Settings className="w-4 h-4 mr-2" />
            AI Settings
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>

      {/* Loading Dialog */}
      <Dialog open={isLoading && dialogType === 'loading'} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 animate-spin" />
              {loadingAction || 'Processing...'}
            </DialogTitle>
            <DialogDescription>
              AI is working on your request. This may take a few moments.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>

      {/* Explanation Dialog */}
      <Dialog open={dialogType === 'explanation'} onOpenChange={closeDialog}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle>Code Explanation</DialogTitle>
            <DialogDescription>
              AI analysis of the selected code
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 overflow-y-auto">
            <div>
              <Label>Code:</Label>
              <pre className="bg-muted p-3 rounded-md text-sm font-mono overflow-x-auto whitespace-pre-wrap">
                {selectedCode}
              </pre>
            </div>
            <div>
              <Label>Explanation:</Label>
              <div className="bg-muted/50 p-3 rounded-md text-sm whitespace-pre-wrap">
                {explanation}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={closeDialog}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Custom Prompt Dialog */}
      <Dialog open={dialogType === 'customPrompt'} onOpenChange={closeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Custom AI Request</DialogTitle>
            <DialogDescription>
              Describe what you want the AI to do with the selected code
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="customPrompt">Your Request</Label>
              <Textarea
                id="customPrompt"
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="e.g., Convert this to async/await, Make this more functional, Add error handling..."
                className="min-h-[100px]"
                autoFocus
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>
              Cancel
            </Button>
            <Button 
              onClick={handleCustomPrompt} 
              disabled={!customPrompt.trim() || isLoading}
            >
              {isLoading ? 'Processing...' : 'Apply'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Generate File Dialog */}
      <Dialog open={dialogType === 'generateFile'} onOpenChange={closeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Generate File from Prompt</DialogTitle>
            <DialogDescription>
              Describe the file you want to create and AI will generate it
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="fileName">File Name (optional)</Label>
              <Input
                id="fileName"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="e.g., UserService.ts, api-client.js"
              />
            </div>
            <div>
              <Label htmlFor="filePrompt">File Description</Label>
              <Textarea
                id="filePrompt"
                value={filePrompt}
                onChange={(e) => setFilePrompt(e.target.value)}
                placeholder="e.g., A React component for user authentication, A utility function for data validation..."
                className="min-h-[100px]"
                autoFocus
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>
              Cancel
            </Button>
            <Button 
              onClick={handleGenerateFile} 
              disabled={!filePrompt.trim() || isLoading}
            >
              {isLoading ? 'Generating...' : 'Generate'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}