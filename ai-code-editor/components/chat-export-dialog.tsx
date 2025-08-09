"use client"

import { useState, useCallback } from 'react'
import { 
  Download, 
  Upload, 
  FileText, 
  FileJson,
  Trash2,
  AlertTriangle 
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useChatStore } from '@/store/chat-store'
import { ChatStorage } from '@/lib/chat-storage'
import type { ChatSession } from '@/lib/chat-types'

interface ExportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  sessions: ChatSession[]
}

export function ExportDialog({ open, onOpenChange, sessions }: ExportDialogProps) {
  const [exportType, setExportType] = useState<'current' | 'selected' | 'all'>('current')
  const [selectedSessionId, setSelectedSessionId] = useState<string>('')
  const [format, setFormat] = useState<'json' | 'markdown'>('json')
  
  const { currentSession, exportSession, exportAllSessions } = useChatStore()

  const handleExport = useCallback(() => {
    switch (exportType) {
      case 'current':
        if (currentSession) {
          if (format === 'json') {
            exportSession()
          } else {
            ChatStorage.downloadMarkdownExport(currentSession)
          }
        }
        break
      
      case 'selected':
        const session = sessions.find(s => s.id === selectedSessionId)
        if (session) {
          if (format === 'json') {
            exportSession(session.id)
          } else {
            ChatStorage.downloadMarkdownExport(session)
          }
        }
        break
      
      case 'all':
        if (format === 'json') {
          exportAllSessions()
        } else {
          // Export all as individual markdown files
          sessions.forEach(session => {
            ChatStorage.downloadMarkdownExport(session)
          })
        }
        break
    }
    
    onOpenChange(false)
  }, [exportType, selectedSessionId, format, currentSession, sessions, exportSession, exportAllSessions, onOpenChange])

  const getExportDescription = () => {
    switch (exportType) {
      case 'current':
        return currentSession 
          ? `Export the current chat session: "${currentSession.title}"`
          : 'No current session available'
      case 'selected':
        const session = sessions.find(s => s.id === selectedSessionId)
        return session 
          ? `Export selected session: "${session.title}"`
          : 'Select a session to export'
      case 'all':
        return `Export all ${sessions.length} chat sessions`
      default:
        return ''
    }
  }

  const canExport = () => {
    switch (exportType) {
      case 'current':
        return !!currentSession
      case 'selected':
        return !!selectedSessionId && sessions.some(s => s.id === selectedSessionId)
      case 'all':
        return sessions.length > 0
      default:
        return false
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Download className="w-5 h-5" />
            <span>Export Chat Sessions</span>
          </DialogTitle>
          <DialogDescription>
            Choose what to export and in which format
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Export Type */}
          <div className="space-y-2">
            <Label>What to export</Label>
            <Select value={exportType} onValueChange={(value: any) => setExportType(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="current" disabled={!currentSession}>
                  Current Session
                  {!currentSession && ' (None active)'}
                </SelectItem>
                <SelectItem value="selected">
                  Selected Session
                </SelectItem>
                <SelectItem value="all" disabled={sessions.length === 0}>
                  All Sessions ({sessions.length})
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Session Selector */}
          {exportType === 'selected' && (
            <div className="space-y-2">
              <Label>Select Session</Label>
              <Select value={selectedSessionId} onValueChange={setSelectedSessionId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a session..." />
                </SelectTrigger>
                <SelectContent>
                  {sessions.map((session) => (
                    <SelectItem key={session.id} value={session.id}>
                      <div className="flex flex-col">
                        <span>{session.title}</span>
                        <span className="text-xs text-muted-foreground">
                          {session.messages.length} messages • {session.totalTokens} tokens
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Format Selection */}
          <div className="space-y-2">
            <Label>Export Format</Label>
            <Select value={format} onValueChange={(value: any) => setFormat(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="json">
                  <div className="flex items-center space-x-2">
                    <FileJson className="w-4 h-4" />
                    <div>
                      <div>JSON Format</div>
                      <div className="text-xs text-muted-foreground">
                        Complete data with metadata
                      </div>
                    </div>
                  </div>
                </SelectItem>
                <SelectItem value="markdown">
                  <div className="flex items-center space-x-2">
                    <FileText className="w-4 h-4" />
                    <div>
                      <div>Markdown Format</div>
                      <div className="text-xs text-muted-foreground">
                        Human-readable format
                      </div>
                    </div>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div className="p-3 bg-muted/50 rounded-lg">
            <p className="text-sm text-muted-foreground">
              {getExportDescription()}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleExport} disabled={!canExport()}>
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

interface ImportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImport: (success: boolean) => void
}

export function ImportDialog({ open, onOpenChange, onImport }: ImportDialogProps) {
  const [isImporting, setIsImporting] = useState(false)
  const { importSession } = useChatStore()

  const handleFileUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setIsImporting(true)

    try {
      const text = await file.text()
      const data = JSON.parse(text)
      
      // Handle both single session and multiple sessions
      let success = false
      
      if (Array.isArray(data)) {
        // Multiple sessions
        for (const sessionExport of data) {
          const result = importSession(sessionExport)
          if (result) success = true
        }
      } else {
        // Single session
        success = importSession(data)
      }
      
      onImport(success)
      if (success) {
        onOpenChange(false)
      }
    } catch (error) {
      console.error('Import failed:', error)
      onImport(false)
    } finally {
      setIsImporting(false)
      // Reset file input
      event.target.value = ''
    }
  }, [importSession, onImport, onOpenChange])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Upload className="w-5 h-5" />
            <span>Import Chat Sessions</span>
          </DialogTitle>
          <DialogDescription>
            Import previously exported chat sessions
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="import-file">Select Export File</Label>
            <Input
              id="import-file"
              type="file"
              accept=".json"
              onChange={handleFileUpload}
              disabled={isImporting}
            />
          </div>

          <div className="p-3 bg-muted/50 rounded-lg space-y-2">
            <div className="flex items-center space-x-2 text-sm">
              <FileJson className="w-4 h-4" />
              <span>Supported format: JSON exports</span>
            </div>
            <div className="text-xs text-muted-foreground">
              You can import single session exports or multiple sessions exported together.
            </div>
          </div>

          <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
            <div className="flex items-start space-x-2">
              <AlertTriangle className="w-4 h-4 text-yellow-600 mt-0.5" />
              <div className="text-sm text-yellow-800 dark:text-yellow-200">
                <p className="font-medium mb-1">Import Notes:</p>
                <ul className="text-xs space-y-1">
                  <li>• Imported sessions get new IDs to avoid conflicts</li>
                  <li>• Import timestamps are updated to current time</li>
                  <li>• Existing sessions are not affected</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

interface ClearChatDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  sessionTitle?: string
  messageCount?: number
}

export function ClearChatDialog({ 
  open, 
  onOpenChange, 
  onConfirm, 
  sessionTitle,
  messageCount = 0 
}: ClearChatDialogProps) {
  const handleConfirm = useCallback(() => {
    onConfirm()
    onOpenChange(false)
  }, [onConfirm, onOpenChange])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Trash2 className="w-5 h-5 text-destructive" />
            <span>Clear Chat Session</span>
          </DialogTitle>
          <DialogDescription>
            This action cannot be undone
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="p-4 bg-destructive/10 rounded-lg">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="w-5 h-5 text-destructive mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium">
                  Are you sure you want to clear this chat?
                </p>
                {sessionTitle && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Session: "{sessionTitle}"
                  </p>
                )}
                <p className="text-sm text-muted-foreground mt-1">
                  This will permanently delete {messageCount} message{messageCount !== 1 ? 's' : ''}.
                </p>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleConfirm}>
            <Trash2 className="w-4 h-4 mr-2" />
            Clear Chat
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}