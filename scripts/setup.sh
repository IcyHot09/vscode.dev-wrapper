#!/bin/bash
# setup.sh — One-time setup for the remote machine (Linux/macOS)
set -e

echo "=== Code Mobile — Remote Machine Setup ==="
echo ""

# 1. Check VS Code is installed
if ! command -v code &>/dev/null; then
  echo "ERROR: VS Code CLI ('code') not found. Install VS Code first."
  exit 1
fi

# 2. Start the tunnel (backgrounded, user must authenticate)
echo "[1/4] Setting up VS Code tunnel..."
echo "      If prompted, visit the URL to authenticate."
echo "      Press Ctrl+C to stop the tunnel when done with setup."
echo ""
echo "      Run this in a separate terminal to keep the tunnel alive:"
echo "      code tunnel --name \$(hostname -s) --accept-server-license-terms"
echo ""

# 3. Install Claude Code CLI
echo "[2/4] Installing Claude Code CLI..."
if command -v npm &>/dev/null; then
  npm install -g @anthropic-ai/claude-code 2>/dev/null || {
    echo "  Note: Install manually with: npm install -g @anthropic-ai/claude-code"
  }
else
  echo "  npm not found. Install Claude Code manually after setup."
fi

# 4. Install the Bridge Extension
VSIX_PATH="$(dirname "$0")/apps/extension/mobile-tunnel-bridge-0.1.0.vsix"
if [ -f "$VSIX_PATH" ]; then
  echo "[3/4] Installing Mobile Tunnel Bridge extension..."
  code --install-extension "$VSIX_PATH" || {
    echo "  Note: Run 'code tunnel' first, then install the extension from VS Code."
  }
else
  echo "[3/4] VSIX not found at $VSIX_PATH"
  echo "      Build it first with: cd apps/extension && npm run package"
fi

# 5. Done
echo ""
echo "[4/4] Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Start the tunnel:  code tunnel --name \$(hostname -s) --accept-server-license-terms"
echo "  2. Open VS Code:      https://vscode.dev/tunnel/\$(hostname -s)"
echo "  3. Run command:       Mobile Bridge: Copy WebSocket URL"
echo "  4. Open the PWA and paste the URL"
echo ""
