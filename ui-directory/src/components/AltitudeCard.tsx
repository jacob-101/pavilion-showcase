import React, { useEffect, useState } from 'react';

export interface AltitudeCardProps {
  /** Animate the telemetry marker smoothly along the elevation curve */
  autoAnimate?: boolean;
  /** Optional static position along the curve (0 to 1) */
  position?: number;
  unit?: string;
  className?: string;
}

// Piecewise cubic Bezier altitude curve matching the exact profile in 4_altitude.png
interface CubicSeg {
  p0: [number, number];
  p1: [number, number];
  p2: [number, number];
  p3: [number, number];
}

const SEGMENTS: CubicSeg[] = [
  { p0: [0, 366], p1: [42, 366], p2: [68, 355], p3: [95, 316] },
  { p0: [95, 316], p1: [120, 281], p2: [148, 278], p3: [176, 240] },
  { p0: [176, 240], p1: [204, 204], p2: [224, 196], p3: [252, 198] },
  { p0: [252, 198], p1: [282, 200], p2: [302, 210], p3: [328, 202] },
  { p0: [328, 202], p1: [358, 193], p2: [380, 187], p3: [410, 187] },
];

const CURVE_PATH =
  `M${SEGMENTS[0].p0[0]},${SEGMENTS[0].p0[1]} ` +
  SEGMENTS.map(
    (s) => `C${s.p1[0]},${s.p1[1]} ${s.p2[0]},${s.p2[1]} ${s.p3[0]},${s.p3[1]}`,
  ).join(' ');

const AREA_PATH = `${CURVE_PATH} L410,390 L0,390 Z`;

function evalCurveAt(uNorm: number): { x: number; y: number } {
  const clamped = Math.min(1, Math.max(0, uNorm));
  const scaled = clamped * SEGMENTS.length;
  const idx = Math.min(SEGMENTS.length - 1, Math.floor(scaled));
  const t = scaled - idx;
  const seg = SEGMENTS[idx];
  const mt = 1 - t;
  const x =
    mt * mt * mt * seg.p0[0] +
    3 * mt * mt * t * seg.p1[0] +
    3 * mt * t * t * seg.p2[0] +
    t * t * t * seg.p3[0];
  const y =
    mt * mt * mt * seg.p0[1] +
    3 * mt * mt * t * seg.p1[1] +
    3 * mt * t * t * seg.p2[1] +
    t * t * t * seg.p3[1];
  return { x, y };
}

function yToAltitudeFt(y: number): number {
  // Maps y=366 -> ~14,500 ft, y=288 -> ~22,600 ft, y=198 -> ~35,200 ft, y=187 -> ~36,200 ft
  const norm = (366 - y) / (366 - 187);
  const raw = 14800 + norm * 21400;
  return Math.round(raw / 100) * 100;
}

export const AltitudeCard: React.FC<AltitudeCardProps> = ({
  autoAnimate = true,
  position,
  unit = 'ft',
  className = '',
}) => {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!autoAnimate) return;
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setElapsed((now - start) / 1000);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [autoAnimate]);

  // Oscillate smoothly along the climb and cruising ridge matching strip_altitude.png
  const u =
    typeof position === 'number'
      ? position
      : autoAnimate
        ? 0.56 + 0.34 * Math.sin(elapsed * 1.05 + 0.15)
        : 0.6;

  const dot = evalCurveAt(u);
  const altitude = yToAltitudeFt(dot.y);
  const ripple = (elapsed * 0.62) % 1;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section
        className="ui-card ui-card--1col altitude-card"
        aria-label={`Altitude ${altitude.toLocaleString()} ${unit}`}
      >
      <div className="altitude-card__top">
        <div className="ui-mono-label altitude-card__label">ALTITUDE</div>
        <div className="altitude-card__readout">
          <span className="altitude-card__value">{altitude.toLocaleString('en-US')}</span>
          <span className="altitude-card__unit">{unit}</span>
        </div>
      </div>

      <svg viewBox="0 0 410 390" className="altitude-card__chart-svg" aria-hidden="true">
        <defs>
          <linearGradient id="altitude-area-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#2663ff" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#1942b8" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#102154" stopOpacity="0.85" />
          </linearGradient>

          <radialGradient id="altitude-dot-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffca28" stopOpacity="0.72" />
            <stop offset="55%" stopColor="#ffca28" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#ffca28" stopOpacity="0" />
          </radialGradient>

          <filter id="altitude-line-glow" x="-10%" y="-20%" width="120%" height="140%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Horizontal grid lines */}
        <g stroke="rgba(164, 184, 214, 0.14)" strokeWidth="1.2">
          <line x1="36" y1="196" x2="374" y2="196" />
          <line x1="36" y1="244" x2="374" y2="244" />
          <line x1="36" y1="292" x2="374" y2="292" />
          <line x1="36" y1="340" x2="374" y2="340" />
        </g>

        {/* Blue gradient elevation area */}
        <path d={AREA_PATH} fill="url(#altitude-area-grad)" />

        {/* Glowing periwinkle ridge line */}
        <path
          d={CURVE_PATH}
          fill="none"
          stroke="#7cb2ff"
          strokeWidth="5"
          strokeLinecap="round"
          filter="url(#altitude-line-glow)"
        />

        {/* Pulsing golden sonar ring */}
        <circle
          cx={dot.x}
          cy={dot.y}
          r={12 + ripple * 28}
          fill="none"
          stroke="#ffca28"
          strokeWidth="1.6"
          strokeOpacity={autoAnimate ? (1 - ripple) * 0.65 : 0.35}
        />

        {/* Warm golden radial halo + active dot */}
        <circle cx={dot.x} cy={dot.y} r="36" fill="url(#altitude-dot-halo)" />
        <circle cx={dot.x} cy={dot.y} r="11.5" fill="#ffca28" />
      </svg>
      </section>
    </div>
  );
};
