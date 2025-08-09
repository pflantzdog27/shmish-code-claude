"use client"

import { memo, useCallback } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism'
import { Button } from '@/components/ui/button'
import { Copy, Check } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'

interface MarkdownRendererProps {
  content: string
  className?: string
}

interface CodeBlockProps {
  language?: string
  children: string
}

function CodeBlock({ language, children }: CodeBlockProps) {
  const [isCopied, setIsCopied] = useState(false)

  const copyToClipboard = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(children)
      setIsCopied(true)
      setTimeout(() => setIsCopied(false), 2000)
    } catch (error) {
      console.error('Failed to copy code:', error)
    }
  }, [children])

  return (
    <div className="relative group">
      <div className="flex items-center justify-between px-4 py-2 bg-muted/30 border-b border-border">
        <span className="text-xs font-medium text-muted-foreground">
          {language || 'text'}
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={copyToClipboard}
        >
          {isCopied ? (
            <Check className="h-3 w-3 text-green-500" />
          ) : (
            <Copy className="h-3 w-3" />
          )}
        </Button>
      </div>
      <SyntaxHighlighter
        style={oneDark}
        language={language || 'text'}
        PreTag="div"
        customStyle={{
          margin: 0,
          borderRadius: '0 0 0.375rem 0.375rem',
          fontSize: '0.875rem',
          lineHeight: '1.25rem'
        }}
        codeTagProps={{
          style: {
            fontSize: '0.875rem',
            fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace'
          }
        }}
      >
        {children}
      </SyntaxHighlighter>
    </div>
  )
}

function InlineCode({ children }: { children: React.ReactNode }) {
  return (
    <code className="relative rounded bg-muted px-[0.3rem] py-[0.2rem] font-mono text-sm font-semibold">
      {children}
    </code>
  )
}

export const MarkdownRenderer = memo(({ content, className }: MarkdownRendererProps) => {
  return (
    <div className={cn("prose prose-sm dark:prose-invert max-w-none", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ node, inline, className, children, ...props }: any) {
            const match = /language-(\w+)/.exec(className || '')
            const language = match ? match[1] : undefined

            if (!inline && language) {
              return (
                <CodeBlock language={language}>
                  {String(children).replace(/\n$/, '')}
                </CodeBlock>
              )
            }

            return <InlineCode>{children}</InlineCode>
          },
          pre({ children }: any) {
            return <div className="not-prose">{children}</div>
          },
          // Style other elements
          p({ children }: any) {
            return <p className="mb-4 last:mb-0">{children}</p>
          },
          h1({ children }: any) {
            return <h1 className="text-xl font-semibold mb-4 mt-6 first:mt-0">{children}</h1>
          },
          h2({ children }: any) {
            return <h2 className="text-lg font-semibold mb-3 mt-5 first:mt-0">{children}</h2>
          },
          h3({ children }: any) {
            return <h3 className="text-base font-semibold mb-2 mt-4 first:mt-0">{children}</h3>
          },
          ul({ children }: any) {
            return <ul className="list-disc list-inside mb-4 space-y-1">{children}</ul>
          },
          ol({ children }: any) {
            return <ol className="list-decimal list-inside mb-4 space-y-1">{children}</ol>
          },
          li({ children }: any) {
            return <li className="text-sm">{children}</li>
          },
          blockquote({ children }: any) {
            return (
              <blockquote className="border-l-4 border-primary/30 pl-4 italic text-muted-foreground mb-4">
                {children}
              </blockquote>
            )
          },
          table({ children }: any) {
            return (
              <div className="overflow-x-auto mb-4">
                <table className="min-w-full border-collapse border border-border">
                  {children}
                </table>
              </div>
            )
          },
          thead({ children }: any) {
            return <thead className="bg-muted/50">{children}</thead>
          },
          th({ children }: any) {
            return (
              <th className="border border-border px-3 py-2 text-left font-medium text-sm">
                {children}
              </th>
            )
          },
          td({ children }: any) {
            return (
              <td className="border border-border px-3 py-2 text-sm">
                {children}
              </td>
            )
          },
          a({ href, children }: any) {
            return (
              <a
                href={href}
                className="text-primary underline hover:text-primary/80"
                target="_blank"
                rel="noopener noreferrer"
              >
                {children}
              </a>
            )
          },
          strong({ children }: any) {
            return <strong className="font-semibold">{children}</strong>
          },
          em({ children }: any) {
            return <em className="italic">{children}</em>
          }
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
})