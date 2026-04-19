'use client';
import { useEffect, useRef, useCallback } from 'react';
import { useAppStore } from '@/store';
import type { C2SMessage, S2CMessage } from '@/lib/protocol';

/**
 * Manages the WebSocket connection to the Bridge Extension.
 * Dispatches incoming messages to the Zustand store.
 */
export function useTunnelWs() {
  const wsRef = useRef<WebSocket | null>(null);
  const { bridgeUrl, setWsStatus, setEditorContext, appendCopilotChunk,
    finishCopilotMessage, setCopilotModels, setSessionStatus,
    setPastSessions, setGitStatus, setDiffResult } = useAppStore();

  const send = useCallback((msg: C2SMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }, []);

  useEffect(() => {
    if (!bridgeUrl) return;

    setWsStatus('connecting');
    const ws = new WebSocket(bridgeUrl);
    wsRef.current = ws;

    ws.onopen = () => setWsStatus('connected');

    ws.onmessage = (event) => {
      let msg: S2CMessage;
      try {
        msg = JSON.parse(event.data as string);
      } catch {
        return;
      }

      switch (msg.type) {
        case 'bridge.ready':
          // Request initial data
          send({ type: 'git.status' });
          send({ type: 'sessions.list' });
          break;

        // PTY messages are handled by useSessionManager (listens on wsRef)
        // They're high-frequency so we don't route through Zustand here.

        case 'sessions.list.result':
          setPastSessions(msg.sessions);
          break;

        case 'git.status.result':
          setGitStatus(msg.branch, msg.files);
          break;

        case 'diff.result':
          setDiffResult(msg.raw, msg.files);
          break;

        case 'copilot.chunk':
          appendCopilotChunk(msg.requestId, msg.text);
          break;
        case 'copilot.done':
          finishCopilotMessage(msg.requestId);
          break;
        case 'copilot.error':
          finishCopilotMessage(msg.requestId);
          break;
        case 'copilot.models':
          setCopilotModels(msg.models);
          break;

        case 'context.update':
          setEditorContext(msg.payload);
          break;
      }
    };

    ws.onclose = () => {
      setWsStatus('disconnected');
      wsRef.current = null;
    };

    ws.onerror = () => {
      setWsStatus('disconnected');
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bridgeUrl]);

  return { send, ws: wsRef };
}
