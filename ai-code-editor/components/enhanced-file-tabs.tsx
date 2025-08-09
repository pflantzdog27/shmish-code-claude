"use client"

import { useRef, useState, useCallback, useEffect } from 'react'
import { X, MoreHorizontal, Pin, Save, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { FileTypeIcon } from '@/components/file-type-icon'
import { useFileStore } from '@/store/file-store'
import { useUIStore } from '@/store/ui-store'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

interface EnhancedFileTabsProps {
  className?: string
  showTabActions?: boolean
  maxTabWidth?: number
}

// Individual tab component
function FileTab({ 
  fileId, 
  isActive, 
  onSelect, 
  onClose, 
  onPin,
  maxWidth 
}: {
  fileId: string
  isActive: boolean
  onSelect: () => void
  onClose: () => void
  onPin?: () => void
  maxWidth?: number
}) {
  const { files } = useFileStore()
  const file = files[fileId]
  const [isHovered, setIsHovered] = useState(false)

  if (!file) return null

  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation()
    onClose()
  }

  const handleMiddleClick = (e: React.MouseEvent) => {
    if (e.button === 1) {
      e.preventDefault()
      onClose()
    }
  }

  return (
    <div
      className={cn(
        'group flex items-center gap-2 px-3 py-2 border-r border-border cursor-pointer transition-all duration-150 min-w-0',
        'hover:bg-muted/50',
        isActive && 'bg-background border-b-2 border-primary',
        !isActive && 'bg-muted/20'
      )}
      style={{ maxWidth: maxWidth ? `${maxWidth}px` : '200px' }}
      onClick={onSelect}
      onMouseDown={handleMiddleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      title={`${file.path}${file.isUnsaved ? ' • Modified' : ''}`}
    >
      {/* File icon */}
      <FileTypeIcon
        filename={file.name}
        type="file"
        className="flex-shrink-0"
        size={16}
      />

      {/* File name */}
      <span className="text-sm font-medium truncate flex-1 min-w-0">
        {file.name}
      </span>

      {/* Unsaved indicator */}
      {file.isUnsaved && (
        <div className="w-2 h-2 rounded-full bg-orange-500 flex-shrink-0" />
      )}

      {/* Close button */}
      <Button
        variant="ghost"
        size="icon"
        className={cn(
          'h-4 w-4 p-0 flex-shrink-0 transition-opacity',
          'hover:bg-destructive hover:text-destructive-foreground',
          isHovered || isActive ? 'opacity-100' : 'opacity-0'
        )}
        onClick={handleClose}
      >
        <X className="h-3 w-3" />
      </Button>
    </div>
  )
}

// Tab overflow menu
function TabOverflowMenu({ overflowFiles }: { overflowFiles: string[] }) {
  const { files, setActiveFile } = useFileStore()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 px-2 border-r border-border"
        >
          <MoreHorizontal className="h-4 w-4" />
          <span className="ml-1 text-xs">{overflowFiles.length}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
          Hidden Tabs ({overflowFiles.length})
        </div>
        <DropdownMenuSeparator />
        {overflowFiles.map((fileId) => {
          const file = files[fileId]
          if (!file) return null
          
          return (
            <DropdownMenuItem
              key={fileId}
              onClick={() => setActiveFile(fileId)}
              className="flex items-center gap-2"
            >
              <FileTypeIcon
                filename={file.name}
                type="file"
                size={14}
              />
              <span className="flex-1 truncate">{file.name}</span>
              {file.isUnsaved && (
                <div className="w-1.5 h-1.5 rounded-full bg-orange-500" />
              )}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// Main tab actions dropdown
function TabActionsMenu() {
  const { 
    files, 
    fileOrder, 
    closeFile,
    getUnsavedFiles,
    hasUnsavedChanges 
  } = useFileStore()
  
  const unsavedFiles = getUnsavedFiles()

  const handleCloseAll = () => {
    if (hasUnsavedChanges()) {
      const confirmed = window.confirm(
        `You have ${unsavedFiles.length} unsaved file(s). Close anyway?`
      )
      if (!confirmed) return
    }
    
    fileOrder.forEach(fileId => closeFile(fileId))
    toast.success('All tabs closed')
  }

  const handleCloseAllSaved = () => {
    const savedFiles = fileOrder.filter(fileId => {
      const file = files[fileId]
      return file && !file.isUnsaved
    })
    
    savedFiles.forEach(fileId => closeFile(fileId))
    toast.success(`${savedFiles.length} saved tabs closed`)
  }

  const handleCloseOthers = () => {
    // Implementation would need active tab context
    toast.info('Close others not implemented in this context')
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          title="Tab Actions"
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={handleCloseAll}>
          <X className="w-4 h-4 mr-2" />
          Close All
          {unsavedFiles.length > 0 && (
            <AlertCircle className="w-3 h-3 ml-auto text-orange-500" />
          )}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleCloseAllSaved}>
          <Save className="w-4 h-4 mr-2" />
          Close Saved
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleCloseOthers}>
          Close Others
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function EnhancedFileTabs({ 
  className,
  showTabActions = true,
  maxTabWidth = 200
}: EnhancedFileTabsProps) {
  const { 
    files, 
    fileOrder, 
    splitLayout, 
    setActiveFile, 
    closeFile 
  } = useFileStore()
  
  const { isMobile } = useUIStore()
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const [visibleTabs, setVisibleTabs] = useState<string[]>([])
  const [overflowTabs, setOverflowTabs] = useState<string[]>([])

  const activePane = splitLayout.panes.find(p => p.id === splitLayout.activePaneId)
  const activeFileId = activePane?.fileId

  // Calculate visible tabs based on container width
  const updateVisibleTabs = useCallback(() => {
    if (!scrollAreaRef.current) return

    const containerWidth = scrollAreaRef.current.offsetWidth
    const tabWidth = maxTabWidth + 16 // Account for padding and borders
    const actionWidth = showTabActions ? 40 : 0
    const overflowWidth = 60 // Width of overflow button
    
    const availableWidth = containerWidth - actionWidth - overflowWidth
    const maxVisibleTabs = Math.floor(availableWidth / tabWidth)
    
    if (maxVisibleTabs >= fileOrder.length) {
      setVisibleTabs(fileOrder)
      setOverflowTabs([])
    } else {
      // Prioritize showing the active tab
      let visible = [...fileOrder]
      
      if (activeFileId && visible.includes(activeFileId)) {
        // Move active tab to front
        visible = [activeFileId, ...visible.filter(id => id !== activeFileId)]
      }
      
      setVisibleTabs(visible.slice(0, maxVisibleTabs))
      setOverflowTabs(visible.slice(maxVisibleTabs))
    }
  }, [fileOrder, maxTabWidth, showTabActions, activeFileId])

  // Update visible tabs when dependencies change
  useEffect(() => {
    updateVisibleTabs()
    
    const handleResize = () => updateVisibleTabs()
    window.addEventListener('resize', handleResize)
    
    return () => window.removeEventListener('resize', handleResize)
  }, [updateVisibleTabs])

  if (fileOrder.length === 0) {
    return null
  }

  const handleTabSelect = (fileId: string) => {
    setActiveFile(fileId)
  }

  const handleTabClose = (fileId: string) => {
    const file = files[fileId]
    if (file?.isUnsaved) {
      const confirmed = window.confirm(
        `"${file.name}" has unsaved changes. Close anyway?`
      )
      if (!confirmed) return
    }
    
    closeFile(fileId)
  }

  return (
    <div className={cn("flex items-center bg-muted/20 border-b border-border", className)}>
      {/* Scrollable tabs area */}
      <ScrollArea 
        ref={scrollAreaRef} 
        className="flex-1"
      >
        <div className="flex min-w-max">
          {visibleTabs.map((fileId) => (
            <FileTab
              key={fileId}
              fileId={fileId}
              isActive={fileId === activeFileId}
              onSelect={() => handleTabSelect(fileId)}
              onClose={() => handleTabClose(fileId)}
              maxWidth={isMobile ? 120 : maxTabWidth}
            />
          ))}
        </div>
      </ScrollArea>

      {/* Overflow menu */}
      {overflowTabs.length > 0 && (
        <TabOverflowMenu overflowFiles={overflowTabs} />
      )}

      {/* Tab actions */}
      {showTabActions && (
        <div className="flex items-center border-l border-border">
          <TabActionsMenu />
        </div>
      )}
    </div>
  )
}