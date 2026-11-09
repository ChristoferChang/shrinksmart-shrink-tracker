import { useEffect, useRef, useState } from 'react';

/**
 * Smoothly tweens a displayed number toward `target` whenever it changes, so
 * output metrics feel responsive as sliders move. Cubic ease-out; respects the
 * user's reduced-motion preference by snapping instantly.
 */
export function useAnimatedNumber(target: number, duration = 450): number {
  const [display, setDisplay] = useState(target);
  const displayRef = useRef(target);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    // When the tab is backgrounded, requestAnimationFrame is throttled/paused,
    // which would freeze the tween mid-flight — snap to the final value instead.
    const hidden = typeof document !== 'undefined' && document.hidden;
    const from = displayRef.current;
    if (reduce || hidden || from === target) {
      displayRef.current = target;
      setDisplay(target);
      return;
    }
    let start: number | null = null;
    const tick = (now: number) => {
      if (start === null) start = now;
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const cur = from + (target - from) * eased;
      displayRef.current = cur;
      setDisplay(cur);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [target, duration]);

  return display;
}
