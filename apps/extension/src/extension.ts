import * as vscode from 'vscode';
import * as QRCode from 'qrcode';
import { WsServer } from './ws-server';
import { PtyManager } from './pty-manager';
import { CopilotProxy } from './copilot-proxy';
import { ContextProvider } from './context-provider';
import { GitRunner } from './git-runner';
import { getPublicWsUrl } from './tunnel-uri';

let wsServer: WsServer | null = null;
let contextProvider: ContextProvider | null = null;

export async function activate(ctx: vscode.ExtensionContext): Promise<void> {
  console.log('[MobileBridge] Activating...');

  // Initialise modules
  const cwd =
    vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ??
    process.env.HOME ??
    '/';
  const ptyManager = new PtyManager();
  const copilotProxy = new CopilotProxy();
  const gitRunner = new GitRunner(cwd);
  contextProvider = new ContextProvider();
  wsServer = new WsServer(ptyManager, copilotProxy, contextProvider, gitRunner);

  // Start WS server on a random free port
  const port = await wsServer.start();
  console.log(`[MobileBridge] WS server listening on port ${port}`);

  // Expose the port through the tunnel relay → public WSS URL
  let publicUrl: string;
  try {
    publicUrl = await getPublicWsUrl(port);
  } catch (err) {
    // If asExternalUri fails (e.g., running locally not via tunnel), fall back to localhost
    publicUrl = `ws://localhost:${port}`;
    console.warn('[MobileBridge] asExternalUri failed, using localhost:', err);
  }

  console.log(`[MobileBridge] Public WS URL: ${publicUrl}`);

  // Persist URL so the user can retrieve it later
  await ctx.globalState.update('bridgeWsUrl', publicUrl);

  // Register commands
  ctx.subscriptions.push(
    vscode.commands.registerCommand('mobileTunnel.copyUrl', async () => {
      await vscode.env.clipboard.writeText(publicUrl);
      vscode.window.showInformationMessage('Mobile Bridge URL copied to clipboard!');
    }),
    vscode.commands.registerCommand('mobileTunnel.showQR', async () => {
      await showQrCodePanel(ctx, publicUrl);
    }),
  );

  // Show notification with actions
  const action = await vscode.window.showInformationMessage(
    `📱 Mobile Bridge active`,
    { modal: false },
    'Copy URL',
    'Show QR',
  );

  if (action === 'Copy URL') {
    await vscode.env.clipboard.writeText(publicUrl);
    vscode.window.showInformationMessage('URL copied!');
  } else if (action === 'Show QR') {
    await showQrCodePanel(ctx, publicUrl);
  }

  // Register the server for disposal on deactivation
  ctx.subscriptions.push({ dispose: () => wsServer?.dispose() });
  ctx.subscriptions.push({ dispose: () => contextProvider?.dispose() });
}

export function deactivate(): void {
  wsServer?.dispose();
  contextProvider?.dispose();
}

async function showQrCodePanel(
  ctx: vscode.ExtensionContext,
  url: string,
): Promise<void> {
  const panel = vscode.window.createWebviewPanel(
    'mobileBridgeQR',
    'Mobile Bridge — QR Code',
    vscode.ViewColumn.Beside,
    { enableScripts: false },
  );

  let qrSvg: string;
  try {
    qrSvg = await QRCode.toString(url, { type: 'svg', margin: 2, width: 300 });
  } catch {
    qrSvg = '<p>Failed to generate QR code</p>';
  }

  panel.webview.html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Mobile Bridge QR</title>
  <style>
    body {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      min-height: 100vh; margin: 0; padding: 24px;
      background: #1e1e1e; color: #d4d4d4;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    }
    h2 { margin-bottom: 8px; font-size: 1.1rem; }
    p { font-size: 0.8rem; color: #888; margin: 0 0 24px; text-align: center; }
    .qr { background: white; padding: 16px; border-radius: 12px; }
    code {
      margin-top: 24px; display: block; font-size: 0.7rem;
      color: #6366f1; word-break: break-all; max-width: 320px; text-align: center;
    }
  </style>
</head>
<body>
  <h2>📱 Scan with your phone</h2>
  <p>Enter this URL in the Code Mobile PWA, or scan the QR code.</p>
  <div class="qr">${qrSvg}</div>
  <code>${url}</code>
</body>
</html>`;
}
