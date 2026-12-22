import React from 'react';

/* ------------------------------------------------------------------ */
/*  Brand + product marks. Simplified hand-drawn glyphs, not official  */
/*  artwork — close enough to read at icon size.                       */
/* ------------------------------------------------------------------ */

export type BrandName =
  | 'visa'
  | 'mastercard'
  | 'paypal'
  | 'stripe'
  | 'shopify'
  | 'amex'
  | 'wordpress'
  | 'nmi'
  | 'mesh'
  | 'hourglass';

interface BrandProps {
  brand: BrandName;
  size?: number;
  className?: string;
}

export const Brand: React.FC<BrandProps> = ({ brand, size = 28, className }) => {
  const common = { width: size, height: size, className, 'aria-hidden': true } as const;
  switch (brand) {
    case 'visa':
      return (
        <svg {...common} viewBox="0 0 48 48">
          <text
            x="24"
            y="30.5"
            textAnchor="middle"
            fontFamily="Arial Black, Arial, sans-serif"
            fontWeight={900}
            fontStyle="italic"
            fontSize="17"
            letterSpacing="-0.6"
            fill="#1a1f71"
          >
            VISA
          </text>
        </svg>
      );
    case 'mastercard':
      return (
        <svg {...common} viewBox="0 0 48 48">
          <circle cx="18.5" cy="24" r="10" fill="#eb001b" />
          <circle cx="29.5" cy="24" r="10" fill="#f79e1b" />
          <path d="M24 15.6a10 10 0 0 1 0 16.8a10 10 0 0 1 0-16.8z" fill="#ff5f00" />
        </svg>
      );
    case 'paypal':
      return (
        <svg {...common} viewBox="0 0 48 48">
          <path
            d="M17.5 38h-5.2l4.6-28h10.3c5.6 0 8.6 3 7.7 8-1 5.6-5 8.4-10.5 8.4h-4.2z"
            fill="#003087"
          />
          <path
            d="M21.3 40.5h-4.6l3.9-23.4h9.1c4.8 0 7.3 2.5 6.5 6.8-.9 4.8-4.3 7.2-9 7.2h-4.4z"
            fill="#0070e0"
            opacity="0.92"
          />
        </svg>
      );
    case 'stripe':
      return (
        <svg {...common} viewBox="0 0 64 48">
          <text
            x="32"
            y="30"
            textAnchor="middle"
            fontFamily="Geist, Inter, system-ui, sans-serif"
            fontWeight={700}
            fontSize="17"
            letterSpacing="-0.6"
            fill="#4f55f0"
          >
            stripe
          </text>
        </svg>
      );
    case 'shopify':
      return (
        <svg {...common} viewBox="0 0 48 48">
          <path d="M14 15.5l3.2-1.2C18 9.6 20.6 7 23.6 7c2.8 0 4.8 2.5 5.3 6.6l3-.2 3.6 27.6-21.8 1.8z" fill="#95bf47" />
          <path d="M31.9 13.4l3.6 27.6-6 1.4 1-29z" fill="#5e8e3e" />
          <path
            d="M27.2 21.4c-.8-.4-1.9-.7-3-.7-2.6 0-3.8 1.6-3.8 3.1 0 3.3 5 3 5 5.4 0 .8-.7 1.6-2 1.6-1.6 0-3.1-.9-3.1-.9l-.7 2.4s1.4 1 3.7 1c2.9 0 4.9-1.7 4.9-4.3 0-3.6-5-3.5-5-5.2 0-.4.4-1.1 1.6-1.1 1.1 0 2.2.5 2.2.5z"
            fill="#fff"
          />
          <path d="M20.6 13.7c.6-2.6 1.9-4.2 3.1-4.2 1.3 0 2.2 1.6 2.5 3.7z" fill="#5e8e3e" opacity="0.5" />
        </svg>
      );
    case 'amex':
      return (
        <svg {...common} viewBox="0 0 48 48">
          <rect x="7" y="7" width="34" height="34" rx="4" fill="#1f72cd" />
          <text x="24" y="22.5" textAnchor="middle" fontFamily="Arial Black, Arial" fontWeight={900} fontSize="10.5" fill="#fff">
            AM
          </text>
          <text x="25.5" y="34" textAnchor="middle" fontFamily="Arial Black, Arial" fontWeight={900} fontSize="10.5" fill="#fff">
            EX
          </text>
        </svg>
      );
    case 'wordpress':
      return (
        <svg {...common} viewBox="0 0 48 48">
          <circle cx="24" cy="24" r="15" fill="none" stroke="currentColor" strokeWidth="2.6" />
          <path
            d="M13.5 18.5h6.5M17 18.5l5.2 15 3.3-9.4M23 18.5h6.6M26.6 18.5l5 15 3.4-11"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'nmi':
      return (
        <svg {...common} viewBox="0 0 48 48">
          <rect x="8" y="8" width="32" height="32" rx="7" fill="#22c55e" />
          <rect x="11" y="11" width="26" height="26" rx="5" fill="#0d3b1f" />
          <path d="M20 16.5l9 7.5-9 7.5z" fill="#4ade80" />
        </svg>
      );
    case 'mesh':
      return (
        <svg {...common} viewBox="0 0 48 48">
          <defs>
            <linearGradient id="mk-mesh-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#4ade80" />
              <stop offset="1" stopColor="#14b8a6" />
            </linearGradient>
          </defs>
          <path
            d="M10 12l9 12-9 12M38 12l-9 12 9 12M19 24h10M10 12l14 12 14-12M10 36l14-12 14 12"
            fill="none"
            stroke="url(#mk-mesh-g)"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'hourglass':
      return (
        <svg {...common} viewBox="0 0 48 48">
          <path
            d="M14 10h20M14 38h20M16 10c0 8 16 10 16 14s-16 6-16 14M32 10c0 8-16 10-16 14s16 6 16 14"
            fill="none"
            stroke="#111"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      );
    default:
      return null;
  }
};

/* The product mascot: a soft "a" blob with two eyes. */
export const Mascot: React.FC<{ size?: number; color?: string; eye?: string; className?: string }> = ({
  size = 32,
  color = '#1b1b1d',
  eye = '#fff',
  className,
}) => (
  <svg width={size} height={size} viewBox="0 0 40 40" className={className} aria-hidden>
    <path
      d="M12 5.5h15.5a8.5 8.5 0 0 1 8.5 8.5v13.2a7.3 7.3 0 0 1-7.3 7.3h-3.4a3.6 3.6 0 0 1-3.5-2.8l-.4-1.9h-2.8l-.4 1.9a3.6 3.6 0 0 1-3.5 2.8h-1.6A9.1 9.1 0 0 1 4 25.4V13.5a8 8 0 0 1 8-8z"
      fill={color}
    />
    <ellipse cx="18.6" cy="15.6" rx="3.1" ry="3.9" fill={eye} />
    <ellipse cx="27.6" cy="14.4" rx="2.8" ry="3.5" fill={eye} />
  </svg>
);

/* ------------------------------------------------------------------ */
/*  Line icons (24px grid, stroke = currentColor)                      */
/* ------------------------------------------------------------------ */

export type IconName =
  | 'shield'
  | 'shieldAlert'
  | 'shieldUser'
  | 'wallet'
  | 'chevron'
  | 'alert'
  | 'trend'
  | 'video'
  | 'send'
  | 'bank'
  | 'gearDollar'
  | 'siren'
  | 'check'
  | 'cart'
  | 'link'
  | 'lock'
  | 'card'
  | 'plug'
  | 'userCheck'
  | 'phone'
  | 'chart'
  | 'rocket'
  | 'cash'
  | 'receipt'
  | 'list'
  | 'contactless'
  | 'refresh';

const PATHS: Record<IconName, React.ReactNode> = {
  shield: <path d="M12 3l7.5 2.8v5.6c0 4.6-3.1 8.4-7.5 9.6-4.4-1.2-7.5-5-7.5-9.6V5.8z" />,
  shieldAlert: (
    <>
      <path d="M12 3l7.5 2.8v5.6c0 4.6-3.1 8.4-7.5 9.6-4.4-1.2-7.5-5-7.5-9.6V5.8z" />
      <path d="M12 8.2v4.6M12 16.1v.1" />
    </>
  ),
  shieldUser: (
    <>
      <path d="M12 3l7.5 2.8v5.6c0 4.6-3.1 8.4-7.5 9.6-4.4-1.2-7.5-5-7.5-9.6V5.8z" />
      <circle cx="12" cy="10" r="2.3" />
      <path d="M8.4 16.2c.8-1.6 2.1-2.4 3.6-2.4s2.8.8 3.6 2.4" />
    </>
  ),
  wallet: (
    <>
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H17v3" />
      <rect x="4" y="8" width="16" height="11" rx="2.5" />
      <path d="M20 11.5h-3.5a2 2 0 0 0 0 4H20" />
    </>
  ),
  chevron: <path d="M9.5 6.5L15 12l-5.5 5.5" />,
  alert: (
    <>
      <path d="M8.3 3.5h7.4l5.3 5.3v7.4l-5.3 5.3H8.3L3 16.2V8.8z" />
      <path d="M12 8v5M12 16.3v.1" />
    </>
  ),
  trend: <path d="M3.5 16.5l5.5-5.5 4 4 7-7.5M15 7.5h5v5" />,
  video: (
    <>
      <rect x="3" y="6.5" width="12.5" height="11" rx="2.5" />
      <path d="M15.5 10.5l5-3v9l-5-3z" />
    </>
  ),
  send: <path d="M21 3.5L3.5 10.8l7 2.7 2.7 7zM21 3.5l-10.5 10" />,
  bank: (
    <>
      <path d="M3.5 9.2L12 4l8.5 5.2zM4.5 19.5h15M5.5 17h13" />
      <path d="M7 10.5V15.5M10.3 10.5V15.5M13.7 10.5V15.5M17 10.5V15.5" />
    </>
  ),
  gearDollar: (
    <>
      <path d="M12 2.8l1.6 2.1 2.6-.6.6 2.6 2.4 1.1-.9 2.5 1.7 2-1.9 1.9.3 2.6-2.6.5-1.2 2.4-2.5-1-2.2 1.5-1.4-2.3-2.6-.3.1-2.6-2.1-1.6 1.4-2.2-.8-2.5 2.5-.9.4-2.6 2.6.3z" />
      <path d="M14.2 9.6c-.4-.7-1.2-1.1-2.2-1.1-1.3 0-2.2.7-2.2 1.7 0 2.3 4.6 1.2 4.6 3.6 0 1-1 1.8-2.4 1.8-1.1 0-2-.5-2.4-1.3M12 7.2v1.3M12 15.6v1.2" />
    </>
  ),
  siren: (
    <>
      <path d="M6.5 18v-5.5a5.5 5.5 0 0 1 11 0V18" />
      <path d="M4.5 18h15v2.5h-15zM12 3v1.6M4.4 6.2l1.2 1.1M19.6 6.2l-1.2 1.1" />
    </>
  ),
  check: <path d="M5.5 12.5l4.2 4.2 8.8-9" />,
  cart: (
    <>
      <path d="M3 4.5h2.4l2.3 10.3h10.2l2-7.4H6.4" />
      <circle cx="9.3" cy="18.8" r="1.4" />
      <circle cx="16.4" cy="18.8" r="1.4" />
    </>
  ),
  link: (
    <>
      <path d="M10 13.8a4 4 0 0 0 5.7.2l2.8-2.8a4 4 0 0 0-5.7-5.7l-1.2 1.2" />
      <path d="M14 10.2a4 4 0 0 0-5.7-.2l-2.8 2.8a4 4 0 0 0 5.7 5.7l1.2-1.2" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2" />
    </>
  ),
  card: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
      <path d="M3 10h18M6.5 15h4" />
    </>
  ),
  plug: (
    <>
      <path d="M8.5 15.5L5 19M15.5 8.5L19 5" />
      <path d="M7 11l6 6 1.6-1.6a4.2 4.2 0 0 0-6-6z" />
      <path d="M13 7l4 4M11 9.2L13.2 7M14.8 13L17 10.8" />
    </>
  ),
  userCheck: (
    <>
      <circle cx="10" cy="8" r="3.6" />
      <path d="M3.5 19.5c1-3.4 3.4-5 6.5-5 1.4 0 2.6.3 3.6 1M15 17.6l2 2 3.8-4" />
    </>
  ),
  phone: (
    <>
      <rect x="6" y="2.8" width="11" height="18.4" rx="2.6" />
      <path d="M10.3 18h2.4M19.6 8.5c.9 1 .9 3.5 0 4.5" />
    </>
  ),
  chart: <path d="M3.5 4v16h17M7 15l4-4.5 3 3 5.5-6" />,
  rocket: (
    <>
      <path d="M14.5 4.5c3-1 5-.9 5-.9s.1 2-.9 5l-6.4 6.4-4.2-4.2z" />
      <path d="M8 10.8l-3.3.5L3.5 14l4 .2M13.2 16l-.5 3.3L10 20.5l-.2-4" />
      <circle cx="15.3" cy="8.7" r="1.3" />
    </>
  ),
  cash: (
    <>
      <rect x="2.8" y="6.5" width="18.4" height="11" rx="2" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M6 9.5v.1M18 14.5v.1" />
    </>
  ),
  receipt: (
    <>
      <rect x="4.5" y="4" width="15" height="16" rx="2" />
      <path d="M8 9h8M8 12.5h8M8 16h4.5" />
    </>
  ),
  list: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2.5" />
      <path d="M4 9h16M4 14.5h16M8 4v16" />
    </>
  ),
  contactless: (
    <path d="M8.5 8.5c1.6 2.2 1.6 4.8 0 7M12 6.5c2.6 3.4 2.6 7.6 0 11M15.5 4.5c3.6 4.6 3.6 10.4 0 15" />
  ),
  refresh: <path d="M19 8.5A7.5 7.5 0 0 0 5.4 9M5 15.5a7.5 7.5 0 0 0 13.6.5M19 4.5v4h-4M5 19.5v-4h4" />,
};

export const Icon: React.FC<{
  name: IconName;
  size?: number;
  stroke?: number;
  className?: string;
  style?: React.CSSProperties;
}> = ({ name, size = 20, stroke = 1.8, className, style }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={stroke}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={style}
    aria-hidden
  >
    {PATHS[name]}
  </svg>
);

/* Illustrated customer avatar (short dark hair, black tee). */
export const Avatar: React.FC<{ size?: number }> = ({ size = 64 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
    <defs>
      <radialGradient id="mk-av-bg" cx="0.5" cy="0.4" r="0.7">
        <stop offset="0" stopColor="#f6f6f7" />
        <stop offset="1" stopColor="#dedfe3" />
      </radialGradient>
      <linearGradient id="mk-av-skin" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f2c7a8" />
        <stop offset="1" stopColor="#e0a987" />
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="32" fill="url(#mk-av-bg)" />
    <path d="M10 64c2-11 10-16 22-16s20 5 22 16z" fill="#16171a" />
    <path d="M27 42h10v8c-1.5 2.4-8.5 2.4-10 0z" fill="#dca07f" />
    <ellipse cx="32" cy="31" rx="10.5" ry="12.5" fill="url(#mk-av-skin)" />
    <path
      d="M21.4 29.5c-.9-8.7 3.3-13.6 10.9-13.6 7.6 0 11.4 4.4 10.4 13.2-1.4-3.2-2.1-6.4-4.6-7.7-3.3 1.9-9.7 2.1-13.3.4-1.7 1.8-2.5 4.6-3.4 7.7z"
      fill="#1d1a19"
    />
    <ellipse cx="27.8" cy="31.4" rx="1.1" ry="1.3" fill="#2a1f1a" />
    <ellipse cx="36.2" cy="31.4" rx="1.1" ry="1.3" fill="#2a1f1a" />
    <path d="M29 37.6c1.9 1.3 4.1 1.3 6 0" stroke="#a9654a" strokeWidth="1.3" fill="none" strokeLinecap="round" />
    <path d="M24.6 28.2c1.3-.8 3.2-.9 4.6-.2M34.8 28c1.4-.7 3.3-.6 4.6.2" stroke="#2a1f1a" strokeWidth="1.1" fill="none" strokeLinecap="round" />
  </svg>
);
