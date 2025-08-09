"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Moon, Sun, Menu, Save, FolderOpen, Settings, Clock } from "lucide-react"
import { useTheme } from "next-themes"
import { RecentFiles } from "@/components/recent-files"
import { FileSystemUtils } from "@/lib/file-system-utils"
import { isFileSystemAccessSupported, RecentItem } from "@/lib/file-system-types"

interface HeaderProps {
  onFolderOpen?: (dirHandle: FileSystemDirectoryHandle) => void
  onFileOpen?: (item: RecentItem) => void
}

export function Header({ onFolderOpen, onFileOpen }: HeaderProps) {
  const { theme, setTheme } = useTheme()
  const [isRecentOpen, setIsRecentOpen] = useState(false)
  
  const handleOpenFolder = async () => {
    if (!isFileSystemAccessSupported()) {
      alert('File System Access API is not supported in this browser')
      return
    }
    
    const dirHandle = await FileSystemUtils.openDirectory()
    if (dirHandle) {
      onFolderOpen?.(dirHandle)
    }
  }
  
  const handleRecentItemSelect = (item: RecentItem) => {
    onFileOpen?.(item)
    setIsRecentOpen(false)
  }

  return (
    <header className="h-14 border-b border-border bg-background px-4 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" className="md:hidden">
          <Menu className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-semibold">AI Code Editor</h1>
      </div>

      <div className="flex items-center gap-2">
        <Button 
          variant="ghost" 
          size="icon" 
          title="Open Folder"
          onClick={handleOpenFolder}
        >
          <FolderOpen className="h-4 w-4" />
        </Button>
        
        <DropdownMenu open={isRecentOpen} onOpenChange={setIsRecentOpen}>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" title="Recent Files">
              <Clock className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 p-0">
            <div className="p-3 border-b border-border">
              <h2 className="font-semibold text-sm">Recent Files & Workspaces</h2>
            </div>
            <div className="max-h-96 overflow-auto">
              <RecentFiles
                onFileSelect={handleRecentItemSelect}
                onWorkspaceOpen={(handle) => {
                  onFolderOpen?.(handle)
                  setIsRecentOpen(false)
                }}
                className="p-3"
              />
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
        
        <Button variant="ghost" size="icon" title="Save">
          <Save className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" title="Settings">
          <Settings className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          title="Toggle theme"
        >
          <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        </Button>
      </div>
    </header>
  )
}