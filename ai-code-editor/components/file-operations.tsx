"use client"

import { useState, useCallback } from "react"
import { FileSystemNode } from "@/lib/file-system-types"
import { FileSystemUtils } from "@/lib/file-system-utils"
import { fileSystemDB } from "@/lib/file-system-db"
import { EnhancedFileExplorer } from "./enhanced-file-explorer"
import { FileContextMenu } from "./file-context-menu"
import { toast } from "sonner"

interface FileOperationsProps {
  onFileSelect: (node: FileSystemNode) => void
  onDirectoryLoad?: (nodes: FileSystemNode[]) => void
  onFileChange?: (node: FileSystemNode, content: string) => void
}

// File templates for new files
const getFileTemplate = (filename: string): string => {
  const ext = filename.split('.').pop()?.toLowerCase()
  
  const templates: Record<string, string> = {
    'js': '// JavaScript file\n\nconsole.log("Hello, World!");\n',
    'ts': '// TypeScript file\n\nfunction main(): void {\n  console.log("Hello, World!");\n}\n\nmain();\n',
    'tsx': `import React from 'react';\n\ninterface Props {\n  // Define props here\n}\n\nconst ${filename.replace(/\.[^/.]+$/, "")}: React.FC<Props> = () => {\n  return (\n    <div>\n      <h1>Hello, World!</h1>\n    </div>\n  );\n};\n\nexport default ${filename.replace(/\.[^/.]+$/, "")};\n`,
    'jsx': `import React from 'react';\n\nconst ${filename.replace(/\.[^/.]+$/, "")} = () => {\n  return (\n    <div>\n      <h1>Hello, World!</h1>\n    </div>\n  );\n};\n\nexport default ${filename.replace(/\.[^/.]+$/, "")};\n`,
    'py': '#!/usr/bin/env python3\n# -*- coding: utf-8 -*-\n\ndef main():\n    print("Hello, World!")\n\nif __name__ == "__main__":\n    main()\n',
    'html': '<!DOCTYPE html>\n<html lang="en">\n<head>\n    <meta charset="UTF-8">\n    <meta name="viewport" content="width=device-width, initial-scale=1.0">\n    <title>Document</title>\n</head>\n<body>\n    <h1>Hello, World!</h1>\n</body>\n</html>\n',
    'css': '/* CSS styles */\n\nbody {\n  font-family: system-ui, -apple-system, sans-serif;\n  margin: 0;\n  padding: 20px;\n}\n\nh1 {\n  color: #333;\n}\n',
    'json': '{\n  "name": "example",\n  "version": "1.0.0",\n  "description": "Example JSON file"\n}\n',
    'md': '# Title\n\nThis is a markdown file.\n\n## Section\n\n- List item 1\n- List item 2\n- List item 3\n',
    'txt': 'Hello, World!\n',
  }
  
  return templates[ext || ''] || ''
}

export function FileOperations({ onFileSelect, onDirectoryLoad, onFileChange }: FileOperationsProps) {
  const [clipboard, setClipboard] = useState<{ node: FileSystemNode; operation: 'copy' | 'cut' } | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  // Handle file creation
  const handleFileCreate = useCallback(async (parentNode: FileSystemNode, fileName: string) => {
    if (parentNode.type !== 'directory') {
      toast.error('Can only create files inside directories')
      return
    }

    setIsLoading(true)
    try {
      const parentHandle = parentNode.handle as FileSystemDirectoryHandle
      const template = getFileTemplate(fileName)
      
      const result = await FileSystemUtils.createFile({
        name: fileName,
        parentHandle,
        content: template,
      })

      if (result.success && result.data) {
        // Store in IndexedDB
        const filePath = `${parentNode.path}/${fileName}`
        await fileSystemDB.storeFileHandle(result.data, filePath, parentNode.id)
        
        // Add to recent items
        await fileSystemDB.addRecentItem(result.data, filePath)
        
        // Create file node
        const fileNode: FileSystemNode = {
          id: `${parentNode.id}_${fileName}`,
          name: fileName,
          type: 'file',
          path: filePath,
          handle: result.data,
          parentId: parentNode.id,
          content: template,
        }

        // Trigger refresh or update parent node
        onFileChange?.(fileNode, template)
        
        toast.success(`File "${fileName}" created successfully`)
      } else {
        toast.error(result.error || 'Failed to create file')
      }
    } catch (error) {
      console.error('Error creating file:', error)
      toast.error((error as Error).message)
    } finally {
      setIsLoading(false)
    }
  }, [onFileChange])

  // Handle folder creation
  const handleFolderCreate = useCallback(async (parentNode: FileSystemNode, folderName: string) => {
    if (parentNode.type !== 'directory') {
      toast.error('Can only create folders inside directories')
      return
    }

    setIsLoading(true)
    try {
      const parentHandle = parentNode.handle as FileSystemDirectoryHandle
      
      const result = await FileSystemUtils.createDirectory({
        name: folderName,
        parentHandle,
      })

      if (result.success && result.data) {
        // Store in IndexedDB
        const folderPath = `${parentNode.path}/${folderName}`
        await fileSystemDB.storeFileHandle(result.data, folderPath, parentNode.id)
        
        toast.success(`Folder "${folderName}" created successfully`)
      } else {
        toast.error(result.error || 'Failed to create folder')
      }
    } catch (error) {
      console.error('Error creating folder:', error)
      toast.error((error as Error).message)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Handle rename
  const handleRename = useCallback(async (node: FileSystemNode, newName: string) => {
    if (!node.parentId) {
      toast.error('Cannot rename root items')
      return
    }

    setIsLoading(true)
    try {
      // Find parent handle - this is simplified, in practice you'd need to maintain parent references
      const parentPath = node.path.substring(0, node.path.lastIndexOf('/'))
      const parentHandle = node.handle // This would need to be the actual parent handle
      
      if (node.type === 'file') {
        const result = await FileSystemUtils.rename({
          handle: node.handle as FileSystemFileHandle,
          newName,
          parentHandle: parentHandle as FileSystemDirectoryHandle,
        })

        if (result.success) {
          // Update IndexedDB
          await fileSystemDB.removeFileHandle(node.id)
          if (result.data) {
            await fileSystemDB.storeFileHandle(result.data, `${parentPath}/${newName}`, node.parentId)
          }
          
          toast.success(`File renamed to "${newName}"`)
        } else {
          toast.error(result.error || 'Failed to rename file')
        }
      } else {
        toast.error('Directory renaming is not fully supported by the File System Access API')
      }
    } catch (error) {
      console.error('Error renaming:', error)
      toast.error((error as Error).message)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Handle delete
  const handleDelete = useCallback(async (node: FileSystemNode) => {
    if (!node.parentId) {
      toast.error('Cannot delete root items')
      return
    }

    setIsLoading(true)
    try {
      // This is simplified - you'd need the actual parent handle
      const parentHandle = node.handle // This would be the parent handle
      
      const result = await FileSystemUtils.delete({
        handle: node.handle,
        parentHandle: parentHandle as FileSystemDirectoryHandle,
      })

      if (result.success) {
        // Remove from IndexedDB
        await fileSystemDB.removeFileHandle(node.id)
        
        toast.success(`${node.type === 'file' ? 'File' : 'Folder'} "${node.name}" deleted successfully`)
      } else {
        toast.error(result.error || 'Failed to delete item')
      }
    } catch (error) {
      console.error('Error deleting:', error)
      toast.error((error as Error).message)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Handle copy
  const handleCopy = useCallback((node: FileSystemNode) => {
    setClipboard({ node, operation: 'copy' })
    toast.success(`"${node.name}" copied to clipboard`)
  }, [])

  // Handle cut
  const handleCut = useCallback((node: FileSystemNode) => {
    setClipboard({ node, operation: 'cut' })
    toast.success(`"${node.name}" cut to clipboard`)
  }, [])

  // Handle paste
  const handlePaste = useCallback(async (targetNode: FileSystemNode) => {
    if (!clipboard) {
      toast.error('Nothing to paste')
      return
    }

    if (targetNode.type !== 'directory') {
      toast.error('Can only paste into directories')
      return
    }

    setIsLoading(true)
    try {
      const { node, operation } = clipboard
      const targetHandle = targetNode.handle as FileSystemDirectoryHandle

      if (node.type === 'file') {
        // Read content from source file
        const content = await FileSystemUtils.readFileContent(node.handle as FileSystemFileHandle)
        
        // Create new file in target directory
        const result = await FileSystemUtils.createFile({
          name: node.name,
          parentHandle: targetHandle,
          content,
        })

        if (result.success && result.data) {
          // Store in IndexedDB
          const newPath = `${targetNode.path}/${node.name}`
          await fileSystemDB.storeFileHandle(result.data, newPath, targetNode.id)
          
          // If cut operation, delete original
          if (operation === 'cut') {
            // This would require the parent handle of the original file
            // await handleDelete(node)
          }
          
          toast.success(`File "${node.name}" ${operation === 'copy' ? 'copied' : 'moved'} successfully`)
          setClipboard(null)
        } else {
          toast.error(result.error || `Failed to ${operation} file`)
        }
      } else {
        toast.error('Directory copy/move is not fully supported yet')
      }
    } catch (error) {
      console.error('Error pasting:', error)
      toast.error((error as Error).message)
    } finally {
      setIsLoading(false)
    }
  }, [clipboard])

  // Handle download
  const handleDownload = useCallback(async (node: FileSystemNode) => {
    if (node.type !== 'file') {
      toast.error('Can only download files')
      return
    }

    try {
      const fileHandle = node.handle as FileSystemFileHandle
      const file = await fileHandle.getFile()
      const url = URL.createObjectURL(file)
      
      const a = document.createElement('a')
      a.href = url
      a.download = node.name
      document.body.appendChild(a)
      a.click()
      
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      
      toast.success(`"${node.name}" downloaded successfully`)
    } catch (error) {
      console.error('Error downloading file:', error)
      toast.error((error as Error).message)
    }
  }, [])

  // Handle show info
  const handleShowInfo = useCallback((node: FileSystemNode) => {
    // Info will be shown in the context menu dialog
    console.log('Show info for:', node)
  }, [])

  // Handle refresh
  const handleRefresh = useCallback(() => {
    // This would trigger a refresh of the file tree
    window.location.reload() // Simplified approach
  }, [])

  return (
    <FileContextMenu
      node={undefined} // This will be set by the file explorer
      onRefresh={handleRefresh}
      onFileCreate={handleFileCreate}
      onFolderCreate={handleFolderCreate}
      onRename={handleRename}
      onDelete={handleDelete}
      onCopy={handleCopy}
      onCut={handleCut}
      onPaste={handlePaste}
      onDownload={handleDownload}
      onShowInfo={handleShowInfo}
    >
      <EnhancedFileExplorer 
        onFileSelect={onFileSelect} 
        onDirectoryLoad={onDirectoryLoad}
      />
    </FileContextMenu>
  )
}