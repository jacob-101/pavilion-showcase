import React, { useId, useMemo } from 'react';

/* ---------------------------------------------------------------------------
   Deterministic randomness (stable art between renders)
--------------------------------------------------------------------------- */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------------------------------------------------------------------
   Tileable cloud bank, painted once on a canvas and cached as a data URL.
   Each puff is a lit sphere (highlight toward the sun, upper right); puffs are
   painted far → near so nearer billows overlap the ones behind them.
--------------------------------------------------------------------------- */
type RGB = [number, number, number];
interface CloudSpec {
  key: string;
  w: number;
  h: number;
  seed: number;
  count: number;
  surface: number;
  amp: number;
  rMin: number;
  rMax: number;
  lit: RGB;
  mid: RGB;
  shadow: RGB;
  deep: RGB;
  haze?: string;
  floor?: string;
}

const cloudCache = new Map<string, string>();
const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as RGB;
const rgba = (c: RGB, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function paintClouds(spec: CloudSpec): string {
  const cached = cloudCache.get(spec.key);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';
  const dpr = 2;
  const { w, h } = spec;
  const canvas = document.createElement('canvas');
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.scale(dpr, dpr);
  const rand = seeded(spec.seed);

  // Lumpy top surface that repeats every `w` px (integer harmonics only)
  const harmonics = [1, 2, 3, 4, 6, 9].map((k) => ({
    k,
    a: ((rand() * 0.7 + 0.3) * spec.amp) / Math.sqrt(k),
    p: rand() * Math.PI * 2,
  }));
  const surfaceAt = (x: number) =>
    spec.surface + harmonics.reduce((sum, hm) => sum + Math.sin((x / w) * Math.PI * 2 * hm.k + hm.p) * hm.a, 0);

  const puffs: Array<{ x: number; y: number; r: number; d: number }> = [];
  for (let i = 0; i < spec.count; i++) {
    const x = rand() * w;
    const top = surfaceAt(x);
    const d = Math.pow(rand(), 1.25);
    // Heavy-tailed sizes: mostly small detail puffs, a few big billows that give shape
    const big = rand() < 0.14 ? 1.5 + rand() * 0.8 : 1;
    const r = (spec.rMin + Math.pow(rand(), 1.6) * (spec.rMax - spec.rMin)) * (0.75 + d * 0.5) * big;
    const y = top + r * 0.55 + d * (h - top);
    puffs.push({ x, y, r, d });
  }
  puffs.sort((a, b) => a.y - b.y);

  // Paint on a scratch canvas, then composite it back with a soft blur so the
  // billows read as vapour rather than hard spheres.
  const scratch = document.createElement('canvas');
  scratch.width = canvas.width;
  scratch.height = canvas.height;
  const sx = scratch.getContext('2d');
  if (!sx) return '';
  sx.scale(dpr, dpr);
  for (const pf of puffs) {
    const lit = mix(spec.lit, spec.deep, pf.d * 0.55);
    const mid = mix(spec.mid, spec.deep, pf.d * 0.65);
    const sh = mix(mix(spec.mid, spec.shadow, 0.7), spec.deep, pf.d * 0.8);
    for (const dx of [-w, 0, w]) {
      const cx = pf.x + dx;
      if (cx + pf.r < 0 || cx - pf.r > w) continue;
      const g = sx.createRadialGradient(cx + pf.r * 0.22, pf.y - pf.r * 0.34, pf.r * 0.05, cx, pf.y, pf.r);
      g.addColorStop(0, rgba(lit, 0.95));
      g.addColorStop(0.45, rgba(mid, 0.82));
      g.addColorStop(0.78, rgba(sh, 0.4));
      g.addColorStop(1, rgba(sh, 0));
      sx.fillStyle = g;
      sx.beginPath();
      sx.arc(cx, pf.y, pf.r, 0, Math.PI * 2);
      sx.fill();
    }
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // Tile the scratch left/right while blurring so the wrap seam stays invisible
  ctx.filter = `blur(${(spec.rMin * 0.3).toFixed(2)}px)`;
  for (const dx of [-canvas.width, 0, canvas.width]) ctx.drawImage(scratch, dx, 0);
  ctx.filter = 'none';
  ctx.globalAlpha = 0.3;
  ctx.drawImage(scratch, 0, 0);
  ctx.globalAlpha = 1;
  ctx.restore();

  // Atmospheric tint: hazy toward the horizon, heavier toward the bottom
  ctx.globalCompositeOperation = 'source-atop';
  if (spec.haze) {
    const g = ctx.createLinearGradient(0, 0, 0, h * 0.7);
    g.addColorStop(0, spec.haze);
    g.addColorStop(1, 'rgba(255,220,180,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  if (spec.floor) {
    const g = ctx.createLinearGradient(0, h * 0.35, 0, h);
    g.addColorStop(0, 'rgba(40,36,34,0)');
    g.addColorStop(1, spec.floor);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  const url = canvas.toDataURL('image/png');
  cloudCache.set(spec.key, url);
  return url;
}

const CLOUD_LAYERS: Array<CloudSpec & { top: number; duration: number; opacity: number }> = [
  {
    key: 'far',
    w: 390,
    h: 120,
    seed: 11,
    count: 560,
    surface: 28,
    amp: 6,
    rMin: 4,
    rMax: 12,
    lit: [255, 238, 214],
    mid: [247, 214, 180],
    shadow: [218, 184, 160],
    deep: [196, 170, 154],
    haze: 'rgba(246,200,150,0.55)',
    top: 488,
    duration: 140,
    opacity: 0.95,
  },
  {
    key: 'mid',
    w: 390,
    h: 200,
    seed: 23,
    count: 460,
    surface: 40,
    amp: 12,
    rMin: 9,
    rMax: 24,
    lit: [255, 236, 208],
    mid: [240, 202, 168],
    shadow: [176, 154, 142],
    deep: [130, 118, 112],
    haze: 'rgba(246,206,160,0.3)',
    top: 534,
    duration: 80,
    opacity: 1,
  },
  {
    key: 'near',
    w: 390,
    h: 262,
    seed: 37,
    count: 330,
    surface: 58,
    amp: 18,
    rMin: 17,
    rMax: 44,
    lit: [252, 226, 198],
    mid: [216, 188, 166],
    shadow: [132, 120, 114],
    deep: [84, 78, 75],
    floor: 'rgba(46,42,40,0.5)',
    top: 598,
    duration: 48,
    opacity: 1,
  },
];

export const CloudLayers: React.FC<{ running: boolean; only?: Array<'far' | 'mid' | 'near'> }> = ({ running, only }) => {
  const layers = useMemo(
    () =>
      CLOUD_LAYERS.filter((l) => !only || only.includes(l.key as 'far')).map((l) => ({
        ...l,
        url: paintClouds(l),
      })),
    [only],
  );
  return (
    <>
      {layers.map((l) => (
        <div
          key={l.key}
          className={`sf-cloud sf-cloud--${l.key}`}
          style={{ top: l.top, height: l.h, opacity: l.opacity }}
          aria-hidden="true"
        >
          <div
            className="sf-cloud__strip"
            style={{
              width: l.w * 2,
              backgroundImage: `url(${l.url})`,
              backgroundSize: `${l.w}px ${l.h}px`,
              animationDuration: `${l.duration}s`,
              animationPlayState: running ? 'running' : 'paused',
            }}
          />
        </div>
      ))}
    </>
  );
};

/* ---------------------------------------------------------------------------
   Rear three-quarter airliner (onboarding hero)
--------------------------------------------------------------------------- */
export const Airliner: React.FC<{ className?: string }> = ({ className }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (n: string) => `${uid}-${n}`;
  const windows = useMemo(() => {
    const out: Array<[number, number]> = [];
    const a = [418, 206];
    const b = [604, 132];
    const n = 26;
    for (let i = 0; i <= n; i++) out.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
    for (let i = 0; i <= 8; i++) out.push([624 + i * 7.2, 114 - i * 2.6]);
    return out;
  }, []);

  return (
    <svg className={className} viewBox="0 20 910 250" aria-hidden="true">
      <defs>
        <linearGradient id={id('body')} x1="0.42" y1="0" x2="0.58" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.42" stopColor="#f5f3f0" />
          <stop offset="0.72" stopColor="#dcd6cf" />
          <stop offset="0.9" stopColor="#c7b4a2" />
          <stop offset="1" stopColor="#a8978a" />
        </linearGradient>
        <linearGradient id={id('wing')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3efe9" />
          <stop offset="0.55" stopColor="#d4cbc2" />
          <stop offset="1" stopColor="#a99f97" />
        </linearGradient>
        <linearGradient id={id('wing-far')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9e2da" />
          <stop offset="1" stopColor="#b5aaa0" />
        </linearGradient>
        <linearGradient id={id('fin')} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor="#e4dfd9" />
          <stop offset="0.6" stopColor="#f8f6f3" />
          <stop offset="1" stopColor="#d8d1c9" />
        </linearGradient>
        <linearGradient id={id('engine')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#faf8f5" />
          <stop offset="0.55" stopColor="#d9d2cb" />
          <stop offset="1" stopColor="#968b83" />
        </linearGradient>
        <linearGradient id={id('rim')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffb469" stopOpacity="0.35" />
          <stop offset="0.6" stopColor="#ffc27e" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffd9a6" stopOpacity="1" />
        </linearGradient>
        <radialGradient id={id('glow')} cx="0.5" cy="1" r="0.8">
          <stop offset="0" stopColor="#ffc996" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffc996" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Left wing (behind the fin) */}
      <path d="M392 150 L52 104 L20 76 L30 77 L64 113 L246 166 Z" fill={`url(#${id('wing-far')})`} />
      <path d="M392 150 L52 104" stroke={`url(#${id('rim')})`} strokeWidth="2.2" opacity="0.9" />
      <path d="M30 77 L20 76 L12 44 L20 46 Z" fill="#d9d0c6" />
      <path d="M20 46 L12 44" stroke="#ffd2a0" strokeWidth="1.6" />
      {/* Far engine, seen from behind under the left wing */}
      <path d="M244 140 L 268 128 L 284 136 L 262 148 Z" fill="#c9bfb5" />
      <path
        d="M232 150 C 232 140, 286 132, 298 140 C 306 148, 302 166, 292 170 C 276 176, 246 176, 238 168 C 230 162, 229 156, 232 150 Z"
        fill={`url(#${id('engine')})`}
      />
      <ellipse cx="240" cy="160" rx="9" ry="11" fill="#2f2926" />
      <ellipse cx="240" cy="160" rx="5" ry="7" fill="#1a1513" />

      {/* Left horizontal stabiliser */}
      <path d="M262 232 L76 212 L72 218 L244 246 Z" fill={`url(#${id('wing')})`} />

      {/* Vertical fin */}
      <path d="M244 218 L222 40 L256 37 L346 186 Z" fill={`url(#${id('fin')})`} />
      <path d="M256 37 L346 186" stroke={`url(#${id('rim')})`} strokeWidth="2.6" />
      <path d="M222 40 L256 37" stroke="#ffe0b8" strokeWidth="2" />

      {/* Fuselage */}
      <path
        d="M226 244 C 232 228, 262 214, 300 200 L 636 72 C 668 62, 698 72, 702 94 C 706 116, 694 128, 670 138 L 480 220 C 400 250, 300 262, 252 258 C 236 257, 224 252, 226 244 Z"
        fill={`url(#${id('body')})`}
      />
      <path d="M300 200 L 636 72 C 660 64, 684 68, 696 82" stroke={`url(#${id('rim')})`} strokeWidth="3.4" fill="none" />
      {/* Belly in shadow */}
      <path
        d="M480 220 C 400 250, 300 262, 252 258 C 236 257, 224 252, 226 244 C 300 246, 420 228, 540 190 L 670 138 Z"
        fill="#6d5a4c"
        opacity="0.16"
      />
      <ellipse cx="236" cy="246" rx="9" ry="7" fill="#2b2522" />
      <path d="M226 244 C 232 228, 262 214, 300 200" stroke="#cbbfb3" strokeWidth="1" fill="none" />
      {/* Warm underside bounce */}
      <path d="M480 220 C 400 250, 300 262, 252 258 L 300 244 C 380 236, 440 222, 520 196 Z" fill={`url(#${id('glow')})`} />

      {/* Windows */}
      {windows.map(([x, y], i) => (
        <rect key={i} x={x - 1.6} y={y - 2.6} width="3.2" height="5" rx="1.4" fill="#6c6560" opacity="0.85" />
      ))}
      <path d="M676 92 L690 86 L694 94 L680 100 Z" fill="#3e3835" opacity="0.8" />

      {/* Wing-body fairing */}
      <path d="M298 232 C 330 222, 380 220, 410 228 C 380 246, 330 252, 300 248 Z" fill="#f1ede8" opacity="0.9" />

      {/* Right wing */}
      <path d="M520 188 L 878 178 L 886 192 L 566 216 Z" fill={`url(#${id('wing')})`} />
      <path d="M876 180 L 892 134 L 902 136 L 888 192 Z" fill="#e7dfd6" />
      <path d="M892 134 L 902 136 L 888 192" stroke={`url(#${id('rim')})`} strokeWidth="2" fill="none" />
      <path d="M520 188 L 878 178" stroke={`url(#${id('rim')})`} strokeWidth="2.4" />

      {/* Right engine + pylon */}
      <path d="M640 206 L 676 200 L 690 214 L 652 220 Z" fill="#cfc7bf" />
      <path d="M636 212 C 636 204, 700 198, 712 206 C 720 214, 716 240, 706 244 C 690 250, 650 250, 640 242 C 632 234, 632 220, 636 212 Z" fill={`url(#${id('engine')})`} />
      <ellipse cx="646" cy="228" rx="13" ry="16" fill="#3a332f" />
      <ellipse cx="646" cy="228" rx="8" ry="10.5" fill="#1d1816" />
      <ellipse cx="642" cy="226" rx="3" ry="4" fill="#5b524c" />
    </svg>
  );
};

/* ---------------------------------------------------------------------------
   Side-view plane with an orange tail (details gauge)
--------------------------------------------------------------------------- */
export const SidePlane: React.FC<{ className?: string }> = ({ className }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (n: string) => `${uid}-${n}`;
  return (
  <svg className={className} viewBox="0 0 320 84" aria-hidden="true">
    <defs>
      <linearGradient id={id('body')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.55" stopColor="#f2f1ef" />
        <stop offset="1" stopColor="#c9c6c2" />
      </linearGradient>
      <linearGradient id={id('fin')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ff9a4f" />
        <stop offset="1" stopColor="#e5661a" />
      </linearGradient>
      <linearGradient id={id('eng')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f6f5f3" />
        <stop offset="1" stopColor="#a8a4a0" />
      </linearGradient>
    </defs>
    {/* far wing */}
    <path d="M150 50 L206 62 L218 62 L182 50 Z" fill="#cfccc8" />
    {/* tail fin */}
    <path d="M22 40 L8 6 L26 6 L64 39 Z" fill={`url(#${id('fin')})`} />
    {/* body */}
    <path
      d="M16 40 L36 39 L268 37 C 292 37, 310 41, 314 48 C 310 55, 294 58, 274 58 L 72 58 C 48 58, 28 51, 16 40 Z"
      fill={`url(#${id('body')})`}
    />
    <path d="M36 39 L268 37 C 290 37, 306 40, 312 46" stroke="#ffffff" strokeWidth="1.4" fill="none" />
    {/* stabiliser */}
    <path d="M30 46 L6 52 L14 55 L56 49 Z" fill="#bdb9b4" />
    {/* windows */}
    {Array.from({ length: 30 }).map((_, i) => (
      <circle key={i} cx={84 + i * 6} cy={44.5} r={1.35} fill="#7b7e85" />
    ))}
    <path d="M294 42 L304 43 L306 47 L294 47 Z" fill="#4b4f57" />
    {/* near wing */}
    <path d="M130 53 L182 76 L198 76 L176 53 Z" fill="#dcd9d5" />
    <path d="M130 53 L182 76" stroke="#f7f6f4" strokeWidth="1.2" />
    {/* engine */}
    <rect x="160" y="58" width="40" height="13" rx="6.5" fill={`url(#${id('eng')})`} />
    <ellipse cx="199" cy="64.5" rx="2.6" ry="6" fill="#e9e7e4" stroke="#bdb9b4" strokeWidth="0.6" />
  </svg>
  );
};

/* ---------------------------------------------------------------------------
   London at sunset (Today's Flight card): hazy aerial view toward the sun,
   three skyline depths with atmospheric blur, the Shard, Tower Bridge, Thames
--------------------------------------------------------------------------- */
function skyline(rand: () => number, x0: number, x1: number, base: number, hMin: number, hMax: number, boost?: (x: number) => number) {
  const parts: string[] = [];
  for (let x = x0; x < x1; ) {
    const w = 4 + rand() * 11;
    const h = hMin + rand() * (hMax - hMin) + (boost ? boost(x) * (0.6 + rand() * 0.6) : 0);
    const top = base - h;
    const r = rand();
    if (r < 0.28 && w > 7) {
      // setback tower
      const inset = w * (0.2 + rand() * 0.15);
      const step = top + h * (0.18 + rand() * 0.2);
      parts.push(`M${x.toFixed(1)} ${base} V${step.toFixed(1)} H${(x + inset).toFixed(1)} V${top.toFixed(1)} H${(x + w - inset).toFixed(1)} V${step.toFixed(1)} H${(x + w).toFixed(1)} V${base} Z`);
    } else if (r < 0.4) {
      // slanted roof
      parts.push(`M${x.toFixed(1)} ${base} V${(top + 3).toFixed(1)} L${(x + w).toFixed(1)} ${top.toFixed(1)} V${base} Z`);
    } else {
      parts.push(`M${x.toFixed(1)} ${base} V${top.toFixed(1)} H${(x + w).toFixed(1)} V${base} Z`);
    }
    if (rand() < 0.08) parts.push(`M${(x + w / 2 - 0.4).toFixed(1)} ${top.toFixed(1)} V${(top - 6 - rand() * 6).toFixed(1)} h0.8 V${top.toFixed(1)} Z`);
    x += w + rand() * 1.5;
  }
  return parts.join(' ');
}

export const LondonScene: React.FC<{ className?: string }> = ({ className }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (n: string) => `${uid}-${n}`;
  const { far, mid, near } = useMemo(() => {
    const rand = seeded(7);
    const towers = (x: number) => (x > 336 && x < 392 ? 34 : x > 286 && x < 304 ? 16 : 0);
    return {
      far: skyline(rand, -4, 404, 124, 3, 11),
      mid: skyline(rand, -4, 404, 146, 5, 16, (x) => towers(x) + (x > 150 && x < 186 ? 8 : 0)),
      near: skyline(rand, -4, 404, 225, 34, 58, (x) => (x > 140 && x < 300 ? -60 : x > 330 ? 16 : 0)),
    };
  }, []);

  return (
    <svg className={className} viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6a5f5a" />
          <stop offset="0.22" stopColor="#8f7564" />
          <stop offset="0.42" stopColor="#c78f62" />
          <stop offset="0.55" stopColor="#e9a964" />
          <stop offset="0.66" stopColor="#c48d68" />
          <stop offset="1" stopColor="#3a302c" />
        </linearGradient>
        <radialGradient id={id('sun')} cx="318" cy="112" r="170" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff4d0" stopOpacity="1" />
          <stop offset="0.05" stopColor="#ffd894" stopOpacity="0.95" />
          <stop offset="0.22" stopColor="#f7ad62" stopOpacity="0.5" />
          <stop offset="0.6" stopColor="#e39457" stopOpacity="0.12" />
          <stop offset="1" stopColor="#e39457" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('river')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#efb57a" />
          <stop offset="0.45" stopColor="#9b7258" />
          <stop offset="1" stopColor="#3a2f2b" />
        </linearGradient>
        <linearGradient id={id('haze')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e2a676" stopOpacity="0" />
          <stop offset="1" stopColor="#e2a676" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id={id('ground')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a3c36" />
          <stop offset="1" stopColor="#221c1a" />
        </linearGradient>
        <filter id={id('b2')} x="-5%" y="-20%" width="110%" height="140%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
        <filter id={id('b1')} x="-5%" y="-20%" width="110%" height="140%">
          <feGaussianBlur stdDeviation="0.7" />
        </filter>
        <filter id={id('b0')} x="-5%" y="-20%" width="110%" height="140%">
          <feGaussianBlur stdDeviation="0.35" />
        </filter>
      </defs>

      <rect width="400" height="225" fill={`url(#${id('sky')})`} />
      <g filter={`url(#${id('b2')})`} opacity="0.5">
        <ellipse cx="90" cy="34" rx="140" ry="6" fill="#b89279" />
        <ellipse cx="250" cy="66" rx="160" ry="4" fill="#f5c18a" />
        <ellipse cx="330" cy="90" rx="90" ry="3" fill="#ffd8a0" />
      </g>
      <rect width="400" height="225" fill={`url(#${id('sun')})`} />
      <circle cx="318" cy="112" r="5.5" fill="#fff6d8" />

      {/* far: hazy, warm, soft */}
      <path d={far} fill="#a7775f" opacity="0.55" filter={`url(#${id('b2')})`} />
      <rect y="96" width="400" height="34" fill={`url(#${id('haze')})`} />

      {/* mid skyline + landmarks */}
      <g filter={`url(#${id('b1')})`}>
        <path d={mid} fill="#6d5245" opacity="0.92" />
        <path d="M100 146 L113 34 L116.5 34 L131 146 Z" fill="#5a4339" />
        <path d="M113 34 L115 20 L116.5 34 Z" fill="#5a4339" />
        <path d="M240 128 a10 9 0 0 1 20 0 Z M248 120 h4 v-5 h-4 Z" fill="#6d5245" />
      </g>
      <rect y="122" width="400" height="30" fill={`url(#${id('haze')})`} opacity="0.75" />

      {/* Thames */}
      <path
        d="M118 225 C 160 196, 186 168, 228 146 C 244 138, 262 136, 280 138 C 254 160, 244 194, 270 225 Z"
        fill={`url(#${id('river')})`}
      />
      <path d="M200 176 C 214 164, 230 154, 250 145" stroke="#ffe0ae" strokeWidth="1.4" opacity="0.45" fill="none" filter={`url(#${id('b0')})`} />

      {/* Tower Bridge */}
      <g fill="#3a2e2a" filter={`url(#${id('b0')})`}>
        <rect x="221" y="148" width="7" height="30" />
        <rect x="257" y="146" width="7" height="32" />
        <path d="M220 149 l4.5 -7 l4.5 7 Z M256 147 l4.5 -7 l4.5 7 Z" />
        <rect x="228" y="153" width="29" height="2.4" />
        <rect x="196" y="171" width="94" height="3" />
        <path d="M196 171 C 206 161, 213 157, 221 155 M264 155 C 272 157, 281 163, 290 171" stroke="#3a2e2a" strokeWidth="1.2" fill="none" />
      </g>

      {/* near rooftops, darkest */}
      <path d={near} fill={`url(#${id('ground')})`} />
      <rect y="150" width="400" height="75" fill="#1b1513" opacity="0.18" />
    </svg>
  );
};

/* ---------------------------------------------------------------------------
   Illustrated avatar and brand mark
--------------------------------------------------------------------------- */
export const Avatar: React.FC<{ size?: number }> = ({ size = 44 }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (n: string) => `${uid}-${n}`;
  return (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <defs>
      <linearGradient id={id('bg')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f6dcc4" />
        <stop offset="1" stopColor="#e7b88f" />
      </linearGradient>
      <clipPath id={id('clip')}>
        <circle cx="24" cy="24" r="24" />
      </clipPath>
    </defs>
    <circle cx="24" cy="24" r="24" fill={`url(#${id('bg')})`} />
    <g clipPath={`url(#${id('clip')})`}>
      <path d="M6 48 C 8 37, 16 33, 24 33 C 32 33, 40 37, 42 48 Z" fill="#3a3f46" />
      <path d="M19.5 30 h9 v6 c-1.5 2 -7.5 2 -9 0 Z" fill="#8d5e40" />
      <ellipse cx="24" cy="22" rx="9" ry="10.5" fill="#9b6847" />
      <path d="M15 20 C 15 12, 20 9.5, 24.5 9.5 C 30 9.5, 33.5 13, 33 20 C 31 16, 28 15, 24 15 C 20 15, 17 16.5, 15 20 Z" fill="#1f1714" />
      <path d="M15.6 23 C 16 30, 20 33.5, 24 33.5 C 28 33.5, 32 30, 32.4 23 C 31 27, 28 28.5, 24 28.5 C 20 28.5, 17 27, 15.6 23 Z" fill="#2a1d18" />
      <path d="M20.5 28.4 C 22 29.8, 26 29.8, 27.5 28.4" stroke="#f7efe9" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      <circle cx="20.4" cy="21.6" r="1.1" fill="#1b1311" />
      <circle cx="27.6" cy="21.6" r="1.1" fill="#1b1311" />
    </g>
  </svg>
  );
};

export const SkyFlyMark: React.FC<{ size?: number }> = ({ size = 36 }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const gradId = `${uid}-sfm-bg`;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2c2c2c" />
          <stop offset="100%" stopColor="#121212" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="20" fill={`url(#${gradId})`} />
      <circle cx="20" cy="20" r="19.25" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
      <path
        d="M28.6 13.8c.95-.55 1.12-1.7.25-2.2-.88-.5-2.16-.3-3.1.24l-3.85 2.2-7.8-2.4-1.7 1 5.65 3.85-3.55 2.05-2.65-.92-1.15.67 2.2 2.48.42 3.25 1.15-.66.52-2.76 3.55-2.05-1.12 6.82 1.7-1 2.55-7.72 3.93-2.26z"
        fill="#ffffff"
      />
    </svg>
  );
};

/** Faint plane outline used as a watermark on vouchers */
export const PlaneOutline: React.FC<{ className?: string; stroke?: string }> = ({ className, stroke = 'currentColor' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.1" strokeLinejoin="round" aria-hidden="true">
    <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
  </svg>
);
