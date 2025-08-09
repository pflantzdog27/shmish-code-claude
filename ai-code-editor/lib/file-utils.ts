// File utility functions

export function getFileExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.')
  return lastDot > 0 ? filename.slice(lastDot + 1).toLowerCase() : ''
}

export function getLanguageFromPath(path: string): string {
  const ext = getFileExtension(path)
  
  const languageMap: Record<string, string> = {
    'js': 'javascript',
    'jsx': 'javascript',
    'ts': 'typescript',
    'tsx': 'typescript',
    'py': 'python',
    'html': 'html',
    'css': 'css',
    'scss': 'scss',
    'sass': 'sass',
    'less': 'less',
    'json': 'json',
    'md': 'markdown',
    'yml': 'yaml',
    'yaml': 'yaml',
    'xml': 'xml',
    'svg': 'xml',
    'php': 'php',
    'rb': 'ruby',
    'go': 'go',
    'rs': 'rust',
    'java': 'java',
    'c': 'c',
    'cpp': 'cpp',
    'cs': 'csharp',
    'sh': 'shell',
    'bash': 'shell',
    'sql': 'sql',
  }
  
  return languageMap[ext] || 'plaintext'
}

export function getFileTypeFromExtension(ext: string): string {
  const typeMap: Record<string, string> = {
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
  }
  
  return typeMap[ext] || 'file'
}

export function formatFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB']
  let size = bytes
  let unitIndex = 0
  
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024
    unitIndex++
  }
  
  return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`
}

export function isTextFile(filename: string): boolean {
  const textExtensions = [
    'txt', 'md', 'js', 'ts', 'jsx', 'tsx', 'py', 'html', 'css', 'scss', 'sass',
    'less', 'json', 'xml', 'yml', 'yaml', 'toml', 'ini', 'php', 'rb', 'go',
    'rs', 'java', 'c', 'cpp', 'cs', 'sh', 'bash', 'sql', 'r', 'swift', 'kt'
  ]
  
  const ext = getFileExtension(filename)
  return textExtensions.includes(ext)
}

export function generateFileId(path: string): string {
  return btoa(path).replace(/[^a-zA-Z0-9]/g, '_')
}

export function sanitizeFilename(filename: string): string {
  return filename.replace(/[<>:"/\\|?*]/g, '_')
}