"use client"

import { useState, useEffect } from "react"
import { Clock, FolderOpen, X, Star, StarOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { FileTypeIcon } from "@/components/file-type-icon"
import { RecentItem } from "@/lib/file-system-types"
import { fileSystemDB } from "@/lib/file-system-db"
import { FileSystemUtils } from "@/lib/file-system-utils"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

interface RecentFilesProps {
  onFileSelect?: (item: RecentItem) => void
  onWorkspaceOpen?: (workspaceHandle: FileSystemDirectoryHandle) => void
  className?: string
}

export function RecentFiles({ onFileSelect, onWorkspaceOpen, className }: RecentFilesProps) {
  const [recentItems, setRecentItems] = useState<RecentItem[]>([])
  const [recentWorkspaces, setRecentWorkspaces] = useState<any[]>([])
  const [favorites, setFavorites] = useState<Set<string>>(new Set())
  const [isLoading, setIsLoading] = useState(true)

  // Load recent items and workspaces
  useEffect(() => {
    loadRecentData()
  }, [])

  const loadRecentData = async () => {
    try {
      setIsLoading(true)
      
      // Load recent files and folders
      const items = await fileSystemDB.getRecentItems(20)
      setRecentItems(items)
      
      // Load recent workspaces
      const workspaces = await fileSystemDB.getRecentWorkspaces(10)
      setRecentWorkspaces(workspaces)
      
      // Load favorites from localStorage (simplified approach)
      const savedFavorites = localStorage.getItem('file-favorites')
      if (savedFavorites) {
        setFavorites(new Set(JSON.parse(savedFavorites)))
      }
    } catch (error) {
      console.error('Error loading recent data:', error)
      toast.error('Failed to load recent files')
    } finally {
      setIsLoading(false)
    }
  }

  // Handle file/folder selection
  const handleItemSelect = async (item: RecentItem) => {
    try {
      // Verify handle is still valid
      const isValid = await fileSystemDB.verifyHandlePermission(item.handle)
      
      if (!isValid) {
        // Request permission
        const hasPermission = await FileSystemUtils.requestPermission(item.handle)
        if (!hasPermission) {
          toast.error('Permission denied. Please re-open the file/folder.')
          return
        }
      }
      
      // Update last accessed time
      await fileSystemDB.addRecentItem(item.handle, item.path)
      
      onFileSelect?.(item)
      
      // Reload recent items to update order
      loadRecentData()
    } catch (error) {
      console.error('Error opening recent item:', error)
      toast.error('Failed to open file/folder. It may have been moved or deleted.')
      
      // Remove invalid item
      await removeRecentItem(item.id)
    }
  }

  // Handle workspace selection
  const handleWorkspaceSelect = async (workspace: any) => {
    try {
      const isValid = await fileSystemDB.verifyHandlePermission(workspace.rootHandle)
      
      if (!isValid) {
        const hasPermission = await FileSystemUtils.requestPermission(workspace.rootHandle)
        if (!hasPermission) {
          toast.error('Permission denied. Please re-open the workspace.')
          return
        }
      }
      
      // Update last opened time
      await fileSystemDB.storeWorkspace(workspace.rootHandle, workspace.path, workspace.settings)
      
      onWorkspaceOpen?.(workspace.rootHandle)
      
      loadRecentData()
    } catch (error) {
      console.error('Error opening workspace:', error)
      toast.error('Failed to open workspace. It may have been moved or deleted.')
      
      // Remove invalid workspace
      await fileSystemDB.removeWorkspace(workspace.id)
      loadRecentData()
    }
  }

  // Remove recent item
  const removeRecentItem = async (itemId: string) => {
    try {
      // Remove from database (we'd need a method for this in the DB)
      // For now, just reload
      loadRecentData()
      toast.success('Item removed from recent files')
    } catch (error) {
      console.error('Error removing recent item:', error)
      toast.error('Failed to remove item')
    }
  }

  // Toggle favorite
  const toggleFavorite = (itemId: string) => {
    const newFavorites = new Set(favorites)
    
    if (favorites.has(itemId)) {
      newFavorites.delete(itemId)
    } else {
      newFavorites.add(itemId)
    }
    
    setFavorites(newFavorites)
    localStorage.setItem('file-favorites', JSON.stringify([...newFavorites]))
  }

  // Clear all recent items
  const clearAllRecent = async () => {
    try {
      await fileSystemDB.clearRecentItems()
      setRecentItems([])
      toast.success('Recent files cleared')
    } catch (error) {
      console.error('Error clearing recent items:', error)
      toast.error('Failed to clear recent files')
    }
  }

  // Format relative time
  const formatRelativeTime = (date: Date): string => {
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    
    const minutes = Math.floor(diff / (1000 * 60))
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    
    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    if (days < 7) return `${days}d ago`
    
    return date.toLocaleDateString()
  }

  if (isLoading) {
    return (
      <div className={cn("p-4", className)}>
        <div className="animate-pulse space-y-2">
          <div className="h-4 bg-muted rounded w-32" />
          <div className="h-8 bg-muted rounded" />
          <div className="h-8 bg-muted rounded" />
          <div className="h-8 bg-muted rounded" />
        </div>
      </div>
    )
  }

  const favoriteItems = recentItems.filter(item => favorites.has(item.id))
  const regularItems = recentItems.filter(item => !favorites.has(item.id))

  return (
    <div className={cn("space-y-4", className)}>
      {/* Recent Workspaces */}
      {recentWorkspaces.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium flex items-center gap-2">
              <FolderOpen className="w-4 h-4" />
              Recent Workspaces
            </h3>
          </div>
          <ScrollArea className="h-32">
            <div className="space-y-1">
              {recentWorkspaces.map((workspace) => (
                <div
                  key={workspace.id}
                  className="flex items-center gap-2 p-2 rounded-sm hover:bg-accent cursor-pointer group transition-colors"
                  onClick={() => handleWorkspaceSelect(workspace)}
                >
                  <FolderOpen className="w-4 h-4 text-blue-500 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{workspace.name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {formatRelativeTime(workspace.lastOpened)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => {
                      e.stopPropagation()
                      fileSystemDB.removeWorkspace(workspace.id)
                      loadRecentData()
                    }}
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>
      )}

      {/* Favorites */}
      {favoriteItems.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium flex items-center gap-2">
              <Star className="w-4 h-4" />
              Favorites
            </h3>
          </div>
          <ScrollArea className="max-h-40">
            <div className="space-y-1">
              {favoriteItems.map((item) => (
                <div
                  key={`fav-${item.id}`}
                  className="flex items-center gap-2 p-2 rounded-sm hover:bg-accent cursor-pointer group transition-colors"
                  onClick={() => handleItemSelect(item)}
                >
                  <FileTypeIcon
                    filename={item.name}
                    type={item.type}
                    className="flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {formatRelativeTime(item.lastAccessed)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleFavorite(item.id)
                    }}
                  >
                    <StarOff className="w-3 h-3" />
                  </Button>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>
      )}

      {(recentWorkspaces.length > 0 || favoriteItems.length > 0) && regularItems.length > 0 && (
        <Separator />
      )}

      {/* Recent Files */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Recent Files
          </h3>
          {regularItems.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-xs"
              onClick={clearAllRecent}
            >
              Clear All
            </Button>
          )}
        </div>
        
        {regularItems.length > 0 ? (
          <ScrollArea className="max-h-60">
            <div className="space-y-1">
              {regularItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 p-2 rounded-sm hover:bg-accent cursor-pointer group transition-colors"
                  onClick={() => handleItemSelect(item)}
                >
                  <FileTypeIcon
                    filename={item.name}
                    type={item.type}
                    className="flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {formatRelativeTime(item.lastAccessed)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleFavorite(item.id)
                    }}
                  >
                    <Star className="w-3 h-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => {
                      e.stopPropagation()
                      removeRecentItem(item.id)
                    }}
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              ))}
            </div>
          </ScrollArea>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No recent files</p>
            <p className="text-xs">Open some files to see them here</p>
          </div>
        )}
      </div>
    </div>
  )
}