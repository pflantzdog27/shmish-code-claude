import * as monaco from 'monaco-editor'

export interface CompletionRequest {
  prompt: string
  language: string
  context?: string
  maxTokens?: number
  temperature?: number
  provider?: string
}

export interface CompletionResponse {
  completion: string
  metadata?: {
    duration: number
    language: string
    provider: string
    timestamp: string
  }
}

export interface InlineCompletion {
  text: string
  range: monaco.IRange
  insertText: string
}

export interface CompletionContext {
  currentLine: string
  precedingText: string
  followingText: string
  cursorPosition: monaco.IPosition
  filePath?: string
  imports?: string[]
  nearbyCode?: string
}

export class AICompletionService {
  private baseUrl: string
  private debounceTime: number
  private debounceTimer: NodeJS.Timeout | null = null
  private cache = new Map<string, CompletionResponse>()
  private readonly CACHE_TTL = 5 * 60 * 1000 // 5 minutes

  constructor(baseUrl = '/api', debounceTime = 300) {
    this.baseUrl = baseUrl
    this.debounceTime = debounceTime
  }

  async getCompletion(request: CompletionRequest): Promise<CompletionResponse> {
    const cacheKey = this.getCacheKey(request)
    const cached = this.cache.get(cacheKey)
    
    if (cached && this.isCacheValid(cached)) {
      return cached
    }

    try {
      const response = await fetch(`${this.baseUrl}/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result: CompletionResponse = await response.json()
      
      // Cache the result
      this.cache.set(cacheKey, result)
      this.cleanupCache()
      
      return result
    } catch (error) {
      console.error('AI completion error:', error)
      throw error
    }
  }

  async getDebouncedCompletion(request: CompletionRequest): Promise<CompletionResponse> {
    return new Promise((resolve, reject) => {
      if (this.debounceTimer) {
        clearTimeout(this.debounceTimer)
      }

      this.debounceTimer = setTimeout(async () => {
        try {
          const result = await this.getCompletion(request)
          resolve(result)
        } catch (error) {
          reject(error)
        }
      }, this.debounceTime)
    })
  }

  buildCompletionContext(
    editor: monaco.editor.IStandaloneCodeEditor,
    position: monaco.IPosition,
    filePath?: string
  ): CompletionContext {
    const model = editor.getModel()
    if (!model) {
      throw new Error('No model available')
    }

    const currentLine = model.getLineContent(position.lineNumber)
    const linesBefore = Math.max(0, position.lineNumber - 10)
    const linesAfter = Math.min(model.getLineCount(), position.lineNumber + 10)
    
    const precedingText = model.getValueInRange({
      startLineNumber: linesBefore,
      startColumn: 1,
      endLineNumber: position.lineNumber,
      endColumn: position.column
    })

    const followingText = model.getValueInRange({
      startLineNumber: position.lineNumber,
      startColumn: position.column,
      endLineNumber: linesAfter,
      endColumn: model.getLineMaxColumn(linesAfter)
    })

    // Extract imports from the beginning of the file
    const fullText = model.getValue()
    const imports = this.extractImports(fullText, filePath)

    // Get nearby code for better context
    const nearbyCode = model.getValueInRange({
      startLineNumber: Math.max(1, position.lineNumber - 20),
      startColumn: 1,
      endLineNumber: Math.min(model.getLineCount(), position.lineNumber + 20),
      endColumn: model.getLineMaxColumn(Math.min(model.getLineCount(), position.lineNumber + 20))
    })

    return {
      currentLine,
      precedingText,
      followingText,
      cursorPosition: position,
      filePath,
      imports,
      nearbyCode
    }
  }

  private extractImports(code: string, filePath?: string): string[] {
    const imports: string[] = []
    const lines = code.split('\n')
    
    // Extract different types of imports based on file type
    if (filePath?.endsWith('.ts') || filePath?.endsWith('.tsx') || filePath?.endsWith('.js') || filePath?.endsWith('.jsx')) {
      for (const line of lines) {
        if (line.trim().startsWith('import ')) {
          imports.push(line.trim())
        } else if (line.trim() && !line.trim().startsWith('//') && !line.trim().startsWith('/*')) {
          // Stop at first non-import, non-comment line
          break
        }
      }
    } else if (filePath?.endsWith('.py')) {
      for (const line of lines) {
        if (line.trim().startsWith('import ') || line.trim().startsWith('from ')) {
          imports.push(line.trim())
        } else if (line.trim() && !line.trim().startsWith('#')) {
          break
        }
      }
    }
    
    return imports
  }

  createInlineCompletion(
    completion: string,
    position: monaco.IPosition
  ): InlineCompletion {
    // Clean up the completion text
    const cleanCompletion = completion.trim()
    
    // Calculate the range where the completion should be inserted
    const range: monaco.IRange = {
      startLineNumber: position.lineNumber,
      startColumn: position.column,
      endLineNumber: position.lineNumber,
      endColumn: position.column
    }

    return {
      text: cleanCompletion,
      range,
      insertText: cleanCompletion
    }
  }

  private getCacheKey(request: CompletionRequest): string {
    return `${request.language}-${request.prompt.slice(-100)}-${request.provider || 'default'}`
  }

  private isCacheValid(response: CompletionResponse): boolean {
    if (!response.metadata?.timestamp) return false
    
    const timestamp = new Date(response.metadata.timestamp).getTime()
    return Date.now() - timestamp < this.CACHE_TTL
  }

  private cleanupCache(): void {
    const now = Date.now()
    
    for (const [key, response] of this.cache.entries()) {
      if (!this.isCacheValid(response)) {
        this.cache.delete(key)
      }
    }
  }

  clearCache(): void {
    this.cache.clear()
  }

  updateDebounceTime(time: number): void {
    this.debounceTime = Math.max(100, Math.min(2000, time))
  }
}

export const aiCompletionService = new AICompletionService()