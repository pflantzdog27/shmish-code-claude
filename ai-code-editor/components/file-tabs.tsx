"use client"

import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"

export interface FileTab {
  id: string
  name: string
  path: string
  content: string
  isDirty?: boolean
}

interface FileTabsProps {
  tabs: FileTab[]
  activeTabId: string | null
  onTabSelect: (tabId: string) => void
  onTabClose: (tabId: string) => void
  className?: string
}

export function FileTabs({
  tabs,
  activeTabId,
  onTabSelect,
  onTabClose,
  className,
}: FileTabsProps) {
  if (tabs.length === 0) {
    return null
  }

  return (
    <div className={cn("border-b border-border bg-background", className)}>
      <ScrollArea className="w-full">
        <div className="flex min-w-max">
          {tabs.map((tab) => (
            <div
              key={tab.id}
              className={cn(
                "group flex items-center gap-2 px-3 py-2 border-r border-border cursor-pointer hover:bg-muted/50 transition-colors min-w-0 max-w-48",
                activeTabId === tab.id && "bg-muted border-b-2 border-primary"
              )}
              onClick={() => onTabSelect(tab.id)}
            >
              <span
                className="text-sm truncate flex-1"
                title={tab.path}
              >
                {tab.name}
                {tab.isDirty && (
                  <span className="ml-1 text-muted-foreground">•</span>
                )}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-4 w-4 p-0 opacity-0 group-hover:opacity-100 hover:bg-destructive hover:text-destructive-foreground transition-all"
                onClick={(e) => {
                  e.stopPropagation()
                  onTabClose(tab.id)
                }}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  )
}