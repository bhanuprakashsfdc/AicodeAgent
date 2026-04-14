"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const generator_1 = require("./generator");
const storage_1 = require("./storage");
const fileManager_1 = require("./fileManager");
const treeView_1 = require("./treeView");
let generator;
let storage;
let fileManager;
let chatPanel;
let lastGeneratedCode;
function activate(context) {
    storage = new storage_1.StorageManager(context);
    generator = new generator_1.AICodeGenerator(storage);
    fileManager = new fileManager_1.FileManager(storage);
    const treeViewProvider = new treeView_1.AICodeTreeViewProvider();
    context.subscriptions.push(vscode.window.registerTreeDataProvider('aicode-agent-view', treeViewProvider));
    const openChatCommand = vscode.commands.registerCommand('aicode-agent.openChat', async () => {
        await showChatPanel();
    });
    const setupCommand = vscode.commands.registerCommand('aicode-agent.setup', async () => {
        await setupApiKey();
    });
    const generateCommand = vscode.commands.registerCommand('aicode-agent.generate', async () => {
        await generateCodeInline();
    });
    const generateChatCommand = vscode.commands.registerCommand('aicode-agent.generateChat', async () => {
        await showChatPanel();
    });
    const generateAtCursorCommand = vscode.commands.registerCommand('aicode-agent.generateAtCursor', async () => {
        await generateCodeAtCursor();
    });
    const viewHistoryCommand = vscode.commands.registerCommand('aicode-agent.viewHistory', async () => {
        await viewHistory();
    });
    const applyCodeCommand = vscode.commands.registerCommand('aicode-agent.applyCode', async (item) => {
        await applyCode(item);
    });
    const autoUpdateCommand = vscode.commands.registerCommand('aicode-agent.autoUpdate', async () => {
        await autoUpdateFile();
    });
    context.subscriptions.push(openChatCommand, setupCommand, generateCommand, generateChatCommand, generateAtCursorCommand, viewHistoryCommand, applyCodeCommand, autoUpdateCommand);
    vscode.window.showInformationMessage('AICode Agent activated! Run "AICode: Setup API Key" to configure.');
}
async function setupApiKey() {
    const apiKey = await vscode.window.showInputBox({
        prompt: 'Enter your OpenRouter API Key',
        password: true,
        placeHolder: 'sk-or-...'
    });
    if (apiKey) {
        await storage.saveApiKey(apiKey);
        vscode.window.showInformationMessage('API Key saved successfully!');
    }
}
async function generateCodeInline() {
    const apiKey = await storage.getApiKey();
    if (!apiKey) {
        const response = await vscode.window.showInformationMessage('API Key not configured. Would you like to set it up now?', 'Yes', 'No');
        if (response === 'Yes') {
            await setupApiKey();
        }
        return;
    }
    const prompt = await vscode.window.showInputBox({
        prompt: 'Describe what code you want to generate',
        placeHolder: 'e.g., Create a function to sort an array'
    });
    if (!prompt) {
        return;
    }
    await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: 'Generating code...'
    }, async () => {
        const result = await generator.generate(prompt, '', '');
        if (result) {
            await storage.saveGeneratedCode(result);
            lastGeneratedCode = result;
            await showCodePreview(result);
        }
    });
}
async function generateCodeAtCursor() {
    const apiKey = await storage.getApiKey();
    if (!apiKey) {
        await setupApiKey();
        return;
    }
    const activeEditor = vscode.window.activeTextEditor;
    if (!activeEditor) {
        vscode.window.showErrorMessage('No active editor found.');
        return;
    }
    const selection = activeEditor.selection;
    const selectedText = activeEditor.document.getText(selection);
    const prompt = await vscode.window.showInputBox({
        prompt: 'Describe what code you want to generate',
        placeHolder: selectedText ? 'Modify the selected code...' : 'Create new code...'
    });
    if (!prompt) {
        return;
    }
    const contextCode = selectedText || activeEditor.document.getText();
    const fileName = activeEditor.document.fileName;
    await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: 'Generating code...'
    }, async () => {
        const result = await generator.generate(prompt, contextCode, fileName);
        if (result) {
            await storage.saveGeneratedCode(result);
            lastGeneratedCode = result;
            const applyChoice = await vscode.window.showInformationMessage('Code generated! Apply to selection?', 'Replace Selection', 'Insert at Cursor', 'Show Preview');
            if (applyChoice === 'Replace Selection' || applyChoice === 'Insert at Cursor') {
                await activeEditor.edit((editBuilder) => {
                    if (applyChoice === 'Replace Selection' && !selection.isEmpty) {
                        editBuilder.replace(selection, result.code);
                    }
                    else {
                        const pos = applyChoice === 'Replace Selection' ? selection.start : activeEditor.selection.active;
                        editBuilder.insert(pos, result.code);
                    }
                });
                vscode.window.showInformationMessage('Code applied!');
            }
            else if (applyChoice === 'Show Preview') {
                await showCodePreview(result);
            }
        }
    });
}
async function showCodePreview(result) {
    const panel = vscode.window.createWebviewPanel('aicode-preview', 'AI Generated Code', vscode.ViewColumn.Two, { enableCommandUris: true });
    panel.webview.html = getPreviewHtml(result);
}
function getPreviewHtml(result) {
    return `<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: var(--vscode-font-family); padding: 20px; background: var(--vscode-editor-background); color: var(--vscode-editor-foreground); }
        pre { background: var(--vscode-editor-background); padding: 15px; border: 1px solid var(--vscode-focusBorder); border-radius: 5px; overflow: auto; white-space: pre-wrap; }
        button { background: var(--vscode-button-background); color: var(--vscode-button-foreground); border: none; padding: 8px 16px; cursor: pointer; margin: 5px; border-radius: 3px; }
        .success { color: #4ec9b0; }
        .prompt { color: #9cdcfe; }
    </style>
</head>
<body>
    <h2>Generated Code</h2>
    <p class="prompt"><strong>Prompt:</strong> ${escapeHtml(result.prompt)}</p>
    <p class="success">✓ Code generated successfully!</p>
    <pre><code>${escapeHtml(result.code)}</code></pre>
    <div>
        <button onclick="applyToFile()">Apply to File</button>
        <button onclick="copyCode()">Copy Code</button>
    </div>
    <script>
        const vscode = acquireVsCodeApi();
        
        function copyCode() {
            navigator.clipboard.writeText(${JSON.stringify(result.code)});
            alert('Code copied!');
        }
        
        function applyToFile() {
            vscode.postMessage({ command: 'applyToFile', code: ${JSON.stringify(result.code)} });
        }
    </script>
</body>
</html>`;
}
async function showChatPanel() {
    if (chatPanel) {
        chatPanel.reveal();
        return;
    }
    chatPanel = vscode.window.createWebviewPanel('aicode-chat', 'AI Code Chat', vscode.ViewColumn.One, {});
    const history = await storage.getCodeHistory();
    chatPanel.webview.html = getChatHtml(history);
    chatPanel.webview.onDidReceiveMessage(async (message) => {
        if (message.command === 'generate') {
            await handleChatGenerate(message.prompt, message.context);
        }
        else if (message.command === 'clear') {
            await storage.clearHistory();
            chatPanel.webview.html = getChatHtml([]);
        }
        else if (message.command === 'loadHistory') {
            const history = await storage.getCodeHistory();
            chatPanel.webview.html = getChatHtml(history);
        }
        else if (message.command === 'openSettings') {
            await setupApiKey();
        }
        else if (message.command === 'codeGenerated') {
            const history = await storage.getCodeHistory();
            chatPanel.webview.html = getChatHtml(history);
        }
    });
}
function getChatHtml(history) {
    const historyItems = history.slice(0, 20).map((item, i) => `<div class="history-item" onclick="loadItem(${i})">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
            </svg>
            <div class="history-text">
                <div class="history-prompt">${escapeHtml(item.prompt.substring(0, 40))}${item.prompt.length > 40 ? '...' : ''}</div>
                <div class="history-time">${new Date(item.timestamp).toLocaleDateString()}</div>
            </div>
        </div>`).join('');
    return `<!DOCTYPE html>
<html>
<head>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: var(--vscode-font-family); display: flex; height: 100vh; background: var(--vscode-editor-background); color: var(--vscode-editor-foreground); }
        
        .sidebar {
            width: 260px;
            background: var(--vscode-sideBar-background);
            border-right: 1px solid var(--vscode-focusBorder);
            display: flex;
            flex-direction: column;
            padding: 12px;
        }
        
        .sidebar-header {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 12px;
            margin-bottom: 12px;
            border-bottom: 1px solid var(--vscode-focusBorder);
        }
        
        .sidebar-header svg {
            color: #7c3aed;
        }
        
        .sidebar-header span {
            font-weight: 600;
            font-size: 14px;
        }
        
        .new-chat-btn {
            display: flex;
            align-items: center;
            gap: 8px;
            width: 100%;
            padding: 12px;
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: 1px solid var(--vscode-focusBorder);
            border-radius: 6px;
            cursor: pointer;
            font-size: 13px;
            margin-bottom: 12px;
            transition: all 0.2s;
        }
        
        .new-chat-btn:hover {
            background: var(--vscode-button-hoverBackground);
        }
        
        .history-section {
            flex: 1;
            overflow-y: auto;
        }
        
        .history-section-title {
            font-size: 11px;
            text-transform: uppercase;
            color: #888;
            padding: 8px 12px;
            font-weight: 500;
        }
        
        .history-item {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px 12px;
            border-radius: 6px;
            cursor: pointer;
            margin-bottom: 4px;
            transition: background 0.15s;
        }
        
        .history-item:hover {
            background: var(--vscode-button-background);
        }
        
        .history-item svg {
            flex-shrink: 0;
            color: #888;
        }
        
        .history-text {
            overflow: hidden;
        }
        
        .history-prompt {
            font-size: 13px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        
        .history-time {
            font-size: 11px;
            color: #666;
            margin-top: 2px;
        }
        
        .sidebar-footer {
            padding: 12px;
            border-top: 1px solid var(--vscode-focusBorder);
            display: flex;
            align-items: center;
            gap: 8px;
        }
        
        .settings-btn {
            display: flex;
            align-items: center;
            gap: 8px;
            width: 100%;
            padding: 8px 12px;
            background: transparent;
            border: none;
            border-radius: 6px;
            cursor: pointer;
            color: var(--vscode-editor-foreground);
            font-size: 13px;
        }
        
        .settings-btn:hover {
            background: var(--vscode-button-background);
        }
        
        .main {
            flex: 1;
            display: flex;
            flex-direction: column;
            background: var(--vscode-editor-background);
        }
        
        .chat-header {
            padding: 16px 24px;
            border-bottom: 1px solid var(--vscode-focusBorder);
            display: flex;
            align-items: center;
            justify-content: space-between;
        }
        
        .chat-header h2 {
            font-size: 16px;
            font-weight: 500;
        }
        
        .clear-btn {
            background: transparent;
            border: 1px solid var(--vscode-focusBorder);
            padding: 6px 12px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 12px;
            color: var(--vscode-editor-foreground);
        }
        
        .clear-btn:hover {
            background: var(--vscode-button-background);
        }
        
        .messages {
            flex: 1;
            overflow-y: auto;
            padding: 20px 24px;
            display: flex;
            flex-direction: column;
            gap: 20px;
        }
        
        .message {
            display: flex;
            gap: 12px;
            max-width: 800px;
        }
        
        .message.user {
            flex-direction: row-reverse;
        }
        
        .message-icon {
            width: 32px;
            height: 32px;
            border-radius: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }
        
        .message.user .message-icon {
            background: #7c3aed;
        }
        
        .message.assistant .message-icon {
            background: #10b981;
        }
        
        .message-content {
            flex: 1;
        }
        
        .message.user .message-content {
            text-align: right;
        }
        
        .message-text {
            padding: 12px 16px;
            border-radius: 12px;
            font-size: 14px;
            line-height: 1.5;
        }
        
        .message.user .message-text {
            background: var(--vscode-button-background);
        }
        
        .message.assistant .message-text {
            background: var(--vscode-editor-background);
            border: 1px solid var(--vscode-focusBorder);
        }
        
        .code-block {
            margin-top: 12px;
            background: var(--vscode-editor-background);
            border: 1px solid var(--vscode-focusBorder);
            border-radius: 8px;
            overflow: hidden;
        }
        
        .code-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 8px 12px;
            background: var(--vscode-button-background);
            border-bottom: 1px solid var(--vscode-focusBorder);
        }
        
        .code-lang {
            font-size: 11px;
            color: #888;
            text-transform: uppercase;
        }
        
        .copy-btn {
            background: transparent;
            border: none;
            color: #888;
            cursor: pointer;
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 12px;
        }
        
        .copy-btn:hover {
            background: var(--vscode-focusBorder);
            color: var(--vscode-editor-foreground);
        }
        
        .code-content {
            padding: 12px;
            font-family: var(--vscode-editor-font-family);
            font-size: 13px;
            line-height: 1.5;
            overflow-x: auto;
            white-space: pre;
        }
        
        .empty-state {
            flex: 1;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            color: #888;
            padding: 40px;
        }
        
        .empty-state svg {
            width: 64px;
            height: 64px;
            margin-bottom: 16px;
            opacity: 0.5;
        }
        
        .empty-state h3 {
            font-size: 18px;
            margin-bottom: 8px;
            color: var(--vscode-editor-foreground);
        }
        
        .empty-state p {
            font-size: 14px;
        }
        
        .input-area {
            padding: 20px 24px;
            border-top: 1px solid var(--vscode-focusBorder);
            background: var(--vscode-editor-background);
        }
        
        .input-wrapper {
            display: flex;
            gap: 12px;
            background: var(--vscode-editor-background);
            border: 1px solid var(--vscode-focusBorder);
            border-radius: 12px;
            padding: 12px;
        }
        
        .input-wrapper:focus-within {
            border-color: #7c3aed;
        }
        
        textarea {
            flex: 1;
            background: transparent;
            border: none;
            color: var(--vscode-editor-foreground);
            font-family: var(--vscode-font-family);
            font-size: 14px;
            resize: none;
            outline: none;
            min-height: 24px;
            max-height: 200px;
        }
        
        textarea::placeholder {
            color: #888;
        }
        
        .send-btn {
            background: #7c3aed;
            color: white;
            border: none;
            padding: 8px 16px;
            border-radius: 8px;
            cursor: pointer;
            font-size: 14px;
            font-weight: 500;
            transition: background 0.2s;
        }
        
        .send-btn:hover {
            background: #6d28d9;
        }
        
        .send-btn:disabled {
            background: #888;
            cursor: not-allowed;
        }
        
        .typing-indicator {
            display: flex;
            gap: 4px;
            padding: 12px 16px;
        }
        
        .typing-indicator span {
            width: 8px;
            height: 8px;
            background: #888;
            border-radius: 50%;
            animation: bounce 1.4s infinite ease-in-out;
        }
        
        .typing-indicator span:nth-child(1) { animation-delay: 0s; }
        .typing-indicator span:nth-child(2) { animation-delay: 0.2s; }
        .typing-indicator span:nth-child(3) { animation-delay: 0.4s; }
        
        @keyframes bounce {
            0%, 80%, 100% { transform: scale(0.6); opacity: 0.5; }
            40% { transform: scale(1); opacity: 1; }
        }
    </style>
</head>
<body>
    <div class="sidebar">
        <div class="sidebar-header">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
                <path d="M2 17l10 5 10-5"></path>
                <path d="M2 12l10 5 10-5"></path>
            </svg>
            <span>AICode Agent</span>
        </div>
        
        <button class="new-chat-btn" onclick="newChat()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            New Chat
        </button>
        
        <div class="history-section">
            <div class="history-section-title">Recent Chats</div>
            ${historyItems || '<p style="padding: 12px; color: #666; font-size: 12px;">No chats yet</p>'}
        </div>
        
        <div class="sidebar-footer">
            <button class="settings-btn" onclick="openSettings()">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="3"></circle>
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                </svg>
                Settings
            </button>
        </div>
    </div>
    
    <div class="main">
        <div class="chat-header">
            <h2>AI Code Assistant</h2>
            <button class="clear-btn" onclick="clearHistory()">Clear History</button>
        </div>
        
        <div class="messages" id="messages">
            <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
                    <path d="M2 17l10 5 10-5"></path>
                    <path d="M2 12l10 5 10-5"></path>
                </svg>
                <h3>Start a new conversation</h3>
                <p>Describe what code you want to generate or ask a question.</p>
            </div>
        </div>
        
        <div class="input-area">
            <div class="input-wrapper">
                <textarea id="prompt" placeholder="Ask anything or describe the code you want to generate..." rows="1" onkeydown="handleKeyDown(event)"></textarea>
                <button class="send-btn" onclick="generate()">Send</button>
            </div>
        </div>
    </div>
    
    <script>
        const vscode = acquireVsCodeApi();
        let currentMessages = [];
        
        function handleKeyDown(event) {
            if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                generate();
            }
        }
        
        function newChat() {
            document.getElementById('messages').innerHTML = \`
                <div class="empty-state">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
                        <path d="M2 17l10 5 10-5"></path>
                        <path d="M2 12l10 5 10-5"></path>
                    </svg>
                    <h3>Start a new conversation</h3>
                    <p>Describe what code you want to generate or ask a question.</p>
                </div>
            \`;
            currentMessages = [];
        }
        
        async function generate() {
            const prompt = document.getElementById('prompt').value;
            if (!prompt.trim()) return;
            
            document.getElementById('prompt').value = '';
            currentMessages.push({ role: 'user', content: prompt });
            renderMessages();
            
            const messagesContainer = document.getElementById('messages');
            messagesContainer.innerHTML += \`
                <div class="message assistant">
                    <div class="message-icon">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
                            <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
                            <path d="M2 17l10 5 10-5"></path>
                            <path d="M2 12l10 5 10-5"></path>
                        </svg>
                    </div>
                    <div class="message-content">
                        <div class="typing-indicator">
                            <span></span><span></span><span></span>
                        </div>
                    </div>
                </div>
            \`;
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
            
            vscode.postMessage({ command: 'generate', prompt });
        }
        
        function renderMessages() {
            const messagesContainer = document.getElementById('messages');
            messagesContainer.innerHTML = currentMessages.map(msg => {
                let content = \`<div class="message-text">\${escapeHtml(msg.content)}</div>\`;
                if (msg.code) {
                    content += \`
                        <div class="code-block">
                            <div class="code-header">
                                <span class="code-lang">javascript</span>
                                <button class="copy-btn" onclick="copyCode(this, \${JSON.stringify(msg.code).replace(/'/g, "\\\\'")})">Copy</button>
                            </div>
                            <div class="code-content">\${escapeHtml(msg.code)}</div>
                        </div>
                    \`;
                }
                return \`
                    <div class="message \${msg.role}">
                        <div class="message-icon">
                            \${msg.role === 'user' 
                                ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>'
                                : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"></path><path d="M2 17l10 5 10-5"></path><path d="M2 12l10 5 10-5"></path></svg>'
                            }
                        </div>
                        <div class="message-content">
                            \${content}
                        </div>
                    </div>
                \`;
            }).join('');
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }
        
        function copyCode(btn, code) {
            navigator.clipboard.writeText(code);
            btn.textContent = 'Copied!';
            setTimeout(() => btn.textContent = 'Copy', 2000);
        }
        
        function loadItem(index) {
            vscode.postMessage({ command: 'loadHistory', index });
        }
        
        function clearHistory() {
            vscode.postMessage({ command: 'clear' });
        }
        
        function openSettings() {
            vscode.postMessage({ command: 'openSettings' });
        }
        
        function escapeHtml(text) {
            return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        }
        
        window.addEventListener('message', function(event) {
            const message = event.data;
            if (message.command === 'codeGenerated' && message.result) {
                currentMessages.push({ 
                    role: 'assistant', 
                    content: message.result.prompt,
                    code: message.result.code
                });
                renderMessages();
            }
        });
    </script>
</body>
</html>`;
}
async function handleChatGenerate(prompt, context) {
    const apiKey = await storage.getApiKey();
    if (!apiKey) {
        await setupApiKey();
        return;
    }
    const activeEditor = vscode.window.activeTextEditor;
    let contextCode = context;
    if (!contextCode && activeEditor) {
        contextCode = activeEditor.document.getText(activeEditor.selection) || activeEditor.document.getText();
    }
    const result = await generator.generate(prompt, contextCode, activeEditor?.document.fileName || '');
    if (result) {
        await storage.saveGeneratedCode(result);
        lastGeneratedCode = result;
        if (chatPanel) {
            chatPanel.webview.postMessage({ command: 'codeGenerated', result });
            const applyChoice = await vscode.window.showInformationMessage('Code generated! Apply to cursor?', 'Replace Selection', 'Insert at Cursor');
            if (activeEditor) {
                if (applyChoice === 'Replace Selection' && !activeEditor.selection.isEmpty) {
                    await activeEditor.edit((editBuilder) => {
                        editBuilder.replace(activeEditor.selection, result.code);
                    });
                }
                else if (applyChoice === 'Insert at Cursor') {
                    await activeEditor.edit((editBuilder) => {
                        editBuilder.insert(activeEditor.selection.active, result.code);
                    });
                }
            }
            const history = await storage.getCodeHistory();
            chatPanel.webview.html = getChatHtml(history);
        }
    }
}
async function viewHistory() {
    const history = await storage.getCodeHistory();
    if (history.length === 0) {
        vscode.window.showInformationMessage('No generated code history found.');
        return;
    }
    const items = history.map((item, index) => ({
        label: `${index + 1}. ${item.prompt.substring(0, 50)}...`,
        description: new Date(item.timestamp).toLocaleString(),
        item: item
    }));
    const selected = await vscode.window.showQuickPick(items, {
        placeHolder: 'Select generated code to view or apply'
    });
    if (selected) {
        await showCodePreview(selected.item);
    }
}
async function applyCode(item) {
    const codeItem = item || lastGeneratedCode;
    if (!codeItem) {
        vscode.window.showInformationMessage('No generated code to apply.');
        return;
    }
    const targetPath = await vscode.window.showInputBox({
        prompt: 'Enter the file path to apply code',
        value: codeItem.fileName || ''
    });
    if (targetPath) {
        const success = await fileManager.writeCode(targetPath, codeItem.code);
        if (success) {
            vscode.window.showInformationMessage(`Code applied to ${targetPath}`);
        }
    }
}
async function autoUpdateFile() {
    if (!lastGeneratedCode) {
        vscode.window.showInformationMessage('No generated code to apply. Generate code first.');
        return;
    }
    const activeEditor = vscode.window.activeTextEditor;
    if (!activeEditor) {
        vscode.window.showErrorMessage('No active editor found.');
        return;
    }
    const filePath = activeEditor.document.fileName;
    const applyChoice = await vscode.window.showInformationMessage(`Apply last generated code to ${filePath}?`, 'Replace File', 'Insert at Cursor');
    if (applyChoice === 'Replace File') {
        const fullDoc = await vscode.workspace.openTextDocument(filePath);
        await vscode.window.showTextDocument(fullDoc);
        const editor = vscode.window.activeTextEditor;
        if (editor) {
            const fullRange = new vscode.Range(editor.document.positionAt(0), editor.document.positionAt(editor.document.getText().length));
            await editor.edit((editBuilder) => {
                editBuilder.replace(fullRange, lastGeneratedCode.code);
            });
        }
    }
    else if (applyChoice === 'Insert at Cursor') {
        await activeEditor.edit((editBuilder) => {
            editBuilder.insert(activeEditor.selection.active, lastGeneratedCode.code);
        });
    }
    vscode.window.showInformationMessage('Code auto-updated!');
}
function escapeHtml(text) {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
function deactivate() {
    if (chatPanel) {
        chatPanel.dispose();
    }
}
//# sourceMappingURL=extension.js.map