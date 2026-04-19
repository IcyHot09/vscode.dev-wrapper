'use client';
import { useCallback } from 'react';
import { useAppStore } from '@/store';
import type { C2SMessage } from '@/lib/protocol';

/**
 * Copilot chat hook — drives message sending and streaming.
 * State lives in Zustand, this hook just provides actions.
 */
export function useCopilotChat(send: (msg: C2SMessage) => void) {
  const {
    copilotMessages,
    copilotIsStreaming,
    selectedModelId,
    addCopilotUserMessage,
    clearCopilotMessages,
    editorContext,
  } = useAppStore();

  const sendMessage = useCallback(
    (content: string) => {
      if (copilotIsStreaming || !content.trim()) return;

      // Build history for the request
      const history = copilotMessages
        .filter((m) => !m.isStreaming)
        .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

      // Prepend active file context if available
      let userContent = content;
      if (editorContext?.relativePath) {
        const sel = editorContext.selection
          ? `:${editorContext.selection.startLine}-${editorContext.selection.endLine}`
          : '';
        userContent = `[Context: ${editorContext.relativePath}${sel}]\n\n${content}`;
      }

      history.push({ role: 'user', content: userContent });

      const requestId = addCopilotUserMessage(content);

      send({
        type: 'copilot.chat',
        requestId,
        messages: history,
        modelId: selectedModelId,
      });
    },
    [copilotMessages, copilotIsStreaming, selectedModelId, editorContext, send, addCopilotUserMessage],
  );

  const cancel = useCallback(
    (requestId: string) => {
      send({ type: 'copilot.cancel', requestId });
    },
    [send],
  );

  return {
    messages: copilotMessages,
    isStreaming: copilotIsStreaming,
    sendMessage,
    cancel,
    clearMessages: clearCopilotMessages,
  };
}
