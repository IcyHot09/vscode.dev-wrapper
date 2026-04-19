'use client';

interface TerminalToolbarProps {
  sessionId: string;
  onNewSession: () => void;
}

export function TerminalToolbar({ onNewSession }: TerminalToolbarProps) {
  return (
    <div
      style={{
        height: '36px',
        background: '#2d2d2d',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        display: 'flex',
        alignItems: 'center',
        paddingLeft: '14px',
        paddingRight: '10px',
        gap: '8px',
        flexShrink: 0,
      }}
    >
      {/* Tab label */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: 1 }}>
        <span style={{ fontSize: '13px', color: '#d97706' }}>⌨</span>
        <span
          style={{
            fontSize: '12px',
            color: '#d4d4d4',
            fontFamily: 'var(--font-mono)',
            fontWeight: 500,
          }}
        >
          claude
        </span>
      </div>

      {/* New Session button */}
      <button
        onClick={onNewSession}
        title="New Session"
        style={{
          background: 'transparent',
          border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: '5px',
          color: '#888',
          cursor: 'pointer',
          fontSize: '11px',
          padding: '3px 10px',
          fontFamily: 'var(--font-mono)',
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
        }}
      >
        ↺ New
      </button>
    </div>
  );
}
