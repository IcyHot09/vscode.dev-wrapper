'use client';
import { useAppStore } from '@/store';
import { clearConfig } from '@/lib/config';

export function StatusBar() {
  const { wsStatus, gitBranch, activeSessions, editorContext, setBridgeUrl } = useAppStore();
  const runningCount = Array.from(activeSessions.values()).filter((s) => s.status === 'running').length;
  const branch = gitBranch || editorContext?.gitBranch || '';

  const statusLabel = {
    idle: 'Disconnected',
    connecting: 'Connecting…',
    connected: 'Connected',
    disconnected: 'Reconnect',
  }[wsStatus];

  const handleDisconnect = () => {
    if (wsStatus === 'disconnected' || wsStatus === 'idle') {
      clearConfig();
      setBridgeUrl('');
    }
  };

  return (
    <div className="status-bar">
      {/* Connection status */}
      <button
        className={`status-bar__conn status-bar__conn--${wsStatus}`}
        onClick={handleDisconnect}
        id="status-bar-conn"
      >
        <span className={`status-dot status-dot--${wsStatus}`} />
        <span className="status-bar__label">{statusLabel}</span>
      </button>

      {/* Git branch */}
      {branch && (
        <div className="status-bar__branch">
          <span className="status-bar__branch-icon">⎇</span>
          <span>{branch}</span>
        </div>
      )}

      {/* Running agents count */}
      {runningCount > 0 && (
        <div className="status-bar__agents">
          <span className="status-dot status-dot--running" />
          <span>{runningCount} agent{runningCount !== 1 ? 's' : ''}</span>
        </div>
      )}
    </div>
  );
}
