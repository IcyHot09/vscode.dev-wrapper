// ── WebSocket message protocol types ──────────────────────────────────────────
// (Inlined from packages/protocol to avoid cross-package resolution issues)

// PWA → Extension
export type C2SMessage =
  | { type: 'pty.create'; sessionId: string; cwd?: string; resumeSessionId?: string }
  | { type: 'pty.input'; sessionId: string; data: string }
  | { type: 'pty.resize'; sessionId: string; cols: number; rows: number }
  | { type: 'pty.kill'; sessionId: string }
  | { type: 'sessions.list' }
  | { type: 'diff.get'; cwd?: string }
  | { type: 'diff.file'; path: string; cwd?: string }
  | { type: 'git.status'; cwd?: string }
  | { type: 'copilot.chat'; requestId: string; messages: ChatMsg[]; modelId?: string }
  | { type: 'copilot.cancel'; requestId: string }
  | { type: 'copilot.models' }
  | { type: 'context.get' }

// Extension → PWA
export type S2CMessage =
  | { type: 'bridge.ready'; version: string; capabilities: string[] }
  | { type: 'pty.output'; sessionId: string; data: string }
  | { type: 'pty.exit'; sessionId: string; exitCode: number }
  | { type: 'sessions.list.result'; sessions: ClaudeSessionInfo[] }
  | { type: 'diff.result'; raw: string; files: DiffFile[] }
  | { type: 'diff.file.result'; path: string; raw: string }
  | { type: 'git.status.result'; branch: string; files: GitStatusFile[] }
  | { type: 'copilot.chunk'; requestId: string; text: string }
  | { type: 'copilot.done'; requestId: string; model: string }
  | { type: 'copilot.error'; requestId: string; error: string }
  | { type: 'copilot.models'; models: ModelInfo[] }
  | { type: 'context.update'; payload: EditorContext }

export type ChatMsg = { role: 'user' | 'assistant'; content: string };

export type ModelInfo = {
  id: string;
  name: string;
  vendor: string;
  family?: string;
};

export type EditorContext = {
  activeFile?: string;
  relativePath?: string;
  selection?: { text: string; startLine: number; endLine: number };
  openFiles: string[];
  workspaceName?: string;
  gitBranch?: string;
};

export type ClaudeSessionInfo = {
  id: string;
  title: string;
  lastActive: string;
  cwd?: string;
};

export type DiffFile = {
  path: string;
  status: 'added' | 'modified' | 'deleted' | 'renamed';
  insertions: number;
  deletions: number;
};

export type GitStatusFile = {
  path: string;
  status: string;
};
