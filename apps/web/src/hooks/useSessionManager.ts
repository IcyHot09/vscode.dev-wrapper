'use client';
import { useEffect, useCallback, useRef } from 'react';
import type { RefObject } from 'react';
import { useAppStore } from '@/store';
import type { C2SMessage } from '@/lib/protocol';

/**
 * Manages multiple Claude PTY sessions.
 * Listens on the raw WS for pty.output/pty.exit messages (high-frequency)
 * and routes them by sessionId.
 *
 * Each session's terminal output is delivered via a per-session callback.
 */
export function useSessionManager(
  wsRef: RefObject<WebSocket | null>,
  send: (msg: C2SMessage) => void,
) {
  const { addActiveSession, setSessionStatus } = useAppStore();
  const outputCallbacksRef = useRef<Map<string, (data: string) => void>>(new Map());

  // Listen for PTY messages on the WS
  useEffect(() => {
    const ws = wsRef.current;
    if (!ws) return;

    const handler = (event: MessageEvent) => {
      try {
        const msg = JSON.parse(event.data as string);
        if (msg.type === 'pty.output' && msg.sessionId) {
          const cb = outputCallbacksRef.current.get(msg.sessionId);
          cb?.(msg.data);
        } else if (msg.type === 'pty.exit' && msg.sessionId) {
          setSessionStatus(msg.sessionId, 'exited', msg.exitCode);
        }
      } catch {
        // ignore
      }
    };

    ws.addEventListener('message', handler);
    return () => ws.removeEventListener('message', handler);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wsRef.current]);

  /** Create a new Claude session */
  const createSession = useCallback((opts?: { resumeSessionId?: string; cwd?: string }) => {
    const id = crypto.randomUUID();
    const title = opts?.resumeSessionId ? 'Resumed Session' : 'New Session';

    addActiveSession({ id, title, status: 'running' });
    send({
      type: 'pty.create',
      sessionId: id,
      cwd: opts?.cwd,
      resumeSessionId: opts?.resumeSessionId,
    });

    return id;
  }, [addActiveSession, send]);

  /** Register a callback for a session's terminal output (called by SessionTerminal) */
  const onSessionOutput = useCallback((sessionId: string, cb: (data: string) => void) => {
    outputCallbacksRef.current.set(sessionId, cb);
    return () => { outputCallbacksRef.current.delete(sessionId); };
  }, []);

  /** Send input to a session */
  const sendInput = useCallback((sessionId: string, data: string) => {
    send({ type: 'pty.input', sessionId, data });
  }, [send]);

  /** Resize a session's PTY */
  const resize = useCallback((sessionId: string, cols: number, rows: number) => {
    send({ type: 'pty.resize', sessionId, cols, rows });
  }, [send]);

  /** Kill a session */
  const killSession = useCallback((sessionId: string) => {
    send({ type: 'pty.kill', sessionId });
  }, [send]);

  /** Request past sessions list */
  const refreshSessions = useCallback(() => {
    send({ type: 'sessions.list' });
  }, [send]);

  return {
    createSession,
    onSessionOutput,
    sendInput,
    resize,
    killSession,
    refreshSessions,
  };
}
