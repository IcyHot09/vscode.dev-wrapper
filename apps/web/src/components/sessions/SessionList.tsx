'use client';
import { useEffect } from 'react';
import { useAppStore } from '@/store';
import type { ActiveSession } from '@/store';
import type { ClaudeSessionInfo } from '@/lib/protocol';

interface Props {
  onNewSession: () => void;
  onResumeSession: (claudeSessionId: string) => void;
  onSwitchSession: (sessionId: string) => void;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export function SessionList({ onNewSession, onResumeSession, onSwitchSession }: Props) {
  const { activeSessions, activeSessionId, pastSessions } = useAppStore();
  const activeList = Array.from(activeSessions.values());

  return (
    <div className="session-list">
      {/* Header */}
      <div className="session-list__header">
        <span className="session-list__title">Sessions</span>
        <button id="new-session-btn" className="session-list__new-btn" onClick={onNewSession}>
          + New
        </button>
      </div>

      {/* Active sessions */}
      {activeList.length > 0 && (
        <section className="session-section">
          <div className="session-section__label">Active</div>
          {activeList.map((s) => (
            <ActiveSessionRow
              key={s.id}
              session={s}
              isSelected={s.id === activeSessionId}
              onClick={() => onSwitchSession(s.id)}
            />
          ))}
        </section>
      )}

      {/* Past sessions */}
      {pastSessions.length > 0 && (
        <section className="session-section">
          <div className="session-section__label">Past Sessions</div>
          {pastSessions.map((s) => (
            <PastSessionRow
              key={s.id}
              session={s}
              onClick={() => onResumeSession(s.id)}
            />
          ))}
        </section>
      )}

      {activeList.length === 0 && pastSessions.length === 0 && (
        <div className="session-list__empty">
          <p>No sessions yet.</p>
          <button className="session-list__new-btn session-list__new-btn--large" onClick={onNewSession}>
            Start a Claude session
          </button>
        </div>
      )}
    </div>
  );
}

function ActiveSessionRow({ session, isSelected, onClick }: {
  session: ActiveSession; isSelected: boolean; onClick: () => void;
}) {
  const isRunning = session.status === 'running';
  return (
    <button
      className={`session-row${isSelected ? ' session-row--selected' : ''}`}
      onClick={onClick}
      id={`session-row-${session.id.slice(0, 8)}`}
    >
      <span className={`session-row__dot session-row__dot--${isRunning ? 'live' : 'done'}`} />
      <div className="session-row__info">
        <span className="session-row__title">{session.title}</span>
        <span className="session-row__meta">
          {isRunning ? 'Running' : `Exited (${session.exitCode ?? 0})`}
        </span>
      </div>
      {isSelected && <span className="session-row__arrow">›</span>}
    </button>
  );
}

function PastSessionRow({ session, onClick }: {
  session: ClaudeSessionInfo; onClick: () => void;
}) {
  return (
    <button className="session-row session-row--past" onClick={onClick} id={`past-session-${session.id.slice(0, 8)}`}>
      <span className="session-row__dot session-row__dot--past" />
      <div className="session-row__info">
        <span className="session-row__title">{session.title}</span>
        <span className="session-row__meta">
          {session.cwd ? `${session.cwd.split('/').pop()} · ` : ''}{timeAgo(session.lastActive)}
        </span>
      </div>
      <span className="session-row__resume">Resume →</span>
    </button>
  );
}
