'use client';
import { useCallback } from 'react';
import { useAppStore } from '@/store';
import { useTunnelWs } from '@/hooks/useTunnelWs';
import { useSessionManager } from '@/hooks/useSessionManager';
import { useDiffs } from '@/hooks/useDiffs';
import { StatusBar } from './StatusBar';
import { BottomNav } from './BottomNav';
import { SessionList } from '@/components/sessions/SessionList';
import { SessionTerminal } from '@/components/sessions/SessionTerminal';
import { DiffView } from '@/components/diffs/DiffView';
import { CopilotChat } from '@/components/copilot/CopilotChat';
import { useVisualViewport } from '@/hooks/useVisualViewport';

export function Shell() {
  const { activeTab, activeSessionId, activeSessions, setActiveSessionId } = useAppStore();
  const { send, ws } = useTunnelWs();
  const sessionMgr = useSessionManager(ws, send);
  const { refreshDiff, refreshStatus } = useDiffs(send);
  useVisualViewport();

  // ── Session actions ─────────────────────────────────────────────────────────
  const handleNewSession = useCallback(() => {
    sessionMgr.createSession();
  }, [sessionMgr]);

  const handleResumeSession = useCallback((claudeSessionId: string) => {
    sessionMgr.createSession({ resumeSessionId: claudeSessionId });
  }, [sessionMgr]);

  const handleSwitchSession = useCallback((sessionId: string) => {
    setActiveSessionId(sessionId);
  }, [setActiveSessionId]);

  // ── Refresh when switching to diffs tab ─────────────────────────────────────
  const handleTabDiffs = useCallback(() => {
    refreshDiff();
    refreshStatus();
  }, [refreshDiff, refreshStatus]);

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="shell">
      <StatusBar />

      <main className="shell__main">
        {/* ── Sessions tab ─────────────────────────────────────────────────── */}
        {activeTab === 'sessions' && (
          <div className="sessions-view">
            {/* Session list always visible on left / top */}
            <SessionList
              onNewSession={handleNewSession}
              onResumeSession={handleResumeSession}
              onSwitchSession={handleSwitchSession}
            />

            {/* Active terminal for the selected session */}
            {activeSessionId && activeSessions.has(activeSessionId) && (
              <SessionTerminal
                key={activeSessionId}
                sessionId={activeSessionId}
                onOutput={(cb) => sessionMgr.onSessionOutput(activeSessionId, cb)}
                send={send}
              />
            )}

            {/* No session selected yet */}
            {!activeSessionId && activeSessions.size === 0 && (
              <div className="sessions-view__splash">
                <p className="sessions-splash-text">
                  Start a new session to begin supervising an agent.
                </p>
                <button className="sessions-splash-btn" onClick={handleNewSession}>
                  + New Claude Session
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── Diffs tab ────────────────────────────────────────────────────── */}
        {activeTab === 'diffs' && (
          <DiffView onRefresh={handleTabDiffs} />
        )}

        {/* ── Copilot tab ──────────────────────────────────────────────────── */}
        {activeTab === 'copilot' && (
          <CopilotChat send={send} />
        )}
      </main>

      <BottomNav />
    </div>
  );
}
