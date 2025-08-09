// File System Access API types and utilities

export interface FileSystemNode {
  id: string
  name: string
  type: 'file' | 'directory'
  path: string
  handle: FileSystemFileHandle | FileSystemDirectoryHandle
  parentId?: string
  children?: FileSystemNode[]
  isExpanded?: boolean
  content?: string
  size?: number
  lastModified?: Date
}

export interface RecentItem {
  id: string
  name: string
  path: string
  type: 'file' | 'directory'
  handle: FileSystemFileHandle | FileSystemDirectoryHandle
  lastAccessed: Date
}

export interface FileOperationResult {
  success: boolean
  error?: string
  data?: any
}

export interface CreateFileOptions {
  name: string
  parentHandle: FileSystemDirectoryHandle
  content?: string
}

export interface CreateDirectoryOptions {
  name: string
  parentHandle: FileSystemDirectoryHandle
}

export interface RenameOptions {
  handle: FileSystemFileHandle | FileSystemDirectoryHandle
  newName: string
  parentHandle: FileSystemDirectoryHandle
}

export interface DeleteOptions {
  handle: FileSystemFileHandle | FileSystemDirectoryHandle
  parentHandle: FileSystemDirectoryHandle
}

// Check if File System Access API is supported
export const isFileSystemAccessSupported = (): boolean => {
  return typeof window !== 'undefined' && 'showOpenFilePicker' in window
}

// Get file extension from filename
export const getFileExtension = (filename: string): string => {
  const lastDot = filename.lastIndexOf('.')
  return lastDot > 0 ? filename.slice(lastDot + 1).toLowerCase() : ''
}

// Get file type category from extension
export const getFileTypeCategory = (filename: string): string => {
  const ext = getFileExtension(filename)
  
  const categories: Record<string, string> = {
    // Web
    'html': 'web',
    'htm': 'web',
    'css': 'web',
    'scss': 'web',
    'sass': 'web',
    'less': 'web',
    
    // JavaScript/TypeScript
    'js': 'javascript',
    'jsx': 'javascript',
    'ts': 'typescript',
    'tsx': 'typescript',
    'mjs': 'javascript',
    'cjs': 'javascript',
    
    // Python
    'py': 'python',
    'pyx': 'python',
    'pyw': 'python',
    'pyi': 'python',
    
    // Data
    'json': 'data',
    'xml': 'data',
    'yml': 'data',
    'yaml': 'data',
    'toml': 'data',
    'ini': 'data',
    'csv': 'data',
    
    // Documentation
    'md': 'markdown',
    'markdown': 'markdown',
    'txt': 'text',
    'rst': 'text',
    'rtf': 'text',
    
    // Images
    'png': 'image',
    'jpg': 'image',
    'jpeg': 'image',
    'gif': 'image',
    'svg': 'image',
    'webp': 'image',
    'ico': 'image',
    
    // Other languages
    'java': 'java',
    'c': 'c',
    'cpp': 'cpp',
    'cc': 'cpp',
    'cxx': 'cpp',
    'h': 'header',
    'hpp': 'header',
    'cs': 'csharp',
    'php': 'php',
    'rb': 'ruby',
    'go': 'go',
    'rs': 'rust',
    'swift': 'swift',
    'kt': 'kotlin',
    'sh': 'shell',
    'bash': 'shell',
    'zsh': 'shell',
    'fish': 'shell',
    'ps1': 'powershell',
    'sql': 'database',
    
    // Config
    'gitignore': 'config',
    'dockerignore': 'config',
    'dockerfile': 'config',
    'makefile': 'config',
    'lock': 'config',
  }
  
  return categories[ext] || 'file'
}

// Generate unique ID for file system nodes
export const generateNodeId = (path: string): string => {
  return btoa(path).replace(/[^a-zA-Z0-9]/g, '')
}