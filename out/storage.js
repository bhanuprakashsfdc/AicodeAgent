"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StorageManager = void 0;
const API_KEY_KEY = 'aicode-agent-api-key';
const CODE_HISTORY_KEY = 'aicode-agent-code-history';
const MAX_HISTORY_ITEMS = 100;
class StorageManager {
    constructor(context) {
        this.context = context;
    }
    async saveApiKey(apiKey) {
        await this.context.globalState.update(API_KEY_KEY, apiKey);
    }
    async getApiKey() {
        const stored = this.context.globalState.get(API_KEY_KEY);
        if (stored) {
            return stored;
        }
        const envKey = process.env.OPENROUTER_API_KEY;
        if (envKey) {
            return envKey;
        }
        return undefined;
    }
    async hasApiKey() {
        const key = await this.getApiKey();
        return !!key && key.length > 0;
    }
    async isApiKeySet() {
        return this.hasApiKey();
    }
    async saveGeneratedCode(result) {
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
    async getCodeHistory() {
        return this.context.globalState.get(CODE_HISTORY_KEY) || [];
    }
    async clearHistory() {
        await this.context.globalState.update(CODE_HISTORY_KEY, []);
    }
    async getCodeByIndex(index) {
        const history = await this.getCodeHistory();
        return history[index];
    }
    async deleteCodeByIndex(index) {
        const history = await this.getCodeHistory();
        history.splice(index, 1);
        await this.context.globalState.update(CODE_HISTORY_KEY, history);
    }
}
exports.StorageManager = StorageManager;
//# sourceMappingURL=storage.js.map