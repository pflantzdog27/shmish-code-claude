"use client"

import { useState, useEffect, useCallback } from "react"
import { ChevronRight, ChevronDown, Plus, FolderOpen, RefreshCw, MoreHorizontal } from "lucide-react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"
import { FileTypeIcon } from "@/components/file-type-icon"
import { FileSystemNode, isFileSystemAccessSupported } from "@/lib/file-system-types"
import { FileSystemUtils } from "@/lib/file-system-utils"
import { fileSystemDB } from "@/lib/file-system-db"
import { cn } from "@/lib/utils"

interface EnhancedFileExplorerProps {
  onFileSelect: (node: FileSystemNode) => void
  onDirectoryLoad?: (nodes: FileSystemNode[]) => void
}

interface FileTreeItemProps {
  node: FileSystemNode
  level: number
  onSelect: (node: FileSystemNode) => void
  onToggle: (nodeId: string) => void
  onContextMenu: (event: React.MouseEvent, node: FileSystemNode) => void
  selectedId?: string
  expandedIds: Set<string>
}

function FileTreeItem({ 
  node, 
  level, 
  onSelect, 
  onToggle, 
  onContextMenu,
  selectedId, 
  expandedIds 
}: FileTreeItemProps) {
  const isExpanded = expandedIds.has(node.id)
  const isSelected = selectedId === node.id
  const [isLoading, setIsLoading] = useState(false)

  const handleClick = async () => {
    if (node.type === 'directory') {
      setIsLoading(true)
      await onToggle(node.id)
      setIsLoading(false)
    } else {
      onSelect(node)
    }
  }

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    onContextMenu(e, node)
  }

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-1 px-2 py-1 hover:bg-accent cursor-pointer rounded-sm group transition-colors",
          isSelected && "bg-accent",
          level === 0 && "font-medium"
        )}
        style={{ paddingLeft: `${level * 12 + 8}px` }}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
      >
        {node.type === 'directory' && (
          <div className="w-4 h-4 flex items-center justify-center">
            {isLoading ? (
              <RefreshCw className="w-3 h-3 animate-spin" />
            ) : isExpanded ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </div>
        )}
        
        <FileTypeIcon
          filename={node.name}
          type={node.type}
          isOpen={isExpanded}
          className="flex-shrink-0"
        />
        
        <span className="text-sm truncate flex-1 min-w-0" title={node.path}>
          {node.name}
        </span>
        
        {node.type === 'file' && node.size && (
          <span className="text-xs text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
            {formatFileSize(node.size)}
          </span>
        )}

        <Button
          variant="ghost"
          size="icon"
          className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={(e) => {
            e.stopPropagation()
            handleContextMenu(e)
          }}
        >
          <MoreHorizontal className="h-3 w-3" />
        </Button>
      </div>
      
      {node.type === 'directory' && isExpanded && node.children && (
        <div>
          {node.children.map((child) => (
            <FileTreeItem
              key={child.id}
              node={child}
              level={level + 1}
              onSelect={onSelect}
              onToggle={onToggle}
              onContextMenu={onContextMenu}
              selectedId={selectedId}
              expandedIds={expandedIds}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function formatFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB']
  let size = bytes
  let unitIndex = 0
  
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024
    unitIndex++
  }
  
  return `${size.toFixed(unitIndex === 0 ? 0 : 1)}${units[unitIndex]}`
}

export function EnhancedFileExplorer({ onFileSelect, onDirectoryLoad }: EnhancedFileExplorerProps) {
  const [rootNodes, setRootNodes] = useState<FileSystemNode[]>([])
  const [selectedNode, setSelectedNode] = useState<string>()
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())
  const [isLoading, setIsLoading] = useState(false)
  const [currentWorkspace, setCurrentWorkspace] = useState<string>()
  const [error, setError] = useState<string>()

  // Check File System Access API support
  const isSupported = isFileSystemAccessSupported()

  // Load directory structure
  const loadDirectory = useCallback(async (dirHandle: FileSystemDirectoryHandle, parentPath = '') => {
    try {
      const nodes = await FileSystemUtils.readDirectory(dirHandle, parentPath)
      
      // Store handles in IndexedDB
      await fileSystemDB.storeFileHandle(dirHandle, dirHandle.name)
      for (const node of nodes) {
        await fileSystemDB.storeFileHandle(node.handle, node.path, parentPath ? parentPath : undefined)
      }
      
      return nodes
    } catch (error) {
      console.error('Error loading directory:', error)
      setError((error as Error).message)
      return []
    }
  }, [])

  // Handle folder open
  const handleOpenFolder = async () => {
    if (!isSupported) {
      setError('File System Access API is not supported in this browser')
      return
    }

    try {
      setIsLoading(true)
      setError(undefined)
      
      const dirHandle = await FileSystemUtils.openDirectory()
      if (dirHandle) {
        const nodes = await loadDirectory(dirHandle)
        setRootNodes(nodes)
        setCurrentWorkspace(dirHandle.name)
        
        // Store workspace
        await fileSystemDB.storeWorkspace(dirHandle, dirHandle.name)
        
        // Add to recent items
        await fileSystemDB.addRecentItem(dirHandle, dirHandle.name)
        
        onDirectoryLoad?.(nodes)
      }
    } catch (error) {
      console.error('Error opening folder:', error)
      setError((error as Error).message)
    } finally {
      setIsLoading(false)
    }
  }

  // Handle node selection
  const handleNodeSelect = async (node: FileSystemNode) => {
    setSelectedNode(node.id)
    
    // Update last accessed in IndexedDB
    await fileSystemDB.updateLastAccessed(node.id)
    
    // Add to recent items if it's a file
    if (node.type === 'file') {
      await fileSystemDB.addRecentItem(node.handle, node.path)
    }
    
    onFileSelect(node)
  }

  // Handle directory toggle (expand/collapse)
  const handleToggle = async (nodeId: string) => {
    const newExpandedIds = new Set(expandedIds)
    
    if (expandedIds.has(nodeId)) {
      newExpandedIds.delete(nodeId)
    } else {
      newExpandedIds.add(nodeId)
      
      // Load children if not already loaded
      const node = findNodeById(rootNodes, nodeId)
      if (node && node.type === 'directory' && (!node.children || node.children.length === 0)) {
        try {
          const children = await FileSystemUtils.readDirectory(
            node.handle as FileSystemDirectoryHandle,
            node.path,
            node.id
          )
          
          // Update the node with children
          const updatedNodes = updateNodeChildren(rootNodes, nodeId, children)
          setRootNodes(updatedNodes)
        } catch (error) {
          console.error('Error loading directory children:', error)
          setError((error as Error).message)
        }
      }
    }
    
    setExpandedIds(newExpandedIds)
  }

  // Handle context menu
  const handleContextMenu = (event: React.MouseEvent, node: FileSystemNode) => {
    // This will be implemented with the context menu system
    console.log('Context menu for:', node.name)
  }

  // Utility functions
  const findNodeById = (nodes: FileSystemNode[], id: string): FileSystemNode | null => {
    for (const node of nodes) {
      if (node.id === id) return node
      if (node.children) {
        const found = findNodeById(node.children, id)
        if (found) return found
      }
    }
    return null
  }

  const updateNodeChildren = (
    nodes: FileSystemNode[],
    nodeId: string,
    children: FileSystemNode[]
  ): FileSystemNode[] => {
    return nodes.map(node => {
      if (node.id === nodeId) {
        return { ...node, children }
      }
      if (node.children) {
        return { ...node, children: updateNodeChildren(node.children, nodeId, children) }
      }
      return node
    })
  }

  // Cleanup invalid handles on mount
  useEffect(() => {
    if (isSupported) {
      fileSystemDB.cleanupInvalidHandles()
    }
  }, [isSupported])

  if (!isSupported) {
    return (
      <div className="h-full flex flex-col bg-background border-r border-border">
        <div className="p-3 border-b border-border">
          <span className="text-sm font-medium">Explorer</span>
        </div>
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="text-center text-muted-foreground">
            <p className="text-sm mb-2">File System Access API not supported</p>
            <p className="text-xs">Please use a modern browser like Chrome, Edge, or Opera</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-background border-r border-border">
      <div className="p-3 border-b border-border flex items-center justify-between">
        <span className="text-sm font-medium">
          {currentWorkspace || 'Explorer'}
        </span>
        <div className="flex gap-1">
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6"
            onClick={handleOpenFolder}
            disabled={isLoading}
            title="Open Folder"
          >
            {isLoading ? (
              <RefreshCw className="h-3 w-3 animate-spin" />
            ) : (
              <FolderOpen className="h-3 w-3" />
            )}
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6"
            title="New File"
          >
            <Plus className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-destructive/10 border-b border-destructive/20">
          <p className="text-xs text-destructive">{error}</p>
        </div>
      )}

      <ScrollArea className="flex-1">
        {rootNodes.length > 0 ? (
          <div className="p-2">
            {rootNodes.map((node) => (
              <FileTreeItem
                key={node.id}
                node={node}
                level={0}
                onSelect={handleNodeSelect}
                onToggle={handleToggle}
                onContextMenu={handleContextMenu}
                selectedId={selectedNode}
                expandedIds={expandedIds}
              />
            ))}
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center p-4">
            <div className="text-center text-muted-foreground">
              <FolderOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm mb-2">No folder open</p>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleOpenFolder}
                disabled={isLoading}
              >
                Open Folder
              </Button>
            </div>
          </div>
        )}
      </ScrollArea>
    </div>
  )
}