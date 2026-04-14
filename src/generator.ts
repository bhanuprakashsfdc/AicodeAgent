import * as vscode from 'vscode';
import { StorageManager } from './storage';

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

export class AICodeGenerator {
    private storage: StorageManager;
    private defaultModel = 'anthropic/claude-3.5-sonnet';

    constructor(storage: StorageManager) {
        this.storage = storage;
    }

    async generate(
        prompt: string,
        contextCode: string = '',
        selectedFile: string = ''
    ): Promise<GeneratedCodeResult | undefined> {
        const apiKey = await this.storage.getApiKey();
        if (!apiKey) {
            vscode.window.showErrorMessage('API Key not configured.');
            return;
        }

        const config = vscode.workspace.getConfiguration('aicode-agent');
        const model = config.get<string>('defaultModel') || this.defaultModel;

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
            } else {
                vscode.window.showErrorMessage('No code was generated. Please try a different prompt.');
                return undefined;
            }
        } catch (error: any) {
            vscode.window.showErrorMessage(`Error generating code: ${error.message}`);
            return undefined;
        }
    }

    private buildMessages(
        prompt: string,
        contextCode: string,
        selectedFile: string
    ): any[] {
        const messages: any[] = [];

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
        } else {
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

    private async callOpenRouter(
        apiKey: string,
        model: string,
        messages: any[]
    ): Promise<string> {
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

        interface ApiResponse {
            choices?: Array<{ message: { content: string } }>;
        }
        
        const data = await response.json() as ApiResponse;
        
        if (data.choices && data.choices[0]) {
            return data.choices[0].message.content;
        }
        
        throw new Error('Invalid response from API');
    }

    private extractCode(response: string): string {
        let code = response.trim();

        const codeBlockMatch = code.match(/```(?:\w+)?\n([\s\S]*?)```/);
        if (codeBlockMatch) {
            code = codeBlockMatch[1].trim();
        }

        code = code.replace(/^```[\s\S]*?```/g, '').trim();

        return code;
    }

    async testConnection(apiKey: string): Promise<boolean> {
        try {
            await this.callOpenRouter(apiKey, this.defaultModel, [
                { role: 'user', content: 'Hi' }
            ]);
            return true;
        } catch {
            return false;
        }
    }
}

interface GeneratedCodeResult {
    prompt: string;
    code: string;
    fileName: string;
    timestamp: number;
}