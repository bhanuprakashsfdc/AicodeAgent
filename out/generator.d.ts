import { StorageManager } from './storage';
export declare class AICodeGenerator {
    private storage;
    private defaultModel;
    constructor(storage: StorageManager);
    generate(prompt: string, contextCode?: string, selectedFile?: string): Promise<GeneratedCodeResult | undefined>;
    private buildMessages;
    private callOpenRouter;
    private extractCode;
    testConnection(apiKey: string): Promise<boolean>;
}
interface GeneratedCodeResult {
    prompt: string;
    code: string;
    fileName: string;
    timestamp: number;
}
export {};
