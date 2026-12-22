import React, { useEffect, useState } from 'react';

export interface WorldClockCardProps {
  city?: string;
  offsetLabel?: string;
  /** Fixed hour (0-23) when useLiveTime is false */
  hour?: number;
  /** Fixed minute (0-59) when useLiveTime is false */
  minute?: number;
  /** Smooth 6s sweeping demo second hand matching reference video */
  autoAnimate?: boolean;
  /** If true, displays live Asia/Tokyo clock time instead of 10:07 */
  useLiveTime?: boolean;
  className?: string;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const sweep = endDeg - startDeg;
  const largeArc = Math.abs(sweep) > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export const WorldClockCard: React.FC<WorldClockCardProps> = ({
  city = 'TOKYO',
  offsetLabel = '+1 HR',
  hour = 10,
  minute = 7,
  autoAnimate = true,
  useLiveTime = false,
  className = '',
}) => {
  const [nowMs, setNowMs] = useState(() => performance.now());
  const [liveClock, setLiveClock] = useState(() => new Date());

  useEffect(() => {
    if (!autoAnimate && !useLiveTime) return;
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setNowMs(now - start);
      if (useLiveTime) {
        setLiveClock(new Date());
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [autoAnimate, useLiveTime]);

  let displayHour = hour;
  let displayMinute = minute;
  let secondAngle = 128; // matches initial frame (~21s mark)

  if (useLiveTime) {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Tokyo',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(liveClock);
    displayHour = Number(parts.find((p) => p.type === 'hour')?.value ?? hour);
    displayMinute = Number(parts.find((p) => p.type === 'minute')?.value ?? minute);
    const secs = Number(parts.find((p) => p.type === 'second')?.value ?? 0) + liveClock.getMilliseconds() / 1000;
    secondAngle = (secs / 60) * 360;
  } else if (autoAnimate) {
    // 6-second smooth sweep matching reference video cadence
    secondAngle = (128 + (nowMs / 6000) * 360) % 360;
  }

  const minuteAngle = displayMinute * 6;
  const hourAngle = ((displayHour % 12) + displayMinute / 60) * 30;
  const digitalText = `${String(displayHour).padStart(2, '0')}:${String(displayMinute).padStart(2, '0')}`;

  // Trailing periwinkle arc (~88 deg behind second hand) rendered as segmented opacity fade
  const trailSegments = 10;
  const trailSpan = 92;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section
        className="ui-card ui-card--1col clock-card"
        aria-label={`${city} local time ${digitalText}`}
      >
      <header className="clock-card__header">
        <span className="ui-mono-label clock-card__city">{city}</span>
        <span className="ui-mono-label clock-card__offset">{offsetLabel}</span>
      </header>

      <div className="clock-card__dial-wrap">
        <svg viewBox="0 0 240 240" className="clock-card__svg" aria-hidden="true">
          {/* Subtle outer rim */}
          <circle cx="120" cy="120" r="112" fill="#ffffff" stroke="#d9dfe8" strokeWidth="2.4" />

          {/* Trailing periwinkle sweep arc behind the second hand */}
          <g fill="none" strokeLinecap="round">
            {Array.from({ length: trailSegments }, (_, idx) => {
              const fracStart = idx / trailSegments;
              const fracEnd = (idx + 1) / trailSegments;
              const a0 = secondAngle - trailSpan * (1 - fracStart);
              const a1 = secondAngle - trailSpan * (1 - fracEnd);
              const opacity = 0.04 + fracEnd * 0.34;
              return (
                <path
                  key={idx}
                  d={describeArc(120, 120, 96, a0, a1)}
                  stroke="#5b88f6"
                  strokeWidth="4.2"
                  strokeOpacity={opacity.toFixed(3)}
                />
              );
            })}
          </g>

          {/* 60 minute & hour dial ticks */}
          {Array.from({ length: 60 }, (_, i) => {
            const isHour = i % 5 === 0;
            const angle = i * 6;
            const pOuter = polarToCartesian(120, 120, 102, angle);
            const pInner = polarToCartesian(120, 120, isHour ? 86 : 94.5, angle);
            return (
              <line
                key={i}
                x1={pOuter.x}
                y1={pOuter.y}
                x2={pInner.x}
                y2={pInner.y}
                stroke={isHour ? '#0e172a' : '#bcc5d3'}
                strokeWidth={isHour ? 4.4 : 2.1}
                strokeLinecap="round"
              />
            );
          })}

          {/* Hour hand */}
          <g transform={`rotate(${hourAngle} 120 120)`}>
            <line
              x1="120"
              y1="120"
              x2="120"
              y2="71"
              stroke="#0d1627"
              strokeWidth="8.5"
              strokeLinecap="round"
            />
          </g>

          {/* Minute hand */}
          <g transform={`rotate(${minuteAngle} 120 120)`}>
            <line
              x1="120"
              y1="120"
              x2="120"
              y2="46"
              stroke="#0d1627"
              strokeWidth="6.4"
              strokeLinecap="round"
            />
          </g>

          {/* Cobalt sweeping second hand + counterweight tail */}
          <g transform={`rotate(${secondAngle} 120 120)`}>
            <line
              x1="120"
              y1="141"
              x2="120"
              y2="34"
              stroke="#1e55ea"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <line
              x1="120"
              y1="141"
              x2="120"
              y2="120"
              stroke="#1e55ea"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </g>

          {/* Center blue hub with crisp inner pin */}
          <circle cx="120" cy="120" r="8.8" fill="#1e55ea" />
          <circle cx="120" cy="120" r="3.4" fill="#c9dcff" />
        </svg>
      </div>

      <div className="clock-card__digital">{digitalText}</div>
      </section>
    </div>
  );
};
