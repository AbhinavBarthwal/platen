import { useCallback, useEffect, useRef, useState } from 'react';

const AUTO_HIDE_DELAY_MS = 3000;

/**
 * Auto-hides the floating toolbar after 3s of active typing and restores it
 * immediately on pointer movement, tap, or toolbar focus.
 */
export function useAutoHideToolbar(hasBlockingOverlay: boolean) {
  const [hidden, setHidden] = useState(false);
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const reveal = useCallback(() => {
    clearTimer();
    setHidden(false);
  }, [clearTimer]);

  const scheduleHideAfterTyping = useCallback(() => {
    if (hasBlockingOverlay) {
      clearTimer();
      setHidden(false);
      return;
    }
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      setHidden(true);
    }, AUTO_HIDE_DELAY_MS);
  }, [clearTimer, hasBlockingOverlay]);

  useEffect(() => {
    if (hasBlockingOverlay) {
      reveal();
    }
  }, [hasBlockingOverlay, reveal]);

  useEffect(() => {
    const onPointerReveal = () => {
      reveal();
    };
    window.addEventListener('pointermove', onPointerReveal, { passive: true });
    window.addEventListener('pointerdown', onPointerReveal, { passive: true });
    return () => {
      clearTimer();
      window.removeEventListener('pointermove', onPointerReveal);
      window.removeEventListener('pointerdown', onPointerReveal);
    };
  }, [clearTimer, reveal]);

  return { hidden, reveal, scheduleHideAfterTyping };
}
