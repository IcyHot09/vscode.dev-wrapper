'use client';
import { clearConfig } from '@/lib/config';
import { useAppStore } from '@/store';

export function SettingsView() {
  const { bridgeUrl, wsStatus, setBridgeUrl } = useAppStore();

  const handleDisconnect = () => {
    clearConfig();
    setBridgeUrl('');
  };

  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      height: '100%', background: 'var(--bg-base)',
      padding: '20px', gap: '16px', overflowY: 'auto',
    }}>
      <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>
        Settings
      </h2>

      <Section title="Connection">
        <Row label="Status" value={wsStatus} />
        <Row label="Bridge URL" value={bridgeUrl || '—'} mono small />
      </Section>

      <Section title="About">
        <Row label="Version" value="0.2.0" />
        <Row label="Protocol" value="v2" />
      </Section>

      <button onClick={handleDisconnect} style={{
        marginTop: 'auto',
        background: 'rgba(248,81,73,0.1)', border: '1px solid rgba(248,81,73,0.25)',
        borderRadius: '10px', color: 'var(--red)',
        padding: '12px', fontSize: '14px', fontWeight: 500, cursor: 'pointer',
      }}>
        Disconnect &amp; Reset
      </button>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{
      background: 'var(--bg-elevated)', border: '1px solid var(--border)',
      borderRadius: '12px', overflow: 'hidden',
    }}>
      <div style={{ padding: '10px 14px', fontSize: '11px', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)', fontWeight: 600, letterSpacing: '0.05em' }}>
        {title.toUpperCase()}
      </div>
      <div style={{ padding: '8px 0' }}>{children}</div>
    </div>
  );
}

function Row({ label, value, mono = false, small = false }: { label: string; value: string; mono?: boolean; small?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '8px 14px', gap: '12px' }}>
      <span style={{ fontSize: '13px', color: 'var(--text-secondary)', flexShrink: 0 }}>{label}</span>
      <span style={{ fontSize: small ? '10px' : '13px', color: 'var(--text-primary)', fontFamily: mono ? 'monospace' : undefined, wordBreak: 'break-all', textAlign: 'right' }}>
        {value}
      </span>
    </div>
  );
}
