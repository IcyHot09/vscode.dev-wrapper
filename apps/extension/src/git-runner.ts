import { exec } from 'child_process';
import type { WebSocket } from 'ws';
import type { S2CMessage, DiffFile, GitStatusFile } from './protocol';

/**
 * Runs git commands on the remote workspace and sends results via WS.
 * No state — each request is a one-shot execution.
 */
export class GitRunner {
  constructor(private defaultCwd: string) {}

  /** Run `git diff` and send structured + raw result */
  async getDiff(ws: WebSocket, cwd?: string): Promise<void> {
    const dir = cwd ?? this.defaultCwd;
    try {
      const raw = await this.run('git diff', dir);
      const statRaw = await this.run('git diff --numstat', dir);
      const files = this.parseNumstat(statRaw);
      const msg: S2CMessage = { type: 'diff.result', raw, files };
      this.send(ws, msg);
    } catch (err) {
      this.send(ws, { type: 'diff.result', raw: '', files: [] });
    }
  }

  /** Run `git diff -- <path>` for a single file */
  async getFileDiff(ws: WebSocket, path: string, cwd?: string): Promise<void> {
    const dir = cwd ?? this.defaultCwd;
    try {
      const raw = await this.run(`git diff -- "${path}"`, dir);
      this.send(ws, { type: 'diff.file.result', path, raw });
    } catch {
      this.send(ws, { type: 'diff.file.result', path, raw: '' });
    }
  }

  /** Run `git status --porcelain -b` and parse */
  async getStatus(ws: WebSocket, cwd?: string): Promise<void> {
    const dir = cwd ?? this.defaultCwd;
    try {
      const raw = await this.run('git status --porcelain -b', dir);
      const lines = raw.split('\n').filter(Boolean);
      let branch = 'unknown';
      const files: GitStatusFile[] = [];

      for (const line of lines) {
        if (line.startsWith('## ')) {
          // "## main...origin/main" or "## HEAD (no branch)"
          branch = line.slice(3).split('...')[0].trim();
        } else if (line.length >= 3) {
          files.push({
            status: line.slice(0, 2),
            path: line.slice(3).trim(),
          });
        }
      }

      this.send(ws, { type: 'git.status.result', branch, files });
    } catch {
      this.send(ws, { type: 'git.status.result', branch: 'unknown', files: [] });
    }
  }

  // ── Helpers ─────────────────────────────────────────────────────────────────

  private parseNumstat(raw: string): DiffFile[] {
    // Each line: "10\t5\tsrc/foo.ts" or "-\t-\timage.png" (binary)
    return raw
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        const [ins, del, ...pathParts] = line.split('\t');
        const path = pathParts.join('\t');
        const insertions = ins === '-' ? 0 : parseInt(ins, 10);
        const deletions = del === '-' ? 0 : parseInt(del, 10);
        // We don't know add/modify/delete from numstat alone, but modified is safe default
        return {
          path,
          status: 'modified' as const,
          insertions,
          deletions,
        };
      });
  }

  private run(cmd: string, cwd: string): Promise<string> {
    return new Promise((resolve, reject) => {
      exec(cmd, { cwd, maxBuffer: 1024 * 1024 * 5, timeout: 15_000 }, (err, stdout) => {
        if (err && !stdout) {
          reject(err);
        } else {
          resolve(stdout ?? '');
        }
      });
    });
  }

  private send(ws: WebSocket, msg: S2CMessage): void {
    if (ws.readyState === ws.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }
}
