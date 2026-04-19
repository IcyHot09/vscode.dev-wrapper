'use client';
import { useState } from 'react';
import { useAppStore } from '@/store';
import type { DiffFile } from '@/lib/protocol';

interface Props {
  onRefresh: () => void;
}

export function DiffView({ onRefresh }: Props) {
  const { diffFiles, gitBranch, gitFiles } = useAppStore();
  const [expandedFiles, setExpandedFiles] = useState<Set<string>>(new Set());
  const [diffRaw, setDiffRaw] = useState<Record<string, string>>({});

  const totalInsertions = diffFiles.reduce((s, f) => s + f.insertions, 0);
  const totalDeletions = diffFiles.reduce((s, f) => s + f.deletions, 0);

  const toggleFile = (path: string) => {
    setExpandedFiles((prev) => {
      const next = new Set(prev);
      if (next.has(path)) { next.delete(path); } else { next.add(path); }
      return next;
    });
  };

  return (
    <div className="diff-view">
      {/* Header */}
      <div className="diff-view__header">
        <div className="diff-view__branch">
          <span className="diff-branch-icon">⎇</span>
          <span>{gitBranch || 'unknown'}</span>
        </div>
        <button className="diff-refresh-btn" onClick={onRefresh} id="refresh-diff-btn">
          ↻ Refresh
        </button>
      </div>

      {/* Summary */}
      {diffFiles.length > 0 && (
        <div className="diff-summary">
          <span className="diff-summary__count">{diffFiles.length} file{diffFiles.length !== 1 ? 's' : ''} changed</span>
          <span className="diff-stat diff-stat--add">+{totalInsertions}</span>
          <span className="diff-stat diff-stat--del">−{totalDeletions}</span>
        </div>
      )}

      {/* File list */}
      {diffFiles.length === 0 ? (
        <div className="diff-view__empty">
          <span className="diff-empty-icon">✓</span>
          <p>No uncommitted changes</p>
          <button className="diff-refresh-btn diff-refresh-btn--center" onClick={onRefresh}>
            Check again
          </button>
        </div>
      ) : (
        <div className="diff-file-list">
          {diffFiles.map((file) => (
            <DiffFileRow
              key={file.path}
              file={file}
              isExpanded={expandedFiles.has(file.path)}
              onToggle={() => toggleFile(file.path)}
            />
          ))}
        </div>
      )}

      {/* Untracked / staged files from git status */}
      {gitFiles.length > 0 && (
        <section className="diff-status-section">
          <div className="diff-status-label">Working Tree</div>
          {gitFiles.map((f) => (
            <div key={f.path} className="diff-status-file">
              <span className={`diff-status-badge diff-status-badge--${getStatusClass(f.status)}`}>
                {f.status.trim()}
              </span>
              <span className="diff-status-path">{f.path}</span>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

function DiffFileRow({ file, isExpanded, onToggle }: {
  file: DiffFile;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const statusColor = file.status === 'added' ? '#3fb950'
    : file.status === 'deleted' ? '#f85149'
    : '#d29922';

  return (
    <div className="diff-file">
      <button className="diff-file__header" onClick={onToggle} id={`diff-file-${file.path.replace(/\//g, '-')}`}>
        <span className="diff-file__chevron">{isExpanded ? '▾' : '▸'}</span>
        <span className="diff-file__name">{file.path.split('/').pop()}</span>
        <span className="diff-file__dir">{file.path.split('/').slice(0, -1).join('/')}</span>
        <div className="diff-file__stats">
          {file.insertions > 0 && (
            <span className="diff-stat diff-stat--add">+{file.insertions}</span>
          )}
          {file.deletions > 0 && (
            <span className="diff-stat diff-stat--del">−{file.deletions}</span>
          )}
        </div>
      </button>
    </div>
  );
}

function getStatusClass(status: string): string {
  const x = status.trim();
  if (x === 'M' || x === 'MM') return 'modified';
  if (x === 'A' || x === 'AM') return 'added';
  if (x === 'D') return 'deleted';
  if (x === '??' ) return 'untracked';
  return 'other';
}
