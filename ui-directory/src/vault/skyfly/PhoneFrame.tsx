import React, { useLayoutEffect, useRef, useState } from 'react';
import { StatusBattery, StatusSignal, StatusWifi } from './icons';

export const SCREEN_W = 390;
export const SCREEN_H = 844;
export const BEZEL = 9;
export const FRAME_W = SCREEN_W + BEZEL * 2;
export const FRAME_H = SCREEN_H + BEZEL * 2;

interface PhoneFrameProps {
  /** Colour of the home indicator bar */
  indicator?: 'light' | 'dark';
  /** Max rendered width in CSS px */
  maxWidth?: number;
  label?: string;
  children: React.ReactNode;
  overlay?: React.ReactNode;
}

/**
 * A 390×844 iPhone canvas in a light bezel, scaled to fit its container width.
 * Children are laid out in design pixels.
 */
export const PhoneFrame: React.FC<PhoneFrameProps> = ({ indicator = 'dark', maxWidth = 360, label, children, overlay }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(maxWidth / FRAME_W);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScale(Math.min(maxWidth, el.clientWidth) / FRAME_W);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [maxWidth]);

  return (
    <div ref={ref} className="sf-phone-fit" style={{ height: FRAME_H * scale }}>
      <div
        className="sf-phone"
        style={{ width: FRAME_W, height: FRAME_H, transform: `translateX(-50%) scale(${scale})` }}
        role="group"
        aria-label={label}
      >
        <div className="sf-phone__screen" style={{ width: SCREEN_W, height: SCREEN_H }}>
          {children}
          <div className="sf-statusbar" aria-hidden="true">
            <span className="sf-statusbar__time">9:41</span>
            <span className="sf-statusbar__icons">
              <StatusSignal />
              <StatusWifi />
              <StatusBattery level={67} />
            </span>
          </div>
          {overlay}
          <div className={`sf-home-indicator is-${indicator}`} aria-hidden="true" />
        </div>
      </div>
    </div>
  );
};
