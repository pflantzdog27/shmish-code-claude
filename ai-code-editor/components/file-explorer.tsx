"use client"

import { useState } from "react"
import { ChevronRight, ChevronDown, File, Folder, Plus, Trash2 } from "lucide-react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface FileNode {
  id: string
  name: string
  type: "file" | "folder"
  children?: FileNode[]
  content?: string
}

const initialFiles: FileNode[] = [
  {
    id: "1",
    name: "src",
    type: "folder",
    children: [
      {
        id: "2",
        name: "components",
        type: "folder",
        children: [
          {
            id: "3",
            name: "Header.tsx",
            type: "file",
            content: `import React from 'react';

interface HeaderProps {
  title: string;
}

export const Header: React.FC<HeaderProps> = ({ title }) => {
  return (
    <header className="header">
      <h1>{title}</h1>
    </header>
  );
};

export default Header;`
          },
          {
            id: "4",
            name: "Button.tsx",
            type: "file",
            content: `import React from 'react';

interface ButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary';
}

export const Button: React.FC<ButtonProps> = ({
  children,
  onClick,
  variant = 'primary'
}) => {
  return (
    <button
      className={\`btn btn--\${variant}\`}
      onClick={onClick}
    >
      {children}
    </button>
  );
};

export default Button;`
          },
        ],
      },
      {
        id: "5",
        name: "utils",
        type: "folder",
        children: [
          {
            id: "6",
            name: "helpers.js",
            type: "file",
            content: `// Utility functions for the application

export function formatDate(date) {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(date));
}

export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

export function capitalizeFirst(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}`
          },
          {
            id: "7",
            name: "api.py",
            type: "file",
            content: `# Python API utilities

import requests
import json
from typing import Dict, Any, Optional

class APIClient:
    def __init__(self, base_url: str, api_key: Optional[str] = None):
        self.base_url = base_url
        self.headers = {'Content-Type': 'application/json'}
        if api_key:
            self.headers['Authorization'] = f'Bearer {api_key}'
    
    def get(self, endpoint: str) -> Dict[str, Any]:
        """Make a GET request to the API"""
        response = requests.get(f'{self.base_url}{endpoint}', headers=self.headers)
        response.raise_for_status()
        return response.json()
    
    def post(self, endpoint: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """Make a POST request to the API"""
        response = requests.post(
            f'{self.base_url}{endpoint}',
            headers=self.headers,
            data=json.dumps(data)
        )
        response.raise_for_status()
        return response.json()`
          },
        ],
      },
      {
        id: "8",
        name: "App.tsx",
        type: "file",
        content: `import React from 'react';
import './App.css';
import Header from './components/Header';
import Button from './components/Button';

function App() {
  const handleClick = () => {
    console.log('Button clicked!');
  };

  return (
    <div className="App">
      <Header title="My React App" />
      <main className="main-content">
        <h2>Welcome to the AI Code Editor</h2>
        <p>This is a sample React application with TypeScript support.</p>
        <Button onClick={handleClick} variant="primary">
          Get Started
        </Button>
      </main>
    </div>
  );
}

export default App;`
      },
      {
        id: "9",
        name: "styles.css",
        type: "file",
        content: `/* Global styles for the application */

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto',
    'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans',
    'Helvetica Neue', sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  line-height: 1.6;
  color: #333;
}

.App {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.header {
  background-color: #282c34;
  padding: 1rem 2rem;
  color: white;
}

.header h1 {
  font-size: 1.5rem;
  font-weight: 600;
}

.main-content {
  flex: 1;
  padding: 2rem;
  max-width: 800px;
  margin: 0 auto;
}

.btn {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 0.375rem;
  font-size: 1rem;
  cursor: pointer;
  transition: all 0.2s;
}

.btn--primary {
  background-color: #3b82f6;
  color: white;
}

.btn--primary:hover {
  background-color: #2563eb;
}

.btn--secondary {
  background-color: #6b7280;
  color: white;
}

.btn--secondary:hover {
  background-color: #4b5563;
}`
      },
    ],
  },
  {
    id: "10",
    name: "package.json",
    type: "file",
    content: `{
  "name": "ai-code-editor-demo",
  "version": "1.0.0",
  "description": "AI-powered code editor built with Next.js",
  "main": "index.js",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "jest"
  },
  "keywords": ["react", "typescript", "monaco-editor", "ai"],
  "author": "Your Name",
  "license": "MIT",
  "dependencies": {
    "next": "^15.0.0",
    "react": "^18.0.0",
    "react-dom": "^18.0.0",
    "typescript": "^5.0.0"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "@types/react": "^18.0.0",
    "@types/react-dom": "^18.0.0"
  }
}`
  },
  {
    id: "11",
    name: "README.md",
    type: "file",
    content: `# AI Code Editor

A powerful, AI-integrated code editor built with Next.js, TypeScript, and Monaco Editor.

## Features

- ✨ **Monaco Editor Integration** - Full-featured code editor with syntax highlighting
- 🎨 **Multi-language Support** - JavaScript, TypeScript, Python, HTML, CSS, JSON, and more
- 🌙 **Dark/Light Theme** - Automatic theme switching with system preference
- 📁 **File Explorer** - Browse and manage your project files
- 🤖 **AI Assistant** - Integrated AI chat for coding assistance
- ⌨️ **Keyboard Shortcuts** - Familiar shortcuts for productivity
- 💾 **Auto-save** - Automatic file saving with debouncing
- 📱 **Responsive Design** - Works on desktop, tablet, and mobile

## Getting Started

1. **Install dependencies:**
   \`\`\`bash
   npm install
   \`\`\`

2. **Start the development server:**
   \`\`\`bash
   npm run dev
   \`\`\`

3. **Open your browser:**
   Navigate to [http://localhost:3000](http://localhost:3000)

## Configuration

Copy \`.env.local.example\` to \`.env.local\` and add your API keys:

\`\`\`env
OPENAI_API_KEY=your_openai_api_key_here
ANTHROPIC_API_KEY=your_anthropic_api_key_here
\`\`\`

## Keyboard Shortcuts

- \`Cmd/Ctrl + S\` - Save file
- \`Cmd/Ctrl + P\` - Command palette
- \`Cmd/Ctrl + /\` - Toggle comment
- \`Cmd/Ctrl + D\` - Select next occurrence
- \`Alt + Up/Down\` - Move line up/down

## Tech Stack

- **Framework:** Next.js 15 with App Router
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **UI Components:** shadcn/ui
- **Editor:** Monaco Editor
- **AI Integration:** OpenAI & Anthropic APIs

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License - see the [LICENSE](LICENSE) file for details.`
  },
  {
    id: "12",
    name: "config.html",
    type: "file",
    content: `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AI Code Editor Configuration</title>
    <style>
        body {
            font-family: system-ui, -apple-system, sans-serif;
            max-width: 800px;
            margin: 0 auto;
            padding: 2rem;
            line-height: 1.6;
        }
        .config-section {
            margin-bottom: 2rem;
            padding: 1rem;
            border: 1px solid #e5e7eb;
            border-radius: 0.5rem;
        }
        .config-title {
            font-size: 1.25rem;
            font-weight: 600;
            margin-bottom: 0.5rem;
            color: #1f2937;
        }
        .config-input {
            width: 100%;
            padding: 0.5rem;
            border: 1px solid #d1d5db;
            border-radius: 0.25rem;
            font-family: monospace;
        }
        .save-button {
            background-color: #3b82f6;
            color: white;
            border: none;
            padding: 0.75rem 1.5rem;
            border-radius: 0.375rem;
            cursor: pointer;
            font-weight: 500;
        }
        .save-button:hover {
            background-color: #2563eb;
        }
    </style>
</head>
<body>
    <h1>AI Code Editor Configuration</h1>
    
    <div class="config-section">
        <div class="config-title">OpenAI API Configuration</div>
        <p>Enter your OpenAI API key to enable GPT-based code assistance:</p>
        <input type="text" class="config-input" placeholder="sk-..." id="openai-key">
    </div>
    
    <div class="config-section">
        <div class="config-title">Anthropic API Configuration</div>
        <p>Enter your Anthropic API key to enable Claude-based code assistance:</p>
        <input type="text" class="config-input" placeholder="sk-ant-..." id="anthropic-key">
    </div>
    
    <div class="config-section">
        <div class="config-title">Editor Preferences</div>
        <p>Customize your editor experience:</p>
        <label>
            <input type="checkbox" id="auto-save"> Enable auto-save
        </label><br>
        <label>
            <input type="checkbox" id="word-wrap"> Enable word wrap
        </label><br>
        <label>
            Font size: <input type="number" id="font-size" value="14" min="10" max="24">
        </label>
    </div>
    
    <button class="save-button" onclick="saveConfiguration()">Save Configuration</button>
    
    <script>
        function saveConfiguration() {
            const config = {
                openaiKey: document.getElementById('openai-key').value,
                anthropicKey: document.getElementById('anthropic-key').value,
                autoSave: document.getElementById('auto-save').checked,
                wordWrap: document.getElementById('word-wrap').checked,
                fontSize: document.getElementById('font-size').value
            };
            
            localStorage.setItem('editorConfig', JSON.stringify(config));
            alert('Configuration saved successfully!');
        }
        
        // Load existing configuration
        window.addEventListener('load', function() {
            const config = JSON.parse(localStorage.getItem('editorConfig') || '{}');
            
            if (config.openaiKey) document.getElementById('openai-key').value = config.openaiKey;
            if (config.anthropicKey) document.getElementById('anthropic-key').value = config.anthropicKey;
            if (config.autoSave !== undefined) document.getElementById('auto-save').checked = config.autoSave;
            if (config.wordWrap !== undefined) document.getElementById('word-wrap').checked = config.wordWrap;
            if (config.fontSize) document.getElementById('font-size').value = config.fontSize;
        });
    </script>
</body>
</html>`
  },
]

interface FileTreeItemProps {
  node: FileNode
  level: number
  onSelect: (node: FileNode) => void
  selectedId?: string
}

function FileTreeItem({ node, level, onSelect, selectedId }: FileTreeItemProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  const handleClick = () => {
    if (node.type === "folder") {
      setIsExpanded(!isExpanded)
    } else {
      onSelect(node)
    }
  }

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-1 px-2 py-1 hover:bg-accent cursor-pointer rounded-sm",
          selectedId === node.id && "bg-accent"
        )}
        style={{ paddingLeft: `${level * 12 + 8}px` }}
        onClick={handleClick}
      >
        {node.type === "folder" && (
          <span className="w-4 h-4">
            {isExpanded ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </span>
        )}
        {node.type === "folder" ? (
          <Folder className="w-4 h-4 mr-1" />
        ) : (
          <File className="w-4 h-4 mr-1 ml-4" />
        )}
        <span className="text-sm">{node.name}</span>
      </div>
      {node.type === "folder" && isExpanded && node.children && (
        <div>
          {node.children.map((child) => (
            <FileTreeItem
              key={child.id}
              node={child}
              level={level + 1}
              onSelect={onSelect}
              selectedId={selectedId}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function FileExplorer({ onFileSelect }: { onFileSelect: (file: FileNode) => void }) {
  const [files] = useState<FileNode[]>(initialFiles)
  const [selectedFile, setSelectedFile] = useState<string>()

  const handleFileSelect = (node: FileNode) => {
    setSelectedFile(node.id)
    onFileSelect(node)
  }

  return (
    <div className="h-full flex flex-col bg-background border-r border-border">
      <div className="p-3 border-b border-border flex items-center justify-between">
        <span className="text-sm font-medium">Explorer</span>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" className="h-6 w-6">
            <Plus className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="icon" className="h-6 w-6">
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-2">
          {files.map((node) => (
            <FileTreeItem
              key={node.id}
              node={node}
              level={0}
              onSelect={handleFileSelect}
              selectedId={selectedFile}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  )
}