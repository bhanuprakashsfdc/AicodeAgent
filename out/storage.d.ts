import * as vscode from 'vscode';
export declare class StorageManager {
    private context;
    constructor(context: vscode.ExtensionContext);
    saveApiKey(apiKey: string): Promise<void>;
    getApiKey(): Promise<string | undefined>;
    hasApiKey(): Promise<boolean>;
    isApiKeySet(): Promise<boolean>;
    saveGeneratedCode(result: GeneratedCodeResult): Promise<void>;
    getCodeHistory(): Promise<GeneratedCodeItem[]>;
    clearHistory(): Promise<void>;
    getCodeByIndex(index: number): Promise<GeneratedCodeItem | undefined>;
    deleteCodeByIndex(index: number): Promise<void>;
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
export {};
