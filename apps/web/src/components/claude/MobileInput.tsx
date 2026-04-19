'use client';

interface MobileInputProps {
  onInput: (data: string) => void;
}

// Frequently-needed control keys that are hard or impossible to type on mobile keyboards
const CONTROL_KEYS = [
  { label: 'Tab',    data: '\t' },
  { label: 'Ctrl+C', data: '\x03' },
  { label: 'Ctrl+D', data: '\x04' },
  { label: 'Ctrl+Z', data: '\x1a' },
  { label: 'Esc',    data: '\x1b' },
  { label: '↑',      data: '\x1b[A' },
  { label: '↓',      data: '\x1b[B' },
  { label: '←',      data: '\x1b[D' },
  { label: '→',      data: '\x1b[C' },
  { label: 'Home',   data: '\x1b[H' },
  { label: 'End',    data: '\x1b[F' },
];

export function MobileInput({ onInput }: MobileInputProps) {
  return (
    <div
      style={{
        background: '#252526',
        borderTop: '1px solid rgba(255,255,255,0.08)',
        flexShrink: 0,
      }}
    >
      {/* Control key row */}
      <div
        className="no-scrollbar"
        style={{
          display: 'flex',
          overflowX: 'auto',
          gap: '4px',
          padding: '6px 8px',
        }}
      >
        {CONTROL_KEYS.map((k) => (
          <button
            key={k.label}
            // Use onPointerDown to fire before the keyboard steals focus
            onPointerDown={(e) => {
              e.preventDefault();
              onInput(k.data);
            }}
            style={{
              flexShrink: 0,
              padding: '5px 10px',
              fontSize: '11px',
              fontFamily: 'var(--font-mono)',
              background: '#3c3c3c',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: '5px',
              color: '#d4d4d4',
              cursor: 'pointer',
              userSelect: 'none',
              WebkitUserSelect: 'none',
              minHeight: '28px',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {k.label}
          </button>
        ))}
      </div>

      {/*
        Hidden textarea — captures the software keyboard on Android.
        Characters come in as onChange events on Android (not keydown),
        so we drain value on each change and send to PTY.
      */}
      <textarea
        style={{
          opacity: 0,
          position: 'absolute',
          width: '1px',
          height: '1px',
          pointerEvents: 'none',
          top: '-9999px',
        }}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { onInput('\r'); e.preventDefault(); }
          else if (e.key === 'Backspace') { onInput('\x7f'); e.preventDefault(); }
        }}
        onChange={(e) => {
          if (e.target.value) {
            onInput(e.target.value);
            e.target.value = '';
          }
        }}
      />
    </div>
  );
}
