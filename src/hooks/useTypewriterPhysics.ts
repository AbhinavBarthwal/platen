import { useCallback, useEffect, useRef, useState } from 'react';

const RECOIL_HOLD_MS = 420;

/**
 * Coordinates mechanical typewriter physics across paper recoil, keybar striker
 * hits, and platen feed ratchets while releasing smoothly when typing pauses.
 */
export function useTypewriterPhysics() {
  const [isTypingActive, setIsTypingActive] = useState(false);
  const [strikeTick, setStrikeTick] = useState(0);
  const [feedTick, setFeedTick] = useState(0);
  const idleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
    };
  }, []);

  const triggerPhysics = useCallback(
    (kind: 'key' | 'space' | 'return' | 'ratchet') => {
      setIsTypingActive(true);
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
      idleTimerRef.current = window.setTimeout(() => {
        setIsTypingActive(false);
      }, RECOIL_HOLD_MS);

      if (kind === 'return' || kind === 'ratchet') {
        setFeedTick((n) => n + 1);
      }
      if (kind !== 'ratchet') {
        setStrikeTick((n) => n + 1);
      }
    },
    []
  );

  const resetPhysics = useCallback(() => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    setIsTypingActive(false);
  }, []);

  return {
    isTypingActive,
    strikeTick,
    feedTick,
    triggerPhysics,
    resetPhysics,
  };
}
