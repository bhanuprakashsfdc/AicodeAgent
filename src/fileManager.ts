import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { StorageManager } from './storage';

export class FileManager {
    private storage: StorageManager;

    constructor(storage: StorageManager) {
        this.storage = storage;
    }

    async writeCode(filePath: string, code: string): Promise<boolean> {
        try {
            const dir = path.dirname(filePath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }

            const exists = fs.existsSync(filePath);
            
            if (exists) {
                const response = await vscode.window.showWarningMessage(
                    `File ${path.basename(filePath)} already exists. Do you want to overwrite it?`,
                    'Overwrite',
                    'Cancel'
                );
                
                if (response !== 'Overwrite') {
                    return false;
                }
            }

            fs.writeFileSync(filePath, code, 'utf8');
            
            const document = await vscode.workspace.openTextDocument(filePath);
            await vscode.window.showTextDocument(document);

            return true;
        } catch (error: any) {
            vscode.window.showErrorMessage(`Error writing file: ${error.message}`);
            return false;
        }
    }

    async readCode(filePath: string): Promise<string | undefined> {
        try {
            if (!fs.existsSync(filePath)) {
                vscode.window.showErrorMessage(`File not found: ${filePath}`);
                return undefined;
            }

            return fs.readFileSync(filePath, 'utf8');
        } catch (error: any) {
            vscode.window.showErrorMessage(`Error reading file: ${error.message}`);
            return undefined;
        }
    }

    async appendCode(filePath: string, code: string): Promise<boolean> {
        try {
            if (!fs.existsSync(filePath)) {
                return await this.writeCode(filePath, code);
            }

            fs.appendFileSync(filePath, '\n' + code, 'utf8');
            
            const document = await vscode.workspace.openTextDocument(filePath);
            await vscode.window.showTextDocument(document);

            return true;
        } catch (error: any) {
            vscode.window.showErrorMessage(`Error appending to file: ${error.message}`);
            return false;
        }
    }

    async createNewFile(fileName: string, code: string): Promise<boolean> {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        
        if (!workspaceFolders || workspaceFolders.length === 0) {
            vscode.window.showErrorMessage('No workspace folder open. Please open a folder first.');
            return false;
        }

        const filePath = path.join(workspaceFolders[0].uri.fsPath, fileName);
        return await this.writeCode(filePath, code);
    }

    async getCurrentFilePath(): Promise<string | undefined> {
        const editor = vscode.window.activeTextEditor;
        if (editor) {
            return editor.document.fileName;
        }
        return undefined;
    }

    async getCurrentFileContent(): Promise<string | undefined> {
        const editor = vscode.window.activeTextEditor;
        if (editor) {
            return editor.document.getText();
        }
        return undefined;
    }

    async selectFile(): Promise<string | undefined> {
        const result = await vscode.window.showOpenDialog({
            canSelectMany: false,
            openLabel: 'Select file'
        });

        if (result && result.length > 0) {
            return result[0].fsPath;
        }
        return undefined;
    }

    async saveCurrentFile(): Promise<boolean> {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showErrorMessage('No active editor.');
            return false;
        }

        return await editor.document.save();
    }

    async backupFile(filePath: string): Promise<boolean> {
        try {
            if (!fs.existsSync(filePath)) {
                vscode.window.showErrorMessage(`File not found: ${filePath}`);
                return false;
            }

            const backupPath = filePath + '.backup.' + Date.now();
            fs.copyFileSync(filePath, backupPath);
            return true;
        } catch (error: any) {
            vscode.window.showErrorMessage(`Error backing up file: ${error.message}`);
            return false;
        }
    }
}