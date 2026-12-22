import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DetailsScreen } from './DetailsScreen';
import { HomeScreen } from './HomeScreen';
import { OnboardingScreen } from './OnboardingScreen';
import { PhoneFrame } from './PhoneFrame';
import {
  type BookingState,
  type NavKind,
  type ScreenId,
  SkyFlyContext,
  type SkyFlyContextValue,
  Toast,
  type ToastSpec,
} from './shared';

export const FLIGHT_TOTAL_MIN = 120;
export const FLIGHT_START_REMAINING = 79;
/** Demo clock: one flight minute every 2 s */
const TICK_MS = 2000;
const NAV_MS = 520;

export interface SkyFlyAppProps {
  initialScreen?: ScreenId;
  autoAnimate?: boolean;
  maxWidth?: number;
  label?: string;
}

interface Layer {
  id: number;
  screen: ScreenId;
}

interface Leaving extends Layer {
  kind: NavKind;
}

/**
 * One self-contained SkyFly phone: onboarding → home → details,
 * with iOS-style push/pop, a shared live flight clock and an app-level toast.
 */
export const SkyFlyApp: React.FC<SkyFlyAppProps> = ({
  initialScreen = 'onboarding',
  autoAnimate = true,
  maxWidth = 360,
  label = 'SkyFly app',
}) => {
  const idRef = useRef(1);
  const [stack, setStack] = useState<Layer[]>(() =>
    initialScreen === 'details'
      ? [
          { id: idRef.current++, screen: 'home' },
          { id: idRef.current++, screen: 'details' },
        ]
      : [{ id: idRef.current++, screen: initialScreen }],
  );
  const [lastKind, setLastKind] = useState<NavKind>('initial');
  const [leaving, setLeaving] = useState<Leaving | null>(null);
  const busy = useRef(false);

  /* ---- live flight clock ---- */
  const [remaining, setRemaining] = useState(FLIGHT_START_REMAINING);
  const landedTicks = useRef(0);
  useEffect(() => {
    if (!autoAnimate) return;
    const t = window.setInterval(() => {
      setRemaining((r) => {
        if (r > 0) return r - 1;
        landedTicks.current += 1;
        if (landedTicks.current >= 4) {
          landedTicks.current = 0;
          return FLIGHT_TOTAL_MIN;
        }
        return 0;
      });
    }, TICK_MS);
    return () => window.clearInterval(t);
  }, [autoAnimate]);

  /* ---- booking ---- */
  const [booking, setBooking] = useState<BookingState>({ status: 'active', date: 'Thu, 28 May' });

  /* ---- toast ---- */
  const [toast, setToast] = useState<(ToastSpec & { id: number }) | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const showToast = useCallback((t: ToastSpec) => {
    window.clearTimeout(toastTimer.current);
    const id = Date.now() + Math.random();
    setToast({ ...t, id });
    toastTimer.current = window.setTimeout(() => setToast(null), t.duration ?? (t.action ? 4200 : 2400));
  }, []);
  const dismissToast = useCallback(() => {
    window.clearTimeout(toastTimer.current);
    setToast(null);
  }, []);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  /* ---- navigation ---- */
  const finish = useCallback(() => {
    window.setTimeout(() => {
      setLeaving(null);
      busy.current = false;
    }, NAV_MS);
  }, []);

  const go = useCallback(
    (screen: ScreenId, kind: NavKind) => {
      if (busy.current) return;
      busy.current = true;
      setLastKind(kind);
      if (kind === 'push') {
        setStack((s) => [...s, { id: idRef.current++, screen }]);
      } else {
        setStack((s) => {
          const top = s[s.length - 1];
          if (top) setLeaving({ ...top, kind });
          return [{ id: idRef.current++, screen }];
        });
      }
      finish();
    },
    [finish],
  );

  const back = useCallback(() => {
    if (busy.current) return;
    setStack((s) => {
      if (s.length < 2) return s;
      busy.current = true;
      const top = s[s.length - 1];
      setLeaving({ ...top, kind: 'pop' });
      setLastKind('pop');
      finish();
      return s.slice(0, -1);
    });
  }, [finish]);

  const ctx = useMemo<SkyFlyContextValue>(
    () => ({
      remaining,
      total: FLIGHT_TOTAL_MIN,
      autoAnimate,
      booking,
      setBooking,
      go,
      back,
      toast: showToast,
    }),
    [remaining, autoAnimate, booking, go, back, showToast],
  );

  const top = stack[stack.length - 1];
  const indicator = top.screen === 'onboarding' ? 'light' : 'dark';

  const renderScreen = (screen: ScreenId, active: boolean, enter: NavKind) => {
    switch (screen) {
      case 'onboarding':
        return <OnboardingScreen active={active} />;
      case 'home':
        return <HomeScreen active={active} enter={enter} />;
      case 'details':
        return <DetailsScreen active={active} enter={enter} />;
    }
  };

  return (
    <SkyFlyContext.Provider value={ctx}>
      <PhoneFrame
        indicator={indicator}
        maxWidth={maxWidth}
        label={label}
        overlay={<Toast toast={toast} onDismiss={dismissToast} />}
      >
        <div className="sf-nav">
          {/* One keyed list ordered by creation, so screens keep their state (and DOM
              position) while they slide out or sit underneath a pushed screen. */}
          {[...stack.map((l) => ({ ...l, role: l.id === top.id ? 'top' : 'covered' })), ...(leaving ? [{ ...leaving, role: 'leaving' }] : [])]
            .sort((a, b) => a.id - b.id)
            .map((layer) => {
              const cls =
                layer.role === 'top'
                  ? `is-top sf-enter-${lastKind}`
                  : layer.role === 'covered'
                    ? 'is-covered'
                    : `is-leaving sf-leave-${leaving?.kind ?? 'pop'}`;
              return (
                <div
                  key={layer.id}
                  className={`sf-layer sf-layer--${layer.screen} ${cls}`}
                  aria-hidden={layer.role !== 'top'}
                  inert={layer.role !== 'top' ? true : undefined}
                >
                  {renderScreen(layer.screen, layer.role === 'top', layer.role === 'top' ? lastKind : 'initial')}
                  <div className="sf-layer__dim" />
                </div>
              );
            })}
        </div>
      </PhoneFrame>
    </SkyFlyContext.Provider>
  );
};
