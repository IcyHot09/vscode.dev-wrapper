'use client';
import type { ModelInfo } from '@/lib/protocol';

interface ModelPickerProps {
  models: ModelInfo[];
  value: string | undefined;
  onChange: (id: string | undefined) => void;
}

export function ModelPicker({ models, value, onChange }: ModelPickerProps) {
  if (models.length === 0) {
    return (
      <span style={{ fontSize: '11px', color: 'var(--text-secondary)', marginLeft: '8px' }}>
        No models
      </span>
    );
  }

  return (
    <select
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value || undefined)}
      style={{
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border)',
        borderRadius: '6px',
        color: 'var(--text-secondary)',
        fontSize: '11px',
        padding: '3px 6px',
        cursor: 'pointer',
        outline: 'none',
        marginLeft: '8px',
      }}
    >
      <option value="">Default</option>
      {models.map((m) => (
        <option key={m.id} value={m.id}>
          {m.name} ({m.vendor})
        </option>
      ))}
    </select>
  );
}
