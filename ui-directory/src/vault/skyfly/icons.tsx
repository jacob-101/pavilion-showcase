import React from 'react';

type IconProps = { size?: number; className?: string; strokeWidth?: number };

const Svg: React.FC<IconProps & { children: React.ReactNode; fill?: string }> = ({
  size = 20,
  className,
  strokeWidth = 1.8,
  fill = 'none',
  children,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={fill}
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {children}
  </svg>
);

export const IconSearch: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4.5 4.5" />
  </Svg>
);

export const IconBell: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M6 9a6 6 0 0 1 12 0c0 6.5 2.5 8 2.5 8h-17S6 15.5 6 9" />
    <path d="M10.2 20.5a2 2 0 0 0 3.6 0" />
  </Svg>
);

export const IconSparkle: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M11 3.5 12.9 9l5.6 1.9-5.6 1.9L11 18.5l-1.9-5.7-5.6-1.9L9.1 9z" />
    <path d="M18.5 3v3.5M16.8 4.75h3.5" />
  </Svg>
);

export const IconMic: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M18.5 11a6.5 6.5 0 0 1-13 0M12 17.5V21" />
  </Svg>
);

export const IconPlane: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
  </Svg>
);

export const IconTakeoff: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M3 20.5h18" />
    <path d="M6.4 16.4 4 16l-2-4 1.1-.55a2 2 0 0 1 1.8 0l.17.1a2 2 0 0 0 1.8 0L8 11 5 5l.9-.45a2 2 0 0 1 2.1.2l4 3a2 2 0 0 0 2.1.2l4.2-2.06a2.4 2.4 0 0 1 1.73-.17L21 6a1.4 1.4 0 0 1 .87 2l-.38.76a2.4 2.4 0 0 1-1.07 1.08L7.6 16.2a2 2 0 0 1-1.2.2z" />
  </Svg>
);

export const IconCar: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="m5 11 1.6-4.4A2.2 2.2 0 0 1 8.7 5h6.6a2.2 2.2 0 0 1 2.1 1.6L19 11" />
    <rect x="3" y="11" width="18" height="6.5" rx="2" />
    <path d="M6 17.5V20M18 17.5V20M7 14.2h1.5M15.5 14.2H17" />
  </Svg>
);

export const IconTrain: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="5" y="3" width="14" height="14" rx="3.5" />
    <path d="M5 10.5h14M9 14h.01M15 14h.01M8.5 21l2-4M15.5 21l-2-4" />
  </Svg>
);

export const IconHotel: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="4" y="3" width="16" height="18" rx="1.5" />
    <path d="M8.5 7.5h1M14.5 7.5h1M8.5 11.5h1M14.5 11.5h1M10 21v-4h4v4" />
  </Svg>
);

export const IconCalendar: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </Svg>
);

export const IconChevronDown: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="m6 9 6 6 6-6" />
  </Svg>
);

export const IconChevronLeft: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="m15 18-6-6 6-6" />
  </Svg>
);

export const IconChevronRight: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="m9 6 6 6-6 6" />
  </Svg>
);

export const IconSwap: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M6 8.5h12l-3.2-3.2M18 15.5H6l3.2 3.2" />
  </Svg>
);

export const IconHome: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M4 10.2 12 4l8 6.2V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z" />
    <path d="M9.5 20.5v-4a2.5 2.5 0 0 1 5 0v4" />
  </Svg>
);

export const IconChat: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M20.5 12a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.1-4.2A8.5 8.5 0 1 1 20.5 12z" />
    <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" strokeWidth={2.4} />
  </Svg>
);

export const IconUser: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
  </Svg>
);

export const IconMore: React.FC<IconProps> = (p) => (
  <Svg {...p} strokeWidth={2.6}>
    <path d="M12 5.5h.01M12 12h.01M12 18.5h.01" />
  </Svg>
);

export const IconCopy: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.5" />
    <path d="M15.5 8.5V6.5A2.5 2.5 0 0 0 13 4H6.5A2.5 2.5 0 0 0 4 6.5V13a2.5 2.5 0 0 0 2.5 2.5h2" />
  </Svg>
);

export const IconCheck: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Svg>
);

export const IconShare: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M12 15V3.5M7.5 8 12 3.5 16.5 8" />
    <path d="M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5" />
  </Svg>
);

export const IconHeadset: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
    <rect x="3.5" y="13.5" width="4" height="6" rx="1.5" />
    <rect x="16.5" y="13.5" width="4" height="6" rx="1.5" />
  </Svg>
);

export const IconMinus: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M6 12h12" />
  </Svg>
);

export const IconPlus: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M12 6v12M6 12h12" />
  </Svg>
);

export const IconUndo: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M9 14 4.5 9.5 9 5" />
    <path d="M4.5 9.5H15a5 5 0 0 1 0 10h-3" />
  </Svg>
);

/** Status-bar glyphs */
export const StatusSignal: React.FC = () => (
  <svg width="18" height="12" viewBox="0 0 18 12" aria-hidden="true" fill="currentColor">
    <rect x="0" y="8" width="3" height="4" rx="1" />
    <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
    <rect x="10" y="3" width="3" height="9" rx="1" />
    <rect x="15" y="0" width="3" height="12" rx="1" />
  </svg>
);

export const StatusWifi: React.FC = () => (
  <svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true" fill="currentColor">
    <path d="M8 2.2c2.4 0 4.6.9 6.3 2.5l1.2-1.3A10.6 10.6 0 0 0 8 .4C5.2.4 2.5 1.5.5 3.4l1.2 1.3A9 9 0 0 1 8 2.2z" />
    <path d="M8 5.6c1.5 0 2.9.6 4 1.6l1.2-1.3A7.4 7.4 0 0 0 8 3.8c-2 0-3.8.8-5.2 2.1L4 7.2a5.6 5.6 0 0 1 4-1.6z" />
    <path d="M8 9.1c.6 0 1.1.2 1.6.6L8 11.6 6.4 9.7c.5-.4 1-.6 1.6-.6z" />
  </svg>
);

export const StatusBattery: React.FC<{ level?: number }> = ({ level = 67 }) => (
  <span className="sf-battery" aria-label={`Battery ${level}%`}>
    <span className="sf-battery__body">{level}</span>
    <span className="sf-battery__cap" />
  </span>
);
