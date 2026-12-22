import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { IconBell, IconCheck, IconPlane, IconSparkle, IconUndo } from './icons';

/* ---------------------------------------------------------------------------
   App context (shared live flight + navigation + toasts)
--------------------------------------------------------------------------- */
export type ScreenId = 'onboarding' | 'home' | 'details';
export type NavKind = 'push' | 'pop' | 'fade' | 'initial';

export interface ToastSpec {
  text: string;
  icon?: 'check' | 'info' | 'plane' | 'bell' | 'undo';
  action?: { label: string; onClick: () => void };
  duration?: number;
}

export interface BookingState {
  status: 'active' | 'cancelled';
  date: string;
}

export interface SkyFlyContextValue {
  /** Minutes until landing (live) */
  remaining: number;
  total: number;
  autoAnimate: boolean;
  booking: BookingState;
  setBooking: React.Dispatch<React.SetStateAction<BookingState>>;
  go: (screen: ScreenId, kind: NavKind) => void;
  back: () => void;
  toast: (t: ToastSpec) => void;
}

export const SkyFlyContext = createContext<SkyFlyContextValue | null>(null);

export function useSkyFly(): SkyFlyContextValue {
  const ctx = useContext(SkyFlyContext);
  if (!ctx) throw new Error('useSkyFly must be used inside <SkyFlyApp>');
  return ctx;
}

/* ---------------------------------------------------------------------------
   Helpers
--------------------------------------------------------------------------- */
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function fmtDuration(min: number): { h: number; m: number; text: string } {
  const total = Math.max(0, Math.round(min));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return { h, m, text: h > 0 ? `${h}h ${m}m` : `${m}m` };
}

/** Photoreal SkyFly art generated with Figma AI, served from public/skyfly/ */
export const skyAsset = (file: string) => `${import.meta.env.BASE_URL}skyfly/${file}`;

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Tween a number toward `target` with requestAnimationFrame.
 * The first value is `from` (defaults to target, i.e. no intro tween).
 */
export function useTween(target: number, ms = 900, from?: number, ease: (t: number) => number = easeOutCubic): number {
  const [value, setValue] = useState(from ?? target);
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => {
    const start = valueRef.current;
    if (start === target) return;
    if (prefersReducedMotion() || ms <= 0) {
      setValue(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = clamp((now - t0) / ms, 0, 1);
      setValue(start + (target - start) * ease(t));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms, ease]);

  return value;
}

/** Keeps something mounted for `ms` after `open` flips false, so it can animate out. */
export function usePresence(open: boolean, ms = 320): { mounted: boolean; closing: boolean } {
  const [mounted, setMounted] = useState(open);
  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const t = window.setTimeout(() => setMounted(false), ms);
    return () => window.clearTimeout(t);
  }, [open, ms]);
  return { mounted: open || mounted, closing: !open && mounted };
}

/** Closes when a pointerdown lands outside `ref` */
export function useOutsideClose(ref: React.RefObject<HTMLElement | null>, open: boolean, onClose: () => void) {
  const cb = useRef(onClose);
  cb.current = onClose;
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) cb.current();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cb.current();
    };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, ref]);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/* ---------------------------------------------------------------------------
   Bottom sheet (lives inside the phone screen)
--------------------------------------------------------------------------- */
export const Sheet: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}> = ({ open, onClose, title, subtitle, children, footer }) => {
  const { mounted, closing } = usePresence(open, 340);
  const [dragY, setDragY] = useState(0);
  const drag = useRef<{ y: number; id: number } | null>(null);

  useEffect(() => {
    if (open) setDragY(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!mounted) return null;

  return (
    <div className={`sf-sheet-root${closing ? ' is-closing' : ''}`}>
      <button type="button" className="sf-sheet-scrim" aria-label="Close" onClick={onClose} />
      <section
        className="sf-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={dragY ? { transform: `translateY(${dragY}px)`, transition: 'none' } : undefined}
      >
        <div
          className="sf-sheet__grab"
          onPointerDown={(e) => {
            drag.current = { y: e.clientY, id: e.pointerId };
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            const scale = (e.currentTarget.getBoundingClientRect().width || 1) / (e.currentTarget as HTMLElement).offsetWidth || 1;
            setDragY(Math.max(0, (e.clientY - drag.current.y) / scale));
          }}
          onPointerUp={() => {
            if (!drag.current) return;
            drag.current = null;
            if (dragY > 90) onClose();
            setDragY(0);
          }}
          onPointerCancel={() => {
            drag.current = null;
            setDragY(0);
          }}
        >
          <span />
        </div>
        <header className="sf-sheet__head">
          <h3>{title}</h3>
          {subtitle && <p>{subtitle}</p>}
        </header>
        <div className="sf-sheet__body">{children}</div>
        {footer && <footer className="sf-sheet__foot">{footer}</footer>}
      </section>
    </div>
  );
};

/* ---------------------------------------------------------------------------
   Toast (drops out of the Dynamic Island area)
--------------------------------------------------------------------------- */
const TOAST_ICONS = {
  check: IconCheck,
  info: IconSparkle,
  plane: IconPlane,
  bell: IconBell,
  undo: IconUndo,
} as const;

export const Toast: React.FC<{ toast: (ToastSpec & { id: number }) | null; onDismiss: () => void }> = ({
  toast,
  onDismiss,
}) => {
  const [shown, setShown] = useState(toast);
  const { mounted, closing } = usePresence(!!toast, 300);

  useEffect(() => {
    if (toast) setShown(toast);
  }, [toast]);

  if (!mounted || !shown) return null;
  const Icon = TOAST_ICONS[shown.icon ?? 'check'];

  return (
    <div className={`sf-toast${closing ? ' is-closing' : ''}`} role="status" aria-live="polite" key={shown.id}>
      <span className={`sf-toast__icon sf-toast__icon--${shown.icon ?? 'check'}`}>
        <Icon size={15} strokeWidth={2.2} />
      </span>
      <span className="sf-toast__text">{shown.text}</span>
      {shown.action && (
        <button
          type="button"
          className="sf-toast__action"
          onClick={() => {
            shown.action?.onClick();
            onDismiss();
          }}
        >
          {shown.action.label}
        </button>
      )}
    </div>
  );
};
