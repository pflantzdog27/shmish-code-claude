import {
  FileSystemNode,
  FileOperationResult,
  CreateFileOptions,
  CreateDirectoryOptions,
  RenameOptions,
  DeleteOptions,
  generateNodeId,
} from './file-system-types'

// File System Access API utilities

export class FileSystemUtils {
  // Open a directory picker and return the directory handle
  static async openDirectory(): Promise<FileSystemDirectoryHandle | null> {
    try {
      const dirHandle = await window.showDirectoryPicker({
        mode: 'readwrite',
      })
      return dirHandle
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        console.error('Error opening directory:', error)
      }
      return null
    }
  }

  // Open a file picker and return file handles
  static async openFiles(options?: {
    multiple?: boolean
    types?: Array<{
      description: string
      accept: Record<string, string[]>
    }>
  }): Promise<FileSystemFileHandle[]> {
    try {
      const fileHandles = await window.showOpenFilePicker({
        multiple: options?.multiple || false,
        types: options?.types,
      })
      return fileHandles
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        console.error('Error opening files:', error)
      }
      return []
    }
  }

  // Recursively read directory structure
  static async readDirectory(
    dirHandle: FileSystemDirectoryHandle,
    parentPath = '',
    parentId?: string
  ): Promise<FileSystemNode[]> {
    const nodes: FileSystemNode[] = []
    const currentPath = parentPath ? `${parentPath}/${dirHandle.name}` : dirHandle.name

    try {
      for await (const [name, handle] of dirHandle.entries()) {
        const fullPath = `${currentPath}/${name}`
        const nodeId = generateNodeId(fullPath)

        if (handle.kind === 'directory') {
          const dirNode: FileSystemNode = {
            id: nodeId,
            name,
            type: 'directory',
            path: fullPath,
            handle: handle as FileSystemDirectoryHandle,
            parentId,
            children: [],
            isExpanded: false,
          }
          nodes.push(dirNode)
        } else {
          try {
            const fileHandle = handle as FileSystemFileHandle
            const file = await fileHandle.getFile()
            const fileNode: FileSystemNode = {
              id: nodeId,
              name,
              type: 'file',
              path: fullPath,
              handle: fileHandle,
              parentId,
              size: file.size,
              lastModified: new Date(file.lastModified),
            }
            nodes.push(fileNode)
          } catch (error) {
            console.warn(`Could not read file ${name}:`, error)
          }
        }
      }
    } catch (error) {
      console.error('Error reading directory:', error)
    }

    return nodes.sort((a, b) => {
      // Directories first, then files
      if (a.type === 'directory' && b.type === 'file') return -1
      if (a.type === 'file' && b.type === 'directory') return 1
      return a.name.localeCompare(b.name)
    })
  }

  // Read file content
  static async readFileContent(fileHandle: FileSystemFileHandle): Promise<string> {
    try {
      const file = await fileHandle.getFile()
      return await file.text()
    } catch (error) {
      console.error('Error reading file content:', error)
      throw error
    }
  }

  // Write file content
  static async writeFileContent(
    fileHandle: FileSystemFileHandle,
    content: string
  ): Promise<FileOperationResult> {
    try {
      const writable = await fileHandle.createWritable()
      await writable.write(content)
      await writable.close()
      return { success: true }
    } catch (error) {
      const errorMessage = (error as Error).message
      console.error('Error writing file:', error)
      return { success: false, error: errorMessage }
    }
  }

  // Create a new file
  static async createFile(options: CreateFileOptions): Promise<FileOperationResult> {
    try {
      const fileHandle = await options.parentHandle.getFileHandle(options.name, {
        create: true,
      })

      if (options.content) {
        const result = await this.writeFileContent(fileHandle, options.content)
        if (!result.success) {
          return result
        }
      }

      return { success: true, data: fileHandle }
    } catch (error) {
      const errorMessage = (error as Error).message
      console.error('Error creating file:', error)
      return { success: false, error: errorMessage }
    }
  }

  // Create a new directory
  static async createDirectory(options: CreateDirectoryOptions): Promise<FileOperationResult> {
    try {
      const dirHandle = await options.parentHandle.getDirectoryHandle(options.name, {
        create: true,
      })
      return { success: true, data: dirHandle }
    } catch (error) {
      const errorMessage = (error as Error).message
      console.error('Error creating directory:', error)
      return { success: false, error: errorMessage }
    }
  }

  // Rename a file or directory
  static async rename(options: RenameOptions): Promise<FileOperationResult> {
    try {
      // For File System Access API, we need to create a new file/directory and copy content
      if (options.handle.kind === 'file') {
        const fileHandle = options.handle as FileSystemFileHandle
        const content = await this.readFileContent(fileHandle)
        
        // Create new file with new name
        const newFileHandle = await options.parentHandle.getFileHandle(options.newName, {
          create: true,
        })
        
        await this.writeFileContent(newFileHandle, content)
        
        // Delete old file
        await options.parentHandle.removeEntry(fileHandle.name)
        
        return { success: true, data: newFileHandle }
      } else {
        // Directory renaming is more complex and may not be fully supported
        return { success: false, error: 'Directory renaming is not fully supported yet' }
      }
    } catch (error) {
      const errorMessage = (error as Error).message
      console.error('Error renaming:', error)
      return { success: false, error: errorMessage }
    }
  }

  // Delete a file or directory
  static async delete(options: DeleteOptions): Promise<FileOperationResult> {
    try {
      await options.parentHandle.removeEntry(options.handle.name, {
        recursive: options.handle.kind === 'directory',
      })
      return { success: true }
    } catch (error) {
      const errorMessage = (error as Error).message
      console.error('Error deleting:', error)
      return { success: false, error: errorMessage }
    }
  }

  // Check if we have permission to write to a handle
  static async requestPermission(
    handle: FileSystemFileHandle | FileSystemDirectoryHandle
  ): Promise<boolean> {
    try {
      // Type assertion since requestPermission might not be in all types
      const permission = await (handle as any).requestPermission?.({ mode: 'readwrite' })
      return permission === 'granted'
    } catch (error) {
      console.error('Error requesting permission:', error)
      return false
    }
  }

  // Get file/directory metadata
  static async getMetadata(handle: FileSystemFileHandle | FileSystemDirectoryHandle) {
    try {
      if (handle.kind === 'file') {
        const file = await (handle as FileSystemFileHandle).getFile()
        return {
          size: file.size,
          lastModified: new Date(file.lastModified),
          type: file.type,
        }
      }
      return null
    } catch (error) {
      console.error('Error getting metadata:', error)
      return null
    }
  }
}