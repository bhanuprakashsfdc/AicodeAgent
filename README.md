# AICode Agent

A VS Code extension that generates code using OpenRouter AI API and saves it to your project.

## Features

- **AI Code Generation**: Generate code by describing what you need
- **Local Storage**: Generated code is stored locally and persists across sessions
- **History**: View and apply previously generated code
- **File Management**: Write generated code directly to files

## Setup

1. Get an API key from [OpenRouter.ai](https://openrouter.ai)
2. Run the command `AICode: Setup API Key` or press `Ctrl+Shift+P` and type "AICode: Setup"
3. Enter your OpenRouter API key

## Usage

### Generate Code

1. Press `Ctrl+Shift+P` and type "AICode: Generate Code"
2. Describe the code you want to generate
3. The AI will generate the code and display it
4. Click "Apply to File" to save the code

### Commands

- `AICode: Setup API Key` - Configure your OpenRouter API key
- `AICode: Generate Code` - Generate new code
- `AICode: View History` - View previously generated code
- `AICode: Apply Generated Code` - Apply saved code to a file

## Configuration

In VS Code settings:

- `aicode-agent.apiKey` - Your OpenRouter API key
- `aicode-agent.defaultModel` - Default model (default: anthropic/claude-3.5-sonnet)

## Installation

```bash
npm install
npm run compile
vsce package
```

Then install the `.vsix` file in VS Code.