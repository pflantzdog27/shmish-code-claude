"use client"

import { useState, useRef, useCallback, useEffect } from 'react'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import { AIEnhancedMonaco } from '@/components/ai-enhanced-monaco'
import { useFileStore } from '@/store/file-store'
import { useHistoryStore, useDebouncedHistory } from '@/store/history-store'
import { useComputedSettings } from '@/store/settings-store'
import { 
  SplitSquareHorizontal, 
  SplitSquareVertical, 
  X, 
  Plus,
  RotateCcw,
  RotateCw
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface SplitPaneEditorProps {
  className?: string
}

interface ResizableProps {
  direction: 'horizontal' | 'vertical'
  sizes: number[]
  onResize: (sizes: number[]) => void
  children: React.ReactNode[]
  minSize?: number
}

// Resizable component for split panes
function Resizable({ 
  direction, 
  sizes, 
  onResize, 
  children, 
  minSize = 20 
}: ResizableProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dragIndex, setDragIndex] = useState(-1)
  const [startPos, setStartPos] = useState(0)
  const [startSizes, setStartSizes] = useState<number[]>([])

  const handleMouseDown = (index: number, e: React.MouseEvent) => {
    e.preventDefault()
    setIsDragging(true)
    setDragIndex(index)
    setStartPos(direction === 'horizontal' ? e.clientX : e.clientY)
    setStartSizes([...sizes])
  }

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging || dragIndex === -1 || !containerRef.current) return

    const container = containerRef.current
    const containerRect = container.getBoundingClientRect()
    const containerSize = direction === 'horizontal' ? containerRect.width : containerRect.height
    const currentPos = direction === 'horizontal' ? e.clientX : e.clientY
    const startContainerPos = direction === 'horizontal' ? containerRect.left : containerRect.top
    
    const delta = currentPos - startPos
    const deltaPercent = (delta / containerSize) * 100

    const newSizes = [...startSizes]
    const leftSize = startSizes[dragIndex] + deltaPercent
    const rightSize = startSizes[dragIndex + 1] - deltaPercent

    // Enforce minimum sizes
    if (leftSize >= minSize && rightSize >= minSize) {
      newSizes[dragIndex] = leftSize
      newSizes[dragIndex + 1] = rightSize
      onResize(newSizes)
    }
  }, [isDragging, dragIndex, startPos, startSizes, direction, minSize, onResize])

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
    setDragIndex(-1)
  }, [])

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
      return () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
      }
    }
  }, [isDragging, handleMouseMove, handleMouseUp])

  return (
    <div 
      ref={containerRef}
      className={cn(
        'flex h-full',
        direction === 'vertical' && 'flex-col'
      )}
    >
      {children.map((child, index) => (
        <div key={index}>
          <div
            style={{
              [direction === 'horizontal' ? 'width' : 'height']: `${sizes[index]}%`
            }}
            className="h-full overflow-hidden"
          >
            {child}
          </div>
          {index < children.length - 1 && (
            <div
              className={cn(
                'group relative',
                direction === 'horizontal' 
                  ? 'w-1 h-full cursor-col-resize hover:bg-border' 
                  : 'h-1 w-full cursor-row-resize hover:bg-border'
              )}
              onMouseDown={(e) => handleMouseDown(index, e)}
            >
              <Separator 
                orientation={direction === 'horizontal' ? 'vertical' : 'horizontal'}
                className="absolute inset-0"
              />
              <div className={cn(
                'absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity bg-primary',
                isDragging && dragIndex === index && 'opacity-100'
              )} />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// Individual editor pane component
function EditorPane({ paneId, className }: { paneId: string; className?: string }) {
  const { 
    files, 
    splitLayout, 
    setActiveFile, 
    updateFileContent, 
    closeFile,
    splitPane,
    unsplitPane,
    getActiveFile
  } = useFileStore()
  
  const { 
    undo, 
    redo, 
    canUndo, 
    canRedo, 
    initializeFileHistory 
  } = useHistoryStore()
  
  const debouncedAddHistory = useDebouncedHistory()
  const { monacoOptions } = useComputedSettings()
  
  const pane = splitLayout.panes.find(p => p.id === paneId)
  const file = pane?.fileId ? files[pane.fileId] : null
  const isActive = splitLayout.activePaneId === paneId
  
  const handleContentChange = useCallback((content: string) => {
    if (!file) return
    
    updateFileContent(file.id, content)
    debouncedAddHistory(file.id, content)
  }, [file, updateFileContent, debouncedAddHistory])
  
  const handleUndo = useCallback(() => {
    if (!file) return
    
    const previousContent = undo(file.id)
    if (previousContent !== null) {
      updateFileContent(file.id, previousContent)
    }
  }, [file, undo, updateFileContent])
  
  const handleRedo = useCallback(() => {
    if (!file) return
    
    const nextContent = redo(file.id)
    if (nextContent !== null) {
      updateFileContent(file.id, nextContent)
    }
  }, [file, redo, updateFileContent])

  // Initialize history when file is loaded
  useEffect(() => {
    if (file && file.content !== undefined) {
      initializeFileHistory(file.id, file.content)
    }
  }, [file?.id, file?.content, initializeFileHistory])

  const handleSplitHorizontal = () => {
    splitPane(paneId, 'horizontal')
  }

  const handleSplitVertical = () => {
    splitPane(paneId, 'vertical')
  }

  const handleUnsplit = () => {
    unsplitPane(paneId)
  }

  const handleCloseFile = () => {
    if (file) {
      closeFile(file.id)
    }
  }

  const canUndoFile = file ? canUndo(file.id) : false
  const canRedoFile = file ? canRedo(file.id) : false

  return (
    <div 
      className={cn(
        'h-full flex flex-col border border-border',
        isActive && 'border-primary',
        className
      )}
      onClick={() => pane && setActiveFile(pane.fileId || '', paneId)}
    >
      {/* Pane header */}
      <div className="h-10 bg-muted/30 border-b border-border flex items-center justify-between px-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {file ? (
            <>
              <span className="text-sm font-medium truncate">{file.name}</span>
              {file.isUnsaved && (
                <div className="w-2 h-2 rounded-full bg-orange-500" title="Unsaved changes" />
              )}
            </>
          ) : (
            <span className="text-sm text-muted-foreground">Welcome</span>
          )}
        </div>
        
        <div className="flex items-center gap-1">
          {/* Undo/Redo buttons */}
          {file && (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={handleUndo}
                disabled={!canUndoFile}
                title="Undo (Ctrl+Z)"
              >
                <RotateCcw className="h-3 w-3" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={handleRedo}
                disabled={!canRedoFile}
                title="Redo (Ctrl+Y)"
              >
                <RotateCw className="h-3 w-3" />
              </Button>
            </>
          )}
          
          {/* Split buttons */}
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={handleSplitHorizontal}
            title="Split Right"
          >
            <SplitSquareVertical className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={handleSplitVertical}
            title="Split Down"
          >
            <SplitSquareHorizontal className="h-3 w-3" />
          </Button>
          
          {/* Unsplit button (only show if more than one pane) */}
          {splitLayout.panes.length > 1 && (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={handleUnsplit}
              title="Close Pane"
            >
              <X className="h-3 w-3" />
            </Button>
          )}
          
          {/* Close file button */}
          {file && (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={handleCloseFile}
              title="Close File"
            >
              <X className="h-3 w-3" />
            </Button>
          )}
        </div>
      </div>

      {/* Editor content */}
      <div className="flex-1 overflow-hidden">
        {file ? (
          <AIEnhancedMonaco
            value={file.content}
            onChange={handleContentChange}
            language={file.language}
            path={file.path}
            fontSize={monacoOptions.fontSize}
            wordWrap={monacoOptions.wordWrap === 'on'}
            className="h-full"
          />
        ) : (
          <div className="h-full flex items-center justify-center text-muted-foreground">
            <div className="text-center">
              <Plus className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-medium mb-2">Welcome</h3>
              <p className="text-sm mb-4">Open a file to get started</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export function SplitPaneEditor({ className }: SplitPaneEditorProps) {
  const { splitLayout, resizePanes, setActivePaneId } = useFileStore()
  
  const handleResize = useCallback((sizes: number[]) => {
    resizePanes(sizes)
  }, [resizePanes])

  if (splitLayout.panes.length === 0) {
    return (
      <div className={cn("h-full flex items-center justify-center text-muted-foreground", className)}>
        <p>No editor panes available</p>
      </div>
    )
  }

  if (splitLayout.panes.length === 1) {
    return (
      <div className={cn("h-full", className)}>
        <EditorPane paneId={splitLayout.panes[0].id} />
      </div>
    )
  }

  return (
    <div className={cn("h-full", className)}>
      <Resizable
        direction={splitLayout.direction}
        sizes={splitLayout.sizes}
        onResize={handleResize}
      >
        {splitLayout.panes.map((pane) => (
          <EditorPane 
            key={pane.id}
            paneId={pane.id}
          />
        ))}
      </Resizable>
    </div>
  )
}