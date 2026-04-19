'use client';
import { create } from 'zustand';
import type { ChatMsg, EditorContext, ModelInfo, ClaudeSessionInfo, DiffFile, GitStatusFile } from '@/lib/protocol';

// ── Types ─────────────────────────────────────────────────────────────────────
type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'disconnected';
type Tab = 'sessions' | 'diffs' | 'copilot';

/** An active PTY session (currently connected and streaming) */
export type ActiveSession = {
  id: string;
  title: string;
  status: 'running' | 'exited';
  exitCode?: number;
};

export type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isStreaming?: boolean;
};

interface AppState {
  // ── Navigation ─────────────────────────────────────────────────────────────
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;

  // ── WS connection ──────────────────────────────────────────────────────────
  wsStatus: ConnectionStatus;
  setWsStatus: (status: ConnectionStatus) => void;

  // ── Config ────────────────────────────────────────────────────────────────
  bridgeUrl: string;
  setBridgeUrl: (url: string) => void;

  // ── Sessions ───────────────────────────────────────────────────────────────
  activeSessions: Map<string, ActiveSession>;
  activeSessionId: string | null;
  pastSessions: ClaudeSessionInfo[];
  addActiveSession: (session: ActiveSession) => void;
  removeActiveSession: (id: string) => void;
  setActiveSessionId: (id: string | null) => void;
  setSessionStatus: (id: string, status: ActiveSession['status'], exitCode?: number) => void;
  setPastSessions: (sessions: ClaudeSessionInfo[]) => void;

  // ── Git / Diffs ────────────────────────────────────────────────────────────
  gitBranch: string;
  gitFiles: GitStatusFile[];
  diffFiles: DiffFile[];
  diffRaw: string;
  setGitStatus: (branch: string, files: GitStatusFile[]) => void;
  setDiffResult: (raw: string, files: DiffFile[]) => void;

  // ── Editor context ─────────────────────────────────────────────────────────
  editorContext: EditorContext | null;
  setEditorContext: (ctx: EditorContext) => void;

  // ── Copilot state ──────────────────────────────────────────────────────────
  copilotMessages: Message[];
  copilotIsStreaming: boolean;
  copilotModels: ModelInfo[];
  selectedModelId: string | undefined;
  addCopilotUserMessage: (content: string) => string;
  appendCopilotChunk: (requestId: string, text: string) => void;
  finishCopilotMessage: (requestId: string) => void;
  setCopilotModels: (models: ModelInfo[]) => void;
  setSelectedModelId: (id: string | undefined) => void;
  clearCopilotMessages: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  // ── Navigation ─────────────────────────────────────────────────────────────
  activeTab: 'sessions',
  setActiveTab: (tab) => set({ activeTab: tab }),

  // ── WS connection ──────────────────────────────────────────────────────────
  wsStatus: 'idle',
  setWsStatus: (status) => set({ wsStatus: status }),

  // ── Config ────────────────────────────────────────────────────────────────
  bridgeUrl: '',
  setBridgeUrl: (bridgeUrl) => set({ bridgeUrl }),

  // ── Sessions ───────────────────────────────────────────────────────────────
  activeSessions: new Map(),
  activeSessionId: null,
  pastSessions: [],

  addActiveSession: (session) => {
    set((s) => {
      const next = new Map(s.activeSessions);
      next.set(session.id, session);
      return { activeSessions: next, activeSessionId: session.id };
    });
  },

  removeActiveSession: (id) => {
    set((s) => {
      const next = new Map(s.activeSessions);
      next.delete(id);
      const activeSessionId = s.activeSessionId === id
        ? (next.size > 0 ? next.keys().next().value ?? null : null)
        : s.activeSessionId;
      return { activeSessions: next, activeSessionId };
    });
  },

  setActiveSessionId: (id) => set({ activeSessionId: id }),

  setSessionStatus: (id, status, exitCode) => {
    set((s) => {
      const next = new Map(s.activeSessions);
      const session = next.get(id);
      if (session) {
        next.set(id, { ...session, status, exitCode });
      }
      return { activeSessions: next };
    });
  },

  setPastSessions: (sessions) => set({ pastSessions: sessions }),

  // ── Git / Diffs ────────────────────────────────────────────────────────────
  gitBranch: '',
  gitFiles: [],
  diffFiles: [],
  diffRaw: '',
  setGitStatus: (branch, files) => set({ gitBranch: branch, gitFiles: files }),
  setDiffResult: (raw, files) => set({ diffRaw: raw, diffFiles: files }),

  // ── Editor context ─────────────────────────────────────────────────────────
  editorContext: null,
  setEditorContext: (ctx) => set({ editorContext: ctx }),

  // ── Copilot state ──────────────────────────────────────────────────────────
  copilotMessages: [],
  copilotIsStreaming: false,
  copilotModels: [],
  selectedModelId: undefined,

  addCopilotUserMessage: (content) => {
    const requestId = crypto.randomUUID();
    set((s) => ({
      copilotIsStreaming: true,
      copilotMessages: [
        ...s.copilotMessages,
        { id: crypto.randomUUID(), role: 'user', content },
        { id: requestId, role: 'assistant', content: '', isStreaming: true },
      ],
    }));
    return requestId;
  },

  appendCopilotChunk: (requestId, text) => {
    set((s) => ({
      copilotMessages: s.copilotMessages.map((m) =>
        m.id === requestId ? { ...m, content: m.content + text } : m,
      ),
    }));
  },

  finishCopilotMessage: (requestId) => {
    set((s) => ({
      copilotIsStreaming: false,
      copilotMessages: s.copilotMessages.map((m) =>
        m.id === requestId ? { ...m, isStreaming: false } : m,
      ),
    }));
  },

  setCopilotModels: (models) => set({ copilotModels: models }),
  setSelectedModelId: (id) => set({ selectedModelId: id }),
  clearCopilotMessages: () => set({ copilotMessages: [], copilotIsStreaming: false }),
}));
