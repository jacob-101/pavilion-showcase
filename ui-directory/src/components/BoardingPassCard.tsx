import React, { useEffect, useState } from 'react';

export interface BoardingPassCardProps {
  flightNumber?: string;
  origin?: string;
  destination?: string;
  gate?: string;
  seat?: string;
  zone?: string;
  autoAnimate?: boolean;
  className?: string;
}

// Deterministic realistic barcode bar heights (horizontal bars stacked vertically)
const BARCODE_ROWS: Array<{ y: number; h: number }> = [
  { y: 2, h: 4.5 }, { y: 10, h: 2 }, { y: 15, h: 3.5 }, { y: 22, h: 1.8 },
  { y: 27, h: 5 }, { y: 35, h: 2.4 }, { y: 41, h: 1.8 }, { y: 46, h: 4.2 },
  { y: 54, h: 2 }, { y: 59, h: 3 }, { y: 65, h: 4.8 }, { y: 73, h: 1.8 },
  { y: 78, h: 3.6 }, { y: 85, h: 2.2 }, { y: 90, h: 5.2 }, { y: 99, h: 2 },
  { y: 104, h: 3.2 }, { y: 110, h: 1.8 }, { y: 115, h: 4.5 }, { y: 123, h: 2.5 },
  { y: 129, h: 3.8 }, { y: 136, h: 1.8 }, { y: 141, h: 4.6 }, { y: 149, h: 2.2 },
  { y: 154, h: 3.4 }, { y: 161, h: 5 }, { y: 169, h: 2 }, { y: 174, h: 3.2 },
  { y: 180, h: 1.8 }, { y: 185, h: 4.4 }, { y: 193, h: 2.4 }, { y: 199, h: 3.6 },
  { y: 206, h: 2 }, { y: 211, h: 4.8 },
];

// Die-cut ticket silhouette with 44px corners and semicircular 24px top/bottom notches at x=578
const TICKET_SILHOUETTE_PATH = [
  'M 44 0',
  'L 554 0',
  'A 24 24 0 0 0 602 0',
  'L 801 0',
  'A 44 44 0 0 1 845 44',
  'L 845 346',
  'A 44 44 0 0 1 801 390',
  'L 602 390',
  'A 24 24 0 0 0 554 390',
  'L 44 390',
  'A 44 44 0 0 1 0 346',
  'L 0 44',
  'A 44 44 0 0 1 44 0 Z',
].join(' ');

const PlaneIcon: React.FC<{ className?: string; style?: React.CSSProperties }> = ({
  className,
  style,
}) => (
  <svg viewBox="0 0 32 32" fill="currentColor" className={className} style={style} aria-hidden="true">
    <path d="M29.5 16c0-1.2-2.2-2.1-4.8-2.3l-4.6-.2L13 3.2h-2.9l3.6 10.4-6.1.5-2.4-3.7H3.3l1.5 5.6-1.5 5.6h1.9l2.4-3.7 6.1.5-3.6 10.4H13l7.1-10.3 4.6-.2c2.6-.2 4.8-1.1 4.8-2.3z" />
  </svg>
);

export const BoardingPassCard: React.FC<BoardingPassCardProps> = ({
  flightNumber = 'GM 208',
  origin = 'HKG',
  destination = 'HND',
  gate = '24',
  seat = '12A',
  zone = '03',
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

  // Mini plane loops smoothly left-to-right across the dotted track (2.4s cycle)
  const planeCycle = autoAnimate ? (0.5 + elapsed / 2.4) % 1 : 0.5;
  const planeLeftPct = 8 + planeCycle * 84;
  // Smooth ease-in/out scale near endpoints matching strip_boarding.png
  const edgeFade = Math.sin(planeCycle * Math.PI);
  const planeScale = 0.38 + Math.pow(edgeFade, 0.45) * 0.68;

  // Blue glowing laser scanner sweeps smoothly up and down across the barcode
  const laserTopPct = autoAnimate ? 8 + ((1 - Math.cos(elapsed * 2.15)) / 2) * 84 : 14;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section
        className="boarding-shell"
        aria-label={`Boarding pass ${flightNumber}, ${origin} to ${destination}, gate ${gate}, seat ${seat}, zone ${zone}`}
      >
      {/* Die-cut white ticket background with semicircular perforation notches */}
      <svg viewBox="0 0 845 390" className="boarding-shell__bg" aria-hidden="true">
        <path d={TICKET_SILHOUETTE_PATH} fill="#fdffff" />
        {/* Vertical dashed tear perforation */}
        <line
          x1="578"
          y1="32"
          x2="578"
          y2="358"
          stroke="#c3ccd8"
          strokeWidth="3.2"
          strokeDasharray="8 11"
          strokeLinecap="round"
        />
      </svg>

      {/* Ticket foreground content */}
      <div className="boarding-card__content">
        {/* Left main pass */}
        <div className="boarding-card__main">
          <div className="ui-mono-label boarding-card__eyebrow">BOARDING PASS</div>

          <div className="boarding-card__route">
            <span className="boarding-card__airport">{origin}</span>
            <div className="boarding-card__flight-track" aria-hidden="true">
              <div className="boarding-card__flight-dots" />
              <PlaneIcon
                className="boarding-card__mini-plane"
                style={{
                  left: `${planeLeftPct.toFixed(1)}%`,
                  transform: `translate(-50%, -50%) scale(${planeScale.toFixed(2)})`,
                  opacity: Math.min(1, edgeFade * 3.5),
                }}
              />
            </div>
            <span className="boarding-card__airport">{destination}</span>
          </div>

          <div className="boarding-card__meta">
            <div>
              <div className="ui-mono-label boarding-card__meta-label">GATE</div>
              <div className="boarding-card__meta-value">{gate}</div>
            </div>
            <div>
              <div className="ui-mono-label boarding-card__meta-label">SEAT</div>
              <div className="boarding-card__meta-value">
                <span key={seat} className="boarding-card__seat-val">
                  {seat}
                </span>
              </div>
            </div>
            <div>
              <div className="ui-mono-label boarding-card__meta-label">ZONE</div>
              <div className="boarding-card__meta-value">{zone}</div>
            </div>
          </div>
        </div>

        {/* Right tear-off barcode stub */}
        <div className="boarding-card__stub">
          <PlaneIcon className="boarding-card__stub-plane" />

          <div className="boarding-card__barcode-wrap" aria-hidden="true">
            <svg viewBox="0 0 176 218" className="boarding-card__barcode-svg" preserveAspectRatio="none">
              <g fill="#0e1729">
                {BARCODE_ROWS.map((bar, i) => (
                  <rect key={i} x="0" y={bar.y} width="176" height={bar.h} rx="0.5" />
                ))}
              </g>
            </svg>

            <div
              className="boarding-card__laser"
              style={{ top: `${laserTopPct.toFixed(1)}%` }}
            />
          </div>

          <div className="ui-mono-label boarding-card__flight-num">{flightNumber}</div>
        </div>
      </div>
      </section>
    </div>
  );
};
