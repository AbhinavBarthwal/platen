import { useEffect, useState } from 'react';

interface ViewportMetrics {
  height: number | null;
  offsetTop: number;
}

/**
 * Tracks window.visualViewport so mobile software keyboards and dynamic
 * browser toolbars (e.g. iOS Safari) never cover the paper or carriage rod.
 */
export function useVisualViewport(): ViewportMetrics {
  const [metrics, setMetrics] = useState<ViewportMetrics>({
    height: null,
    offsetTop: 0,
  });

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) {
      return;
    }

    let rafId = 0;
    const sync = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setMetrics({
          height: Math.round(vv.height),
          offsetTop: Math.round(vv.offsetTop),
        });
      });
    };

    sync();
    vv.addEventListener('resize', sync);
    vv.addEventListener('scroll', sync);

    return () => {
      cancelAnimationFrame(rafId);
      vv.removeEventListener('resize', sync);
      vv.removeEventListener('scroll', sync);
    };
  }, []);

  return metrics;
}
