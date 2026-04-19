'use client';
import { useEffect, useRef, useCallback } from 'react';
import { useAppStore } from '@/store';
import type { C2SMessage } from '@/lib/protocol';

// Dynamic import for xterm (SSR-safe)
let Terminal: any;
let FitAddon: any;

interface Props {
  sessionId: string;
  onOutput: (cb: (data: string) => void) => () => void;
  send: (msg: C2SMessage) => void;
}

export function SessionTerminal({ sessionId, onOutput, send }: Props) {
  const termRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<any>(null);
  const fitRef = useRef<any>(null);
  const { activeSessions, setActiveSessionId } = useAppStore();
  const session = activeSessions.get(sessionId);

  // Init xterm
  useEffect(() => {
    if (!termRef.current || xtermRef.current) return;

    let cleanup: (() => void) | undefined;

    import('@xterm/xterm').then(({ Terminal: T }) => {
      import('@xterm/addon-fit').then(({ FitAddon: F }) => {
        const term = new T({
          theme: {
            background: '#0d1117',
            foreground: '#e6edf3',
            cursor: '#58a6ff',
            selectionBackground: '#264f78',
            black: '#0d1117', brightBlack: '#484f58',
            red: '#ff7b72', brightRed: '#ffa198',
            green: '#3fb950', brightGreen: '#56d364',
            yellow: '#d29922', brightYellow: '#e3b341',
            blue: '#58a6ff', brightBlue: '#79c0ff',
            magenta: '#bc8cff', brightMagenta: '#d2a8ff',
            cyan: '#39c5cf', brightCyan: '#56d4dd',
            white: '#b1bac4', brightWhite: '#f0f6fc',
          },
          fontFamily: '"Cascadia Code", "JetBrains Mono", "Fira Code", monospace',
          fontSize: 13,
          lineHeight: 1.4,
          cursorBlink: true,
          allowTransparency: true,
          scrollback: 3000,
        });

        const fit = new F();
        term.loadAddon(fit);

        if (termRef.current) {
          term.open(termRef.current);
          fit.fit();
        }

        xtermRef.current = term;
        fitRef.current = fit;

        // Route bridge output to this terminal
        cleanup = onOutput((data: string) => {
          term.write(data);
        });

        // Route keyboard input to bridge
        term.onData((data: string) => {
          send({ type: 'pty.input', sessionId, data });
        });

        // Report size to bridge
        const reportSize = () => {
          fit.fit();
          send({
            type: 'pty.resize',
            sessionId,
            cols: term.cols,
            rows: term.rows,
          });
        };

        const ro = new ResizeObserver(reportSize);
        if (termRef.current) ro.observe(termRef.current);

        // Store RO cleanup
        const prevCleanup = cleanup;
        cleanup = () => {
          prevCleanup?.();
          ro.disconnect();
          term.dispose();
          xtermRef.current = null;
          fitRef.current = null;
        };
      });
    });

    return () => cleanup?.();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  // Refit on visibility change
  useEffect(() => {
    if (fitRef.current) {
      setTimeout(() => fitRef.current?.fit(), 50);
    }
  }, []);

  return (
    <div className="session-terminal">
      {/* Session header */}
      <div className="session-terminal__header">
        <span className={`session-status-dot session-status-dot--${session?.status ?? 'running'}`} />
        <span className="session-terminal__name">{session?.title ?? 'Session'}</span>
        {session?.status === 'running' && (
          <button
            className="session-terminal__kill"
            onClick={() => send({ type: 'pty.kill', sessionId })}
          >
            ✕
          </button>
        )}
      </div>

      {/* xterm.js mount point */}
      <div ref={termRef} className="session-terminal__xterm" />

      {/* Mobile toolbar */}
      <MobileKeybar sessionId={sessionId} send={send} />
    </div>
  );
}

function MobileKeybar({ sessionId, send }: { sessionId: string; send: (msg: C2SMessage) => void }) {
  const sendKey = (key: string) => send({ type: 'pty.input', sessionId, data: key });

  return (
    <div className="mobile-keybar">
      <button className="keybar-key" onClick={() => sendKey('\t')}>Tab</button>
      <button className="keybar-key" onClick={() => sendKey('\x03')}>Ctrl+C</button>
      <button className="keybar-key" onClick={() => sendKey('\x04')}>Ctrl+D</button>
      <button className="keybar-key" onClick={() => sendKey('\x1b')}>Esc</button>
      <button className="keybar-key" onClick={() => sendKey('\x1b[A')}>↑</button>
      <button className="keybar-key" onClick={() => sendKey('\x1b[B')}>↓</button>
      <button className="keybar-key" onClick={() => sendKey('\r')}>↵</button>
    </div>
  );
}
