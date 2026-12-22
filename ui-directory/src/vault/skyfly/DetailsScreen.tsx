import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PlaneOutline } from './art';
import {
  IconCalendar,
  IconCheck,
  IconChevronLeft,
  IconCopy,
  IconHeadset,
  IconMore,
  IconShare,
  IconTakeoff,
  IconUndo,
} from './icons';
import {
  type NavKind,
  Sheet,
  copyText,
  fmtDuration,
  useOutsideClose,
  useSkyFly,
  useTween,
  skyAsset,
} from './shared';

/* ---------------------------------------------------------------------------
   Gauge geometry (local SVG coords; the SVG sits at screen y = GAUGE_TOP)
--------------------------------------------------------------------------- */
const G = { cx: 195, cy: 180, r: 152, stroke: 13.5, a0: 186, a1: -6 };
const SWEEP = G.a0 - G.a1;
const TICKS = 26;
const rad = (deg: number) => (deg * Math.PI) / 180;
const polar = (deg: number, r: number) => ({ x: G.cx + r * Math.cos(rad(deg)), y: G.cy - r * Math.sin(rad(deg)) });
const ARC_D = (() => {
  const s = polar(G.a0, G.r);
  const e = polar(G.a1, G.r);
  return `M ${s.x.toFixed(2)} ${s.y.toFixed(2)} A ${G.r} ${G.r} 0 1 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)}`;
})();

const DATES = [
  { d: 'Fri', n: 29, m: 'May', delta: 0 },
  { d: 'Sat', n: 30, m: 'May', delta: 24 },
  { d: 'Sun', n: 31, m: 'May', delta: 38 },
  { d: 'Mon', n: 1, m: 'Jun', delta: -12 },
  { d: 'Tue', n: 2, m: 'Jun', delta: -18 },
  { d: 'Wed', n: 3, m: 'Jun', delta: 6 },
  { d: 'Thu', n: 4, m: 'Jun', delta: 15 },
];
const TIMES = ['07:15', '09:00', '13:40', '18:25'];

const VOUCHERS = [
  { id: 'nm25', tone: 'orange', tag: 'New Member', title: 'Special Discount', value: '25% Off' },
  { id: 'lounge', tone: 'ink', tag: 'Weekend', title: 'Lounge Access', value: 'Free Pass' },
  { id: 'ref40', tone: 'paper', tag: 'Refer a friend', title: 'Travel Credit', value: '$40' },
] as const;

/* ---------------------------------------------------------------------------
   Screen
--------------------------------------------------------------------------- */
export const DetailsScreen: React.FC<{ active: boolean; enter: NavKind }> = ({ active }) => {
  const { back, remaining, total, booking, setBooking, toast, autoAnimate } = useSkyFly();
  const cancelled = booking.status === 'cancelled';

  /* gauge draws in from 0 on mount, then follows the live clock */
  const target = Math.min(1, Math.max(0, (total - remaining) / total));
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setArmed(true), 160);
    return () => window.clearTimeout(t);
  }, []);
  const p = useTween(armed ? target : 0, armed ? 1500 : 0, 0);
  const shownMin = total - p * total;
  const dur = fmtDuration(remaining <= 0 && p >= target - 0.001 ? 0 : shownMin);
  const badgeAngle = G.a0 - p * SWEEP;
  const badge = polar(badgeAngle, G.r);

  const ticks = useMemo(
    () =>
      Array.from({ length: TICKS }, (_, i) => {
        const t = i / (TICKS - 1);
        const a = G.a0 - 3 - t * (SWEEP - 6);
        const outer = polar(a, G.r - 22);
        const inner = polar(a, G.r - 31);
        return { t, outer, inner };
      }),
    [],
  );

  /* header menu */
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useOutsideClose(menuRef, menu, () => setMenu(false));

  /* copy feedback */
  const [copied, setCopied] = useState<string | null>(null);
  const copyTimer = useRef<number | undefined>(undefined);
  const copy = async (key: string, text: string, label: string) => {
    const ok = await copyText(text);
    setCopied(key);
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(null), 1600);
    toast({ text: ok ? `${label} copied` : `${label}: ${text}`, icon: 'check' });
  };
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  /* sheets */
  const [sheet, setSheet] = useState<null | 'date' | 'cancel'>(null);
  const [pickDate, setPickDate] = useState(0);
  const [pickTime, setPickTime] = useState(1);
  const [savedDate, setSavedDate] = useState<number | null>(null);

  /* vouchers */
  const [applied, setApplied] = useState<string | null>(null);

  const confirmDate = () => {
    const d = DATES[pickDate];
    setSheet(null);
    setSavedDate(pickDate);
    setBooking((b) => ({ ...b, date: `${d.d}, ${d.n} ${d.m}` }));
    window.setTimeout(
      () => toast({ text: `Moved to ${d.d} ${d.n} ${d.m} · ${TIMES[pickTime]}`, icon: 'check' }),
      260,
    );
  };

  const confirmCancel = () => {
    setSheet(null);
    setBooking((b) => ({ ...b, status: 'cancelled' }));
    window.setTimeout(
      () =>
        toast({
          text: 'Booking cancelled · $180 credit',
          icon: 'undo',
          action: { label: 'Undo', onClick: () => setBooking((b) => ({ ...b, status: 'active' })) },
        }),
      260,
    );
  };

  const restore = () => {
    setBooking((b) => ({ ...b, status: 'active' }));
    toast({ text: 'Booking restored', icon: 'check' });
  };

  return (
    <div className={`sf-screen sf-det${cancelled ? ' is-cancelled' : ''}`}>
      <header className="sf-det__head">
        <button type="button" className="sf-round" aria-label="Back" onClick={back}>
          <IconChevronLeft size={22} strokeWidth={1.9} />
        </button>
        <h1>Details</h1>
        <div className="sf-menu" ref={menuRef}>
          <button
            type="button"
            className={`sf-round${menu ? ' is-pressed' : ''}`}
            aria-label="More actions"
            aria-expanded={menu}
            onClick={() => setMenu((m) => !m)}
          >
            <IconMore size={22} />
          </button>
          {menu && (
            <div className="sf-menu__list" role="menu">
              {[
                { Icon: IconShare, label: 'Share trip', msg: 'Trip link copied' },
                { Icon: IconCalendar, label: 'Add to calendar', msg: 'Added to calendar' },
                { Icon: IconHeadset, label: 'Contact airline', msg: 'StarSpire will call you back' },
              ].map((item, i) => (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  style={{ '--i': i } as React.CSSProperties}
                  onClick={() => {
                    setMenu(false);
                    toast({ text: item.msg, icon: 'check' });
                  }}
                >
                  <item.Icon size={18} />
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      <div className="sf-det__scroll">
        {/* Gauge */}
        <section className="sf-gauge" aria-label={`Flight progress ${Math.round(target * 100)} percent`}>
          <svg className="sf-gauge__svg" viewBox="0 0 390 210" aria-hidden="true">
            <path d={ARC_D} className="sf-gauge__track" strokeWidth={G.stroke} pathLength={1} />
            <path
              d={ARC_D}
              className="sf-gauge__fill"
              strokeWidth={G.stroke}
              pathLength={1}
              strokeDasharray={`${Math.max(0.0001, p)} 2`}
            />
            {ticks.map((tk, i) => (
              <line
                key={i}
                x1={tk.inner.x}
                y1={tk.inner.y}
                x2={tk.outer.x}
                y2={tk.outer.y}
                className={p > 0.005 && tk.t <= p ? 'sf-gauge__tick is-on' : 'sf-gauge__tick'}
              />
            ))}
          </svg>
          <span
            className="sf-gauge__badge"
            style={{ transform: `translate(${badge.x - 20}px, ${badge.y - 20}px)` }}
          >
            <IconTakeoff size={19} strokeWidth={1.7} />
          </span>
          <div className="sf-gauge__plane">
            <img
              className={autoAnimate && active ? 'is-floating' : ''}
              src={skyAsset('plane-side.webp')}
              alt=""
              draggable={false}
            />
          </div>
          <div className="sf-gauge__time">
            {cancelled ? (
              <strong className="sf-gauge__cancel">Cancelled</strong>
            ) : (
              <strong>
                {dur.h > 0 && (
                  <>
                    {dur.h}h<span className="sf-gap" />
                  </>
                )}
                {dur.m}m
              </strong>
            )}
            <span>{cancelled ? 'refund issued as credit' : remaining <= 0 ? 'landed' : 'until landing'}</span>
          </div>
        </section>

        <div className="sf-det__cities">
          <div>
            <strong>New York</strong>
            <span>USA, 9:00 AM</span>
          </div>
          <div>
            <strong>London</strong>
            <span>UK, 11:00 AM</span>
          </div>
        </div>

        {/* Ticket */}
        <section className="sf-ticket" aria-label="Booking">
          <div className="sf-ticket__top">
            <span className="sf-ticket__logo">
              <IconTakeoff size={18} strokeWidth={1.7} />
            </span>
            <strong>StarSpire Airlines</strong>
            <button
              type="button"
              className="sf-ticket__code"
              onClick={() => copy('flight', 'QZ 425', 'Flight number')}
              aria-label="Copy flight number QZ 425"
            >
              QZ 425
              <span className={`sf-copy${copied === 'flight' ? ' is-done' : ''}`}>
                <IconCopy size={15} />
                <IconCheck size={15} strokeWidth={2.4} />
              </span>
            </button>
          </div>
          <div className="sf-ticket__cut" aria-hidden="true">
            <i />
            <span />
            <i />
          </div>
          <dl className="sf-ticket__grid">
            <div>
              <dt>Booking ID</dt>
              <dd>
                12ZPU8
                <button
                  type="button"
                  className={`sf-copy sf-copy--bare${copied === 'booking' ? ' is-done' : ''}`}
                  aria-label="Copy booking ID"
                  onClick={() => copy('booking', '12ZPU8', 'Booking ID')}
                >
                  <IconCopy size={15} />
                  <IconCheck size={15} strokeWidth={2.4} />
                </button>
              </dd>
            </div>
            <div>
              <dt>Passenger</dt>
              <dd>Traveler</dd>
            </div>
            <div>
              <dt>Seat</dt>
              <dd>65 A</dd>
            </div>
            <div>
              <dt>Class</dt>
              <dd>Economy</dd>
            </div>
          </dl>
          {savedDate !== null && !cancelled && (
            <span className="sf-ticket__rebooked" key={savedDate}>
              Rebooked · {booking.date}
            </span>
          )}
          {cancelled && (
            <span className="sf-ticket__stamp" aria-hidden="true">
              Cancelled
            </span>
          )}
        </section>

        <div className="sf-det__actions">
          <button type="button" className="sf-btn sf-btn--ink" disabled={cancelled} onClick={() => setSheet('date')}>
            <IconCalendar size={19} strokeWidth={1.7} />
            Change Date
          </button>
          {cancelled ? (
            <button type="button" className="sf-btn sf-btn--soft" onClick={restore}>
              <IconUndo size={18} strokeWidth={1.9} />
              Restore
            </button>
          ) : (
            <button type="button" className="sf-btn sf-btn--danger" onClick={() => setSheet('cancel')}>
              Cancel Booking
            </button>
          )}
        </div>

        <div className="sf-sec-head sf-sec-head--det">
          <h2>Vouchers</h2>
          <button type="button" onClick={() => toast({ text: '3 vouchers available', icon: 'info' })}>
            See all
          </button>
        </div>
        <div className="sf-vouchers" role="list">
          {VOUCHERS.map((v, i) => {
            const on = applied === v.id;
            return (
              <button
                key={v.id}
                type="button"
                role="listitem"
                className={`sf-voucher sf-voucher--${v.tone}${on ? ' is-applied' : ''}`}
                style={{ '--i': i } as React.CSSProperties}
                aria-pressed={on}
                onClick={() => {
                  const next = on ? null : v.id;
                  setApplied(next);
                  toast({
                    text: next ? `${v.value} applied to your next trip` : 'Voucher removed',
                    icon: next ? 'check' : 'info',
                  });
                }}
              >
                <span className={`sf-voucher__shine${autoAnimate && active ? ' is-running' : ''}`} />
                <PlaneOutline className="sf-voucher__mark" />
                <span className="sf-voucher__tag">
                  {on ? (
                    <>
                      <IconCheck size={13} strokeWidth={2.6} /> Applied
                    </>
                  ) : (
                    v.tag
                  )}
                </span>
                <span className="sf-voucher__title">{v.title}</span>
                <span className="sf-voucher__value">{v.value}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Change date */}
      <Sheet
        open={sheet === 'date'}
        onClose={() => setSheet(null)}
        title="Change date"
        subtitle="New York → London · QZ 425"
        footer={
          <button type="button" className="sf-btn sf-btn--orange sf-btn--wide" onClick={confirmDate}>
            Confirm change
            {DATES[pickDate].delta !== 0 && (
              <em>
                {DATES[pickDate].delta > 0 ? `+$${DATES[pickDate].delta}` : `−$${-DATES[pickDate].delta}`}
              </em>
            )}
          </button>
        }
      >
        <div className="sf-chips" role="radiogroup" aria-label="Date">
          {DATES.map((d, i) => (
            <button
              key={`${d.n}${d.m}`}
              type="button"
              role="radio"
              aria-checked={pickDate === i}
              className={`sf-chip${pickDate === i ? ' is-active' : ''}`}
              onClick={() => setPickDate(i)}
            >
              <span>{d.d}</span>
              <b>{d.n}</b>
              <span>{d.m}</span>
              <em className={d.delta < 0 ? 'is-cheaper' : ''}>
                {d.delta === 0 ? 'Same' : d.delta > 0 ? `+$${d.delta}` : `−$${-d.delta}`}
              </em>
            </button>
          ))}
        </div>
        <p className="sf-sheet__label">Departure time</p>
        <div className="sf-times" role="radiogroup" aria-label="Time">
          {TIMES.map((t, i) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={pickTime === i}
              className={pickTime === i ? 'is-active' : ''}
              onClick={() => setPickTime(i)}
            >
              {t}
            </button>
          ))}
        </div>
      </Sheet>

      {/* Cancel */}
      <Sheet
        open={sheet === 'cancel'}
        onClose={() => setSheet(null)}
        title="Cancel this booking?"
        subtitle="You’ll get $180 back as SkyFly travel credit. Seat 65 A will be released."
        footer={
          <div className="sf-sheet__row">
            <button type="button" className="sf-btn sf-btn--soft" onClick={() => setSheet(null)}>
              Keep booking
            </button>
            <button type="button" className="sf-btn sf-btn--red" onClick={confirmCancel}>
              Yes, cancel
            </button>
          </div>
        }
      >
        <div className="sf-cancel-sum">
          <div>
            <span>Fare</span>
            <b>$180.00</b>
          </div>
          <div>
            <span>Cancellation fee</span>
            <b>$0.00</b>
          </div>
          <div className="is-total">
            <span>Travel credit</span>
            <b>$180.00</b>
          </div>
        </div>
      </Sheet>
    </div>
  );
};
