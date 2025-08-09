"use client"

import { useState, useCallback } from 'react'
import { Check, ChevronDown, Zap, Brain, Cpu, DollarSign } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { AVAILABLE_MODELS, getModelById, getModelsByProvider, formatCost } from '@/lib/chat-types'
import type { ModelOption } from '@/lib/chat-types'

interface ModelSelectorProps {
  selectedModel: string
  onModelChange: (modelId: string) => void
  disabled?: boolean
  className?: string
}

const ProviderIcons = {
  anthropic: '🤖',
  openai: '✨'
}

const ModelIcons = {
  'claude-3-5-sonnet-20241022': <Brain className="w-4 h-4" />,
  'claude-3-haiku-20240307': <Zap className="w-4 h-4" />,
  'gpt-4o': <Brain className="w-4 h-4" />,
  'gpt-4o-mini': <Cpu className="w-4 h-4" />,
  'gpt-3.5-turbo': <Zap className="w-4 h-4" />
}

export function ModelSelector({ 
  selectedModel, 
  onModelChange, 
  disabled = false,
  className 
}: ModelSelectorProps) {
  const currentModel = getModelById(selectedModel)
  const anthropicModels = getModelsByProvider('anthropic')
  const openaiModels = getModelsByProvider('openai')

  const handleModelSelect = useCallback((modelId: string) => {
    onModelChange(modelId)
  }, [onModelChange])

  const formatContextLength = (length: number): string => {
    if (length >= 1000) {
      return `${(length / 1000).toFixed(0)}K`
    }
    return length.toString()
  }

  const getCapabilityIcon = (model: ModelOption) => {
    if (model.name.includes('Sonnet') || model.name.includes('GPT-4')) {
      return <Brain className="w-3 h-3 text-blue-500" />
    }
    if (model.name.includes('Haiku') || model.name.includes('3.5')) {
      return <Zap className="w-3 h-3 text-green-500" />
    }
    return <Cpu className="w-3 h-3 text-orange-500" />
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          className={cn(
            "justify-between min-w-[200px] text-left font-normal",
            className
          )}
        >
          <div className="flex items-center space-x-2 flex-1 min-w-0">
            {currentModel && ModelIcons[currentModel.id as keyof typeof ModelIcons]}
            <div className="flex flex-col min-w-0">
              <span className="truncate text-sm">
                {currentModel?.name || 'Select Model'}
              </span>
              {currentModel && (
                <span className="text-xs text-muted-foreground">
                  {ProviderIcons[currentModel.provider]} • {formatContextLength(currentModel.contextLength)} context
                </span>
              )}
            </div>
          </div>
          <ChevronDown className="h-4 w-4 shrink-0" />
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="end" className="w-80">
        {/* Anthropic Models */}
        {anthropicModels.length > 0 && (
          <>
            <DropdownMenuLabel className="flex items-center space-x-2">
              <span>{ProviderIcons.anthropic}</span>
              <span>Anthropic Claude</span>
            </DropdownMenuLabel>
            {anthropicModels.map((model) => (
              <DropdownMenuItem
                key={model.id}
                onClick={() => handleModelSelect(model.id)}
                className="flex items-center justify-between p-3 cursor-pointer"
              >
                <div className="flex items-center space-x-3">
                  {getCapabilityIcon(model)}
                  <div className="flex flex-col">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium">{model.name}</span>
                      {selectedModel === model.id && (
                        <Check className="w-4 h-4 text-primary" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {model.description}
                    </p>
                    <div className="flex items-center space-x-3 mt-2 text-xs text-muted-foreground">
                      <span>{formatContextLength(model.contextLength)} tokens</span>
                      <span>•</span>
                      <div className="flex items-center space-x-1">
                        <DollarSign className="w-3 h-3" />
                        <span>{formatCost(model.costPer1kTokens.input)}/1K in</span>
                      </div>
                    </div>
                  </div>
                </div>
              </DropdownMenuItem>
            ))}
          </>
        )}

        {/* Separator if both providers available */}
        {anthropicModels.length > 0 && openaiModels.length > 0 && (
          <DropdownMenuSeparator />
        )}

        {/* OpenAI Models */}
        {openaiModels.length > 0 && (
          <>
            <DropdownMenuLabel className="flex items-center space-x-2">
              <span>{ProviderIcons.openai}</span>
              <span>OpenAI GPT</span>
            </DropdownMenuLabel>
            {openaiModels.map((model) => (
              <DropdownMenuItem
                key={model.id}
                onClick={() => handleModelSelect(model.id)}
                className="flex items-center justify-between p-3 cursor-pointer"
              >
                <div className="flex items-center space-x-3">
                  {getCapabilityIcon(model)}
                  <div className="flex flex-col">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium">{model.name}</span>
                      {selectedModel === model.id && (
                        <Check className="w-4 h-4 text-primary" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {model.description}
                    </p>
                    <div className="flex items-center space-x-3 mt-2 text-xs text-muted-foreground">
                      <span>{formatContextLength(model.contextLength)} tokens</span>
                      <span>•</span>
                      <div className="flex items-center space-x-1">
                        <DollarSign className="w-3 h-3" />
                        <span>{formatCost(model.costPer1kTokens.input)}/1K in</span>
                      </div>
                    </div>
                  </div>
                </div>
              </DropdownMenuItem>
            ))}
          </>
        )}

        {AVAILABLE_MODELS.length === 0 && (
          <DropdownMenuItem disabled>
            <span className="text-muted-foreground">No models available</span>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}