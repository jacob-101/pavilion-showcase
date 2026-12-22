import React, { useEffect, useState } from 'react';

export interface BaggageCardProps {
  bagIndex?: number;
  totalBags?: number;
  beltLabel?: string;
  tagCode?: string;
  autoAnimate?: boolean;
  className?: string;
}

export const BaggageCard: React.FC<BaggageCardProps> = ({
  bagIndex = 1,
  totalBags = 2,
  beltLabel = 'Belt 06',
  tagCode = 'HND',
  autoAnimate = true,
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

  // Smooth belt conveyor offset (slats repeat every 30 units)
  const beltOffset = autoAnimate ? -((elapsed * 38) % 30) : 0;

  // Suitcase gently glides & rocks on the belt matching strip_baggage.png
  const phase = autoAnimate ? elapsed * 1.45 : 0.4;
  const travelX = autoAnimate ? Math.sin(phase * 0.72) * 52 : 24;
  const tiltDeg = autoAnimate ? Math.sin(phase * 2.1 + 0.6) * 9.5 : 10.5;
  const hopY = autoAnimate ? -Math.abs(Math.sin(phase * 2.1 + 0.6)) * 6.5 : -5;
  const shadowScaleX = 1 - Math.abs(hopY) * 0.015;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section
        className="ui-card ui-card--1col baggage-card"
        aria-label={`Baggage ${bagIndex} of ${totalBags}, ${beltLabel}`}
      >
      <header className="baggage-card__header">
        <span className="ui-mono-label baggage-card__label">BAGGAGE</span>
        <span className="ui-mono-label baggage-card__count">
          {bagIndex} / {totalBags}
        </span>
      </header>

      <div className="baggage-card__stage">
        <svg viewBox="0 0 410 264" className="baggage-card__svg" aria-hidden="true">
          <defs>
            <linearGradient id="suitcase-body" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#4c88ff" />
              <stop offset="48%" stopColor="#2661f2" />
              <stop offset="100%" stopColor="#1242d8" />
            </linearGradient>

            <linearGradient id="suitcase-gloss" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
              <stop offset="22%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="tag-gold" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffdc56" />
              <stop offset="100%" stopColor="#f5b814" />
            </linearGradient>

            <clipPath id="belt-clip">
              <rect x="0" y="212" width="410" height="36" />
            </clipPath>
          </defs>

          {/* Moving Conveyor Belt Track */}
          <rect x="0" y="212" width="410" height="36" fill="#edf0f5" />
          <g clipPath="url(#belt-clip)">
            <g transform={`translate(${beltOffset.toFixed(1)}, 0)`}>
              {Array.from({ length: 18 }, (_, i) => {
                const x = i * 30 - 30;
                return (
                  <line
                    key={i}
                    x1={x + 10}
                    y1="212"
                    x2={x}
                    y2="248"
                    stroke="#c6ceda"
                    strokeWidth="4.2"
                  />
                );
              })}
            </g>
          </g>
          {/* Belt bottom bevel shadow lip */}
          <rect x="0" y="248" width="410" height="12" fill="#e1e6ee" />

          {/* Ground shadow tracking suitcase */}
          <ellipse
            cx={(205 + travelX).toFixed(1)}
            cy="228"
            rx={(54 * shadowScaleX).toFixed(1)}
            ry="6.5"
            fill="#9ba6b8"
            fillOpacity="0.42"
          />

          {/* Rolling Hard-Shell Suitcase */}
          <g
            transform={`translate(${(205 + travelX).toFixed(1)}, ${(216 + hopY).toFixed(1)}) rotate(${tiltDeg.toFixed(2)})`}
          >
            {/* Telescoping dark navy handle */}
            <path
              d="M-21,-152 L-21,-182 C-21,-189 -16,-194 -9,-194 L9,-194 C16,-194 21,-189 21,-182 L21,-152"
              fill="none"
              stroke="#121a2a"
              strokeWidth="7.5"
              strokeLinecap="round"
            />

            {/* Two spinner wheels */}
            <circle cx="-35" cy="-6" r="9.5" fill="#121a2a" />
            <circle cx="35" cy="-6" r="9.5" fill="#121a2a" />

            {/* Suitcase shell */}
            <rect
              x="-58"
              y="-158"
              width="116"
              height="148"
              rx="24"
              fill="url(#suitcase-body)"
            />
            <rect
              x="-58"
              y="-158"
              width="116"
              height="148"
              rx="24"
              fill="url(#suitcase-gloss)"
            />

            {/* Vertical structural ribs */}
            <g fill="#73a4ff" fillOpacity="0.62">
              <rect x="-39" y="-140" width="8.5" height="112" rx="4.25" />
              <rect x="-19" y="-140" width="8.5" height="112" rx="4.25" />
              <rect x="1" y="-140" width="8.5" height="112" rx="4.25" />
              <rect x="21" y="-140" width="8.5" height="112" rx="4.25" />
              <rect x="39" y="-140" width="8.5" height="112" rx="4.25" />
            </g>

            {/* Angled golden HND luggage tag */}
            <g transform="translate(8, -74) rotate(-14)">
              <rect
                x="-46"
                y="-20"
                width="92"
                height="40"
                rx="9"
                fill="url(#tag-gold)"
                stroke="#ffe98a"
                strokeWidth="1.2"
              />
              <text
                x="0"
                y="7.5"
                textAnchor="middle"
                fill="#101828"
                fontFamily="var(--font-mono)"
                fontSize="20"
                fontWeight="700"
                letterSpacing="2"
              >
                {tagCode}
              </text>
            </g>
          </g>
        </svg>
      </div>

      <div className="baggage-card__footer">{beltLabel}</div>
      </section>
    </div>
  );
};
