'use client';
import { useAppStore } from '@/store';

const TABS = [
  { id: 'sessions', label: 'Sessions', icon: '⬡' },
  { id: 'diffs', label: 'Diffs', icon: '⎇' },
  { id: 'copilot', label: 'Copilot', icon: '◈' },
] as const;

export function BottomNav() {
  const { activeTab, setActiveTab, activeSessions } = useAppStore();
  const runningCount = Array.from(activeSessions.values()).filter((s) => s.status === 'running').length;

  return (
    <nav className="bottom-nav" role="navigation" aria-label="Main tabs">
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            id={`nav-${tab.id}`}
            className={`bottom-nav__tab${isActive ? ' bottom-nav__tab--active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
            aria-selected={isActive}
            role="tab"
          >
            <span className="bottom-nav__icon">{tab.icon}</span>
            <span className="bottom-nav__label">{tab.label}</span>
            {/* Live session badge */}
            {tab.id === 'sessions' && runningCount > 0 && (
              <span className="bottom-nav__badge">{runningCount}</span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
