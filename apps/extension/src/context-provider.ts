import * as vscode from 'vscode';
import type { WebSocket } from 'ws';
import type { EditorContext, S2CMessage } from './protocol';

/**
 * Watches the VS Code editor for active file / selection / git branch changes
 * and pushes updates over WebSocket to the PWA.
 */
export class ContextProvider {
  private ws: WebSocket | null = null;
  private disposables: vscode.Disposable[] = [];

  constructor() {
    // Watch active editor changes
    this.disposables.push(
      vscode.window.onDidChangeActiveTextEditor(() => this.push()),
      vscode.window.onDidChangeTextEditorSelection(() => this.push()),
    );
  }

  /** Attach a WebSocket connection — we push context updates to it */
  attachWs(ws: WebSocket): void {
    this.ws = ws;
    // Push immediately on attach
    this.push();
  }

  detachWs(): void {
    this.ws = null;
  }

  /** Get the current editor context snapshot */
  async getContext(): Promise<EditorContext> {
    const editor = vscode.window.activeTextEditor;
    const workspaceFolders = vscode.workspace.workspaceFolders;
    const workspacePath = workspaceFolders?.[0]?.uri.fsPath;

    let activeFile: string | undefined;
    let relativePath: string | undefined;
    let selection: EditorContext['selection'];

    if (editor) {
      activeFile = editor.document.uri.fsPath;
      if (workspacePath && activeFile.startsWith(workspacePath)) {
        relativePath = activeFile.slice(workspacePath.length + 1).replace(/\\/g, '/');
      }

      const sel = editor.selection;
      if (!sel.isEmpty) {
        selection = {
          text: editor.document.getText(sel),
          startLine: sel.start.line + 1,
          endLine: sel.end.line + 1,
        };
      }
    }

    const openFiles = vscode.window.tabGroups.all
      .flatMap(g => g.tabs)
      .filter(t => t.input instanceof vscode.TabInputText)
      .map(t => (t.input as vscode.TabInputText).uri.fsPath);

    const gitBranch = await this.getGitBranch(workspacePath);

    return {
      activeFile,
      relativePath,
      selection,
      openFiles,
      workspaceName: workspaceFolders?.[0]?.name,
      gitBranch,
    };
  }

  private async push(): Promise<void> {
    if (!this.ws || this.ws.readyState !== this.ws.OPEN) return;
    try {
      const ctx = await this.getContext();
      const msg: S2CMessage = { type: 'context.update', payload: ctx };
      this.ws.send(JSON.stringify(msg));
    } catch {
      // Ignore errors during push
    }
  }

  private async getGitBranch(cwd?: string): Promise<string | undefined> {
    if (!cwd) return undefined;
    try {
      const gitExtension = vscode.extensions.getExtension('vscode.git')?.exports;
      const api = gitExtension?.getAPI?.(1);
      const repo = api?.repositories?.find(
        (r: { rootUri: vscode.Uri }) => r.rootUri.fsPath === cwd,
      );
      return repo?.state?.HEAD?.name;
    } catch {
      return undefined;
    }
  }

  dispose(): void {
    this.disposables.forEach(d => d.dispose());
  }
}
