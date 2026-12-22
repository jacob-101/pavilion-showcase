import React, { useLayoutEffect, useRef, useState } from 'react';

interface ScaledStageProps {
  /** Design width/height the children are laid out in (px) */
  width: number;
  height: number;
  /** Upper bound on the scale factor */
  maxScale?: number;
  className?: string;
  innerClassName?: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
  onWheel?: React.WheelEventHandler<HTMLDivElement>;
  ariaLabel?: string;
  /** Let floating parts spill past the stage box */
  overflow?: 'hidden' | 'visible';
  as?: 'section' | 'div';
}

/**
 * Lays children out on a fixed design canvas and scales it to the container width,
 * so pixel-tuned motion graphics stay faithful at any size.
 */
export const ScaledStage: React.FC<ScaledStageProps> = ({
  width,
  height,
  maxScale = 1.25,
  className = '',
  innerClassName = '',
  children,
  style,
  onWheel,
  ariaLabel,
  overflow = 'hidden',
  as = 'div',
}) => {
  const ref = useRef<HTMLElement>(null);
  const [scale, setScale] = useState(1);

  const Tag = as;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScale(Math.min(maxScale, el.clientWidth / width));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, maxScale]);

  return (
    <Tag
      ref={ref as React.RefObject<HTMLDivElement>}
      className={className}
      style={{ ...style, position: 'relative', width: '100%', height: height * scale, overflow }}
      onWheel={onWheel}
      aria-label={ariaLabel}
    >
      <div
        className={innerClassName}
        style={{
          position: 'absolute',
          left: '50%',
          top: 0,
          width,
          height,
          transform: `translateX(-50%) scale(${scale})`,
          transformOrigin: 'top center',
        }}
      >
        {children}
      </div>
    </Tag>
  );
};
