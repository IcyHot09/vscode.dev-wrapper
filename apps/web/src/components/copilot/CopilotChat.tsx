'use client';
import { useState, useRef, useEffect } from 'react';
import type { C2SMessage } from '@/lib/protocol';
import { useAppStore } from '@/store';
import { useCopilotChat } from '@/hooks/useCopilotChat';
import { MessageBubble } from './MessageBubble';
import { ModelPicker } from './ModelPicker';

interface CopilotChatProps {
  send: (msg: C2SMessage) => void;
}

export function CopilotChat({ send }: CopilotChatProps) {
  const { messages, isStreaming, sendMessage, cancel } = useCopilotChat(send);
  const { editorContext, copilotModels, selectedModelId, setSelectedModelId } = useAppStore();
  const [input, setInput] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const activeRequestRef = useRef<string | null>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (!listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || isStreaming) return;
    sendMessage(input.trim());
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const streamingMsg = messages.find((m) => m.isStreaming);

  return (
    <div className="copilot-chat">
      {/* Header */}
      <div
        style={{
          height: '44px',
          padding: '0 16px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--bg-elevated)',
          flexShrink: 0,
        }}
      >
        <span style={{ fontSize: '14px', color: 'var(--purple)', fontWeight: 600 }}>
          ◇ Copilot
        </span>
        <ModelPicker
          models={copilotModels}
          value={selectedModelId}
          onChange={setSelectedModelId}
        />
        {isStreaming && (
          <button
            onClick={() => streamingMsg && cancel(streamingMsg.id)}
            style={{
              marginLeft: 'auto',
              fontSize: '11px',
              color: 'var(--text-secondary)',
              background: 'transparent',
              border: '1px solid var(--border)',
              borderRadius: '5px',
              padding: '3px 10px',
              cursor: 'pointer',
            }}
          >
            ■ Stop
          </button>
        )}
      </div>

      {/* Messages */}
      <div
        ref={listRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          overscrollBehavior: 'contain',
        }}
      >
        {messages.length === 0 && (
          <EmptyState />
        )}
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} />
        ))}
      </div>

      {/* Context pill */}
      {editorContext?.relativePath && (
        <div
          style={{
            padding: '6px 16px',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            flexShrink: 0,
          }}
        >
          <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>Context:</span>
          <span
            style={{
              fontSize: '11px',
              color: 'var(--accent)',
              fontFamily: 'monospace',
              background: 'rgba(88,166,255,0.1)',
              padding: '2px 8px',
              borderRadius: '4px',
            }}
          >
            {editorContext.relativePath}
            {editorContext.selection && `:${editorContext.selection.startLine}-${editorContext.selection.endLine}`}
          </span>
        </div>
      )}

      {/* Input */}
      <div
        className="pb-safe"
        style={{
          padding: '10px 14px',
          borderTop: '1px solid var(--border)',
          background: 'var(--bg-elevated)',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            gap: '8px',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
            borderRadius: '16px',
            padding: '10px 14px',
          }}
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Copilot…"
            rows={1}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              resize: 'none',
              color: 'var(--text-primary)',
              fontSize: '14px',
              fontFamily: 'var(--font-inter)',
              maxHeight: '120px',
              lineHeight: 1.5,
              fieldSizing: 'content' as React.CSSProperties['fieldSizing'],
            }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isStreaming}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              border: 'none',
              background: input.trim() && !isStreaming ? 'var(--purple)' : 'rgba(255,255,255,0.08)',
              color: input.trim() && !isStreaming ? '#000' : 'var(--text-secondary)',
              cursor: input.trim() && !isStreaming ? 'pointer' : 'default',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              transition: 'all 0.2s ease',
            }}
          >
            ↑
          </button>
        </div>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '12px',
        color: 'var(--text-secondary)',
        padding: '32px',
        textAlign: 'center',
      }}
    >
      <span style={{ fontSize: '36px' }}>◇</span>
      <span style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>
        Copilot Chat
      </span>
      <span style={{ fontSize: '13px', lineHeight: 1.6 }}>
        Ask Copilot about your code, get explanations, generate code, or debug issues.
      </span>
    </div>
  );
}
