// frontend/src/hooks/index.ts
import { useState, useEffect, useRef, useCallback } from 'react';

// ==========================================
// 1. useDebounce
// ==========================================
/**
 * useDebounce — Delays updating the returned value until `delay` ms
 * have passed since the last change to `value`.
 *
 * @param value  The value to debounce (any type)
 * @param delay  Debounce delay in ms (default: 500ms)
 * @returns      The debounced value
 */
export function useDebounce<T>(value: T, delay = 500): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

// ==========================================
// 2. useSound
// ==========================================
/**
 * useSound — Synthesized audio feedback using Web Audio API.
 * No external MP3 files required.
 *
 * Usage:
 *   const { playSuccess, playWarning, playCritical } = useSound();
 */
export function useSound() {
  const ctxRef = useRef<AudioContext | null>(null);

  // Create AudioContext lazily on first user interaction
  const getCtx = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    if (!ctxRef.current) {
      try {
        ctxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      } catch {
        return null;
      }
    }
    // Resume if suspended (browser autoplay policy)
    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume().catch(() => {});
    }
    return ctxRef.current;
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      ctxRef.current?.close().catch(() => {});
    };
  }, []);

  /**
   * Helper: play a single tone
   */
  const playTone = useCallback(
    (
      frequency: number,
      duration: number,
      type: OscillatorType = 'sine',
      gain = 0.3,
      delay = 0
    ) => {
      const ctx = getCtx();
      if (!ctx) return;

      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, ctx.currentTime + delay);

      gainNode.gain.setValueAtTime(0, ctx.currentTime + delay);
      gainNode.gain.linearRampToValueAtTime(gain, ctx.currentTime + delay + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);

      oscillator.start(ctx.currentTime + delay);
      oscillator.stop(ctx.currentTime + delay + duration);
    },
    [getCtx]
  );

  /**
   * playSuccess — Low, pleasant bip (access granted / QR rotated)
   */
  const playSuccess = useCallback(() => {
    playTone(880, 0.15, 'sine', 0.2);
    playTone(1100, 0.15, 'sine', 0.2, 0.15);
  }, [playTone]);

  /**
   * playWarning — Two-tone chirp (mid-severity event)
   */
  const playWarning = useCallback(() => {
    playTone(440, 0.2, 'triangle', 0.3);
    playTone(550, 0.2, 'triangle', 0.3, 0.25);
  }, [playTone]);

  /**
   * playCritical — Short alarm loop (risk score ≥ 75 / DENIED)
   */
  const playCritical = useCallback(() => {
    // Three rapid descending beeps
    playTone(1200, 0.18, 'sawtooth', 0.35, 0);
    playTone(900, 0.18, 'sawtooth', 0.35, 0.22);
    playTone(1200, 0.18, 'sawtooth', 0.35, 0.44);
  }, [playTone]);

  return { playSuccess, playWarning, playCritical };
}
