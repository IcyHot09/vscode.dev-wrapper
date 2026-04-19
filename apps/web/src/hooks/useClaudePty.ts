'use client';
import { useEffect, useRef, useCallback, useState } from 'react';
import type { RefObject } from 'react';
import type { C2SMessage } from '@/lib/protocol';

/**
 * Manages the Claude PTY session lifecycle.
 * Listens directly on the raw WS ref for pty.* messages — bypasses Zustand
 * since terminal output is high-frequency and state batching would add latency.
 */
export function useClaudePty(
  wsRef: RefObject<WebSocket | null>,
  send: (msg: C2SMessage) => void,
) {
  const [sessionId] = useState(() => crypto.randomUUID());
  // output: single latest chunk — xterm writes it immediately
  const [output, setOutput] = useState<string | null>(null);
  const [exited, setExited] = useState(false);
  const sessionStarted = useRef(false);

  // Message handler — stable ref so we can add/remove it cleanly
  const onMessage = useCallback(
    (event: MessageEvent) => {
      try {
        const msg = JSON.parse(event.data as string);
        if (msg.sessionId !== sessionId) return;
        if (msg.type === 'pty.output') {
          setOutput(msg.data as string);
        } else if (msg.type === 'pty.exit') {
          setExited(true);
        }
      } catch {
        // ignore malformed messages
      }
    },
    [sessionId],
  );

  // WS poll — re-run whenever wsRef.current changes (connection established)
  useEffect(() => {
    const ws = wsRef.current;
    if (!ws) return;

    ws.addEventListener('message', onMessage);

    // Start this PTY session if not already started
    if (!sessionStarted.current) {
      sessionStarted.current = true;
      send({ type: 'pty.create', sessionId });
    }

    return () => {
      ws.removeEventListener('message', onMessage);
    };
  // Re-run when wsRef.current changes value (detected via wsRef itself + a tick)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wsRef.current, onMessage]);

  // Kill session on unmount
  useEffect(() => {
    return () => {
      if (sessionStarted.current) {
        send({ type: 'pty.kill', sessionId });
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sendInput = useCallback(
    (data: string) => send({ type: 'pty.input', sessionId, data }),
    [sessionId, send],
  );

  const resize = useCallback(
    (cols: number, rows: number) => send({ type: 'pty.resize', sessionId, cols, rows }),
    [sessionId, send],
  );

  const newSession = useCallback(() => {
    send({ type: 'pty.kill', sessionId });
    // Signal xterm to clear (write reset sequence)
    setOutput('\x1bc');
    setExited(false);
    send({ type: 'pty.create', sessionId });
  }, [sessionId, send]);

  return { output, exited, sessionId, sendInput, resize, newSession };
}
