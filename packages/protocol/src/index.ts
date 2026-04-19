// ─────────────────────────────────────────────────────────────────────────────
// Shared WebSocket message protocol between the PWA and the Bridge Extension
// ─────────────────────────────────────────────────────────────────────────────

// ── PWA → Extension ──────────────────────────────────────────────────────────
export type C2SMessage =
  // PTY session management
  | { type: 'pty.create'; sessionId: string; cwd?: string; resumeSessionId?: string }
  | { type: 'pty.input'; sessionId: string; data: string }
  | { type: 'pty.resize'; sessionId: string; cols: number; rows: number }
  | { type: 'pty.kill'; sessionId: string }
  // Claude session listing (reads claude CLI's saved sessions)
  | { type: 'sessions.list' }
  // Git operations
  | { type: 'diff.get'; cwd?: string }
  | { type: 'diff.file'; path: string; cwd?: string }
  | { type: 'git.status'; cwd?: string }
  // Copilot
  | { type: 'copilot.chat'; requestId: string; messages: ChatMsg[]; modelId?: string }
  | { type: 'copilot.cancel'; requestId: string }
  | { type: 'copilot.models' }
  // Context
  | { type: 'context.get' }

// ── Extension → PWA ──────────────────────────────────────────────────────────
export type S2CMessage =
  | { type: 'bridge.ready'; version: string; capabilities: string[] }
  // PTY
  | { type: 'pty.output'; sessionId: string; data: string }
  | { type: 'pty.exit'; sessionId: string; exitCode: number }
  // Claude sessions
  | { type: 'sessions.list.result'; sessions: ClaudeSessionInfo[] }
  // Git
  | { type: 'diff.result'; raw: string; files: DiffFile[] }
  | { type: 'diff.file.result'; path: string; raw: string }
  | { type: 'git.status.result'; branch: string; files: GitStatusFile[] }
  // Copilot
  | { type: 'copilot.chunk'; requestId: string; text: string }
  | { type: 'copilot.done'; requestId: string; model: string }
  | { type: 'copilot.error'; requestId: string; error: string }
  | { type: 'copilot.models'; models: ModelInfo[] }
  // Context
  | { type: 'context.update'; payload: EditorContext }

// ── Shared types ─────────────────────────────────────────────────────────────
export type ChatMsg = {
  role: 'user' | 'assistant';
  content: string;
};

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

/** A past Claude Code session (from `claude sessions list`) */
export type ClaudeSessionInfo = {
  id: string;
  /** First user message or auto-generated title */
  title: string;
  /** ISO timestamp of last activity */
  lastActive: string;
  /** Workspace/cwd the session was started in */
  cwd?: string;
};

/** A file in a git diff */
export type DiffFile = {
  path: string;
  status: 'added' | 'modified' | 'deleted' | 'renamed';
  insertions: number;
  deletions: number;
};

/** A file in git status */
export type GitStatusFile = {
  path: string;
  /** X = index status, Y = working tree status */
  status: string;
};
