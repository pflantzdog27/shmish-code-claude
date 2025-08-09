import * as monaco from 'monaco-editor'

export interface AICodeAction {
  id: string
  label: string
  description: string
  icon?: string
  requiresSelection?: boolean
}

export interface CodeManipulationRequest {
  code: string
  selectedCode?: string
  selection?: monaco.IRange
  instruction: string
  language: string
  filePath?: string
  provider?: string
  temperature?: number
  maxTokens?: number
}

export interface CodeManipulationResponse {
  content: string
  explanation?: string
  changes?: CodeChange[]
  metadata?: {
    duration: number
    language: string
    provider: string
    timestamp: string
    type: string
  }
}

export interface CodeChange {
  range: monaco.IRange
  text: string
  originalText: string
  type: 'insert' | 'delete' | 'replace'
}

export interface DiffResult {
  changes: CodeChange[]
  hasChanges: boolean
  totalChanges: number
}

export interface SmartImport {
  importStatement: string
  position: number
  reason: string
}

// Predefined AI code actions
export const AI_CODE_ACTIONS: AICodeAction[] = [
  {
    id: 'explain',
    label: 'Explain Code',
    description: 'Get an explanation of what this code does',
    icon: 'info',
    requiresSelection: true
  },
  {
    id: 'fix',
    label: 'Fix Bugs',
    description: 'Identify and fix potential bugs in the code',
    icon: 'bug',
    requiresSelection: true
  },
  {
    id: 'refactor',
    label: 'Refactor',
    description: 'Improve code structure and readability',
    icon: 'refresh',
    requiresSelection: true
  },
  {
    id: 'comment',
    label: 'Add Comments',
    description: 'Add helpful comments to explain the code',
    icon: 'message',
    requiresSelection: true
  },
  {
    id: 'test',
    label: 'Generate Tests',
    description: 'Generate unit tests for the selected code',
    icon: 'test-tube',
    requiresSelection: true
  },
  {
    id: 'optimize',
    label: 'Optimize',
    description: 'Optimize code for better performance',
    icon: 'zap',
    requiresSelection: true
  },
  {
    id: 'convert',
    label: 'Convert/Transform',
    description: 'Convert code to different format or style',
    icon: 'shuffle',
    requiresSelection: true
  },
  {
    id: 'implement',
    label: 'Implement Function',
    description: 'Implement a function based on its signature',
    icon: 'code',
    requiresSelection: true
  }
]

export class AICodeManipulationService {
  private baseUrl: string
  private cache = new Map<string, CodeManipulationResponse>()
  private readonly CACHE_TTL = 5 * 60 * 1000 // 5 minutes

  constructor(baseUrl = '/api') {
    this.baseUrl = baseUrl
  }

  async manipulateCode(request: CodeManipulationRequest): Promise<CodeManipulationResponse> {
    const cacheKey = this.getCacheKey(request)
    const cached = this.cache.get(cacheKey)
    
    if (cached && this.isCacheValid(cached)) {
      return cached
    }

    try {
      const response = await fetch(`${this.baseUrl}/edit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result: CodeManipulationResponse = await response.json()
      
      // Cache the result
      this.cache.set(cacheKey, result)
      this.cleanupCache()
      
      return result
    } catch (error) {
      console.error('AI code manipulation error:', error)
      throw error
    }
  }

  async explainCode(code: string, language: string, filePath?: string): Promise<string> {
    const request: CodeManipulationRequest = {
      code,
      instruction: `Explain what this ${language} code does. Be clear and concise, focusing on the main purpose and key functionality. Include any important details about how it works.`,
      language,
      filePath,
      temperature: 0.3,
      maxTokens: 500
    }

    const response = await this.manipulateCode(request)
    return response.explanation || response.content
  }

  async fixBugs(code: string, language: string, filePath?: string): Promise<CodeManipulationResponse> {
    const request: CodeManipulationRequest = {
      code,
      instruction: `Analyze this ${language} code for potential bugs, errors, or issues. Fix any problems you find and return the corrected code. If no issues are found, return the original code unchanged.`,
      language,
      filePath,
      temperature: 0.2,
      maxTokens: 1000
    }

    return await this.manipulateCode(request)
  }

  async refactorCode(code: string, language: string, filePath?: string): Promise<CodeManipulationResponse> {
    const request: CodeManipulationRequest = {
      code,
      instruction: `Refactor this ${language} code to improve readability, maintainability, and structure. Follow best practices and coding standards. Keep the functionality identical.`,
      language,
      filePath,
      temperature: 0.3,
      maxTokens: 1500
    }

    return await this.manipulateCode(request)
  }

  async addComments(code: string, language: string, filePath?: string): Promise<CodeManipulationResponse> {
    const request: CodeManipulationRequest = {
      code,
      instruction: `Add helpful comments to this ${language} code. Include documentation for functions, explain complex logic, and add inline comments where appropriate. Keep existing comments if they're good.`,
      language,
      filePath,
      temperature: 0.3,
      maxTokens: 1000
    }

    return await this.manipulateCode(request)
  }

  async generateTests(code: string, language: string, filePath?: string): Promise<CodeManipulationResponse> {
    const testFrameworks = {
      javascript: 'Jest',
      typescript: 'Jest',
      python: 'pytest',
      java: 'JUnit',
      csharp: 'NUnit',
      go: 'testing package',
      rust: 'built-in test framework'
    }

    const framework = testFrameworks[language as keyof typeof testFrameworks] || 'appropriate testing framework'

    const request: CodeManipulationRequest = {
      code,
      instruction: `Generate comprehensive unit tests for this ${language} code using ${framework}. Include edge cases, error scenarios, and positive test cases. Make sure tests are well-structured and cover the main functionality.`,
      language,
      filePath,
      temperature: 0.4,
      maxTokens: 2000
    }

    return await this.manipulateCode(request)
  }

  async optimizeCode(code: string, language: string, filePath?: string): Promise<CodeManipulationResponse> {
    const request: CodeManipulationRequest = {
      code,
      instruction: `Optimize this ${language} code for better performance. Look for inefficiencies, redundant operations, and opportunities to improve speed and memory usage. Maintain the same functionality.`,
      language,
      filePath,
      temperature: 0.2,
      maxTokens: 1500
    }

    return await this.manipulateCode(request)
  }

  async generateFileFromPrompt(prompt: string, language: string, filename?: string): Promise<CodeManipulationResponse> {
    const request: CodeManipulationRequest = {
      code: '',
      instruction: `Generate a complete ${language} file based on this requirement: "${prompt}". ${filename ? `The file should be named "${filename}".` : ''} Include all necessary imports, proper structure, and follow best practices for ${language}.`,
      language,
      filePath: filename,
      temperature: 0.4,
      maxTokens: 2000
    }

    return await this.manipulateCode(request)
  }

  calculateDiff(original: string, modified: string): DiffResult {
    const originalLines = original.split('\n')
    const modifiedLines = modified.split('\n')
    const changes: CodeChange[] = []

    // Simple line-by-line diff implementation
    let i = 0, j = 0
    while (i < originalLines.length || j < modifiedLines.length) {
      if (i >= originalLines.length) {
        // Insertion at end
        changes.push({
          range: {
            startLineNumber: i + 1,
            startColumn: 1,
            endLineNumber: i + 1,
            endColumn: 1
          },
          text: modifiedLines[j],
          originalText: '',
          type: 'insert'
        })
        j++
      } else if (j >= modifiedLines.length) {
        // Deletion at end
        changes.push({
          range: {
            startLineNumber: i + 1,
            startColumn: 1,
            endLineNumber: i + 2,
            endColumn: 1
          },
          text: '',
          originalText: originalLines[i],
          type: 'delete'
        })
        i++
      } else if (originalLines[i] === modifiedLines[j]) {
        // No change
        i++
        j++
      } else {
        // Modification
        changes.push({
          range: {
            startLineNumber: i + 1,
            startColumn: 1,
            endLineNumber: i + 2,
            endColumn: 1
          },
          text: modifiedLines[j],
          originalText: originalLines[i],
          type: 'replace'
        })
        i++
        j++
      }
    }

    return {
      changes,
      hasChanges: changes.length > 0,
      totalChanges: changes.length
    }
  }

  extractImports(code: string, language: string): string[] {
    const imports: string[] = []
    const lines = code.split('\n')
    
    if (language === 'javascript' || language === 'typescript') {
      for (const line of lines) {
        const trimmed = line.trim()
        if (trimmed.startsWith('import ') || trimmed.startsWith('const ') && trimmed.includes('require(')) {
          imports.push(trimmed)
        } else if (trimmed && !trimmed.startsWith('//') && !trimmed.startsWith('/*')) {
          break
        }
      }
    } else if (language === 'python') {
      for (const line of lines) {
        const trimmed = line.trim()
        if (trimmed.startsWith('import ') || trimmed.startsWith('from ')) {
          imports.push(trimmed)
        } else if (trimmed && !trimmed.startsWith('#')) {
          break
        }
      }
    }
    
    return imports
  }

  async suggestImports(code: string, language: string): Promise<SmartImport[]> {
    const request: CodeManipulationRequest = {
      code,
      instruction: `Analyze this ${language} code and suggest any missing imports that are needed. Return only the import statements that should be added, one per line. Don't include imports that are already present.`,
      language,
      temperature: 0.2,
      maxTokens: 300
    }

    try {
      const response = await this.manipulateCode(request)
      const importLines = response.content.split('\n').filter(line => {
        const trimmed = line.trim()
        return trimmed && (
          (language === 'javascript' || language === 'typescript') && trimmed.startsWith('import ') ||
          language === 'python' && (trimmed.startsWith('import ') || trimmed.startsWith('from '))
        )
      })

      return importLines.map((importStatement, index) => ({
        importStatement: importStatement.trim(),
        position: index,
        reason: 'Suggested by AI for missing dependency'
      }))
    } catch (error) {
      console.error('Error suggesting imports:', error)
      return []
    }
  }

  private getCacheKey(request: CodeManipulationRequest): string {
    const key = `${request.instruction}-${request.code.slice(0, 100)}-${request.language}`
    return btoa(key).slice(0, 50) // Base64 encode and truncate
  }

  private isCacheValid(response: CodeManipulationResponse): boolean {
    if (!response.metadata?.timestamp) return false
    
    const timestamp = new Date(response.metadata.timestamp).getTime()
    return Date.now() - timestamp < this.CACHE_TTL
  }

  private cleanupCache(): void {
    for (const [key, response] of this.cache.entries()) {
      if (!this.isCacheValid(response)) {
        this.cache.delete(key)
      }
    }
  }

  clearCache(): void {
    this.cache.clear()
  }
}

export const aiCodeManipulationService = new AICodeManipulationService()