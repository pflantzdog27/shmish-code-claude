"use client"

import { useState, useCallback, useEffect } from 'react'
import * as monaco from 'monaco-editor'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  Upload,
  Check,
  X,
  AlertCircle,
  Package,
  FileCode,
  Zap,
  RefreshCw
} from 'lucide-react'
import { aiCodeManipulationService, SmartImport } from '@/lib/ai-code-manipulation'
import { cn } from '@/lib/utils'

interface SmartImportsProps {
  editor: monaco.editor.IStandaloneCodeEditor | null
  language: string
  filePath?: string
  onImportsAdded?: (imports: string[]) => void
  className?: string
}

interface ImportSuggestion {
  importStatement: string
  packageName: string
  reason: string
  confidence: number
  type: 'npm' | 'builtin' | 'relative' | 'absolute'
  isSelected: boolean
}

interface ImportAnalysis {
  missingImports: ImportSuggestion[]
  unusedImports: string[]
  duplicateImports: string[]
  optimizations: string[]
}

export function SmartImports({
  editor,
  language,
  filePath,
  onImportsAdded,
  className
}: SmartImportsProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [analysis, setAnalysis] = useState<ImportAnalysis | null>(null)
  const [showOptimizations, setShowOptimizations] = useState(false)

  // Analyze imports and suggest missing ones
  const analyzeImports = useCallback(async () => {
    if (!editor) return

    setIsLoading(true)
    
    try {
      const code = editor.getValue()
      const existingImports = aiCodeManipulationService.extractImports(code, language)
      
      // Get AI suggestions for missing imports
      const aiImports = await aiCodeManipulationService.suggestImports(code, language)
      
      // Analyze code for various import issues
      const importAnalysis = await analyzeCodeForImports(code, existingImports, aiImports)
      
      setAnalysis(importAnalysis)
      setIsOpen(true)
    } catch (error) {
      console.error('Smart imports analysis error:', error)
    } finally {
      setIsLoading(false)
    }
  }, [editor, language])

  // Analyze code for import issues
  const analyzeCodeForImports = async (
    code: string, 
    existingImports: string[], 
    aiImports: SmartImport[]
  ): Promise<ImportAnalysis> => {
    const missingImports: ImportSuggestion[] = []
    const unusedImports: string[] = []
    const duplicateImports: string[] = []
    const optimizations: string[] = []

    // Convert AI suggestions to import suggestions
    for (const aiImport of aiImports) {
      const suggestion: ImportSuggestion = {
        importStatement: aiImport.importStatement,
        packageName: extractPackageName(aiImport.importStatement, language),
        reason: aiImport.reason,
        confidence: 0.8, // Default confidence
        type: getImportType(aiImport.importStatement, language),
        isSelected: true
      }
      
      missingImports.push(suggestion)
    }

    // Check for unused imports (simplified check)
    for (const existingImport of existingImports) {
      const importedNames = extractImportedNames(existingImport, language)
      for (const name of importedNames) {
        const regex = new RegExp(`\\b${name}\\b`, 'g')
        const usageCount = (code.match(regex) || []).length
        
        // If only mentioned once (in the import statement itself), it might be unused
        if (usageCount <= 1) {
          unusedImports.push(existingImport)
        }
      }
    }

    // Check for duplicate imports
    const importMap = new Map<string, string[]>()
    for (const imp of existingImports) {
      const packageName = extractPackageName(imp, language)
      if (!importMap.has(packageName)) {
        importMap.set(packageName, [])
      }
      importMap.get(packageName)!.push(imp)
    }
    
    for (const [packageName, imports] of importMap.entries()) {
      if (imports.length > 1) {
        duplicateImports.push(...imports.slice(1))
        optimizations.push(`Merge multiple imports from '${packageName}'`)
      }
    }

    // Suggest other optimizations
    if (language === 'typescript' || language === 'javascript') {
      // Suggest converting require() to import
      const requirePattern = /const\s+\w+\s*=\s*require\(['"`][^'"`]+['"`]\)/g
      const requireMatches = code.match(requirePattern)
      if (requireMatches) {
        optimizations.push('Convert require() statements to ES6 imports')
      }

      // Suggest organizing imports
      if (existingImports.length > 3) {
        optimizations.push('Organize imports by category (built-in, external, internal)')
      }
    }

    return {
      missingImports,
      unusedImports,
      duplicateImports,
      optimizations
    }
  }

  // Extract package name from import statement
  const extractPackageName = (importStatement: string, language: string): string => {
    if (language === 'typescript' || language === 'javascript') {
      const match = importStatement.match(/from ['"`]([^'"`]+)['"`]/) || 
                   importStatement.match(/import ['"`]([^'"`]+)['"`]/)
      return match ? match[1] : 'unknown'
    } else if (language === 'python') {
      const match = importStatement.match(/from (\S+) import/) || 
                   importStatement.match(/import (\S+)/)
      return match ? match[1] : 'unknown'
    }
    return 'unknown'
  }

  // Extract imported names from import statement
  const extractImportedNames = (importStatement: string, language: string): string[] => {
    const names: string[] = []
    
    if (language === 'typescript' || language === 'javascript') {
      // Handle different import patterns
      const defaultImportMatch = importStatement.match(/import\s+(\w+)\s+from/)
      if (defaultImportMatch) {
        names.push(defaultImportMatch[1])
      }
      
      const namedImportsMatch = importStatement.match(/import\s*\{([^}]+)\}/)
      if (namedImportsMatch) {
        const namedImports = namedImportsMatch[1]
          .split(',')
          .map(name => name.trim().split(' as ')[0])
          .filter(Boolean)
        names.push(...namedImports)
      }
    } else if (language === 'python') {
      const namedImportsMatch = importStatement.match(/from \S+ import (.+)/)
      if (namedImportsMatch) {
        const namedImports = namedImportsMatch[1]
          .split(',')
          .map(name => name.trim().split(' as ')[0])
          .filter(Boolean)
        names.push(...namedImports)
      }
      
      const directImportMatch = importStatement.match(/import (\S+)/)
      if (directImportMatch) {
        names.push(directImportMatch[1])
      }
    }
    
    return names
  }

  // Get import type
  const getImportType = (importStatement: string, language: string): ImportSuggestion['type'] => {
    const packageName = extractPackageName(importStatement, language)
    
    if (packageName.startsWith('.')) {
      return 'relative'
    } else if (packageName.startsWith('@/') || packageName.startsWith('@')) {
      return 'absolute'
    } else if (['fs', 'path', 'crypto', 'os', 'util'].includes(packageName)) {
      return 'builtin'
    } else {
      return 'npm'
    }
  }

  // Toggle import selection
  const toggleImportSelection = useCallback((index: number) => {
    if (!analysis) return
    
    const newAnalysis = { ...analysis }
    newAnalysis.missingImports[index].isSelected = !newAnalysis.missingImports[index].isSelected
    setAnalysis(newAnalysis)
  }, [analysis])

  // Apply selected imports
  const applySelectedImports = useCallback(() => {
    if (!editor || !analysis) return

    const selectedImports = analysis.missingImports
      .filter(imp => imp.isSelected)
      .map(imp => imp.importStatement)

    if (selectedImports.length === 0) {
      setIsOpen(false)
      return
    }

    const code = editor.getValue()
    const existingImports = aiCodeManipulationService.extractImports(code, language)
    
    // Insert imports at the top of the file
    const importBlock = selectedImports.join('\n')
    let newCode: string
    
    if (existingImports.length > 0) {
      // Add after existing imports
      const lastImportLine = findLastImportLine(code, language)
      const lines = code.split('\n')
      lines.splice(lastImportLine, 0, ...selectedImports)
      newCode = lines.join('\n')
    } else {
      // Add at the beginning
      newCode = importBlock + '\n\n' + code
    }

    editor.setValue(newCode)
    onImportsAdded?.(selectedImports)
    setIsOpen(false)
  }, [editor, analysis, language, onImportsAdded])

  // Find the last import line in code
  const findLastImportLine = (code: string, language: string): number => {
    const lines = code.split('\n')
    let lastImportLine = 0
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim()
      if (language === 'typescript' || language === 'javascript') {
        if (line.startsWith('import ') || (line.startsWith('const ') && line.includes('require('))) {
          lastImportLine = i + 1
        } else if (line && !line.startsWith('//') && !line.startsWith('/*')) {
          break
        }
      } else if (language === 'python') {
        if (line.startsWith('import ') || line.startsWith('from ')) {
          lastImportLine = i + 1
        } else if (line && !line.startsWith('#')) {
          break
        }
      }
    }
    
    return lastImportLine
  }

  // Remove unused imports
  const removeUnusedImports = useCallback(() => {
    if (!editor || !analysis) return

    const code = editor.getValue()
    let newCode = code

    for (const unusedImport of analysis.unusedImports) {
      newCode = newCode.replace(unusedImport + '\n', '')
    }

    editor.setValue(newCode)
  }, [editor, analysis])

  const getImportTypeIcon = (type: ImportSuggestion['type']) => {
    switch (type) {
      case 'npm': return <Package className="w-3 h-3" />
      case 'builtin': return <FileCode className="w-3 h-3" />
      case 'relative': return <Upload className="w-3 h-3" />
      case 'absolute': return <Zap className="w-3 h-3" />
      default: return <FileCode className="w-3 h-3" />
    }
  }

  const getImportTypeColor = (type: ImportSuggestion['type']) => {
    switch (type) {
      case 'npm': return 'text-blue-600'
      case 'builtin': return 'text-green-600'
      case 'relative': return 'text-orange-600'
      case 'absolute': return 'text-purple-600'
      default: return 'text-gray-600'
    }
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            onClick={analyzeImports}
            disabled={!editor || isLoading}
            className={cn("gap-2", className)}
          >
            <Upload className="w-4 h-4" />
            {isLoading ? 'Analyzing...' : 'Smart Imports'}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Analyze and suggest missing imports</p>
        </TooltipContent>
      </Tooltip>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] flex flex-col">
          <DialogHeader className="flex-shrink-0">
            <DialogTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5" />
              Smart Imports Analysis
            </DialogTitle>
            <DialogDescription>
              Review and apply suggested imports for your {language} code
              {filePath && <span className="block font-mono text-xs mt-1">{filePath}</span>}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-6">
            {analysis && (
              <>
                {/* Missing Imports */}
                {analysis.missingImports.length > 0 && (
                  <div>
                    <h3 className="text-lg font-medium mb-3">Missing Imports</h3>
                    <div className="space-y-2">
                      {analysis.missingImports.map((imp, index) => (
                        <div
                          key={index}
                          className={cn(
                            "flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors",
                            imp.isSelected ? "border-green-500 bg-green-50 dark:bg-green-900/20" : "hover:bg-muted"
                          )}
                          onClick={() => toggleImportSelection(index)}
                        >
                          <div className="flex-shrink-0">
                            {imp.isSelected ? (
                              <Check className="w-5 h-5 text-green-600" />
                            ) : (
                              <div className="w-5 h-5 border-2 rounded" />
                            )}
                          </div>
                          
                          <div className="flex-1">
                            <div className="font-mono text-sm">{imp.importStatement}</div>
                            <div className="text-xs text-muted-foreground mt-1">
                              {imp.reason}
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              <div className={cn("flex items-center gap-1", getImportTypeColor(imp.type))}>
                                {getImportTypeIcon(imp.type)}
                                {imp.type}
                              </div>
                            </Badge>
                            <Badge variant="secondary" className="text-xs">
                              {Math.round(imp.confidence * 100)}%
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Issues & Optimizations */}
                {(analysis.unusedImports.length > 0 || analysis.duplicateImports.length > 0 || analysis.optimizations.length > 0) && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <h3 className="text-lg font-medium">Issues & Optimizations</h3>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowOptimizations(!showOptimizations)}
                      >
                        {showOptimizations ? 'Hide' : 'Show'}
                      </Button>
                    </div>
                    
                    {showOptimizations && (
                      <div className="space-y-4">
                        {analysis.unusedImports.length > 0 && (
                          <div className="border-l-4 border-orange-500 pl-4">
                            <h4 className="font-medium flex items-center gap-2">
                              <AlertCircle className="w-4 h-4 text-orange-500" />
                              Unused Imports ({analysis.unusedImports.length})
                            </h4>
                            <div className="mt-2 space-y-1">
                              {analysis.unusedImports.map((imp, index) => (
                                <div key={index} className="font-mono text-sm text-muted-foreground">
                                  {imp}
                                </div>
                              ))}
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              className="mt-2"
                              onClick={removeUnusedImports}
                            >
                              Remove Unused
                            </Button>
                          </div>
                        )}

                        {analysis.duplicateImports.length > 0 && (
                          <div className="border-l-4 border-yellow-500 pl-4">
                            <h4 className="font-medium flex items-center gap-2">
                              <RefreshCw className="w-4 h-4 text-yellow-500" />
                              Duplicate Imports ({analysis.duplicateImports.length})
                            </h4>
                            <div className="mt-2 space-y-1">
                              {analysis.duplicateImports.map((imp, index) => (
                                <div key={index} className="font-mono text-sm text-muted-foreground">
                                  {imp}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {analysis.optimizations.length > 0 && (
                          <div className="border-l-4 border-blue-500 pl-4">
                            <h4 className="font-medium flex items-center gap-2">
                              <Zap className="w-4 h-4 text-blue-500" />
                              Optimization Suggestions
                            </h4>
                            <div className="mt-2 space-y-1">
                              {analysis.optimizations.map((opt, index) => (
                                <div key={index} className="text-sm text-muted-foreground">
                                  • {opt}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* No issues found */}
                {analysis.missingImports.length === 0 && 
                 analysis.unusedImports.length === 0 && 
                 analysis.duplicateImports.length === 0 && (
                  <div className="text-center py-8">
                    <Check className="w-16 h-16 text-green-500 mx-auto mb-4" />
                    <h3 className="text-lg font-medium">All Good!</h3>
                    <p className="text-muted-foreground">
                      No missing imports or optimization opportunities found.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          <DialogFooter className="flex-shrink-0">
            <div className="flex justify-between w-full">
              <Button variant="outline" onClick={() => setIsOpen(false)}>
                Cancel
              </Button>
              
              {analysis && analysis.missingImports.length > 0 && (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      const newAnalysis = { ...analysis }
                      newAnalysis.missingImports.forEach(imp => imp.isSelected = false)
                      setAnalysis(newAnalysis)
                    }}
                  >
                    Deselect All
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      const newAnalysis = { ...analysis }
                      newAnalysis.missingImports.forEach(imp => imp.isSelected = true)
                      setAnalysis(newAnalysis)
                    }}
                  >
                    Select All
                  </Button>
                  <Button onClick={applySelectedImports}>
                    <Check className="w-4 h-4 mr-1" />
                    Apply Selected ({analysis.missingImports.filter(i => i.isSelected).length})
                  </Button>
                </div>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  )
}