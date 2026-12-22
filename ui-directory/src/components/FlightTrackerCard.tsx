import React, { useEffect, useMemo, useState } from 'react';

export interface FlightTrackerCardProps {
  flightNumber?: string;
  origin?: string;
  destination?: string;
  /** Total flight duration in minutes used to compute remaining countdown */
  totalDurationMinutes?: number;
  /** Animate plane along the route automatically */
  autoAnimate?: boolean;
  /** Optional fixed progress override (0 to 1) when autoAnimate is false */
  progress?: number;
  className?: string;
}

// Simplified East Asia coastline polygons in [lon, lat] for crisp halftone dot projection
const EAST_ASIA_POLYGONS: Array<Array<[number, number]>> = [
  // Mainland China, Manchuria, Siberia, Indochina
  [
    [70, 56], [136, 56], [141, 52], [139, 46], [135, 43], [131, 42.5],
    [129, 41], [125, 40], [122.5, 40.5], [121, 39], [118.5, 39], [118, 37.5],
    [122.5, 37.2], [120, 35.5], [120.5, 33], [122, 31], [121.5, 29.2],
    [120.5, 27], [119.5, 25], [117.5, 23.5], [114.8, 22.4], [112.5, 21.5],
    [109.5, 21.2], [108, 21.5], [106, 19.5], [108.5, 16], [109.2, 12.5],
    [105.5, 9], [102.5, 11], [100, 13.5], [98, 9], [95, 16], [89, 22], [72, 22],
  ],
  // Korean Peninsula
  [
    [124.5, 40.2], [129.2, 41.2], [129.6, 38], [129.3, 35.1],
    [126.4, 34.6], [126.1, 37.5], [125.2, 39.2],
  ],
  // Japan - Honshu
  [
    [131.0, 34.1], [133.5, 34.5], [135.5, 34.2], [137.0, 34.6], [139.8, 35.2],
    [140.9, 36.2], [141.6, 38.6], [141.8, 40.6], [140.4, 41.3], [139.8, 39.2],
    [138.8, 37.4], [136.6, 36.7], [134.5, 35.6], [132.2, 34.9],
  ],
  // Japan - Hokkaido
  [
    [140.2, 41.6], [142.2, 42.2], [144.8, 43.2], [145.3, 44.3],
    [142.8, 44.9], [141.4, 45.2], [140.2, 43.3],
  ],
  // Japan - Kyushu
  [
    [129.8, 33.6], [131.8, 33.4], [131.6, 31.3], [130.2, 31.1], [129.5, 32.5],
  ],
  // Japan - Shikoku
  [
    [132.3, 33.4], [134.6, 34.1], [134.3, 32.9], [132.6, 32.7],
  ],
  // Taiwan
  [
    [120.2, 22.1], [121.2, 22.3], [122.0, 25.1], [121.3, 25.3], [120.1, 23.6],
  ],
  // Hainan
  [
    [108.6, 18.4], [110.9, 18.7], [111.1, 20.1], [109.2, 19.9],
  ],
  // Philippines - Luzon
  [
    [119.9, 14.3], [121.5, 13.5], [123.6, 13.2], [122.4, 16.5],
    [122.1, 18.5], [120.4, 18.4], [119.8, 16.2],
  ],
  // Sakhalin
  [
    [141.8, 46.2], [143.6, 46.8], [143.4, 53.6], [141.7, 53.4],
  ],
];

function pointInPolygon(lon: number, lat: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function isLand(lon: number, lat: number): boolean {
  for (let i = 0; i < EAST_ASIA_POLYGONS.length; i++) {
    if (pointInPolygon(lon, lat, EAST_ASIA_POLYGONS[i])) return true;
  }
  return false;
}

// Globe geometry constants in the 845 x 390 viewBox
const GLOBE_CX = 638;
const GLOBE_CY = 290;
const GLOBE_R = 278;
// Zoomed orthographic center tuned so HKG & HND sit in exact reference positions
const LAT0 = 26.5;
const LON0 = 126.5;
const SCALE_R = 470;

function projectGlobe(lat: number, lon: number): { x: number; y: number; visible: boolean } {
  const phi = (lat * Math.PI) / 180;
  const lam = (lon * Math.PI) / 180;
  const phi0 = (LAT0 * Math.PI) / 180;
  const lam0 = (LON0 * Math.PI) / 180;

  const cosC = Math.sin(phi0) * Math.sin(phi) + Math.cos(phi0) * Math.cos(phi) * Math.cos(lam - lam0);
  const x = GLOBE_CX + SCALE_R * Math.cos(phi) * Math.sin(lam - lam0);
  const y =
    GLOBE_CY -
    SCALE_R * (Math.cos(phi0) * Math.sin(phi) - Math.sin(phi0) * Math.cos(phi) * Math.cos(lam - lam0));

  const dx = x - GLOBE_CX;
  const dy = y - GLOBE_CY;
  const insideSphere = dx * dx + dy * dy <= (GLOBE_R - 4) * (GLOBE_R - 4);
  return { x, y, visible: cosC > 0 && insideSphere };
}

// Exact quadratic Bezier route between HKG and HND
const HKG_PT = { x: 540, y: 300 };
const HND_PT = { x: 742, y: 164 };
const CTRL_PT = { x: 604, y: 132 };

function evalQuadBezier(t: number) {
  const u = 1 - t;
  const x = u * u * HKG_PT.x + 2 * u * t * CTRL_PT.x + t * t * HND_PT.x;
  const y = u * u * HKG_PT.y + 2 * u * t * CTRL_PT.y + t * t * HND_PT.y;
  const dx = 2 * u * (CTRL_PT.x - HKG_PT.x) + 2 * t * (HND_PT.x - CTRL_PT.x);
  const dy = 2 * u * (CTRL_PT.y - HKG_PT.y) + 2 * t * (HND_PT.y - CTRL_PT.y);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return { x, y, angle };
}

function formatRemaining(minutesLeft: number): string {
  const clamped = Math.max(0, Math.round(minutesLeft));
  const hrs = Math.floor(clamped / 60);
  const mins = clamped % 60;
  return `${hrs}h ${String(mins).padStart(2, '0')}m left`;
}

export const FlightTrackerCard: React.FC<FlightTrackerCardProps> = ({
  flightNumber = 'GM 208',
  origin = 'HKG',
  destination = 'HND',
  totalDurationMinutes = 220,
  autoAnimate = true,
  progress,
  className = '',
}) => {
  const [animTime, setAnimTime] = useState(0);

  useEffect(() => {
    if (!autoAnimate) return;
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setAnimTime((now - start) / 1000);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [autoAnimate]);

  // Precompute halftone land dots + spherical graticule curves once
  const { landDots, graticules } = useMemo(() => {
    const dots: Array<{ x: number; y: number; r: number; opacity: number }> = [];
    for (let lat = 6; lat <= 56; lat += 1.32) {
      const lonStep = 1.32 / Math.max(0.45, Math.cos((lat * Math.PI) / 180));
      for (let lon = 86; lon <= 162; lon += lonStep) {
        if (!isLand(lon, lat)) continue;
        const p = projectGlobe(lat, lon);
        if (!p.visible) continue;
        const distNorm = Math.hypot(p.x - GLOBE_CX, p.y - GLOBE_CY) / GLOBE_R;
        const limbFactor = Math.max(0.55, 1 - distNorm * 0.22);
        dots.push({
          x: Math.round(p.x * 10) / 10,
          y: Math.round(p.y * 10) / 10,
          r: Number((3.15 * limbFactor).toFixed(2)),
          opacity: Number((0.64 + (1 - distNorm) * 0.32).toFixed(2)),
        });
      }
    }

    const lines: string[] = [];
    // Latitude parallels
    for (let lat = 10; lat <= 50; lat += 10) {
      const pts: string[] = [];
      for (let lon = 85; lon <= 165; lon += 2) {
        const p = projectGlobe(lat, lon);
        if (p.visible) pts.push(`${pts.length === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`);
      }
      if (pts.length > 2) lines.push(pts.join(' '));
    }
    // Longitude meridians
    for (let lon = 95; lon <= 155; lon += 10) {
      const pts: string[] = [];
      for (let lat = 4; lat <= 58; lat += 2) {
        const p = projectGlobe(lat, lon);
        if (p.visible) pts.push(`${pts.length === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`);
      }
      if (pts.length > 2) lines.push(pts.join(' '));
    }
    return { landDots: dots, graticules: lines };
  }, []);

  // Cycle every 6 seconds starting at t=0.42 (~2h 07m left) matching the video loop
  const t = useMemo(() => {
    if (typeof progress === 'number') return Math.min(1, Math.max(0, progress));
    if (!autoAnimate) return 0.42;
    const raw = (0.42 + animTime / 6.0) % 1;
    return raw;
  }, [animTime, autoAnimate, progress]);

  const plane = evalQuadBezier(t);
  const remainingMinutes = totalDurationMinutes * (1 - t);

  // Build progressive solid completed path polyline up to t for razor-sharp sync
  const completedPathD = useMemo(() => {
    const steps = 28;
    const parts: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const s = (t * i) / steps;
      const pt = evalQuadBezier(s);
      parts.push(`${i === 0 ? 'M' : 'L'}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`);
    }
    return parts.join(' ');
  }, [t]);

  const fullArcD = `M${HKG_PT.x},${HKG_PT.y} Q${CTRL_PT.x},${CTRL_PT.y} ${HND_PT.x},${HND_PT.y}`;

  // Pulsing sonar rings around HKG and HND
  const pulse1 = (animTime * 0.45) % 1;
  const pulse2 = (animTime * 0.45 + 0.5) % 1;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section
        className="ui-card ui-card--2col flight-card"
        aria-label={`Flight ${flightNumber} from ${origin} to ${destination}`}
      >
      {/* Dotted 3D East Asia Globe Layer */}
      <div className="flight-card__globe-wrap" aria-hidden="true">
        <svg viewBox="0 0 845 390" className="flight-card__globe-svg">
          <defs>
            <clipPath id="globe-sphere-clip">
              <circle cx={GLOBE_CX} cy={GLOBE_CY} r={GLOBE_R} />
            </clipPath>

            <radialGradient id="globe-body-grad" cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#6ea4ff" stopOpacity="0.45" />
              <stop offset="48%" stopColor="#2c69ef" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#143fc2" stopOpacity="0.72" />
            </radialGradient>

            <radialGradient id="globe-atmos-glow" cx="50%" cy="50%" r="50%">
              <stop offset="82%" stopColor="#9fc2ff" stopOpacity="0" />
              <stop offset="93%" stopColor="#c7deff" stopOpacity="0.48" />
              <stop offset="98%" stopColor="#ffffff" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#7eb0ff" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="flight-arc-gold" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f5b312" />
              <stop offset="100%" stopColor="#ffd33d" />
            </linearGradient>

            <filter id="plane-glow" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#0b2478" floodOpacity="0.45" />
            </filter>
          </defs>

          {/* Outer atmospheric rim halo */}
          <circle cx={GLOBE_CX} cy={GLOBE_CY} r={GLOBE_R + 24} fill="url(#globe-atmos-glow)" />

          {/* Sphere interior */}
          <g clipPath="url(#globe-sphere-clip)">
            <circle cx={GLOBE_CX} cy={GLOBE_CY} r={GLOBE_R} fill="url(#globe-body-grad)" />

            {/* Spherical graticule lines */}
            <g fill="none" stroke="rgba(219, 234, 254, 0.2)" strokeWidth="1.2">
              {graticules.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </g>

            {/* Halftone dot-matrix East Asia landmasses */}
            <g fill="#e5f0ff">
              {landDots.map((dot, i) => (
                <circle key={i} cx={dot.x} cy={dot.y} r={dot.r} fillOpacity={dot.opacity} />
              ))}
            </g>
          </g>

          {/* Crisp specular sphere outline */}
          <circle
            cx={GLOBE_CX}
            cy={GLOBE_CY}
            r={GLOBE_R}
            fill="none"
            stroke="rgba(224, 238, 255, 0.52)"
            strokeWidth="2"
          />

          {/* Pulsing origin & destination radar rings */}
          <circle
            cx={HKG_PT.x}
            cy={HKG_PT.y}
            r={16 + pulse1 * 34}
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.5"
            strokeOpacity={autoAnimate ? (1 - pulse1) * 0.45 : 0.25}
          />
          <circle
            cx={HND_PT.x}
            cy={HND_PT.y}
            r={16 + pulse2 * 40}
            fill="none"
            stroke="#ffd33d"
            strokeWidth="1.6"
            strokeOpacity={autoAnimate ? (1 - pulse2) * 0.5 : 0.28}
          />

          {/* Remaining dashed arc */}
          <path
            d={fullArcD}
            fill="none"
            stroke="rgba(255, 255, 255, 0.72)"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeDasharray="6 13"
          />

          {/* Completed golden arc trail */}
          <path
            d={completedPathD}
            fill="none"
            stroke="url(#flight-arc-gold)"
            strokeWidth="7.5"
            strokeLinecap="round"
          />

          {/* HKG origin marker */}
          <circle cx={HKG_PT.x} cy={HKG_PT.y} r="15" fill="#ffffff" />
          <circle cx={HKG_PT.x} cy={HKG_PT.y} r="7.2" fill="#1e56eb" />

          {/* HND destination marker */}
          <circle cx={HND_PT.x} cy={HND_PT.y} r="15" fill="#ffffff" />
          <circle cx={HND_PT.x} cy={HND_PT.y} r="7.2" fill="#1e56eb" />

          {/* Animated golden aircraft aligned to route tangent */}
          <g
            transform={`translate(${plane.x.toFixed(1)}, ${plane.y.toFixed(1)}) rotate(${plane.angle.toFixed(1)})`}
            filter="url(#plane-glow)"
          >
            <path
              d="M27,0 C27,-2.4 22,-4.1 16.5,-4.4 L6.5,-4.8 L-8.5,-28 L-14.5,-28 L-6.8,-4.6 L-19.5,-3.6 L-24.5,-11.5 L-28.5,-11.5 L-25.2,0 L-28.5,11.5 L-24.5,11.5 L-19.5,3.6 L-6.8,4.6 L-14.5,28 L-8.5,28 L6.5,4.8 L16.5,4.4 C22,4.1 27,2.4 27,0 Z"
              fill="#ffca28"
            />
          </g>
        </svg>
      </div>

      {/* Foreground Flight Telemetry */}
      <div className="flight-card__inner">
        <div className="ui-mono-label flight-card__header">FLIGHT / {flightNumber}</div>

        <div className="flight-card__route">
          <div className="flight-card__codes">
            <span className="flight-card__code">{origin}</span>
            <span className="flight-card__code">{destination}</span>
          </div>
          <svg
            className="flight-card__arrow"
            viewBox="0 0 40 44"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M20 5V37M20 37L7.5 24.5M20 37L32.5 24.5"
              stroke="currentColor"
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div className="flight-card__eta-pill">
          <span className="flight-card__eta-dot" aria-hidden="true" />
          <span className="flight-card__eta-text">{formatRemaining(remainingMinutes)}</span>
        </div>
      </div>
      </section>
    </div>
  );
};
