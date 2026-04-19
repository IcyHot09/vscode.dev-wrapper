'use client';
import { useState } from 'react';
import { useAppStore } from '@/store';
import { setBridgeUrl } from '@/lib/config';

export function BridgeSetup() {
  const { setBridgeUrl: storeSetBridgeUrl } = useAppStore();
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  const handleConnect = () => {
    const trimmed = url.trim();
    if (!trimmed.startsWith('ws://') && !trimmed.startsWith('wss://')) {
      setError('URL must start with ws:// or wss://');
      return;
    }
    setError('');
    setBridgeUrl(trimmed);
    storeSetBridgeUrl(trimmed);
  };

  return (
    <div className="setup-container">
      <div className="setup-card">
        <div className="setup-logo">
          <span className="setup-icon">⚡</span>
        </div>
        <h1 className="setup-title">Code Mobile</h1>
        <p className="setup-subtitle">
          Mobile agent supervision for Claude Code &amp; Copilot
        </p>

        <div className="setup-steps">
          <div className="setup-step">
            <span className="step-num">1</span>
            <span>Install the Bridge Extension in VS Code on your remote machine</span>
          </div>
          <div className="setup-step">
            <span className="step-num">2</span>
            <span>Run <code>Mobile Tunnel: Show QR</code> from the command palette</span>
          </div>
          <div className="setup-step">
            <span className="step-num">3</span>
            <span>Paste the WebSocket URL below or scan the QR code</span>
          </div>
        </div>

        <div className="setup-form">
          <label className="setup-label" htmlFor="bridge-url">Bridge WebSocket URL</label>
          <input
            id="bridge-url"
            className={`setup-input${error ? ' setup-input--error' : ''}`}
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleConnect()}
            placeholder="wss://..."
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
          {error && <p className="setup-error">{error}</p>}
          <button className="setup-btn" onClick={handleConnect} disabled={!url.trim()}>
            Connect
          </button>
        </div>
      </div>
    </div>
  );
}
