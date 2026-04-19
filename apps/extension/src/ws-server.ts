import * as http from 'http';
import * as net from 'net';
import { WebSocket, WebSocketServer } from 'ws';
import type { C2SMessage } from './protocol';
import type { PtyManager } from './pty-manager';
import type { CopilotProxy } from './copilot-proxy';
import type { ContextProvider } from './context-provider';
import type { GitRunner } from './git-runner';
import * as vscode from 'vscode';

export class WsServer {
  private server: http.Server | null = null;
  private wss: WebSocketServer | null = null;
  public port: number = 0;

  private copilotCancellations = new Map<string, vscode.CancellationTokenSource>();

  constructor(
    private ptyManager: PtyManager,
    private copilotProxy: CopilotProxy,
    private contextProvider: ContextProvider,
    private gitRunner: GitRunner,
  ) {}

  async start(): Promise<number> {
    this.port = await this.findFreePort();

    this.server = http.createServer();
    this.wss = new WebSocketServer({ server: this.server });

    this.wss.on('connection', ws => this.handleConnection(ws));

    return new Promise((resolve, reject) => {
      this.server!.listen(this.port, '127.0.0.1', () => resolve(this.port));
      this.server!.on('error', reject);
    });
  }

  private handleConnection(ws: WebSocket): void {
    console.log('[MobileBridge] PWA connected');
    this.contextProvider.attachWs(ws);

    ws.send(
      JSON.stringify({
        type: 'bridge.ready',
        version: '0.2.0',
        capabilities: ['pty', 'copilot', 'context', 'git', 'sessions'],
      }),
    );

    ws.on('message', (raw: Buffer) => {
      let msg: C2SMessage;
      try {
        msg = JSON.parse(raw.toString()) as C2SMessage;
      } catch {
        return;
      }
      this.dispatch(msg, ws);
    });

    ws.on('close', () => {
      console.log('[MobileBridge] PWA disconnected');
      this.contextProvider.detachWs();
    });

    ws.on('error', err => {
      console.error('[MobileBridge] WS error:', err.message);
    });
  }

  private dispatch(msg: C2SMessage, ws: WebSocket): void {
    switch (msg.type) {
      // ── PTY ─────────────────────────────────────────────────────────────────
      case 'pty.create':
        this.ptyManager.createSession(msg.sessionId, ws, {
          cwd: msg.cwd,
          resumeSessionId: msg.resumeSessionId,
        });
        break;
      case 'pty.input':
        this.ptyManager.writeInput(msg.sessionId, msg.data);
        break;
      case 'pty.resize':
        this.ptyManager.resize(msg.sessionId, msg.cols, msg.rows);
        break;
      case 'pty.kill':
        this.ptyManager.kill(msg.sessionId);
        break;

      // ── Session listing ─────────────────────────────────────────────────────
      case 'sessions.list':
        this.ptyManager.listClaudeSessions(ws);
        break;

      // ── Git ─────────────────────────────────────────────────────────────────
      case 'diff.get':
        this.gitRunner.getDiff(ws, msg.cwd);
        break;
      case 'diff.file':
        this.gitRunner.getFileDiff(ws, msg.path, msg.cwd);
        break;
      case 'git.status':
        this.gitRunner.getStatus(ws, msg.cwd);
        break;

      // ── Copilot ─────────────────────────────────────────────────────────────
      case 'copilot.models':
        this.copilotProxy.listModels().then(models => {
          ws.send(JSON.stringify({ type: 'copilot.models', models }));
        });
        break;
      case 'copilot.chat': {
        const cts = new vscode.CancellationTokenSource();
        this.copilotCancellations.set(msg.requestId, cts);
        this.copilotProxy
          .streamChat(msg.requestId, msg.messages, msg.modelId, ws, cts.token)
          .finally(() => {
            cts.dispose();
            this.copilotCancellations.delete(msg.requestId);
          });
        break;
      }
      case 'copilot.cancel': {
        const cts = this.copilotCancellations.get(msg.requestId);
        if (cts) {
          cts.cancel();
          cts.dispose();
          this.copilotCancellations.delete(msg.requestId);
        }
        break;
      }

      // ── Context ─────────────────────────────────────────────────────────────
      case 'context.get':
        this.contextProvider.getContext().then(ctx => {
          ws.send(JSON.stringify({ type: 'context.update', payload: ctx }));
        });
        break;
    }
  }

  dispose(): void {
    this.ptyManager.disposeAll();
    for (const cts of this.copilotCancellations.values()) {
      cts.cancel();
      cts.dispose();
    }
    this.wss?.close();
    this.server?.close();
  }

  private findFreePort(): Promise<number> {
    return new Promise((resolve, reject) => {
      const srv = net.createServer();
      srv.listen(0, '127.0.0.1', () => {
        const addr = srv.address() as net.AddressInfo;
        srv.close(() => resolve(addr.port));
      });
      srv.on('error', reject);
    });
  }
}
