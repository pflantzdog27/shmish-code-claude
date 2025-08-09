"use client"

import { useState, useCallback, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  FileText,
  Sparkles,
  Code,
  Download,
  Copy,
  Wand2,
  Settings,
  RefreshCw
} from 'lucide-react'
import { aiCodeManipulationService } from '@/lib/ai-code-manipulation'
import { useSettingsStore } from '@/store/settings-store'
import { cn } from '@/lib/utils'

interface FileTemplate {
  name: string
  language: string
  extension: string
  description: string
  prompt: string
  category: string
}

interface GeneratedFile {
  name: string
  content: string
  language: string
  size: number
  tokensUsed: number
}

const FILE_TEMPLATES: FileTemplate[] = [
  {
    name: 'React Component',
    language: 'typescript',
    extension: '.tsx',
    description: 'React functional component with TypeScript',
    prompt: 'Create a React functional component with TypeScript. Include proper props interface, JSX structure, and exports.',
    category: 'React'
  },
  {
    name: 'React Hook',
    language: 'typescript',
    extension: '.ts',
    description: 'Custom React hook with TypeScript',
    prompt: 'Create a custom React hook with TypeScript. Include proper typing and return values.',
    category: 'React'
  },
  {
    name: 'API Route (Next.js)',
    language: 'typescript',
    extension: '.ts',
    description: 'Next.js API route handler',
    prompt: 'Create a Next.js API route handler with proper request/response typing and error handling.',
    category: 'API'
  },
  {
    name: 'Express Route',
    language: 'javascript',
    extension: '.js',
    description: 'Express.js route handler',
    prompt: 'Create an Express.js route handler with middleware support and error handling.',
    category: 'API'
  },
  {
    name: 'Database Model',
    language: 'typescript',
    extension: '.ts',
    description: 'Database model/schema definition',
    prompt: 'Create a database model with proper schema definition, validation, and methods.',
    category: 'Database'
  },
  {
    name: 'Utility Functions',
    language: 'typescript',
    extension: '.ts',
    description: 'Utility functions with TypeScript',
    prompt: 'Create utility functions with proper TypeScript typing and documentation.',
    category: 'Utilities'
  },
  {
    name: 'Test Suite',
    language: 'typescript',
    extension: '.test.ts',
    description: 'Test suite with Jest/Vitest',
    prompt: 'Create a comprehensive test suite with unit tests, mocks, and proper assertions.',
    category: 'Testing'
  },
  {
    name: 'Configuration File',
    language: 'json',
    extension: '.json',
    description: 'Configuration file with schema',
    prompt: 'Create a configuration file with proper structure and documentation.',
    category: 'Config'
  },
  {
    name: 'Python Class',
    language: 'python',
    extension: '.py',
    description: 'Python class with methods',
    prompt: 'Create a Python class with proper methods, docstrings, and error handling.',
    category: 'Python'
  },
  {
    name: 'Python Module',
    language: 'python',
    extension: '.py',
    description: 'Python module with functions',
    prompt: 'Create a Python module with functions, proper imports, and documentation.',
    category: 'Python'
  }
]

const LANGUAGE_OPTIONS = [
  { value: 'typescript', label: 'TypeScript' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'python', label: 'Python' },
  { value: 'java', label: 'Java' },
  { value: 'csharp', label: 'C#' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'php', label: 'PHP' },
  { value: 'ruby', label: 'Ruby' },
  { value: 'json', label: 'JSON' },
  { value: 'yaml', label: 'YAML' },
  { value: 'markdown', label: 'Markdown' }
]

interface AIFileGeneratorProps {
  onFileGenerated?: (file: GeneratedFile) => void
  className?: string
}

export function AIFileGenerator({ onFileGenerated, className }: AIFileGeneratorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [fileName, setFileName] = useState('')
  const [language, setLanguage] = useState('typescript')
  const [description, setDescription] = useState('')
  const [selectedTemplate, setSelectedTemplate] = useState<FileTemplate | null>(null)
  const [generatedFile, setGeneratedFile] = useState<GeneratedFile | null>(null)
  const [advancedMode, setAdvancedMode] = useState(false)
  const [maxTokens, setMaxTokens] = useState(2000)
  const [temperature, setTemperature] = useState(0.4)
  
  const settings = useSettingsStore()
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleTemplateSelect = useCallback((template: FileTemplate) => {
    setSelectedTemplate(template)
    setLanguage(template.language)
    setFileName(fileName || `new-file${template.extension}`)
    setDescription(template.prompt)
  }, [fileName])

  const generateFile = useCallback(async () => {
    if (!description.trim()) return

    setIsLoading(true)
    
    try {
      const fullPrompt = `${description}${fileName ? ` The file should be named "${fileName}".` : ''}`
      
      const response = await aiCodeManipulationService.generateFileFromPrompt(
        fullPrompt,
        language,
        fileName
      )

      const file: GeneratedFile = {
        name: fileName || `generated-file.${getFileExtension(language)}`,
        content: response.content,
        language,
        size: response.content.length,
        tokensUsed: response.metadata?.duration || 0 // Placeholder for actual tokens
      }

      setGeneratedFile(file)
      onFileGenerated?.(file)
    } catch (error) {
      console.error('File generation error:', error)
      // TODO: Show error toast
    } finally {
      setIsLoading(false)
    }
  }, [description, fileName, language, onFileGenerated])

  const getFileExtension = (lang: string): string => {
    const extensions = {
      typescript: 'ts',
      javascript: 'js',
      python: 'py',
      java: 'java',
      csharp: 'cs',
      go: 'go',
      rust: 'rs',
      php: 'php',
      ruby: 'rb',
      json: 'json',
      yaml: 'yaml',
      markdown: 'md'
    }
    return extensions[lang as keyof typeof extensions] || 'txt'
  }

  const copyToClipboard = useCallback((text: string) => {
    navigator.clipboard.writeText(text)
    // TODO: Show success toast
  }, [])

  const downloadFile = useCallback((file: GeneratedFile) => {
    const blob = new Blob([file.content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = file.name
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, [])

  const resetForm = useCallback(() => {
    setFileName('')
    setDescription('')
    setSelectedTemplate(null)
    setGeneratedFile(null)
    setAdvancedMode(false)
    setLanguage('typescript')
  }, [])

  const categories = [...new Set(FILE_TEMPLATES.map(t => t.category))]

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className={cn("gap-2", className)}>
          <Wand2 className="w-4 h-4" />
          Generate File
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-4xl h-[80vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-500" />
            AI File Generator
          </DialogTitle>
          <DialogDescription>
            Generate complete files using AI. Choose a template or describe what you need.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-6">
          {!generatedFile ? (
            <>
              {/* Templates Section */}
              <div>
                <Label className="text-base font-medium">Quick Templates</Label>
                <div className="mt-2 grid grid-cols-2 md:grid-cols-3 gap-2">
                  {categories.map(category => (
                    <div key={category} className="space-y-1">
                      <Badge variant="outline" className="text-xs">
                        {category}
                      </Badge>
                      {FILE_TEMPLATES.filter(t => t.category === category).map(template => (
                        <Button
                          key={template.name}
                          variant={selectedTemplate?.name === template.name ? "default" : "outline"}
                          size="sm"
                          className="w-full justify-start h-auto p-2"
                          onClick={() => handleTemplateSelect(template)}
                        >
                          <div className="text-left">
                            <div className="font-medium text-xs">{template.name}</div>
                            <div className="text-xs text-muted-foreground truncate">
                              {template.description}
                            </div>
                          </div>
                        </Button>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              {/* File Details */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="fileName">File Name</Label>
                  <Input
                    id="fileName"
                    value={fileName}
                    onChange={(e) => setFileName(e.target.value)}
                    placeholder="e.g., UserService.ts, api-client.js"
                  />
                </div>
                <div>
                  <Label htmlFor="language">Language</Label>
                  <Select value={language} onValueChange={setLanguage}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LANGUAGE_OPTIONS.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Description */}
              <div>
                <Label htmlFor="description">File Description</Label>
                <Textarea
                  ref={textareaRef}
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what the file should do, its purpose, main functions, structure, etc."
                  className="min-h-[120px] mt-2"
                  autoFocus
                />
                <div className="mt-1 text-xs text-muted-foreground">
                  Be specific about functionality, patterns, dependencies, and structure you want.
                </div>
              </div>

              {/* Advanced Settings */}
              <div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setAdvancedMode(!advancedMode)}
                  className="gap-2"
                >
                  <Settings className="w-4 h-4" />
                  Advanced Settings
                </Button>
                
                {advancedMode && (
                  <div className="mt-3 grid grid-cols-2 gap-4 p-4 border rounded-lg">
                    <div>
                      <Label>Max Tokens</Label>
                      <Input
                        type="number"
                        value={maxTokens}
                        onChange={(e) => setMaxTokens(parseInt(e.target.value))}
                        min={100}
                        max={4000}
                      />
                    </div>
                    <div>
                      <Label>Creativity (Temperature)</Label>
                      <Input
                        type="number"
                        value={temperature}
                        onChange={(e) => setTemperature(parseFloat(e.target.value))}
                        min={0}
                        max={2}
                        step={0.1}
                      />
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Generated File Display */
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-medium">{generatedFile.name}</h3>
                  <div className="flex gap-4 text-sm text-muted-foreground">
                    <span>{generatedFile.size} characters</span>
                    <span>{generatedFile.language}</span>
                    <span>{Math.ceil(generatedFile.size / 4)} tokens (approx.)</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(generatedFile.content)}
                  >
                    <Copy className="w-4 h-4 mr-1" />
                    Copy
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => downloadFile(generatedFile)}
                  >
                    <Download className="w-4 h-4 mr-1" />
                    Download
                  </Button>
                </div>
              </div>
              
              <div className="border rounded-lg overflow-hidden">
                <pre className="p-4 text-sm font-mono overflow-auto max-h-96 bg-muted/50">
                  {generatedFile.content}
                </pre>
              </div>
              
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setGeneratedFile(null)}
                >
                  <RefreshCw className="w-4 h-4 mr-1" />
                  Generate Another
                </Button>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex-shrink-0">
          <div className="flex justify-between w-full">
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              Close
            </Button>
            
            <div className="flex gap-2">
              {!generatedFile && (
                <>
                  <Button variant="outline" onClick={resetForm}>
                    Reset
                  </Button>
                  <Button
                    onClick={generateFile}
                    disabled={!description.trim() || isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Sparkles className="w-4 h-4 mr-1 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Code className="w-4 h-4 mr-1" />
                        Generate File
                      </>
                    )}
                  </Button>
                </>
              )}
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}