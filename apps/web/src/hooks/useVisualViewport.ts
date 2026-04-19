'use client';
import { useEffect } from 'react';

/**
 * Tracks window.visualViewport changes (Android keyboard open/close)
 * and sets CSS custom properties the layout uses for keyboard-aware positioning.
 */
export function useVisualViewport() {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    function update() {
      document.documentElement.style.setProperty(
        '--viewport-height',
        `${vv!.height}px`,
      );
      document.documentElement.style.setProperty(
        '--viewport-offset-top',
        `${vv!.offsetTop}px`,
      );
    }

    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    update();

    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);
}
