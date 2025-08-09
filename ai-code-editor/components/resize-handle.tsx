"use client"

import { useCallback, useEffect, useRef, useState } from 'react'
import { GripVertical } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ResizeHandleProps {
  direction: 'horizontal' | 'vertical'
  onResize: (size: number) => void
  minSize?: number
  maxSize?: number
  initialSize?: number
  className?: string
  disabled?: boolean
}

export function ResizeHandle({
  direction,
  onResize,
  minSize = 200,
  maxSize = 800,
  initialSize,
  className,
  disabled = false
}: ResizeHandleProps) {
  const [isResizing, setIsResizing] = useState(false)
  const [startPos, setStartPos] = useState(0)
  const [startSize, setStartSize] = useState(0)
  const handleRef = useRef<HTMLDivElement>(null)

  const isHorizontal = direction === 'horizontal'

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (disabled) return

    e.preventDefault()
    setIsResizing(true)
    
    const rect = e.currentTarget.getBoundingClientRect()
    const parent = e.currentTarget.parentElement
    
    if (parent) {
      const parentRect = parent.getBoundingClientRect()
      setStartPos(isHorizontal ? e.clientX : e.clientY)
      setStartSize(isHorizontal ? parentRect.width : parentRect.height)
    }
  }, [disabled, isHorizontal])

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isResizing) return

    const currentPos = isHorizontal ? e.clientX : e.clientY
    const diff = currentPos - startPos
    let newSize = startSize + (isHorizontal ? diff : -diff)

    // Apply size constraints
    newSize = Math.max(minSize, Math.min(maxSize, newSize))
    
    onResize(newSize)
  }, [isResizing, startPos, startSize, minSize, maxSize, onResize, isHorizontal])

  const handleMouseUp = useCallback(() => {
    setIsResizing(false)
  }, [])

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
      document.body.style.cursor = isHorizontal ? 'col-resize' : 'row-resize'
      document.body.style.userSelect = 'none'

      return () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
        document.body.style.cursor = ''
        document.body.style.userSelect = ''
      }
    }
  }, [isResizing, handleMouseMove, handleMouseUp, isHorizontal])

  // Handle touch events for mobile
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (disabled) return

    e.preventDefault()
    setIsResizing(true)
    
    const touch = e.touches[0]
    const rect = e.currentTarget.getBoundingClientRect()
    const parent = e.currentTarget.parentElement
    
    if (parent) {
      const parentRect = parent.getBoundingClientRect()
      setStartPos(isHorizontal ? touch.clientX : touch.clientY)
      setStartSize(isHorizontal ? parentRect.width : parentRect.height)
    }
  }, [disabled, isHorizontal])

  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (!isResizing) return

    e.preventDefault()
    const touch = e.touches[0]
    const currentPos = isHorizontal ? touch.clientX : touch.clientY
    const diff = currentPos - startPos
    let newSize = startSize + (isHorizontal ? diff : -diff)

    // Apply size constraints
    newSize = Math.max(minSize, Math.min(maxSize, newSize))
    
    onResize(newSize)
  }, [isResizing, startPos, startSize, minSize, maxSize, onResize, isHorizontal])

  const handleTouchEnd = useCallback(() => {
    setIsResizing(false)
  }, [])

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('touchmove', handleTouchMove, { passive: false })
      document.addEventListener('touchend', handleTouchEnd)

      return () => {
        document.removeEventListener('touchmove', handleTouchMove)
        document.removeEventListener('touchend', handleTouchEnd)
      }
    }
  }, [isResizing, handleTouchMove, handleTouchEnd])

  return (
    <div
      ref={handleRef}
      className={cn(
        "flex items-center justify-center bg-border hover:bg-border/80 transition-colors group",
        {
          "w-1 h-full cursor-col-resize": isHorizontal,
          "h-1 w-full cursor-row-resize": !isHorizontal,
          "bg-primary/50": isResizing,
          "opacity-50 cursor-not-allowed": disabled,
        },
        className
      )}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      role="separator"
      aria-orientation={isHorizontal ? 'vertical' : 'horizontal'}
      aria-label={`Resize ${direction}`}
    >
      <div
        className={cn(
          "opacity-0 group-hover:opacity-100 transition-opacity bg-muted-foreground/50 rounded-sm flex items-center justify-center",
          {
            "w-3 h-8": isHorizontal,
            "w-8 h-3": !isHorizontal,
            "opacity-100": isResizing,
          }
        )}
      >
        <GripVertical
          className={cn("text-background", {
            "w-2 h-4": isHorizontal,
            "w-4 h-2 rotate-90": !isHorizontal,
          })}
        />
      </div>
    </div>
  )
}

interface PanelWithResizeProps {
  children: React.ReactNode
  direction: 'horizontal' | 'vertical'
  initialSize?: number
  minSize?: number
  maxSize?: number
  onResize?: (size: number) => void
  className?: string
  resizeHandleClassName?: string
  disabled?: boolean
}

export function PanelWithResize({
  children,
  direction,
  initialSize = 300,
  minSize = 200,
  maxSize = 800,
  onResize,
  className,
  resizeHandleClassName,
  disabled = false
}: PanelWithResizeProps) {
  const [size, setSize] = useState(initialSize)

  const handleResize = useCallback((newSize: number) => {
    setSize(newSize)
    onResize?.(newSize)
  }, [onResize])

  const isHorizontal = direction === 'horizontal'

  return (
    <div className={cn("flex", className)}>
      <div
        className="flex-shrink-0 relative"
        style={{
          [isHorizontal ? 'width' : 'height']: `${size}px`
        }}
      >
        {children}
      </div>
      <ResizeHandle
        direction={direction}
        onResize={handleResize}
        minSize={minSize}
        maxSize={maxSize}
        className={resizeHandleClassName}
        disabled={disabled}
      />
    </div>
  )
}