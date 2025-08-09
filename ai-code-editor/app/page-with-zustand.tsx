"use client"

import { useEffect, useCallback } from "react"
import { Header } from "@/components/header"
import { EnhancedFileExplorer } from "@/components/enhanced-file-explorer"
import { FileContextMenu } from "@/components/file-context-menu"
import { SplitPaneEditor } from "@/components/split-pane-editor"
import { AIChat } from "@/components/ai-chat"
import { EnhancedFileTabs } from "@/components/enhanced-file-tabs"
import { EditorControls } from "@/components/editor-controls"
import { FileSystemNode, RecentItem, isFileSystemAccessSupported } from "@/lib/file-system-types"
import { FileSystemUtils } from "@/lib/file-system-utils"
import { fileSystemDB } from "@/lib/file-system-db"
import { generateFileId } from "@/lib/file-utils"
import { useFileStore } from "@/store/file-store"
import { useUIStore, useResponsiveUI } from "@/store/ui-store"
import { useSettingsStore } from "@/store/settings-store"
import { useHistoryStore } from "@/store/history-store"
import { Button } from "@/components/ui/button"
import { Toaster } from "sonner"
import { toast } from "sonner"
import { Save, AlertTriangle } from "lucide-react"

export default function HomeWithZustand() {
  const {
    files,
    openFile,
    closeFile,
    updateFileContent,
    saveFile,
    getActiveFile,
    getUnsavedFiles,
    hasUnsavedChanges,
    splitLayout,
    addToRecentFiles
  } = useFileStore()

  const {
    isFileExplorerOpen,
    isChatOpen,
    getLeftSidebarWidth,
    getRightSidebarWidth,
    toggleFileExplorer,
    toggleChat,
    zenMode,
    isMobile
  } = useUIStore()

  const {
    theme,
    fontSize,
    wordWrap,
    updateFontSize,
    toggleWordWrap,
    autoSave,
    autoSaveDelay
  } = useSettingsStore()

  const { initializeFileHistory } = useHistoryStore()

  // Set up responsive handling
  const cleanupResponsive = useResponsiveUI()
  useEffect(() => cleanupResponsive, [cleanupResponsive])

  // Handle folder opening from header
  const handleFolderOpen = useCallback(async (dirHandle: FileSystemDirectoryHandle) => {
    try {
      toast.loading("Loading workspace...")
      
      // Load directory structure
      const nodes = await FileSystemUtils.readDirectory(dirHandle)
      
      // Store in database
      await fileSystemDB.storeWorkspace(dirHandle, dirHandle.name)
      await fileSystemDB.addRecentItem(dirHandle, dirHandle.name)
      
      toast.dismiss()
      toast.success(`Workspace "${dirHandle.name}" opened successfully`)
    } catch (error) {
      console.error('Error opening workspace:', error)
      toast.dismiss()
      toast.error('Failed to open workspace')
    }
  }, [])

  // Handle recent file opening from header
  const handleRecentFileOpen = useCallback(async (item: RecentItem) => {
    try {
      if (item.type === 'directory') {
        await handleFolderOpen(item.handle as FileSystemDirectoryHandle)
        return
      }

      // Handle file opening
      const fileHandle = item.handle as FileSystemFileHandle
      const content = await FileSystemUtils.readFileContent(fileHandle)
      
      const fileData = {
        id: generateFileId(item.path),
        name: item.name,
        path: item.path,
        content,
        handle: fileHandle
      }
      
      openFile(fileData)
      initializeFileHistory(fileData.id, content)
      
      toast.success(`File "${item.name}" opened`)
    } catch (error) {
      console.error('Error opening recent file:', error)
      toast.error('Failed to open file')
    }
  }, [openFile, initializeFileHistory, handleFolderOpen])

  // Handle file selection from file explorer
  const handleFileSelect = useCallback(async (node: FileSystemNode) => {
    if (node.type === 'file') {
      try {
        const fileHandle = node.handle as FileSystemFileHandle
        const content = await FileSystemUtils.readFileContent(fileHandle)
        
        const fileData = {
          id: generateFileId(node.path),
          name: node.name,
          path: node.path,
          content,
          handle: fileHandle
        }
        
        openFile(fileData)
        initializeFileHistory(fileData.id, content)
        
        // Add to recent items
        await fileSystemDB.addRecentItem(fileHandle, node.path)
        addToRecentFiles(fileData)
        
      } catch (error) {
        console.error('Error reading file:', error)
        toast.error('Failed to open file')
      }
    }
  }, [openFile, initializeFileHistory, addToRecentFiles])

  // Handle save operations
  const handleSave = useCallback(async (fileId?: string) => {
    const targetFile = fileId ? files[fileId] : getActiveFile()
    if (!targetFile || !targetFile.handle) return

    try {
      const result = await FileSystemUtils.writeFileContent(
        targetFile.handle as FileSystemFileHandle,
        targetFile.content
      )

      if (result.success) {
        saveFile(targetFile.id)
        toast.success(`"${targetFile.name}" saved successfully`)
      } else {
        toast.error(result.error || 'Failed to save file')
      }
    } catch (error) {
      console.error('Error saving file:', error)
      toast.error('Failed to save file')
    }
  }, [files, getActiveFile, saveFile])

  // Handle save all
  const handleSaveAll = useCallback(async () => {
    const unsavedFiles = getUnsavedFiles()
    if (unsavedFiles.length === 0) {
      toast.info('No unsaved files')
      return
    }

    try {
      toast.loading(`Saving ${unsavedFiles.length} file(s)...`)
      
      const savePromises = unsavedFiles.map(file => handleSave(file.id))
      await Promise.all(savePromises)
      
      toast.dismiss()
      toast.success(`Saved ${unsavedFiles.length} file(s)`)
    } catch (error) {
      toast.dismiss()
      toast.error('Failed to save some files')
    }
  }, [getUnsavedFiles, handleSave])

  // File operations context menu handlers
  const handleFileCreate = useCallback(async (parentNode: FileSystemNode, fileName: string) => {
    try {
      if (parentNode.type !== 'directory') return
      
      const parentHandle = parentNode.handle as FileSystemDirectoryHandle
      const result = await FileSystemUtils.createFile({
        name: fileName,
        parentHandle,
        content: '',
      })
      
      if (result.success && result.data) {
        const fileData = {
          id: generateFileId(`${parentNode.path}/${fileName}`),
          name: fileName,
          path: `${parentNode.path}/${fileName}`,
          content: '',
          handle: result.data
        }
        
        // Open the new file
        openFile(fileData)
        initializeFileHistory(fileData.id, '')
        
        toast.success(`File "${fileName}" created successfully`)
      } else {
        toast.error(result.error || 'Failed to create file')
      }
    } catch (error) {
      console.error('Error creating file:', error)
      toast.error('Failed to create file')
    }
  }, [openFile, initializeFileHistory])

  const handleFolderCreate = useCallback(async (parentNode: FileSystemNode, folderName: string) => {
    try {
      if (parentNode.type !== 'directory') return
      
      const parentHandle = parentNode.handle as FileSystemDirectoryHandle
      const result = await FileSystemUtils.createDirectory({
        name: folderName,
        parentHandle,
      })
      
      if (result.success) {
        toast.success(`Folder "${folderName}" created successfully`)
      } else {
        toast.error(result.error || 'Failed to create folder')
      }
    } catch (error) {
      console.error('Error creating folder:', error)
      toast.error('Failed to create folder')
    }
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCtrlOrCmd = e.ctrlKey || e.metaKey

      if (isCtrlOrCmd) {
        switch (e.key.toLowerCase()) {
          case 's':
            e.preventDefault()
            if (e.shiftKey) {
              handleSaveAll()
            } else {
              handleSave()
            }
            break
          case 'b':
            if (!e.shiftKey && !e.altKey) {
              e.preventDefault()
              toggleFileExplorer()
            }
            break
          case '`':
            e.preventDefault()
            toggleChat()
            break
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleSave, handleSaveAll, toggleFileExplorer, toggleChat])

  // Auto-save effect
  useEffect(() => {
    if (!autoSave) return

    const unsavedFiles = getUnsavedFiles()
    if (unsavedFiles.length === 0) return

    const autoSaveTimer = setTimeout(() => {
      unsavedFiles.forEach(file => {
        if (file.handle) {
          handleSave(file.id)
        }
      })
    }, autoSaveDelay)

    return () => clearTimeout(autoSaveTimer)
  }, [files, autoSave, autoSaveDelay, handleSave, getUnsavedFiles])

  // Show unsupported browser message
  if (!isFileSystemAccessSupported()) {
    return (
      <div className="h-screen flex flex-col bg-background">
        <Header 
          onFolderOpen={handleFolderOpen}
          onFileOpen={handleRecentFileOpen}
        />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center max-w-md p-6">
            <h2 className="text-xl font-semibold mb-4">Browser Not Supported</h2>
            <p className="text-muted-foreground mb-4">
              This AI code editor requires the File System Access API, which is currently supported in:
            </p>
            <ul className="text-sm text-muted-foreground space-y-1 mb-6">
              <li>• Chrome 86+</li>
              <li>• Edge 86+</li>
              <li>• Opera 72+</li>
            </ul>
            <p className="text-xs text-muted-foreground">
              Please use a supported browser to access the full file management features.
            </p>
          </div>
        </div>
        <Toaster richColors position="top-right" />
      </div>
    )
  }

  const leftSidebarWidth = getLeftSidebarWidth()
  const rightSidebarWidth = getRightSidebarWidth()
  const hasOpenFiles = Object.keys(files).length > 0
  const unsavedCount = getUnsavedFiles().length

  return (
    <div className={`h-screen flex flex-col bg-background ${zenMode ? 'zen-mode' : ''}`}>
      <Header 
        onFolderOpen={handleFolderOpen}
        onFileOpen={handleRecentFileOpen}
      />
      
      <div className="flex-1 flex overflow-hidden">
        {/* File Explorer Sidebar */}
        {!zenMode && (
          <div 
            className="transition-all duration-300 overflow-hidden border-r border-border"
            style={{ width: leftSidebarWidth }}
          >
            {isFileExplorerOpen && (
              <FileContextMenu
                onRefresh={() => window.location.reload()}
                onFileCreate={handleFileCreate}
                onFolderCreate={handleFolderCreate}
                onRename={async () => {}}
                onDelete={async () => {}}
                onCopy={async () => {}}
                onCut={async () => {}}
                onPaste={async () => {}}
                onDownload={async () => {}}
                onShowInfo={async () => {}}
              >
                <EnhancedFileExplorer 
                  onFileSelect={handleFileSelect}
                />
              </FileContextMenu>
            )}
          </div>
        )}

        {/* Main Editor Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {hasOpenFiles ? (
            <>
              {/* File Tabs */}
              <EnhancedFileTabs />
              
              {/* Editor Controls */}
              {!zenMode && (
                <EditorControls
                  fontSize={fontSize}
                  wordWrap={wordWrap}
                  onFontSizeChange={updateFontSize}
                  onWordWrapToggle={toggleWordWrap}
                />
              )}
              
              {/* Status Bar */}
              {!zenMode && (
                <div className="px-4 py-1 bg-muted/30 border-b border-border flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    {splitLayout.panes.length} pane{splitLayout.panes.length !== 1 ? 's' : ''} • {Object.keys(files).length} file{Object.keys(files).length !== 1 ? 's' : ''}
                  </span>
                  <div className="flex items-center gap-2">
                    {unsavedCount > 0 && (
                      <div className="flex items-center gap-2 text-xs text-orange-600">
                        <AlertTriangle className="h-3 w-3" />
                        {unsavedCount} unsaved
                      </div>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2"
                      onClick={() => handleSaveAll()}
                      disabled={unsavedCount === 0}
                    >
                      <Save className="h-3 w-3 mr-1" />
                      <span className="text-xs">Save All</span>
                    </Button>
                  </div>
                </div>
              )}

              {/* Split Pane Editor */}
              <div className="flex-1 overflow-hidden">
                <SplitPaneEditor />
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <p className="text-lg mb-2">No file open</p>
                <p className="text-sm mb-4">Open a folder to get started</p>
                <Button 
                  onClick={async () => {
                    const dirHandle = await FileSystemUtils.openDirectory()
                    if (dirHandle) {
                      await handleFolderOpen(dirHandle)
                    }
                  }}
                >
                  Open Folder
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* AI Chat Sidebar */}
        {!zenMode && (
          <div 
            className="transition-all duration-300 overflow-hidden border-l border-border"
            style={{ width: rightSidebarWidth }}
          >
            {isChatOpen && <AIChat />}
          </div>
        )}
      </div>
      
      <Toaster richColors position="top-right" />
    </div>
  )
}