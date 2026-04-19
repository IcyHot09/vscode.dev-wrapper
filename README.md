# Code Mobile — Mobile VS Code Tunnel Wrapper

A mobile-first PWA that gives you **Claude AI terminal** and **GitHub Copilot chat** directly from your phone, connected to a remote VS Code server via Microsoft's secure code tunnel relay.

## Architecture

```
Phone (PWA)  ←── WebSocket (via tunnel relay) ───→  Remote Machine
  xterm.js                                           Bridge Extension
  Copilot chat UI                                    ├── PTY (claude CLI)
  Editor iframe                                      ├── vscode.lm proxy
                                                     └── Context provider
```

## Quick Start

### 1. Remote machine setup

```bash
# Install VS Code and start a tunnel
code tunnel --name my-machine --accept-server-license-terms

# Make it persistent (survives reboots)
code tunnel service install
```

### 2. Install the Bridge Extension

Install `mobile-tunnel-bridge-0.1.0.vsix` on the remote machine. The extension activates automatically and shows a notification with the WebSocket URL. Use **Mobile Bridge: Copy WebSocket URL** or **Mobile Bridge: Show QR** from the Command Palette.

```bash
# On the remote machine:
code --install-extension mobile-tunnel-bridge-0.1.0.vsix
```

Make sure these are also installed:
- `anthropic.claude-code` (for Claude CLI)
- `github.copilot-chat` (for Copilot via vscode.lm)

### 3. Connect from your phone

1. Open `http://<your-dev-server>:3000` in Chrome (or deploy to a static host)
2. Enter your tunnel name (e.g. `my-machine`) and paste the Bridge WS URL
3. Tap **Connect**
4. Tap **Add to Home Screen** to install as a mobile app

## Development

```bash
# Install deps
npm install

# Start the PWA dev server
cd apps/web && npm run dev

# Build the extension
cd apps/extension && npm run build

# Package the extension VSIX
cd apps/extension && npm run package
```

## Features

| Feature | Status |
|---|---|
| Claude CLI terminal (full PTY, real interactivity) | ✅ |
| Mobile control key bar (Tab, Ctrl+C, arrows, etc.) | ✅ |
| Copilot chat with streaming (via vscode.lm) | ✅ |
| Markdown + code blocks with copy button | ✅ |
| Editor tab (iframe or "Open in Browser") | ✅ |
| File context pill in Copilot chat | ✅ |
| Git branch in status bar | ✅ |
| PWA (Add to Home Screen, offline shell) | ✅ |
| QR code for easy phone setup | ✅ |
| Model picker (all Copilot models) | ✅ |

## Security

- **Zero AI API calls** from wrapper code — Claude runs as the user's own CLI process, Copilot uses the user's own subscription via `vscode.lm`.
- WS traffic routes through Microsoft's secure `devtunnels.ms` relay — same security as the tunnel itself.
- No credentials stored in the PWA — only the tunnel name and WS URL.


