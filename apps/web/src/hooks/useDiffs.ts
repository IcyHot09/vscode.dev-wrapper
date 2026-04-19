'use client';
import { useCallback } from 'react';
import type { C2SMessage } from '@/lib/protocol';

/**
 * Hook to request git diffs from the bridge.
 * Results are dispatched to Zustand store via useTunnelWs.
 */
export function useDiffs(send: (msg: C2SMessage) => void) {
  const refreshDiff = useCallback(() => {
    send({ type: 'diff.get' });
  }, [send]);

  const refreshStatus = useCallback(() => {
    send({ type: 'git.status' });
  }, [send]);

  const getFileDiff = useCallback((path: string) => {
    send({ type: 'diff.file', path });
  }, [send]);

  return { refreshDiff, refreshStatus, getFileDiff };
}
