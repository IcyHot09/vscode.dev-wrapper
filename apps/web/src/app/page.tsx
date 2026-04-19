'use client';
import { useEffect } from 'react';
import { useAppStore } from '@/store';
import { getBridgeUrl } from '@/lib/config';
import { Shell } from '@/components/shell/Shell';
import { BridgeSetup } from '@/components/shell/BridgeSetup';

export default function Page() {
  const { bridgeUrl, setBridgeUrl } = useAppStore();

  // Restore persisted bridge URL on mount
  useEffect(() => {
    if (!bridgeUrl) {
      const saved = getBridgeUrl();
      if (saved) setBridgeUrl(saved);
    }
  }, [bridgeUrl, setBridgeUrl]);

  if (!bridgeUrl) return <BridgeSetup />;
  return <Shell />;
}
