import { useCallback, useEffect, useState } from 'react';
import { typewriterAudio, type SoundKind } from '../lib/audio';

const SOUND_ENABLED_KEY = 'platen:sound-enabled';
const SOUND_VOLUME_KEY = 'platen:sound-volume';

function readBool(key: string, fallback: boolean): boolean {
  try {
    const raw = localStorage.getItem(key);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    /* Ignore storage errors. */
  }
  return fallback;
}

function readVolume(): number {
  try {
    const raw = localStorage.getItem(SOUND_VOLUME_KEY);
    if (raw !== null) {
      const n = Number(raw);
      if (Number.isFinite(n) && n >= 0 && n <= 1) return n;
    }
  } catch {
    /* Ignore storage errors. */
  }
  return 0.65;
}

/**
 * Sound is ON by default, like the native app. The AudioContext is unlocked on
 * the first pointer or key gesture (iOS Safari requirement); writers can mute
 * it from the ink-dot popover or the Studio.
 */
export function useTypewriterAudio() {
  const [enabled, setEnabled] = useState<boolean>(() =>
    readBool(SOUND_ENABLED_KEY, true)
  );
  const [volume, setVolumeState] = useState<number>(readVolume);
  const [showEnableHint, setShowEnableHint] = useState(false);
  const [hintDismissed, setHintDismissed] = useState(false);

  useEffect(() => {
    typewriterAudio.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    if (!enabled) return;
    // Unlock audio context smoothly on any user gesture if already opted in.
    const onGesture = () => {
      void typewriterAudio.unlock();
    };
    window.addEventListener('pointerdown', onGesture, { once: true, passive: true });
    window.addEventListener('keydown', onGesture, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('keydown', onGesture);
    };
  }, [enabled]);

  const setSoundEnabled = useCallback(async (next: boolean) => {
    setEnabled(next);
    if (next) {
      setShowEnableHint(false);
      await typewriterAudio.unlock();
    }
    try {
      localStorage.setItem(SOUND_ENABLED_KEY, String(next));
    } catch {
      /* Ignore storage failure. */
    }
  }, []);

  const setVolume = useCallback((next: number) => {
    const clamped = Math.min(1, Math.max(0, next));
    setVolumeState(clamped);
    typewriterAudio.setVolume(clamped);
    try {
      localStorage.setItem(SOUND_VOLUME_KEY, String(clamped));
    } catch {
      /* Ignore storage failure. */
    }
  }, []);

  const dismissHint = useCallback(() => {
    setShowEnableHint(false);
    setHintDismissed(true);
  }, []);

  const trigger = useCallback(
    (kind: SoundKind) => {
      if (!enabled) {
        if (!hintDismissed && !showEnableHint) {
          setShowEnableHint(true);
        }
        return;
      }
      typewriterAudio.play(kind);
    },
    [enabled, hintDismissed, showEnableHint]
  );

  const testBell = useCallback(async () => {
    if (!enabled) {
      await setSoundEnabled(true);
    } else {
      await typewriterAudio.unlock();
    }
    typewriterAudio.play('bell');
  }, [enabled, setSoundEnabled]);

  return {
    enabled,
    volume,
    showEnableHint,
    setSoundEnabled,
    setVolume,
    dismissHint,
    trigger,
    testBell,
  };
}
