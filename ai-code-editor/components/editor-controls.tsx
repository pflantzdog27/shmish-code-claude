"use client"

import { Minus, Plus, WrapText, Settings } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface EditorControlsProps {
  fontSize: number
  wordWrap: boolean
  onFontSizeChange: (size: number) => void
  onWordWrapToggle: (wrap: boolean) => void
}

export function EditorControls({
  fontSize,
  wordWrap,
  onFontSizeChange,
  onWordWrapToggle,
}: EditorControlsProps) {
  const decreaseFontSize = () => {
    if (fontSize > 10) {
      onFontSizeChange(fontSize - 1)
    }
  }

  const increaseFontSize = () => {
    if (fontSize < 24) {
      onFontSizeChange(fontSize + 1)
    }
  }

  return (
    <div className="flex items-center gap-1 px-2 py-1 border-b border-border bg-muted/30">
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={decreaseFontSize}
          disabled={fontSize <= 10}
          title="Decrease font size"
        >
          <Minus className="h-3 w-3" />
        </Button>
        <span className="text-xs text-muted-foreground min-w-[2rem] text-center">
          {fontSize}px
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={increaseFontSize}
          disabled={fontSize >= 24}
          title="Increase font size"
        >
          <Plus className="h-3 w-3" />
        </Button>
      </div>

      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7"
        onClick={() => onWordWrapToggle(!wordWrap)}
        title={`${wordWrap ? 'Disable' : 'Enable'} word wrap`}
        data-state={wordWrap ? 'on' : 'off'}
      >
        <WrapText className="h-3 w-3" />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 ml-auto"
            title="Editor settings"
          >
            <Settings className="h-3 w-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuLabel>Editor Settings</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem
            checked={wordWrap}
            onCheckedChange={onWordWrapToggle}
          >
            Word Wrap
          </DropdownMenuCheckboxItem>
          <DropdownMenuSeparator />
          <div className="px-2 py-1.5">
            <div className="text-sm text-muted-foreground mb-1">Font Size</div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-6 px-2"
                onClick={decreaseFontSize}
                disabled={fontSize <= 10}
              >
                <Minus className="h-3 w-3" />
              </Button>
              <span className="text-xs min-w-[3rem] text-center">
                {fontSize}px
              </span>
              <Button
                variant="outline"
                size="sm"
                className="h-6 px-2"
                onClick={increaseFontSize}
                disabled={fontSize >= 24}
              >
                <Plus className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}