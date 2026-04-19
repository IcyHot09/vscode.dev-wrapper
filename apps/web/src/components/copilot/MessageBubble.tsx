'use client';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Message } from '@/store';

interface MessageBubbleProps {
  message: Message;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: isUser ? 'flex-end' : 'flex-start',
        gap: '4px',
      }}
    >
      <div
        style={{
          maxWidth: '88%',
          background: isUser ? 'rgba(99,102,241,0.15)' : 'var(--bg-elevated)',
          border: `1px solid ${isUser ? 'rgba(99,102,241,0.25)' : 'var(--border)'}`,
          borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
          padding: '10px 14px',
          fontSize: '13px',
          lineHeight: 1.6,
          color: 'var(--text-primary)',
          wordBreak: 'break-word',
        }}
      >
        {isUser ? (
          <span style={{ whiteSpace: 'pre-wrap' }}>{message.content}</span>
        ) : (
          <div className="markdown-content">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code({ className, children, ...props }) {
                  const isBlock = className?.includes('language-');
                  const content = String(children).replace(/\n$/, '');
                  if (isBlock) {
                    return (
                      <div style={{ position: 'relative', margin: '8px 0' }}>
                        <pre
                          style={{
                            background: '#1e1e1e',
                            border: '1px solid rgba(255,255,255,0.08)',
                            borderRadius: '8px',
                            padding: '12px',
                            overflow: 'auto',
                            fontSize: '12px',
                            fontFamily: 'var(--font-mono)',
                          }}
                        >
                          <code {...props}>{content}</code>
                        </pre>
                        <button
                          onClick={() => void navigator.clipboard.writeText(content)}
                          style={{
                            position: 'absolute', top: '6px', right: '6px',
                            background: 'rgba(255,255,255,0.08)', border: 'none',
                            borderRadius: '4px', color: '#888', cursor: 'pointer',
                            fontSize: '10px', padding: '2px 6px',
                          }}
                        >
                          copy
                        </button>
                      </div>
                    );
                  }
                  return (
                    <code
                      style={{
                        fontFamily: 'var(--font-mono)',
                        background: 'rgba(255,255,255,0.08)',
                        padding: '1px 5px',
                        borderRadius: '4px',
                        fontSize: '12px',
                      }}
                      {...props}
                    >
                      {children}
                    </code>
                  );
                },
                p({ children }) {
                  return <p style={{ margin: '4px 0' }}>{children}</p>;
                },
                ul({ children }) {
                  return <ul style={{ paddingLeft: '20px', margin: '4px 0' }}>{children}</ul>;
                },
                ol({ children }) {
                  return <ol style={{ paddingLeft: '20px', margin: '4px 0' }}>{children}</ol>;
                },
                li({ children }) {
                  return <li style={{ margin: '2px 0' }}>{children}</li>;
                },
              }}
            >
              {message.content || (message.isStreaming ? '▋' : '')}
            </ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}
