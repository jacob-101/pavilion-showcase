import React, { useEffect, useState } from 'react';

export interface HeadingCompassCardProps {
  /** Animate compass heading sweep automatically */
  autoAnimate?: boolean;
  /** Optional static heading in degrees (0-359) */
  heading?: number;
  className?: string;
}

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const start = polar(cx, cy, r, startDeg);
  const end = polar(cx, cy, r, endDeg);
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export const HeadingCompassCard: React.FC<HeadingCompassCardProps> = ({
  autoAnimate = true,
  heading,
  className = '',
}) => {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!autoAnimate || typeof heading === 'number') return;
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setElapsed((now - start) / 1000);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [autoAnimate, heading]);

  // Smoothly sweeps between ~018° and ~091° matching strip_heading.png
  const rawHeading =
    typeof heading === 'number'
      ? heading
      : autoAnimate
        ? 55 + 36 * Math.sin(elapsed * 1.15 + 0.62)
        : 76;

  const normalized = ((rawHeading % 360) + 360) % 360;
  const displayDeg = `${String(Math.round(normalized)).padStart(3, '0')}°`;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section
        className="ui-card ui-card--1col heading-card"
        aria-label={`Compass heading ${displayDeg}`}
      >
      <header className="heading-card__header">
        <span className="ui-mono-label heading-card__label">HEADING</span>
        <span className="heading-card__degrees">{displayDeg}</span>
      </header>

      <div className="heading-card__dial-wrap">
        <svg viewBox="0 0 280 280" className="heading-card__svg" aria-hidden="true">
          {/* Outer delicate compass bezel */}
          <circle
            cx="140"
            cy="140"
            r="130"
            fill="none"
            stroke="rgba(255, 255, 255, 0.2)"
            strokeWidth="2"
          />

          {/* Golden sector arc tracking current needle heading */}
          <path
            d={describeArc(140, 140, 108, normalized - 33, normalized + 33)}
            fill="none"
            stroke="#f5ba26"
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeOpacity="0.72"
          />

          {/* 72 radial degree ticks (24 major every 15°, 48 minor every 5°) */}
          {Array.from({ length: 72 }, (_, i) => {
            const angle = i * 5;
            const isMajor = i % 3 === 0;
            const pOuter = polar(140, 140, 118, angle);
            const pInner = polar(140, 140, isMajor ? 102 : 109, angle);
            return (
              <line
                key={i}
                x1={pOuter.x}
                y1={pOuter.y}
                x2={pInner.x}
                y2={pInner.y}
                stroke="#ffffff"
                strokeOpacity={isMajor ? 0.85 : 0.36}
                strokeWidth={isMajor ? 2.6 : 1.5}
                strokeLinecap="round"
              />
            );
          })}

          {/* Faceted two-tone 3D compass diamond needle (0° = pointing North/Up) */}
          <g transform={`rotate(${normalized.toFixed(2)} 140 140)`}>
            {/* Subtle drop shadow under needle */}
            <polygon
              points="140,62 156,144 140,220 124,144"
              fill="#0b2375"
              fillOpacity="0.22"
              transform="translate(0, 4)"
            />
            {/* North pointer: left facet deep gold, right facet radiant gold */}
            <polygon points="140,62 124,140 140,140" fill="#e5a308" />
            <polygon points="140,62 156,140 140,140" fill="#ffd43b" />
            {/* South tail: left facet pure white, right facet silver-gray */}
            <polygon points="140,218 124,140 140,140" fill="#ffffff" />
            <polygon points="140,218 156,140 140,140" fill="#d8e1ee" />
            {/* Center obsidian pivot pin */}
            <circle cx="140" cy="140" r="11" fill="#0d1627" />
          </g>

          {/* Cardinal markers */}
          <g
            fontFamily="var(--font-sans)"
            fontWeight="800"
            fontSize="21"
            textAnchor="middle"
            dominantBaseline="central"
          >
            <text x="140" y="55" fill="#ffca28">
              N
            </text>
            <text x="225" y="140" fill="#ffffff">
              E
            </text>
            <text x="140" y="225" fill="#ffffff">
              S
            </text>
            <text x="55" y="140" fill="#ffffff">
              W
            </text>
          </g>
        </svg>
      </div>
      </section>
    </div>
  );
};
