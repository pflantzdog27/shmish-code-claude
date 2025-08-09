# AI Chat Panel Documentation

This document describes the comprehensive AI chat panel implementation for the AI-powered code editor.

## Overview

The AI chat panel provides a sophisticated chat interface with streaming support, markdown rendering, chat history, and advanced features for AI-powered conversations.

## Features

### ✅ **Core Chat Features**

- **Clean Chat UI** - Modern message bubbles with user/assistant distinction
- **Markdown Rendering** - Full markdown support with syntax highlighting
- **Streaming Support** - Real-time message streaming with typing indicators  
- **Copy Functionality** - Copy buttons for code blocks and messages
- **Chat History** - Persistent chat sessions per project
- **Model Selection** - Support for multiple AI providers (Claude, GPT)

### ✅ **Advanced Features**

- **Token Usage Tracking** - Real-time token consumption and cost estimation
- **Resize Handle** - Adjustable sidebar width (300-800px)
- **Export/Import** - JSON and Markdown export formats
- **Session Management** - Multiple chat sessions with titles
- **Clear Chat** - Clear individual or all chat sessions
- **Responsive Design** - Mobile-friendly interface

## Component Architecture

### Core Components

1. **AIChatPanel** (`components/ai-chat-panel.tsx`)
   - Main chat interface with streaming support
   - Session management and model selection
   - Message handling and persistence

2. **ChatMessageComponent** (`components/chat-message.tsx`) 
   - Individual message bubbles with markdown rendering
   - Copy functionality and message actions
   - Timestamp and usage information

3. **MarkdownRenderer** (`components/markdown-renderer.tsx`)
   - Syntax-highlighted code blocks with copy buttons
   - Custom markdown styling for chat messages
   - Support for tables, lists, and other markdown features

4. **ModelSelector** (`components/model-selector.tsx`)
   - Dropdown for selecting AI models
   - Provider grouping (Anthropic/OpenAI)
   - Model capabilities and cost information

5. **TokenUsageIndicator** (`components/token-usage-indicator.tsx`)
   - Real-time token consumption tracking
   - Cost estimation and usage trends
   - Session statistics

6. **ResizeHandle** (`components/resize-handle.tsx`)
   - Draggable resize handle for sidebar width
   - Touch support for mobile devices
   - Constrained resize limits

### Supporting Components

- **ExportDialog** - Export chat sessions in JSON/Markdown formats
- **ImportDialog** - Import previously exported chat sessions
- **ClearChatDialog** - Confirmation dialogs for clearing chats
- **TypingIndicator** - Animated typing indicator during streaming

## Data Management

### Chat Store (Zustand)

**State:**
```typescript
interface ChatStoreState {
  currentSession: ChatSession | null
  sessions: ChatSession[]
  isStreaming: boolean
  streamingMessageId: string | null
  chatWidth: number
  selectedModel: string
  selectedProvider: 'anthropic' | 'openai'
}
```

**Key Actions:**
- `createNewSession()` - Create new chat session
- `addMessage()` - Add message to current session
- `updateMessage()` - Update message content (for streaming)
- `deleteMessage()` - Remove message from session
- `startStreaming()` / `stopStreaming()` - Control streaming state
- `exportSession()` / `importSession()` - Data management

### Persistence Layer

**ChatStorage** (`lib/chat-storage.ts`):
- LocalStorage persistence for chat sessions
- Export/import functionality
- Session cleanup and management
- Settings persistence

**Storage Keys:**
- `chat-sessions` - All chat sessions
- `active-chat-session` - Currently active session ID
- `chat-settings` - User preferences

## AI Integration

### Streaming Chat

The chat panel integrates with the AI API routes for streaming conversations:

```typescript
// Stream AI responses
for await (const chunk of aiClient.streamChat(messages, {
  provider: model?.provider,
  maxTokens: 4000,
  temperature: 0.7
})) {
  // Update message with streaming content
  updateMessage(messageId, {
    content: accumulatedContent + chunk.content,
    isStreaming: !chunk.done,
    usage: chunk.usage
  })
}
```

### Message Flow

1. **User Input** → Add user message to session
2. **API Request** → Send messages to streaming endpoint
3. **Stream Response** → Update assistant message incrementally  
4. **Complete** → Finalize message with usage statistics
5. **Persist** → Save session to localStorage

## Model Support

### Available Models

**Anthropic Claude:**
- `claude-3-5-sonnet-20241022` - Most capable for coding
- `claude-3-haiku-20240307` - Fast and cost-effective

**OpenAI GPT:**
- `gpt-4o` - Latest GPT-4 with improved capabilities
- `gpt-4o-mini` - Affordable intelligent small model  
- `gpt-3.5-turbo` - Fast and capable for most tasks

### Model Selection

```typescript
<ModelSelector
  selectedModel={selectedModel}
  onModelChange={setModel}
  disabled={isStreaming}
/>
```

Features:
- Provider grouping with icons
- Model capabilities and context length
- Cost per 1K tokens display
- Disabled during streaming

## Usage Examples

### Basic Chat Implementation

```tsx
import { AIChatPanel } from '@/components/ai-chat-panel'

function CodeEditor() {
  return (
    <div className="flex h-screen">
      {/* Editor content */}
      <div className="flex-1">
        {/* Your editor here */}
      </div>
      
      {/* AI Chat Panel */}
      <AIChatPanel 
        onResize={(width) => console.log('Chat width:', width)}
      />
    </div>
  )
}
```

### Custom Chat Integration

```tsx
import { useChatStore } from '@/store/chat-store'

function CustomChat() {
  const {
    currentSession,
    addMessage,
    createNewSession,
    selectedModel
  } = useChatStore()

  const handleSendMessage = async (content: string) => {
    // Add user message
    addMessage({
      role: 'user',
      content,
      model: selectedModel
    })
    
    // Handle AI response...
  }

  return (
    <div>
      {/* Custom chat UI */}
    </div>
  )
}
```

## Styling and Themes

### CSS Classes

The chat panel uses Tailwind CSS with custom styling:

- **Message bubbles** - Rounded corners with role-based colors
- **Code blocks** - Syntax highlighted with copy buttons
- **Responsive design** - Mobile-friendly breakpoints
- **Dark mode support** - Automatic theme switching

### Customization

Override styles using Tailwind classes:

```tsx
<AIChatPanel 
  className="custom-chat-styles"
  onResize={handleResize}
/>
```

## Configuration

### Environment Variables

Required for AI functionality:

```env
# At least one provider required
ANTHROPIC_API_KEY=sk-ant-api03-your-key-here
OPENAI_API_KEY=sk-your-openai-key-here

# Optional rate limiting
UPSTASH_REDIS_REST_URL=https://your-redis-url.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-redis-token
```

### Default Settings

```typescript
const DEFAULT_SETTINGS: ChatSettings = {
  defaultModel: 'claude-3-5-sonnet-20241022',
  defaultProvider: 'anthropic',
  autoSave: true,
  maxSessions: 50
}
```

## Export/Import

### Export Formats

**JSON Format:**
```json
{
  "session": {
    "id": "session_123",
    "title": "Debug React Hook",
    "messages": [...],
    "model": "claude-3-5-sonnet-20241022",
    "totalTokens": 1234
  },
  "exportedAt": 1703678400000,
  "version": "1.0"
}
```

**Markdown Format:**
```markdown
# Debug React Hook

**Model:** claude-3-5-sonnet-20241022
**Total Tokens:** 1,234

---

## 👤 **You**

How do I debug a React hook that's causing infinite re-renders?

---

## 🤖 **Assistant**

To debug infinite re-renders in React hooks, you can:

1. **Check dependencies arrays**...
```

### Export Usage

```typescript
// Export current session
exportSession()

// Export all sessions
exportAllSessions() 

// Export as markdown
ChatStorage.downloadMarkdownExport(session)
```

## Performance

### Optimization Features

- **Message virtualization** - Only render visible messages
- **Debounced streaming** - Batch rapid updates
- **Lazy loading** - Load sessions on demand
- **Storage limits** - Automatic cleanup of old sessions
- **Token tracking** - Monitor usage and costs

### Memory Management

- Maximum 50 sessions stored by default
- Automatic cleanup of closed session history
- Partitioned state persistence
- Efficient message updates with Zustand

## Keyboard Shortcuts

- `Enter` - Send message
- `Shift + Enter` - New line in input
- `Cmd/Ctrl + B` - Toggle file explorer (inherited)
- `Cmd/Ctrl + \`` - Toggle chat panel (inherited)

## Accessibility

- **ARIA labels** - Proper screen reader support
- **Keyboard navigation** - Full keyboard accessibility  
- **Focus management** - Logical tab order
- **High contrast** - Readable in all themes
- **Responsive text** - Scales with system font size

## Error Handling

### Common Scenarios

1. **API Errors** - Display error messages in chat
2. **Network Issues** - Retry mechanisms with backoff
3. **Storage Limits** - Graceful degradation
4. **Invalid Models** - Fallback to default model
5. **Export Failures** - User-friendly error messages

### Error Display

```typescript
// Error message in chat
updateMessage(messageId, {
  content: `Error: ${error.message}`,
  isStreaming: false
})
```

## Development

### Adding New Features

1. **New Message Types** - Extend ChatMessage interface
2. **Custom Renderers** - Add to MarkdownRenderer components
3. **Additional Models** - Update AVAILABLE_MODELS array
4. **Export Formats** - Extend ChatStorage methods

### Testing

```bash
# Run tests
npm test

# Build check
npm run build

# Type check
npm run type-check
```

## Troubleshooting

### Common Issues

1. **Messages not persisting**
   - Check localStorage permissions
   - Verify ChatStorage initialization

2. **Streaming not working**
   - Confirm API keys are set
   - Check browser EventSource support
   - Verify API endpoint accessibility

3. **Models not showing**
   - Check environment variables
   - Verify provider configuration
   - Review AVAILABLE_MODELS array

4. **Export/Import failing**
   - Check file permissions
   - Verify JSON format validity
   - Confirm browser download support

### Debug Mode

Enable debug logging:

```typescript
// In development
console.log('Chat state:', useChatStore.getState())
```

## Future Enhancements

### Planned Features

- **Voice input/output** - Speech-to-text and text-to-speech
- **Image attachments** - Support for image uploads in chat
- **Code execution** - Run code snippets in chat
- **Advanced search** - Search across chat history
- **Collaborative chats** - Share sessions with team members
- **Plugin system** - Extensible chat functionality

### API Improvements  

- **Custom prompts** - System message templates
- **Context awareness** - File/project context injection
- **Batch operations** - Multiple file processing
- **Streaming improvements** - Better error handling
- **Cost optimization** - Smart token management

This comprehensive AI chat panel provides a professional-grade chat experience with enterprise features for AI-powered development workflows.