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
exports.AICodeGenerator = void 0;
const vscode = __importStar(require("vscode"));
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
class AICodeGenerator {
    constructor(storage) {
        this.defaultModel = 'anthropic/claude-3.5-sonnet';
        this.storage = storage;
    }
    async generate(prompt, contextCode = '', selectedFile = '') {
        const apiKey = await this.storage.getApiKey();
        if (!apiKey) {
            vscode.window.showErrorMessage('API Key not configured.');
            return;
        }
        const config = vscode.workspace.getConfiguration('aicode-agent');
        const model = config.get('defaultModel') || this.defaultModel;
        const messages = this.buildMessages(prompt, contextCode, selectedFile);
        try {
            const response = await this.callOpenRouter(apiKey, model, messages);
            const code = this.extractCode(response);
            if (code) {
                return {
                    prompt,
                    code,
                    fileName: selectedFile,
                    timestamp: Date.now()
                };
            }
            else {
                vscode.window.showErrorMessage('No code was generated. Please try a different prompt.');
                return undefined;
            }
        }
        catch (error) {
            vscode.window.showErrorMessage(`Error generating code: ${error.message}`);
            return undefined;
        }
    }
    buildMessages(prompt, contextCode, selectedFile) {
        const messages = [];
        if (contextCode || selectedFile) {
            messages.push({
                role: 'system',
                content: 'You are a code generation assistant. Generate code based on the user\'s request. Always respond with only the code, no explanations.'
            });
            if (contextCode) {
                messages.push({
                    role: 'user',
                    content: `Context from current file:\n\`\`\`\n${contextCode}\n\`\`\``
                });
            }
            if (selectedFile) {
                messages.push({
                    role: 'user',
                    content: `File being edited: ${selectedFile}`
                });
            }
        }
        else {
            messages.push({
                role: 'system',
                content: 'You are a code generation assistant. Generate code based on the user\'s request. Always respond with only the code, no explanations or markdown unless asked.'
            });
        }
        messages.push({
            role: 'user',
            content: prompt
        });
        return messages;
    }
    async callOpenRouter(apiKey, model, messages) {
        const response = await fetch(OPENROUTER_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
                'HTTP-Referer': 'https://vscode.dev',
                'X-Title': 'AICode Agent'
            },
            body: JSON.stringify({
                model,
                messages,
                max_tokens: 8000,
                temperature: 0.7
            })
        });
        if (!response.ok) {
            const error = await response.text();
            throw new Error(`API Error: ${response.status} - ${error}`);
        }
        const data = await response.json();
        if (data.choices && data.choices[0]) {
            return data.choices[0].message.content;
        }
        throw new Error('Invalid response from API');
    }
    extractCode(response) {
        let code = response.trim();
        const codeBlockMatch = code.match(/```(?:\w+)?\n([\s\S]*?)```/);
        if (codeBlockMatch) {
            code = codeBlockMatch[1].trim();
        }
        code = code.replace(/^```[\s\S]*?```/g, '').trim();
        return code;
    }
    async testConnection(apiKey) {
        try {
            await this.callOpenRouter(apiKey, this.defaultModel, [
                { role: 'user', content: 'Hi' }
            ]);
            return true;
        }
        catch {
            return false;
        }
    }
}
exports.AICodeGenerator = AICodeGenerator;
//# sourceMappingURL=generator.js.map