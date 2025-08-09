# AI API Documentation

This document describes the AI services API endpoints for the AI-powered code editor.

## Overview

The API provides three main AI-powered endpoints:
- `/api/chat` - Streaming and non-streaming chat with AI assistants
- `/api/complete` - Code completion and suggestions
- `/api/edit` - AI-powered code modifications
- `/api/health` - Service health and configuration status

## Setup

### 1. Environment Variables

Copy `.env.example` to `.env.local` and configure your API keys:

```bash
cp .env.example .env.local
```

Configure at least one AI provider:

#### Anthropic (Claude)
```env
ANTHROPIC_API_KEY=sk-ant-api03-your-key-here
ANTHROPIC_MODEL=claude-3-5-sonnet-20241022  # optional
```

#### OpenAI (GPT)
```env
OPENAI_API_KEY=sk-your-openai-key-here
OPENAI_MODEL=gpt-4o-mini  # optional
```

#### Rate Limiting (Optional)
```env
UPSTASH_REDIS_REST_URL=https://your-redis-url.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-redis-token
```

### 2. Dependencies

The following dependencies are included:
- `@anthropic-ai/sdk` - Anthropic Claude API
- `openai` - OpenAI GPT API  
- `@upstash/ratelimit` - Rate limiting
- `@upstash/redis` - Redis client
- `eventsource-parser` - Server-sent events parsing

## API Endpoints

### Health Check

**GET /api/health**

Returns the current status of AI services and configuration.

```bash
curl http://localhost:3000/api/health
```

Response:
```json
{
  "status": "healthy",
  "timestamp": "2023-12-07T10:30:00.000Z",
  "version": "1.0.0",
  "providers": ["anthropic", "openai"],
  "services": {
    "chat": true,
    "complete": true,
    "edit": true
  },
  "environment": {
    "node_env": "development",
    "has_anthropic_key": true,
    "has_openai_key": true,
    "has_redis_config": true
  }
}
```

### Chat API

**POST /api/chat**

Chat with AI assistants with streaming and non-streaming support.

#### Request Body

```json
{
  "messages": [
    {
      "role": "system",
      "content": "You are a helpful coding assistant."
    },
    {
      "role": "user", 
      "content": "Explain how async/await works in JavaScript"
    }
  ],
  "provider": "anthropic",  // optional: "anthropic" | "openai"
  "maxTokens": 4000,        // optional
  "temperature": 0.7,       // optional
  "stream": true            // optional, default: true
}
```

#### Streaming Response

Server-sent events with JSON data:

```
data: {"type": "start"}

data: {"type": "chunk", "content": "Async", "done": false}

data: {"type": "chunk", "content": "/await", "done": false}

data: {"type": "chunk", "content": "", "done": true, "usage": {...}}

data: {"type": "end"}
```

#### Non-streaming Response

```json
{
  "content": "Async/await is a syntactic sugar...",
  "usage": {
    "promptTokens": 45,
    "completionTokens": 200,
    "totalTokens": 245
  }
}
```

#### Client Usage

```javascript
import { aiClient } from '@/lib/ai-client'

// Streaming
for await (const chunk of aiClient.streamChat(messages)) {
  console.log(chunk.content)
  if (chunk.done) {
    console.log('Usage:', chunk.usage)
    break
  }
}

// Non-streaming
const response = await aiClient.chat(messages)
console.log(response.content)
```

### Code Completion API

**POST /api/complete**

Get AI-powered code completions and suggestions.

#### Request Body

```json
{
  "prompt": "function fibonacci(n) {\\n  if (n <= 1) return n;\\n  // Complete this function",
  "language": "javascript",     // optional
  "context": "recursive algorithm",  // optional
  "provider": "anthropic",      // optional
  "maxTokens": 500,            // optional
  "temperature": 0.3           // optional, lower for code
}
```

#### Response

```json
{
  "content": "return fibonacci(n-1) + fibonacci(n-2);\\n}",
  "usage": {
    "promptTokens": 35,
    "completionTokens": 15,
    "totalTokens": 50
  },
  "metadata": {
    "duration": 850,
    "language": "javascript",
    "provider": "anthropic",
    "timestamp": "2023-12-07T10:30:00.000Z"
  }
}
```

#### Client Usage

```javascript
const completion = await aiClient.complete(
  "function add(a, b) {\\n  // Complete this",
  { language: 'javascript' }
)
console.log(completion.content)
```

### Code Edit API

**POST /api/edit**

Modify code using AI assistance.

#### Request Body

```json
{
  "code": "function add(a, b) {\\n  return a + b;\\n}",
  "instruction": "Add input validation to check if inputs are numbers",
  "language": "javascript",     // optional
  "provider": "anthropic",      // optional  
  "maxTokens": 1000,           // optional
  "temperature": 0.2           // optional, lower for code
}
```

#### Response

```json
{
  "content": "function add(a, b) {\\n  if (typeof a !== 'number' || typeof b !== 'number') {\\n    throw new Error('Both arguments must be numbers');\\n  }\\n  return a + b;\\n}",
  "usage": {
    "promptTokens": 55,
    "completionTokens": 45,
    "totalTokens": 100
  },
  "metadata": {
    "duration": 1200,
    "language": "javascript", 
    "provider": "anthropic",
    "timestamp": "2023-12-07T10:30:00.000Z",
    "originalLines": 3,
    "editedLines": 6,
    "lineDiff": 3,
    "instruction": "Add input validation to check if inputs are numbers"
  }
}
```

#### Client Usage

```javascript
const result = await aiClient.edit(
  sourceCode,
  "Refactor this function to use async/await",
  { language: 'javascript' }
)
console.log(result.content)
```

## Rate Limiting

Default rate limits per endpoint:
- Chat: 20 requests per minute
- Complete: 30 requests per minute  
- Edit: 15 requests per minute

Rate limit headers are included in responses:
```
X-RateLimit-Limit: 20
X-RateLimit-Remaining: 19
X-RateLimit-Reset: 1701950400000
```

When rate limited (429 status):
```json
{
  "error": "Rate limit exceeded",
  "limit": 20,
  "remaining": 0,
  "reset": 1701950400000
}
```

## Error Handling

### Common Error Responses

#### 400 Bad Request
```json
{
  "error": "Messages array is required"
}
```

#### 401 Unauthorized  
```json
{
  "error": "Invalid API key"
}
```

#### 429 Too Many Requests
```json
{
  "error": "Rate limit exceeded",
  "limit": 20,
  "remaining": 0,
  "reset": 1701950400000
}
```

#### 500 Internal Server Error
```json
{
  "error": "AI service temporarily unavailable"
}
```

#### 503 Service Unavailable
```json
{
  "error": "AI service not configured"
}
```

### Client Error Handling

```javascript
try {
  const response = await aiClient.chat(messages)
  console.log(response.content)
} catch (error) {
  if (error.message.includes('Rate limit')) {
    // Handle rate limiting
    console.log('Rate limited, please wait')
  } else if (error.message.includes('API key')) {
    // Handle authentication
    console.log('Invalid API configuration')
  } else {
    // Handle other errors
    console.log('Request failed:', error.message)
  }
}
```

## Testing

### Manual Testing

```bash
# Health check
curl http://localhost:3000/api/health

# Chat (non-streaming)
curl -X POST http://localhost:3000/api/chat \\
  -H "Content-Type: application/json" \\
  -d '{
    "messages": [{"role": "user", "content": "Hello!"}],
    "stream": false
  }'

# Code completion
curl -X POST http://localhost:3000/api/complete \\
  -H "Content-Type: application/json" \\
  -d '{
    "prompt": "function hello() {",
    "language": "javascript"
  }'

# Code edit  
curl -X POST http://localhost:3000/api/edit \\
  -H "Content-Type: application/json" \\
  -d '{
    "code": "function add(a, b) { return a + b; }",
    "instruction": "Add error handling",
    "language": "javascript"
  }'
```

### Integration with Frontend

The AI client is available throughout the application:

```javascript
import { aiClient } from '@/lib/ai-client'

// In a React component
const handleCodeCompletion = async (prompt, language) => {
  try {
    const result = await aiClient.complete(prompt, { language })
    // Apply completion to editor
    editor.insertText(result.content)
  } catch (error) {
    console.error('Completion failed:', error)
  }
}
```

## Security Considerations

1. **API Keys**: Store securely in environment variables, never commit to version control
2. **Rate Limiting**: Prevents abuse and controls costs
3. **Input Validation**: All inputs are validated before processing
4. **Error Handling**: Errors don't expose sensitive information
5. **CORS**: Configured for frontend access only

## Performance

- **Streaming**: Reduces perceived latency for long responses
- **Rate Limiting**: Prevents resource exhaustion  
- **Caching**: Redis-based rate limiting with analytics
- **Timeouts**: Reasonable timeouts prevent hanging requests
- **Provider Fallback**: Automatic fallback between providers

## Monitoring

Monitor API usage through:
1. Console logs for requests and errors
2. Rate limiting analytics (if Redis configured)
3. Usage tracking in AI provider dashboards
4. Health endpoint for service status

## Troubleshooting

### Common Issues

1. **"AI service not configured"**
   - Check environment variables are set
   - Verify API key formats
   - Run health check endpoint

2. **"Rate limit exceeded"** 
   - Wait for rate limit reset
   - Configure Redis for persistence
   - Consider upgrading rate limits

3. **Streaming not working**
   - Check browser supports Server-Sent Events
   - Verify network doesn't block streaming
   - Test with non-streaming mode

4. **High latency**
   - Check AI provider status
   - Consider using streaming
   - Reduce max tokens

### Debug Mode

Set `NODE_ENV=development` for detailed logging:
```bash
NODE_ENV=development npm run dev
```