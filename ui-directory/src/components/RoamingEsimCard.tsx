import React, { useEffect, useState } from 'react';

export interface RoamingEsimCardProps {
  /** Controlled toggle state; leave undefined for internal state */
  enabled?: boolean;
  defaultEnabled?: boolean;
  onToggle?: (enabled: boolean) => void;
  networkLabel?: string;
  label?: string;
  /** Animate the 5G wave pulse while enabled */
  autoAnimate?: boolean;
  className?: string;
}

// 5 concentric Wi-Fi / 5G signal arcs matching 9_roaming_on.png
const ARC_RADII = [32, 54, 76, 98, 120];
const CX = 110;
const CY = 132;

function arcPath(r: number): string {
  const startRad = (-135 * Math.PI) / 180;
  const endRad = (-45 * Math.PI) / 180;
  const x1 = CX + r * Math.cos(startRad);
  const y1 = CY + r * Math.sin(startRad);
  const x2 = CX + r * Math.cos(endRad);
  const y2 = CY + r * Math.sin(endRad);
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

// Interpolate smoothly from slate (#4a5669) -> golden amber (#ffca28) -> crisp white (#ffffff)
function getArcStyle(arcIndex: number, wavePos: number, isOn: boolean) {
  if (!isOn) {
    return { stroke: '#4a5669', glow: false };
  }
  const dist = wavePos - arcIndex;
  // Leading wave crest glows brilliant white
  if (dist >= -0.45 && dist <= 0.55) {
    return { stroke: '#ffffff', glow: true };
  }
  // Trailing energy glows radiant gold fading to warm ochre
  if (dist > 0.55 && dist <= 2.35) {
    return { stroke: '#ffca28', glow: true };
  }
  if (dist > 2.35 && dist <= 3.35) {
    return { stroke: '#b8912a', glow: false };
  }
  return { stroke: '#4a5669', glow: false };
}

export const RoamingEsimCard: React.FC<RoamingEsimCardProps> = ({
  enabled,
  defaultEnabled = true,
  onToggle,
  networkLabel = '5G',
  label = 'Travel eSIM',
  autoAnimate = true,
  className = '',
}) => {
  const [internalOn, setInternalOn] = useState(defaultEnabled);
  const [elapsed, setElapsed] = useState(0);

  const isOn = typeof enabled === 'boolean' ? enabled : internalOn;

  useEffect(() => {
    if (!autoAnimate || !isOn) return;
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setElapsed((now - start) / 1000);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [autoAnimate, isOn]);

  const handleToggle = () => {
    const next = !isOn;
    if (typeof enabled !== 'boolean') {
      setInternalOn(next);
    }
    onToggle?.(next);
  };

  // Wave sweeps upward from dot (-1) through arcs 0..4 and wraps cleanly
  const wavePos = autoAnimate ? -0.4 + ((elapsed * 3.1 + 3.4) % 6.8) : 3.0;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section
        className="ui-card ui-card--1col roaming-card"
        aria-label={`Roaming ${networkLabel} ${label} ${isOn ? 'enabled' : 'disabled'}`}
      >
      <header className="roaming-card__header">
        <span className="ui-mono-label roaming-card__label">ROAMING</span>
        <span
          className={`ui-mono-label roaming-card__badge ${!isOn ? 'roaming-card__badge--off' : ''}`}
        >
          {networkLabel}
        </span>
      </header>

      <div className="roaming-card__signal-wrap" aria-hidden="true">
        <svg viewBox="0 0 220 156" className="roaming-card__svg">
          <defs>
            <filter id="signal-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* 5 concentric signal waves */}
          {ARC_RADII.map((r, idx) => {
            const st = getArcStyle(idx, wavePos, isOn);
            return (
              <path
                key={idx}
                d={arcPath(r)}
                fill="none"
                stroke={st.stroke}
                strokeWidth="12.5"
                strokeLinecap="round"
                filter={st.glow ? 'url(#signal-glow)' : undefined}
                style={{ transition: 'stroke 160ms ease' }}
              />
            );
          })}

          {/* Signal emitter base dot */}
          <circle
            cx={CX}
            cy={CY}
            r="12"
            fill={isOn ? '#ffca28' : '#4f5b6e'}
            filter={isOn ? 'url(#signal-glow)' : undefined}
            style={{ transition: 'fill 220ms ease' }}
          />
        </svg>
      </div>

      <div className="roaming-card__capsule">
        <span className="roaming-card__esim-label">{label}</span>
        <button
          type="button"
          role="switch"
          aria-checked={isOn}
          aria-label={`Toggle ${label}`}
          className={`roaming-toggle ${isOn ? 'is-on' : ''}`}
          onClick={handleToggle}
        >
          <span className="roaming-toggle__knob" />
        </button>
      </div>
      </section>
    </div>
  );
};
