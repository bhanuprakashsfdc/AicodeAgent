import * as vscode from 'vscode';

export class AICodeTreeViewProvider implements vscode.TreeDataProvider<vscode.TreeItem> {
    private _onDidChangeTreeData = new vscode.EventEmitter<vscode.TreeItem | undefined | void>();
    readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

    getTreeItem(element: vscode.TreeItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: vscode.TreeItem): vscode.TreeItem[] {
        const chatItem = new vscode.TreeItem('AI Code Chat', vscode.TreeItemCollapsibleState.None);
        chatItem.command = {
            command: 'aicode-agent.openChat',
            title: 'Open Chat'
        };
        chatItem.iconPath = new vscode.ThemeIcon('comment');
        
        const setupItem = new vscode.TreeItem('Setup API Key', vscode.TreeItemCollapsibleState.None);
        setupItem.command = {
            command: 'aicode-agent.setup',
            title: 'Setup API Key'
        };
        setupItem.iconPath = new vscode.ThemeIcon('key');

        return [chatItem, setupItem];
    }
}