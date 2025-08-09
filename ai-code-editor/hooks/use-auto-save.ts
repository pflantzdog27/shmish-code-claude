import { useEffect, useRef } from "react"
import { useDebounce } from "./use-debounce"

interface UseAutoSaveOptions {
  content: string
  onSave: (content: string) => void
  delay?: number
  enabled?: boolean
}

export function useAutoSave({
  content,
  onSave,
  delay = 2000,
  enabled = true,
}: UseAutoSaveOptions) {
  const debouncedContent = useDebounce(content, delay)
  const previousContent = useRef<string>(content)
  const isFirstRender = useRef(true)

  useEffect(() => {
    // Skip auto-save on first render
    if (isFirstRender.current) {
      isFirstRender.current = false
      previousContent.current = debouncedContent
      return
    }

    // Only save if content actually changed and auto-save is enabled
    if (
      enabled &&
      debouncedContent !== previousContent.current &&
      debouncedContent.trim() !== ""
    ) {
      onSave(debouncedContent)
      previousContent.current = debouncedContent
    }
  }, [debouncedContent, onSave, enabled])

  // Update previous content when content changes externally (e.g., file switch)
  useEffect(() => {
    if (content !== previousContent.current) {
      previousContent.current = content
      isFirstRender.current = true
    }
  }, [content])
}