import React, { useEffect, useState } from 'react';

export interface AirportExpressCardProps {
  lineName?: string;
  originLabel?: string;
  destinationLabel?: string;
  totalMinutes?: number;
  autoAnimate?: boolean;
  /** Optional static progress along the route (0 to 1) */
  progress?: number;
  className?: string;
}

interface CubicSeg {
  p0: [number, number];
  p1: [number, number];
  p2: [number, number];
  p3: [number, number];
}

// Smooth Haneda -> Shinagawa route polyline matching 7_airport_express.png
const ROUTE_SEGMENTS: CubicSeg[] = [
  { p0: [92, 304], p1: [148, 276], p2: [204, 248], p3: [256, 224] },
  { p0: [256, 224], p1: [294, 206], p2: [316, 210], p3: [358, 232] },
  { p0: [358, 232], p1: [400, 254], p2: [416, 266], p3: [452, 250] },
  { p0: [452, 250], p1: [486, 235], p2: [520, 220], p3: [554, 204] },
  { p0: [554, 204], p1: [614, 177], p2: [672, 152], p3: [728, 128] },
];

const ROUTE_PATH_D =
  `M${ROUTE_SEGMENTS[0].p0[0]},${ROUTE_SEGMENTS[0].p0[1]} ` +
  ROUTE_SEGMENTS.map(
    (s) => `C${s.p1[0]},${s.p1[1]} ${s.p2[0]},${s.p2[1]} ${s.p3[0]},${s.p3[1]}`,
  ).join(' ');

const STATIONS = [
  { x: 92, y: 304, label: 'Haneda', offsetY: 42 },
  { x: 256, y: 224, label: null, offsetY: 0 },
  { x: 554, y: 204, label: null, offsetY: 0 },
  { x: 728, y: 128, label: 'Shinagawa', offsetY: 44 },
];

function evalRoute(uNorm: number): { x: number; y: number; angle: number } {
  const clamped = Math.min(1, Math.max(0, uNorm));
  const scaled = clamped * ROUTE_SEGMENTS.length;
  const idx = Math.min(ROUTE_SEGMENTS.length - 1, Math.floor(scaled));
  const t = scaled - idx;
  const s = ROUTE_SEGMENTS[idx];
  const mt = 1 - t;

  const x =
    mt * mt * mt * s.p0[0] +
    3 * mt * mt * t * s.p1[0] +
    3 * mt * t * t * s.p2[0] +
    t * t * t * s.p3[0];
  const y =
    mt * mt * mt * s.p0[1] +
    3 * mt * mt * t * s.p1[1] +
    3 * mt * t * t * s.p2[1] +
    t * t * t * s.p3[1];

  const dx =
    3 * mt * mt * (s.p1[0] - s.p0[0]) +
    6 * mt * t * (s.p2[0] - s.p1[0]) +
    3 * t * t * (s.p3[0] - s.p2[0]);
  const dy =
    3 * mt * mt * (s.p1[1] - s.p0[1]) +
    6 * mt * t * (s.p2[1] - s.p1[1]) +
    3 * t * t * (s.p3[1] - s.p2[1]);

  return { x, y, angle: (Math.atan2(dy, dx) * 180) / Math.PI };
}

export const AirportExpressCard: React.FC<AirportExpressCardProps> = ({
  lineName = 'Airport Express',
  originLabel = 'Haneda',
  destinationLabel = 'Shinagawa',
  totalMinutes = 24,
  autoAnimate = true,
  progress,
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

  // 6-second continuous journey starting halfway (~12 min) matching reference video
  const u =
    typeof progress === 'number'
      ? Math.min(1, Math.max(0, progress))
      : autoAnimate
        ? (0.5 + elapsed / 6.0) % 1
        : 0.5;

  const puck = evalRoute(u);
  const etaMins = Math.max(1, Math.round(totalMinutes * (1 - u)));
  const pulse = (elapsed * 0.5) % 1;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section
        className="ui-card ui-card--2col map-card"
        aria-label={`${lineName} from ${originLabel} to ${destinationLabel}, ${etaMins} min remaining`}
      >
      {/* Top-left floating route badge */}
      <div className="map-card__pill">
        <span className="map-card__pill-dot" aria-hidden="true" />
        <span className="map-card__pill-text">{lineName}</span>
      </div>

      {/* Stylized Tokyo Vector Map */}
      <svg viewBox="0 0 845 390" className="map-card__svg" aria-hidden="true">
        <defs>
          <filter id="puck-shadow" x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="6" stdDeviation="7" floodColor="#1843b8" floodOpacity="0.25" />
          </filter>
          <filter id="pin-shadow" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#0d1627" floodOpacity="0.26" />
          </filter>
        </defs>

        {/* Base urban land fill */}
        <rect x="0" y="0" width="845" height="390" fill="#e2e8f0" />

        {/* Angled Tokyo city street grid */}
        <g transform="translate(422 195) rotate(-22) translate(-520 -340)" stroke="#ffffff" fill="none">
          {Array.from({ length: 18 }, (_, i) => (
            <line
              key={`v-${i}`}
              x1={i * 68}
              y1="-80"
              x2={i * 68}
              y2="760"
              strokeWidth={i % 4 === 0 ? 11 : 6.5}
              strokeOpacity="0.92"
            />
          ))}
          {Array.from({ length: 13 }, (_, i) => (
            <line
              key={`h-${i}`}
              x1="-80"
              y1={i * 64}
              x2="1220"
              y2={i * 64}
              strokeWidth={i % 4 === 0 ? 11 : 6.5}
              strokeOpacity="0.92"
            />
          ))}
        </g>

        {/* Curving metropolitan arterial highway */}
        <path
          d="M-20,104 C95,180 186,184 282,126 C380,66 490,52 628,54 C718,55 782,52 865,48"
          fill="none"
          stroke="#ffffff"
          strokeWidth="22"
          strokeLinecap="round"
        />

        {/* Meandering Tama / Tokyo Bay river channel */}
        <path
          d="M440,-20 C425,40 402,82 436,128 C472,174 510,206 476,278 C452,330 462,368 486,415"
          fill="none"
          stroke="#a8caff"
          strokeWidth="56"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Express route soft glow halo */}
        <path
          d={ROUTE_PATH_D}
          fill="none"
          stroke="#467bff"
          strokeWidth="24"
          strokeOpacity="0.22"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Primary cobalt transit route line */}
        <path
          d={ROUTE_PATH_D}
          fill="none"
          stroke="#1b55ee"
          strokeWidth="13.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Pulsing station rings & stop nodes */}
        {STATIONS.map((st, idx) => {
          const ringPhase = (pulse + idx * 0.25) % 1;
          const displayLabel =
            idx === 0 ? originLabel : idx === STATIONS.length - 1 ? destinationLabel : null;
          return (
            <g key={idx}>
              <circle
                cx={st.x}
                cy={st.y}
                r={16 + ringPhase * 34}
                fill="none"
                stroke="#3b6ff2"
                strokeWidth="1.6"
                strokeOpacity={autoAnimate ? (1 - ringPhase) * 0.42 : 0.24}
              />
              <circle cx={st.x} cy={st.y} r="14" fill="#0e172a" />
              <circle cx={st.x} cy={st.y} r="6.2" fill="#ffffff" />
              {displayLabel && (
                <text
                  x={st.x}
                  y={st.y + st.offsetY}
                  textAnchor="middle"
                  fill="#0f172a"
                  fontFamily="var(--font-sans)"
                  fontWeight="800"
                  fontSize="24"
                  letterSpacing="-0.5"
                >
                  {displayLabel}
                </text>
              )}
            </g>
          );
        })}

        {/* Shinagawa Destination Teardrop Pin */}
        <g transform="translate(728, 114)" filter="url(#pin-shadow)">
          <path
            d="M0,0 C-18,-22 -33,-39 -33,-57 C-33,-76 -18.2,-90 0,-90 C18.2,-90 33,-76 33,-57 C33,-39 18,-22 0,0 Z"
            fill="#121a2b"
          />
          <circle cx="0" cy="-57" r="12.5" fill="#ffca28" />
        </g>

        {/* Animated navigation arrow puck gliding along the route */}
        <g transform={`translate(${puck.x.toFixed(1)}, ${puck.y.toFixed(1)})`}>
          {/* Concentric blue radar aura */}
          <circle cx="0" cy="0" r="54" fill="#2c63f0" fillOpacity="0.16" />
          <circle
            cx="0"
            cy="0"
            r={34 + pulse * 30}
            fill="none"
            stroke="#2c63f0"
            strokeWidth="1.8"
            strokeOpacity={autoAnimate ? (1 - pulse) * 0.45 : 0.22}
          />
          {/* Crisp white puck */}
          <circle cx="0" cy="0" r="31" fill="#ffffff" filter="url(#puck-shadow)" />
          {/* Tangent-aligned cobalt navigation chevron */}
          <g transform={`rotate(${puck.angle.toFixed(1)})`}>
            <path d="M18,0 L-13,-13 L-6.5,0 L-13,13 Z" fill="#1b55ee" />
          </g>
        </g>
      </svg>

      {/* Bottom-right live ETA pill */}
      <div className="map-card__eta">{etaMins} min</div>
      </section>
    </div>
  );
};
