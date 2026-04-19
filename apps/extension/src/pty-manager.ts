import * as pty from 'node-pty';
import { exec } from 'child_process';
import * as vscode from 'vscode';
import type { WebSocket } from 'ws';
import type { S2CMessage, ClaudeSessionInfo } from './protocol';

interface PtySession {
  proc: pty.IPty;
  ws: WebSocket;
  cwd: string;
  title: string;
}

export class PtyManager {
  private sessions = new Map<string, PtySession>();

  /**
   * Spawn a new `claude` CLI session inside a real PTY.
   * Optionally resume a past claude session with --resume.
   */
  createSession(sessionId: string, ws: WebSocket, opts?: { cwd?: string; resumeSessionId?: string }): void {
    if (this.sessions.has(sessionId)) {
      this.sendMsg(ws, { type: 'pty.exit', sessionId, exitCode: -1 });
      return;
    }

    const cwd =
      opts?.cwd ??
      vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ??
      process.env.HOME ??
      '/';

    const args: string[] = [];
    if (opts?.resumeSessionId) {
      args.push('--resume', opts.resumeSessionId);
    }

    let proc: pty.IPty;
    try {
      proc = pty.spawn('claude', args, {
        name: 'xterm-256color',
        cols: 220,
        rows: 50,
        cwd,
        env: { ...process.env } as Record<string, string>,
      });
    } catch {
      const shell = process.env.SHELL ?? '/bin/bash';
      proc = pty.spawn(shell, ['-c', 'echo "Error: claude CLI not found. Run: npm install -g @anthropic-ai/claude-code"; exec ' + shell], {
        name: 'xterm-256color',
        cols: 220,
        rows: 50,
        cwd,
        env: { ...process.env } as Record<string, string>,
      });
    }

    const title = opts?.resumeSessionId ? `Resumed session` : `New session`;

    proc.onData((data: string) => {
      this.sendMsg(ws, { type: 'pty.output', sessionId, data });
    });

    proc.onExit(({ exitCode }) => {
      this.sendMsg(ws, { type: 'pty.exit', sessionId, exitCode });
      this.sessions.delete(sessionId);
    });

    this.sessions.set(sessionId, { proc, ws, cwd, title });
  }

  /** Write raw keyboard input to the PTY stdin */
  writeInput(sessionId: string, data: string): void {
    this.sessions.get(sessionId)?.proc.write(data);
  }

  /** Resize the PTY when the viewport changes */
  resize(sessionId: string, cols: number, rows: number): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.proc.resize(Math.max(cols, 10), Math.max(rows, 2));
    }
  }

  /** Kill and clean up a PTY session */
  kill(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.proc.kill();
      this.sessions.delete(sessionId);
    }
  }

  /** Kill all sessions (called on extension deactivation) */
  disposeAll(): void {
    for (const [id] of this.sessions) {
      this.kill(id);
    }
  }

  /** Get active session IDs (for listing what's currently running) */
  getActiveSessions(): Array<{ id: string; title: string; cwd: string }> {
    return Array.from(this.sessions.entries()).map(([id, s]) => ({
      id,
      title: s.title,
      cwd: s.cwd,
    }));
  }

  /**
   * List past Claude Code sessions by running `claude sessions list`.
   * Falls back to empty array if command fails.
   */
  async listClaudeSessions(ws: WebSocket): Promise<void> {
    const cwd =
      vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ??
      process.env.HOME ??
      '/';

    try {
      const raw = await this.execCmd('claude sessions list --json 2>/dev/null || echo "[]"', cwd);
      let sessions: ClaudeSessionInfo[] = [];
      try {
        const parsed = JSON.parse(raw.trim());
        if (Array.isArray(parsed)) {
          sessions = parsed.map((s: any) => ({
            id: s.id ?? s.session_id ?? '',
            title: s.title ?? s.name ?? s.id ?? 'Untitled',
            lastActive: s.last_active ?? s.updated_at ?? s.created_at ?? new Date().toISOString(),
            cwd: s.cwd ?? s.workspace ?? cwd,
          }));
        }
      } catch {
        // Couldn't parse — maybe claude CLI doesn't support --json yet
        sessions = [];
      }

      this.sendMsg(ws, { type: 'sessions.list.result', sessions });
    } catch {
      this.sendMsg(ws, { type: 'sessions.list.result', sessions: [] });
    }
  }

  private execCmd(cmd: string, cwd: string): Promise<string> {
    return new Promise((resolve, reject) => {
      exec(cmd, { cwd, timeout: 10_000 }, (err, stdout) => {
        if (err && !stdout) reject(err);
        else resolve(stdout ?? '');
      });
    });
  }

  private sendMsg(ws: WebSocket, msg: S2CMessage): void {
    if (ws.readyState === ws.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }
}
