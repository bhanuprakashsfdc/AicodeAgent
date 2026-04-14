import * as vscode from 'vscode';

const API_KEY_KEY = 'aicode-agent-api-key';
const CODE_HISTORY_KEY = 'aicode-agent-code-history';
const MAX_HISTORY_ITEMS = 100;

export class StorageManager {
    private context: vscode.ExtensionContext;

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
    }

    async saveApiKey(apiKey: string): Promise<void> {
        await this.context.globalState.update(API_KEY_KEY, apiKey);
    }

    async getApiKey(): Promise<string | undefined> {
        const stored = this.context.globalState.get<string>(API_KEY_KEY);
        if (stored) {
            return stored;
        }
        const envKey = process.env.OPENROUTER_API_KEY;
        if (envKey) {
            return envKey;
        }
        return undefined;
    }

    async hasApiKey(): Promise<boolean> {
        const key = await this.getApiKey();
        return !!key && key.length > 0;
    }

    async isApiKeySet(): Promise<boolean> {
        return this.hasApiKey();
    }

    async saveGeneratedCode(result: GeneratedCodeResult): Promise<void> {
        const history = await this.getCodeHistory();
        
        history.unshift({
            prompt: result.prompt,
            code: result.code,
            fileName: result.fileName,
            timestamp: result.timestamp || Date.now()
        });

        if (history.length > MAX_HISTORY_ITEMS) {
            history.splice(MAX_HISTORY_ITEMS);
        }

        await this.context.globalState.update(CODE_HISTORY_KEY, history);
    }

    async getCodeHistory(): Promise<GeneratedCodeItem[]> {
        return this.context.globalState.get<GeneratedCodeItem[]>(CODE_HISTORY_KEY) || [];
    }

    async clearHistory(): Promise<void> {
        await this.context.globalState.update(CODE_HISTORY_KEY, []);
    }

    async getCodeByIndex(index: number): Promise<GeneratedCodeItem | undefined> {
        const history = await this.getCodeHistory();
        return history[index];
    }

    async deleteCodeByIndex(index: number): Promise<void> {
        const history = await this.getCodeHistory();
        history.splice(index, 1);
        await this.context.globalState.update(CODE_HISTORY_KEY, history);
    }
}

interface GeneratedCodeItem {
    prompt: string;
    code: string;
    fileName: string;
    timestamp: number;
}

interface GeneratedCodeResult {
    prompt: string;
    code: string;
    fileName: string;
    timestamp: number;
}