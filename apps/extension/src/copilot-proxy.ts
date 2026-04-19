import * as vscode from 'vscode';
import type { WebSocket } from 'ws';
import type { ChatMsg, ModelInfo, S2CMessage } from './protocol';

export class CopilotProxy {
  /**
   * List all available language models (Copilot-provided + others).
   * Uses the official vscode.lm API — user's own Copilot subscription.
   */
  async listModels(): Promise<ModelInfo[]> {
    try {
      const models = await vscode.lm.selectChatModels();
      return models.map(m => ({
        id: m.id,
        name: m.name,
        vendor: m.vendor,
        family: m.family,
      }));
    } catch {
      return [];
    }
  }

  /**
   * Stream a chat response from Copilot via the official vscode.lm API.
   * Sends chunks over WebSocket as they arrive.
   */
  async streamChat(
    requestId: string,
    messages: ChatMsg[],
    modelId: string | undefined,
    ws: WebSocket,
    cancelToken: vscode.CancellationToken,
  ): Promise<void> {
    const send = (msg: S2CMessage) => {
      if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
    };

    // Select model — prefer the requested modelId, fall back to Copilot GPT-4o
    const selector = modelId
      ? { id: modelId }
      : { vendor: 'copilot', family: 'gpt-4o' };

    let models: vscode.LanguageModelChat[];
    try {
      models = await vscode.lm.selectChatModels(selector);
    } catch (err) {
      send({ type: 'copilot.error', requestId, error: `Failed to select model: ${err}` });
      return;
    }

    const model = models[0];
    if (!model) {
      send({
        type: 'copilot.error',
        requestId,
        error: 'No Copilot model available. Is GitHub Copilot installed and signed in?',
      });
      return;
    }

    try {
      const lmMessages = messages.map(m =>
        m.role === 'user'
          ? vscode.LanguageModelChatMessage.User(m.content)
          : vscode.LanguageModelChatMessage.Assistant(m.content),
      );

      const response = await model.sendRequest(lmMessages, {}, cancelToken);

      for await (const chunk of response.text) {
        if (cancelToken.isCancellationRequested) break;
        send({ type: 'copilot.chunk', requestId, text: chunk });
      }

      send({ type: 'copilot.done', requestId, model: model.name });
    } catch (err) {
      if (err instanceof vscode.CancellationError) return;
      send({ type: 'copilot.error', requestId, error: String(err) });
    }
  }
}
