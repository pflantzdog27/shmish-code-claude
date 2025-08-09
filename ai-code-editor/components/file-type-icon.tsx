"use client"

import {
  FileText,
  Folder,
  FolderOpen,
  FileCode,
  FileImage,
  Database,
  Settings,
  FileJson,
  FileSpreadsheet,
  Globe,
  Palette,
  Terminal,
  Hash,
  Package,
  GitBranch,
  Lock,
  FileType,
  Cpu,
  Zap,
  Coffee,
  File,
} from "lucide-react"
import { getFileTypeCategory } from "@/lib/file-system-types"
import { cn } from "@/lib/utils"

interface FileTypeIconProps {
  filename: string
  type: 'file' | 'directory'
  isOpen?: boolean
  className?: string
  size?: number
}

export function FileTypeIcon({ 
  filename, 
  type, 
  isOpen = false, 
  className,
  size = 16 
}: FileTypeIconProps) {
  const iconSize = `h-${Math.ceil(size / 4)} w-${Math.ceil(size / 4)}`
  const baseClasses = cn(iconSize, className)

  // Directory icons
  if (type === 'directory') {
    return isOpen ? (
      <FolderOpen className={cn(baseClasses, "text-blue-500")} />
    ) : (
      <Folder className={cn(baseClasses, "text-blue-600")} />
    )
  }

  // File icons based on type category
  const category = getFileTypeCategory(filename)
  const extension = filename.split('.').pop()?.toLowerCase() || ''

  // Specific file handling
  if (filename.toLowerCase() === 'readme.md') {
    return <FileText className={cn(baseClasses, "text-blue-500")} />
  }
  
  if (filename.toLowerCase() === 'package.json') {
    return <Package className={cn(baseClasses, "text-red-500")} />
  }
  
  if (filename.toLowerCase() === '.gitignore' || filename.toLowerCase() === '.git') {
    return <GitBranch className={cn(baseClasses, "text-orange-500")} />
  }

  if (['dockerfile', '.dockerignore'].includes(filename.toLowerCase())) {
    return <Package className={cn(baseClasses, "text-blue-400")} />
  }

  // Category-based icons
  switch (category) {
    case 'javascript':
      return <FileCode className={cn(baseClasses, "text-yellow-500")} />
    
    case 'typescript':
      return <FileCode className={cn(baseClasses, "text-blue-500")} />
    
    case 'python':
      return <FileCode className={cn(baseClasses, "text-blue-400")} />
    
    case 'web':
      if (extension === 'html' || extension === 'htm') {
        return <Globe className={cn(baseClasses, "text-orange-500")} />
      }
      if (['css', 'scss', 'sass', 'less'].includes(extension)) {
        return <Palette className={cn(baseClasses, "text-blue-500")} />
      }
      return <FileCode className={cn(baseClasses, "text-green-500")} />
    
    case 'data':
      if (extension === 'json') {
        return <FileJson className={cn(baseClasses, "text-yellow-600")} />
      }
      if (extension === 'csv') {
        return <FileSpreadsheet className={cn(baseClasses, "text-green-600")} />
      }
      return <Database className={cn(baseClasses, "text-purple-500")} />
    
    case 'markdown':
      return <FileText className={cn(baseClasses, "text-blue-500")} />
    
    case 'text':
      return <FileText className={cn(baseClasses, "text-gray-500")} />
    
    case 'image':
      return <FileImage className={cn(baseClasses, "text-purple-500")} />
    
    case 'java':
      return <Coffee className={cn(baseClasses, "text-red-600")} />
    
    case 'c':
    case 'cpp':
      return <Cpu className={cn(baseClasses, "text-blue-600")} />
    
    case 'header':
      return <FileCode className={cn(baseClasses, "text-gray-600")} />
    
    case 'csharp':
      return <Hash className={cn(baseClasses, "text-purple-600")} />
    
    case 'php':
      return <FileCode className={cn(baseClasses, "text-purple-400")} />
    
    case 'ruby':
      return <FileCode className={cn(baseClasses, "text-red-500")} />
    
    case 'go':
      return <Zap className={cn(baseClasses, "text-cyan-500")} />
    
    case 'rust':
      return <FileCode className={cn(baseClasses, "text-orange-600")} />
    
    case 'swift':
      return <FileCode className={cn(baseClasses, "text-orange-500")} />
    
    case 'kotlin':
      return <FileCode className={cn(baseClasses, "text-purple-500")} />
    
    case 'shell':
      return <Terminal className={cn(baseClasses, "text-green-500")} />
    
    case 'powershell':
      return <Terminal className={cn(baseClasses, "text-blue-600")} />
    
    case 'database':
      return <Database className={cn(baseClasses, "text-blue-500")} />
    
    case 'config':
      if (filename.toLowerCase().includes('lock')) {
        return <Lock className={cn(baseClasses, "text-gray-500")} />
      }
      return <Settings className={cn(baseClasses, "text-gray-600")} />
    
    default:
      // Handle some specific extensions that don't fit categories
      switch (extension) {
        case 'env':
          return <Settings className={cn(baseClasses, "text-yellow-500")} />
        case 'log':
          return <FileText className={cn(baseClasses, "text-gray-400")} />
        case 'zip':
        case 'tar':
        case 'gz':
        case 'rar':
        case '7z':
          return <Package className={cn(baseClasses, "text-orange-500")} />
        case 'pdf':
          return <FileType className={cn(baseClasses, "text-red-500")} />
        case 'exe':
        case 'app':
        case 'dmg':
          return <Cpu className={cn(baseClasses, "text-gray-600")} />
        default:
          return <File className={cn(baseClasses, "text-gray-500")} />
      }
  }
}

// Utility component for getting icon color class
export function getFileIconColor(filename: string, type: 'file' | 'directory'): string {
  if (type === 'directory') {
    return 'text-blue-500'
  }

  const category = getFileTypeCategory(filename)
  const extension = filename.split('.').pop()?.toLowerCase() || ''

  // Color mapping
  const colorMap: Record<string, string> = {
    javascript: 'text-yellow-500',
    typescript: 'text-blue-500',
    python: 'text-blue-400',
    web: extension === 'html' ? 'text-orange-500' : 'text-blue-500',
    data: extension === 'json' ? 'text-yellow-600' : 'text-purple-500',
    markdown: 'text-blue-500',
    text: 'text-gray-500',
    image: 'text-purple-500',
    java: 'text-red-600',
    c: 'text-blue-600',
    cpp: 'text-blue-600',
    shell: 'text-green-500',
    config: 'text-gray-600',
  }

  return colorMap[category] || 'text-gray-500'
}