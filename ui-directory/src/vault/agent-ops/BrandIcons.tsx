import React from 'react';

/**
 * Simplified brand-style glyphs for the integration demos.
 * `mono` renders the glyph in currentColor (used on the glassy, inactive pills).
 */
export type BrandId =
  | 'slack'
  | 'notion'
  | 'gmail'
  | 'hubspot'
  | 'linear'
  | 'drive'
  | 'snowflake'
  | 'clickup'
  | 'zendesk'
  | 'okta';

interface BrandIconProps {
  brand: BrandId;
  size?: number;
  mono?: boolean;
  className?: string;
}

export const BrandIcon: React.FC<BrandIconProps> = ({ brand, size = 22, mono = false, className }) => {
  const c = (color: string) => (mono ? 'currentColor' : color);
  const common = { width: size, height: size, viewBox: '0 0 24 24', className, 'aria-hidden': true } as const;

  switch (brand) {
    case 'slack':
      return (
        <svg {...common}>
          <rect x="9.6" y="2.5" width="3.4" height="8.4" rx="1.7" fill={c('#36c5f0')} transform="rotate(0)" />
          <rect x="2.5" y="11" width="8.4" height="3.4" rx="1.7" fill={c('#2eb67d')} />
          <rect x="11" y="13.1" width="3.4" height="8.4" rx="1.7" fill={c('#ecb22e')} />
          <rect x="13.1" y="9.6" width="8.4" height="3.4" rx="1.7" fill={c('#e01e5a')} />
          <circle cx="7.3" cy="7.3" r="1.7" fill={c('#36c5f0')} />
          <circle cx="16.7" cy="7.3" r="1.7" fill={c('#e01e5a')} />
          <circle cx="7.3" cy="16.7" r="1.7" fill={c('#2eb67d')} />
          <circle cx="16.7" cy="16.7" r="1.7" fill={c('#ecb22e')} />
        </svg>
      );
    case 'notion':
      return (
        <svg {...common}>
          <rect x="3.5" y="3" width="17" height="18" rx="3" fill={mono ? 'none' : '#ffffff'} stroke={c('#ffffff')} strokeWidth="1.6" />
          <path d="M8.2 16.8V7.4l7.6 9.4V7.2" fill="none" stroke={mono ? 'currentColor' : '#111111'} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'gmail':
      return (
        <svg {...common}>
          <path d="M3 7.2 12 13.6l9-6.4" fill="none" stroke={c('#ea4335')} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M3 7.2V18.4" stroke={c('#4285f4')} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M21 7.2V18.4" stroke={c('#34a853')} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M3 7.2 6.2 9.5" stroke={c('#c5221f')} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M21 7.2 17.8 9.5" stroke={c('#fbbc04')} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'hubspot':
      return (
        <svg {...common}>
          <circle cx="15.2" cy="14.6" r="3.6" fill="none" stroke={c('#ff7a59')} strokeWidth="2.2" />
          <path d="M15.2 11V6.4" stroke={c('#ff7a59')} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="15.2" cy="5.2" r="1.6" fill={c('#ff7a59')} />
          <path d="M12.3 12.4 5.6 7.2" stroke={c('#ff7a59')} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="4.9" cy="6.6" r="1.7" fill={c('#ff7a59')} />
          <path d="M12.6 17.2 9.4 20" stroke={c('#ff7a59')} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'linear':
      return (
        <svg {...common}>
          <defs>
            <clipPath id="ao-linear-clip">
              <circle cx="12" cy="12" r="9" />
            </clipPath>
          </defs>
          <circle cx="12" cy="12" r="9" fill={c('#5e6ad2')} />
          <g clipPath="url(#ao-linear-clip)" stroke={mono ? 'rgba(0,0,0,0.45)' : '#1f2240'} strokeWidth="1.4">
            <path d="M2 13 11 22" />
            <path d="M2 9.6 14.4 22" />
            <path d="M2 6.2 17.8 22" />
          </g>
        </svg>
      );
    case 'drive':
      return (
        <svg {...common}>
          <path d="M8.6 3.5h6.8l6.4 11.1h-6.8z" fill={c('#ffba00')} />
          <path d="M8.6 3.5 2.2 14.6l3.4 5.9 6.4-11.1z" fill={c('#0f9d58')} />
          <path d="M5.6 20.5h12.8l3.4-5.9H9z" fill={c('#4285f4')} />
        </svg>
      );
    case 'snowflake':
      return (
        <svg {...common} fill="none" stroke={c('#29b5e8')} strokeWidth="2.1" strokeLinecap="round">
          <path d="M12 3v6.2M12 14.8V21M4.2 7.5l5.4 3.1M14.4 13.4l5.4 3.1M4.2 16.5l5.4-3.1M14.4 10.6l5.4-3.1" />
          <path d="M9.6 4.6 12 6.4l2.4-1.8M9.6 19.4 12 17.6l2.4 1.8M3.7 10.4l2.8 1.1M20.3 10.4l-2.8 1.1M3.7 13.6l2.8-1.1M20.3 13.6l-2.8-1.1" strokeWidth="1.5" />
          <rect x="10.4" y="10.4" width="3.2" height="3.2" rx="0.6" transform="rotate(45 12 12)" fill={c('#29b5e8')} stroke="none" />
        </svg>
      );
    case 'clickup':
      return (
        <svg {...common} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <defs>
            <linearGradient id="ao-clickup-a" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#ff02f0" />
              <stop offset="1" stopColor="#ffc800" />
            </linearGradient>
            <linearGradient id="ao-clickup-b" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#8930fd" />
              <stop offset="1" stopColor="#49ccf9" />
            </linearGradient>
          </defs>
          <path d="M5 10.2 12 4.6l7 5.6" stroke={mono ? 'currentColor' : 'url(#ao-clickup-a)'} strokeWidth="2.8" />
          <path d="M4.6 15.4c2 2.6 4.4 3.9 7.4 3.9s5.4-1.3 7.4-3.9" stroke={mono ? 'currentColor' : 'url(#ao-clickup-b)'} strokeWidth="2.8" />
        </svg>
      );
    case 'zendesk':
      return (
        <svg {...common} fill={c('#ffffff')}>
          <path d="M3.5 19.5 11.2 9.4v10.1z" />
          <path d="M12.8 4.5h7.7L12.8 14.6z" />
          <path d="M3.5 4.5h7.7a3.85 3.85 0 0 1-7.7 0z" />
          <path d="M12.8 19.5a3.85 3.85 0 0 1 7.7 0z" />
        </svg>
      );
    case 'okta':
      return (
        <svg {...common} fill="none" stroke={c('#ffffff')} strokeLinecap="round">
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i / 12) * Math.PI * 2;
            const x1 = 12 + Math.cos(a) * 4.4;
            const y1 = 12 + Math.sin(a) * 4.4;
            const x2 = 12 + Math.cos(a) * 8.4;
            const y2 = 12 + Math.sin(a) * 8.4;
            return <path key={i} d={`M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}`} strokeWidth="1.9" />;
          })}
        </svg>
      );
  }
};

/** Six-petal flower mark used for the central hub. */
export const HubMark: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    {Array.from({ length: 6 }).map((_, i) => (
      <ellipse
        key={i}
        cx="12"
        cy="6.6"
        rx="2.6"
        ry="4.6"
        fill={i % 2 === 0 ? '#ffffff' : 'rgba(255,255,255,0.72)'}
        transform={`rotate(${i * 60} 12 12)`}
      />
    ))}
    <circle cx="12" cy="12" r="2.1" fill="#1c1c1e" />
  </svg>
);

/** Ball / aperture mark used on the Data Analysis source pill. */
export const DataMark: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="9.2" fill="#ffffff" />
    <g fill="none" stroke="#2a2222" strokeWidth="1.5" strokeLinecap="round">
      <path d="M12 2.8v18.4" />
      <path d="M4.2 7.4c3.6 1.4 6.4 4.6 7.8 9.6" />
      <path d="M19.8 7.4c-3.6 1.4-6.4 4.6-7.8 9.6" />
      <path d="M3.2 13.6c3.2-.6 6.2-.2 8.8 1.4 2.6-1.6 5.6-2 8.8-1.4" />
    </g>
  </svg>
);
