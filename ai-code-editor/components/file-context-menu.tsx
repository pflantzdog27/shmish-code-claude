"use client"

import { useState } from "react"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  FileText,
  FolderPlus,
  Edit3,
  Trash2,
  Copy,
  Scissors,
  RefreshCw,
  Download,
  Info,
  FileCode,
  FileImage,
  Database,
} from "lucide-react"
import { FileSystemNode } from "@/lib/file-system-types"
import { FileSystemUtils } from "@/lib/file-system-utils"
import { fileSystemDB } from "@/lib/file-system-db"
import { FileTypeIcon } from "@/components/file-type-icon"
import { cn } from "@/lib/utils"

interface FileContextMenuProps {
  children: React.ReactNode
  node?: FileSystemNode
  onRefresh?: () => void
  onFileCreate?: (parentNode: FileSystemNode, fileName: string) => void
  onFolderCreate?: (parentNode: FileSystemNode, folderName: string) => void
  onRename?: (node: FileSystemNode, newName: string) => void
  onDelete?: (node: FileSystemNode) => void
  onCopy?: (node: FileSystemNode) => void
  onCut?: (node: FileSystemNode) => void
  onPaste?: (targetNode: FileSystemNode) => void
  onDownload?: (node: FileSystemNode) => void
  onShowInfo?: (node: FileSystemNode) => void
  className?: string
}

type DialogType = 'none' | 'newFile' | 'newFolder' | 'rename' | 'delete' | 'info'

export function FileContextMenu({
  children,
  node,
  onRefresh,
  onFileCreate,
  onFolderCreate,
  onRename,
  onDelete,
  onCopy,
  onCut,
  onPaste,
  onDownload,
  onShowInfo,
  className,
}: FileContextMenuProps) {
  const [dialogType, setDialogType] = useState<DialogType>('none')
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleDialogClose = () => {
    setDialogType('none')
    setInputValue('')
    setIsLoading(false)
  }

  const handleNewFile = async () => {
    if (!node || !inputValue.trim()) return
    
    setIsLoading(true)
    try {
      await onFileCreate?.(node, inputValue.trim())
      handleDialogClose()
    } finally {
      setIsLoading(false)
    }
  }

  const handleNewFolder = async () => {
    if (!node || !inputValue.trim()) return
    
    setIsLoading(true)
    try {
      await onFolderCreate?.(node, inputValue.trim())
      handleDialogClose()
    } finally {
      setIsLoading(false)
    }
  }

  const handleRename = async () => {
    if (!node || !inputValue.trim()) return
    
    setIsLoading(true)
    try {
      await onRename?.(node, inputValue.trim())
      handleDialogClose()
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!node) return
    
    setIsLoading(true)
    try {
      await onDelete?.(node)
      handleDialogClose()
    } finally {
      setIsLoading(false)
    }
  }

  const getNewFileTemplates = () => [
    { name: 'JavaScript File', ext: '.js', icon: FileCode, content: '// JavaScript file\n\n' },
    { name: 'TypeScript File', ext: '.ts', icon: FileCode, content: '// TypeScript file\n\n' },
    { name: 'React Component', ext: '.tsx', icon: FileCode, content: `import React from 'react';\n\ninterface Props {\n  // Define props here\n}\n\nconst Component: React.FC<Props> = () => {\n  return (\n    <div>\n      {/* Component content */}\n    </div>\n  );\n};\n\nexport default Component;\n` },
    { name: 'Python File', ext: '.py', icon: FileCode, content: '#!/usr/bin/env python3\n# -*- coding: utf-8 -*-\n\n' },
    { name: 'HTML File', ext: '.html', icon: FileCode, content: '<!DOCTYPE html>\n<html lang="en">\n<head>\n    <meta charset="UTF-8">\n    <meta name="viewport" content="width=device-width, initial-scale=1.0">\n    <title>Document</title>\n</head>\n<body>\n    \n</body>\n</html>\n' },
    { name: 'CSS File', ext: '.css', icon: FileCode, content: '/* CSS styles */\n\n' },
    { name: 'JSON File', ext: '.json', icon: Database, content: '{\n  \n}\n' },
    { name: 'Markdown File', ext: '.md', icon: FileText, content: '# Title\n\n' },
    { name: 'Text File', ext: '.txt', icon: FileText, content: '' },
  ]

  const formatFileSize = (bytes: number): string => {
    const units = ['B', 'KB', 'MB', 'GB']
    let size = bytes
    let unitIndex = 0
    
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024
      unitIndex++
    }
    
    return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`
  }

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger className={className}>
          {children}
        </ContextMenuTrigger>
        <ContextMenuContent className="w-56">
          {node && (
            <>
              {/* New File/Folder options */}
              {node.type === 'directory' && (
                <>
                  <ContextMenuSub>
                    <ContextMenuSubTrigger>
                      <FileText className="w-4 h-4 mr-2" />
                      New File
                    </ContextMenuSubTrigger>
                    <ContextMenuSubContent className="w-48">
                      {getNewFileTemplates().map((template) => {
                        const Icon = template.icon
                        return (
                          <ContextMenuItem
                            key={template.name}
                            onClick={() => {
                              setInputValue(`new-file${template.ext}`)
                              setDialogType('newFile')
                            }}
                          >
                            <Icon className="w-4 h-4 mr-2" />
                            {template.name}
                          </ContextMenuItem>
                        )
                      })}
                      <ContextMenuSeparator />
                      <ContextMenuItem
                        onClick={() => {
                          setInputValue('')
                          setDialogType('newFile')
                        }}
                      >
                        <FileText className="w-4 h-4 mr-2" />
                        Custom File...
                      </ContextMenuItem>
                    </ContextMenuSubContent>
                  </ContextMenuSub>
                  
                  <ContextMenuItem
                    onClick={() => {
                      setInputValue('new-folder')
                      setDialogType('newFolder')
                    }}
                  >
                    <FolderPlus className="w-4 h-4 mr-2" />
                    New Folder
                  </ContextMenuItem>
                  
                  <ContextMenuSeparator />
                </>
              )}

              {/* File/Folder actions */}
              <ContextMenuItem
                onClick={() => {
                  setInputValue(node.name)
                  setDialogType('rename')
                }}
              >
                <Edit3 className="w-4 h-4 mr-2" />
                Rename
              </ContextMenuItem>
              
              <ContextMenuItem onClick={() => onCopy?.(node)}>
                <Copy className="w-4 h-4 mr-2" />
                Copy
              </ContextMenuItem>
              
              <ContextMenuItem onClick={() => onCut?.(node)}>
                <Scissors className="w-4 h-4 mr-2" />
                Cut
              </ContextMenuItem>
              
              {node.type === 'file' && (
                <ContextMenuItem onClick={() => onDownload?.(node)}>
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </ContextMenuItem>
              )}
              
              <ContextMenuSeparator />
              
              <ContextMenuItem
                onClick={() => setDialogType('delete')}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </ContextMenuItem>
              
              <ContextMenuSeparator />
            </>
          )}

          <ContextMenuItem onClick={onRefresh}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </ContextMenuItem>
          
          {node && (
            <ContextMenuItem onClick={() => setDialogType('info')}>
              <Info className="w-4 h-4 mr-2" />
              Properties
            </ContextMenuItem>
          )}
        </ContextMenuContent>
      </ContextMenu>

      {/* Dialogs */}
      <Dialog open={dialogType === 'newFile'} onOpenChange={handleDialogClose}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New File</DialogTitle>
            <DialogDescription>
              Enter a name for the new file.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="fileName">File Name</Label>
            <Input
              id="fileName"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="example.js"
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleDialogClose}>
              Cancel
            </Button>
            <Button onClick={handleNewFile} disabled={!inputValue.trim() || isLoading}>
              {isLoading ? 'Creating...' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialogType === 'newFolder'} onOpenChange={handleDialogClose}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Folder</DialogTitle>
            <DialogDescription>
              Enter a name for the new folder.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="folderName">Folder Name</Label>
            <Input
              id="folderName"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="new-folder"
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleDialogClose}>
              Cancel
            </Button>
            <Button onClick={handleNewFolder} disabled={!inputValue.trim() || isLoading}>
              {isLoading ? 'Creating...' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialogType === 'rename'} onOpenChange={handleDialogClose}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename {node?.type === 'directory' ? 'Folder' : 'File'}</DialogTitle>
            <DialogDescription>
              Enter a new name for "{node?.name}".
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="newName">New Name</Label>
            <Input
              id="newName"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleDialogClose}>
              Cancel
            </Button>
            <Button onClick={handleRename} disabled={!inputValue.trim() || isLoading}>
              {isLoading ? 'Renaming...' : 'Rename'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialogType === 'delete'} onOpenChange={handleDialogClose}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {node?.type === 'directory' ? 'Folder' : 'File'}</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{node?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={handleDialogClose}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isLoading}>
              {isLoading ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialogType === 'info'} onOpenChange={handleDialogClose}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Properties</DialogTitle>
          </DialogHeader>
          {node && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <FileTypeIcon
                  filename={node.name}
                  type={node.type}
                  size={24}
                />
                <div>
                  <p className="font-medium">{node.name}</p>
                  <p className="text-sm text-muted-foreground">{node.type}</p>
                </div>
              </div>
              
              <div className="space-y-2 text-sm">
                <div>
                  <span className="font-medium">Path: </span>
                  <span className="font-mono text-muted-foreground">{node.path}</span>
                </div>
                
                {node.size !== undefined && (
                  <div>
                    <span className="font-medium">Size: </span>
                    <span>{formatFileSize(node.size)}</span>
                  </div>
                )}
                
                {node.lastModified && (
                  <div>
                    <span className="font-medium">Modified: </span>
                    <span>{node.lastModified.toLocaleString()}</span>
                  </div>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={handleDialogClose}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}