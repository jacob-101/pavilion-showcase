import { useEffect, useRef, useState } from 'react';

/**
 * Steps through named phases on a timer. `steps` are [startMs, phase] pairs in order;
 * after `total` ms it loops (or holds the last phase when loop is false).
 * Returns the current phase and the number of completed cycles.
 */
export function useTimeline<T extends string>(
  steps: ReadonlyArray<readonly [number, T]>,
  total: number,
  { playing = true, loop = true, restartKey = 0 }: { playing?: boolean; loop?: boolean; restartKey?: unknown } = {},
): { phase: T; cycle: number } {
  const [phase, setPhase] = useState<T>(steps[0][1]);
  const [cycle, setCycle] = useState(0);
  const stepsRef = useRef(steps);
  stepsRef.current = steps;

  useEffect(() => {
    if (!playing) return;
    const s = stepsRef.current;
    setPhase(s[0][1]);
    const timers = s.slice(1).map(([at, p]) => window.setTimeout(() => setPhase(p), at));
    if (loop) timers.push(window.setTimeout(() => setCycle((c) => c + 1), total));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [playing, loop, total, cycle, restartKey]);

  return { phase, cycle };
}

/** True once the element has scrolled into view (stays true unless `once` is false). */
export function useInView<T extends Element>(threshold = 0.35, once = true) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          if (once) io.disconnect();
        } else if (!once) setInView(false);
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold, once]);
  return [ref, inView] as const;
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/** Tweens a number toward `target` with requestAnimationFrame. */
export function useAnimatedNumber(target: number, duration = 900, from?: number) {
  const [value, setValue] = useState(from ?? target);
  const valueRef = useRef(value);
  valueRef.current = value;
  useEffect(() => {
    const start = valueRef.current;
    if (start === target) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      setValue(start + (target - start) * easeOutCubic(t));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
