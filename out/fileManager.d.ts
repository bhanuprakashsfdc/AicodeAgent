import { StorageManager } from './storage';
export declare class FileManager {
    private storage;
    constructor(storage: StorageManager);
    writeCode(filePath: string, code: string): Promise<boolean>;
    readCode(filePath: string): Promise<string | undefined>;
    appendCode(filePath: string, code: string): Promise<boolean>;
    createNewFile(fileName: string, code: string): Promise<boolean>;
    getCurrentFilePath(): Promise<string | undefined>;
    getCurrentFileContent(): Promise<string | undefined>;
    selectFile(): Promise<string | undefined>;
    saveCurrentFile(): Promise<boolean>;
    backupFile(filePath: string): Promise<boolean>;
}
