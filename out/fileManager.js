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
exports.FileManager = void 0;
const vscode = __importStar(require("vscode"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
class FileManager {
    constructor(storage) {
        this.storage = storage;
    }
    async writeCode(filePath, code) {
        try {
            const dir = path.dirname(filePath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            const exists = fs.existsSync(filePath);
            if (exists) {
                const response = await vscode.window.showWarningMessage(`File ${path.basename(filePath)} already exists. Do you want to overwrite it?`, 'Overwrite', 'Cancel');
                if (response !== 'Overwrite') {
                    return false;
                }
            }
            fs.writeFileSync(filePath, code, 'utf8');
            const document = await vscode.workspace.openTextDocument(filePath);
            await vscode.window.showTextDocument(document);
            return true;
        }
        catch (error) {
            vscode.window.showErrorMessage(`Error writing file: ${error.message}`);
            return false;
        }
    }
    async readCode(filePath) {
        try {
            if (!fs.existsSync(filePath)) {
                vscode.window.showErrorMessage(`File not found: ${filePath}`);
                return undefined;
            }
            return fs.readFileSync(filePath, 'utf8');
        }
        catch (error) {
            vscode.window.showErrorMessage(`Error reading file: ${error.message}`);
            return undefined;
        }
    }
    async appendCode(filePath, code) {
        try {
            if (!fs.existsSync(filePath)) {
                return await this.writeCode(filePath, code);
            }
            fs.appendFileSync(filePath, '\n' + code, 'utf8');
            const document = await vscode.workspace.openTextDocument(filePath);
            await vscode.window.showTextDocument(document);
            return true;
        }
        catch (error) {
            vscode.window.showErrorMessage(`Error appending to file: ${error.message}`);
            return false;
        }
    }
    async createNewFile(fileName, code) {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            vscode.window.showErrorMessage('No workspace folder open. Please open a folder first.');
            return false;
        }
        const filePath = path.join(workspaceFolders[0].uri.fsPath, fileName);
        return await this.writeCode(filePath, code);
    }
    async getCurrentFilePath() {
        const editor = vscode.window.activeTextEditor;
        if (editor) {
            return editor.document.fileName;
        }
        return undefined;
    }
    async getCurrentFileContent() {
        const editor = vscode.window.activeTextEditor;
        if (editor) {
            return editor.document.getText();
        }
        return undefined;
    }
    async selectFile() {
        const result = await vscode.window.showOpenDialog({
            canSelectMany: false,
            openLabel: 'Select file'
        });
        if (result && result.length > 0) {
            return result[0].fsPath;
        }
        return undefined;
    }
    async saveCurrentFile() {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showErrorMessage('No active editor.');
            return false;
        }
        return await editor.document.save();
    }
    async backupFile(filePath) {
        try {
            if (!fs.existsSync(filePath)) {
                vscode.window.showErrorMessage(`File not found: ${filePath}`);
                return false;
            }
            const backupPath = filePath + '.backup.' + Date.now();
            fs.copyFileSync(filePath, backupPath);
            return true;
        }
        catch (error) {
            vscode.window.showErrorMessage(`Error backing up file: ${error.message}`);
            return false;
        }
    }
}
exports.FileManager = FileManager;
//# sourceMappingURL=fileManager.js.map