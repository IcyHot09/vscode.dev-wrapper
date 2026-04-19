import * as vscode from 'vscode';

/**
 * Expose a localhost port through the VS Code tunnel relay.
 * Returns a public WSS URL that routes through the same secure tunnel
 * the user is already connected to — zero extra ports or firewall rules.
 */
export async function getPublicWsUrl(port: number): Promise<string> {
  const localUri = vscode.Uri.parse(`http://localhost:${port}`);
  const externalUri = await vscode.env.asExternalUri(localUri);

  // Convert http(s):// → ws(s)://
  const url = externalUri.toString();
  return url.replace(/^https?/, match => (match === 'https' ? 'wss' : 'ws'));
}
