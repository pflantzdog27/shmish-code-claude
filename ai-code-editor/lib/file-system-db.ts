import Dexie, { Table } from 'dexie'
import { RecentItem } from './file-system-types'

// IndexedDB storage for File System Access API handles and metadata

interface StoredFileHandle {
  id: string
  name: string
  path: string
  type: 'file' | 'directory'
  handle: FileSystemFileHandle | FileSystemDirectoryHandle
  parentId?: string
  lastAccessed: Date
  metadata?: {
    size?: number
    lastModified?: Date
    contentType?: string
  }
}

interface ProjectWorkspace {
  id: string
  name: string
  path: string
  rootHandle: FileSystemDirectoryHandle
  lastOpened: Date
  settings?: {
    expandedFolders: string[]
    openTabs: string[]
    activeTab?: string
  }
}

class FileSystemDatabase extends Dexie {
  fileHandles!: Table<StoredFileHandle>
  recentItems!: Table<RecentItem>
  workspaces!: Table<ProjectWorkspace>

  constructor() {
    super('FileSystemDatabase')
    
    this.version(1).stores({
      fileHandles: 'id, name, path, type, parentId, lastAccessed',
      recentItems: 'id, name, path, type, lastAccessed',
      workspaces: 'id, name, path, lastOpened',
    })
  }

  // Store a file handle
  async storeFileHandle(
    handle: FileSystemFileHandle | FileSystemDirectoryHandle,
    path: string,
    parentId?: string
  ): Promise<void> {
    const id = this.generateId(path)
    const storedHandle: StoredFileHandle = {
      id,
      name: handle.name,
      path,
      type: handle.kind === 'file' ? 'file' : 'directory',
      handle,
      parentId,
      lastAccessed: new Date(),
    }

    // Add metadata for files
    if (handle.kind === 'file') {
      try {
        const file = await (handle as FileSystemFileHandle).getFile()
        storedHandle.metadata = {
          size: file.size,
          lastModified: new Date(file.lastModified),
          contentType: file.type,
        }
      } catch (error) {
        console.warn('Could not read file metadata:', error)
      }
    }

    await this.fileHandles.put(storedHandle)
  }

  // Get a file handle by ID
  async getFileHandle(id: string): Promise<StoredFileHandle | undefined> {
    return await this.fileHandles.get(id)
  }

  // Get all file handles for a parent directory
  async getFileHandlesByParent(parentId: string): Promise<StoredFileHandle[]> {
    return await this.fileHandles.where('parentId').equals(parentId).toArray()
  }

  // Remove a file handle
  async removeFileHandle(id: string): Promise<void> {
    await this.fileHandles.delete(id)
    
    // Also remove any child handles
    const children = await this.fileHandles.where('parentId').equals(id).toArray()
    for (const child of children) {
      await this.removeFileHandle(child.id)
    }
  }

  // Update last accessed time
  async updateLastAccessed(id: string): Promise<void> {
    await this.fileHandles.update(id, { lastAccessed: new Date() })
  }

  // Recent items management
  async addRecentItem(
    handle: FileSystemFileHandle | FileSystemDirectoryHandle,
    path: string
  ): Promise<void> {
    const id = this.generateId(path)
    const recentItem: RecentItem = {
      id,
      name: handle.name,
      path,
      type: handle.kind === 'file' ? 'file' : 'directory',
      handle,
      lastAccessed: new Date(),
    }

    await this.recentItems.put(recentItem)

    // Keep only the 20 most recent items
    const allRecent = await this.recentItems.orderBy('lastAccessed').reverse().toArray()
    if (allRecent.length > 20) {
      const toDelete = allRecent.slice(20)
      await this.recentItems.bulkDelete(toDelete.map(item => item.id))
    }
  }

  // Get recent items
  async getRecentItems(limit = 10): Promise<RecentItem[]> {
    return await this.recentItems
      .orderBy('lastAccessed')
      .reverse()
      .limit(limit)
      .toArray()
  }

  // Clear recent items
  async clearRecentItems(): Promise<void> {
    await this.recentItems.clear()
  }

  // Workspace management
  async storeWorkspace(
    rootHandle: FileSystemDirectoryHandle,
    path: string,
    settings?: ProjectWorkspace['settings']
  ): Promise<void> {
    const id = this.generateId(path)
    const workspace: ProjectWorkspace = {
      id,
      name: rootHandle.name,
      path,
      rootHandle,
      lastOpened: new Date(),
      settings,
    }

    await this.workspaces.put(workspace)
    
    // Keep only the 10 most recent workspaces
    const allWorkspaces = await this.workspaces.orderBy('lastOpened').reverse().toArray()
    if (allWorkspaces.length > 10) {
      const toDelete = allWorkspaces.slice(10)
      await this.workspaces.bulkDelete(toDelete.map(ws => ws.id))
    }
  }

  // Get recent workspaces
  async getRecentWorkspaces(limit = 5): Promise<ProjectWorkspace[]> {
    return await this.workspaces
      .orderBy('lastOpened')
      .reverse()
      .limit(limit)
      .toArray()
  }

  // Update workspace settings
  async updateWorkspaceSettings(
    workspaceId: string,
    settings: ProjectWorkspace['settings']
  ): Promise<void> {
    await this.workspaces.update(workspaceId, { settings, lastOpened: new Date() })
  }

  // Get workspace
  async getWorkspace(id: string): Promise<ProjectWorkspace | undefined> {
    return await this.workspaces.get(id)
  }

  // Remove workspace
  async removeWorkspace(id: string): Promise<void> {
    await this.workspaces.delete(id)
  }

  // Verify handle permissions (handles may become invalid over time)
  async verifyHandlePermission(
    handle: FileSystemFileHandle | FileSystemDirectoryHandle
  ): Promise<boolean> {
    try {
      // Type assertion since queryPermission might not be in all types
      const permission = await (handle as any).queryPermission?.({ mode: 'readwrite' })
      return permission === 'granted'
    } catch (error) {
      return false
    }
  }

  // Clean up invalid handles
  async cleanupInvalidHandles(): Promise<void> {
    const allHandles = await this.fileHandles.toArray()
    const invalidIds: string[] = []

    for (const storedHandle of allHandles) {
      const isValid = await this.verifyHandlePermission(storedHandle.handle)
      if (!isValid) {
        invalidIds.push(storedHandle.id)
      }
    }

    if (invalidIds.length > 0) {
      await this.fileHandles.bulkDelete(invalidIds)
      console.log(`Cleaned up ${invalidIds.length} invalid file handles`)
    }
  }

  // Generate consistent ID from path
  private generateId(path: string): string {
    return btoa(path).replace(/[^a-zA-Z0-9]/g, '')
  }

  // Clear all data
  async clearAll(): Promise<void> {
    await this.fileHandles.clear()
    await this.recentItems.clear()
    await this.workspaces.clear()
  }
}

// Export singleton instance
export const fileSystemDB = new FileSystemDatabase()