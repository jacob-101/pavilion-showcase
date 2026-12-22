import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Avatar } from './art';
import {
  IconBell,
  IconCalendar,
  IconCar,
  IconChat,
  IconCheck,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconHome,
  IconHotel,
  IconMic,
  IconMinus,
  IconPlane,
  IconPlus,
  IconSearch,
  IconSparkle,
  IconSwap,
  IconTakeoff,
  IconTrain,
  IconUser,
} from './icons';
import { type NavKind, prefersReducedMotion, skyAsset, useOutsideClose, useSkyFly } from './shared';

/* ---------------------------------------------------------------------------
   Data
--------------------------------------------------------------------------- */
type Cat = 'flights' | 'cars' | 'trains' | 'hotels';
interface Place {
  code: string;
  name: string;
}
interface Counts {
  a: number;
  b: number;
  seg: number;
}

interface CatConfig {
  id: Cat;
  label: string;
  Icon: React.FC<{ size?: number; strokeWidth?: number }>;
  from: Place;
  to: Place;
  swappable: boolean;
  dateLabel: string;
  fmtDate: (d: Date) => string;
  paxLabel: string;
  rows: Array<{ label: string; hint: string; min: number; max: number }>;
  segs: string[];
  fmtPax: (c: Counts, segs: string[]) => string;
  counts: Counts;
  cta: string;
  found: string;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const fmtDay = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const CATS: CatConfig[] = [
  {
    id: 'flights',
    label: 'Flights',
    Icon: IconPlane,
    from: { code: 'SYD', name: 'Sydney, Australia' },
    to: { code: 'SIN', name: 'Bedok, Singapore' },
    swappable: true,
    dateLabel: 'Departure',
    fmtDate: (d) => `${fmtDay(d)} ${d.getFullYear()}`,
    paxLabel: 'Passengers',
    rows: [
      { label: 'Adults', hint: '12+ years', min: 1, max: 9 },
      { label: 'Children', hint: '2–11 years', min: 0, max: 8 },
    ],
    segs: ['Economy', 'Premium', 'Business'],
    fmtPax: (c, s) => `${plural(c.a, 'Adult', 'Adults')}${c.b ? `, ${plural(c.b, 'Child', 'Children')}` : ''}, ${s[c.seg]}`,
    counts: { a: 1, b: 0, seg: 0 },
    cta: 'Search Flights',
    found: '24 flights found',
  },
  {
    id: 'cars',
    label: 'Cars',
    Icon: IconCar,
    from: { code: 'SYD', name: 'Sydney Airport' },
    to: { code: 'CBD', name: 'Sydney City' },
    swappable: true,
    dateLabel: 'Pick-up',
    fmtDate: (d) => `${fmtDay(d)}, 10:00`,
    paxLabel: 'Car type',
    rows: [{ label: 'Drivers', hint: '21+ with licence', min: 1, max: 3 }],
    segs: ['Compact', 'SUV', 'Electric'],
    fmtPax: (c, s) => `${s[c.seg]}, ${plural(c.a, 'Driver', 'Drivers')}`,
    counts: { a: 1, b: 0, seg: 0 },
    cta: 'Search Cars',
    found: '18 cars available',
  },
  {
    id: 'trains',
    label: 'Trains',
    Icon: IconTrain,
    from: { code: 'CEN', name: 'Central, Sydney' },
    to: { code: 'NCL', name: 'Newcastle, NSW' },
    swappable: true,
    dateLabel: 'Departure',
    fmtDate: (d) => `${fmtDay(d)} ${d.getFullYear()}`,
    paxLabel: 'Passengers',
    rows: [
      { label: 'Adults', hint: '16+ years', min: 1, max: 9 },
      { label: 'Children', hint: '4–15 years', min: 0, max: 8 },
    ],
    segs: ['Standard', 'First'],
    fmtPax: (c, s) => `${plural(c.a, 'Adult', 'Adults')}${c.b ? `, ${plural(c.b, 'Child', 'Children')}` : ''}, ${s[c.seg]}`,
    counts: { a: 1, b: 0, seg: 0 },
    cta: 'Search Trains',
    found: '9 trains today',
  },
  {
    id: 'hotels',
    label: 'Hotels',
    Icon: IconHotel,
    from: { code: 'SIN', name: 'Marina Bay, Singapore' },
    to: { code: '3N', name: 'Nights' },
    swappable: false,
    dateLabel: 'Check-in',
    fmtDate: (d) => {
      const out = new Date(d);
      out.setDate(out.getDate() + 3);
      return `${fmtDay(d)} – ${fmtDay(out)}`;
    },
    paxLabel: 'Guests',
    rows: [
      { label: 'Adults', hint: 'Per stay', min: 1, max: 9 },
      { label: 'Rooms', hint: 'Max 5', min: 1, max: 5 },
    ],
    segs: ['Any', '4★+', '5★'],
    fmtPax: (c) => `${plural(c.a, 'Adult', 'Adults')}, ${plural(c.b, 'Room', 'Rooms')}`,
    counts: { a: 2, b: 1, seg: 0 },
    cta: 'Search Hotels',
    found: '37 stays available',
  },
];

const PLACES: Array<[RegExp, Place]> = [
  [/\bbali\b|\bdps\b/i, { code: 'DPS', name: 'Denpasar, Indonesia' }],
  [/\btokyo\b|\bhnd\b/i, { code: 'HND', name: 'Tokyo, Japan' }],
  [/\blondon\b|\blhr\b/i, { code: 'LHR', name: 'London, UK' }],
  [/\bparis\b|\bcdg\b/i, { code: 'CDG', name: 'Paris, France' }],
  [/\bsingapore\b|\bsin\b/i, { code: 'SIN', name: 'Bedok, Singapore' }],
  [/\bnew york\b|\bjfk\b|\bnyc\b/i, { code: 'JFK', name: 'New York, USA' }],
  [/\bdubai\b|\bdxb\b/i, { code: 'DXB', name: 'Dubai, UAE' }],
  [/\bmelbourne\b|\bmel\b/i, { code: 'MEL', name: 'Melbourne, Australia' }],
  [/\bauckland\b|\bakl\b/i, { code: 'AKL', name: 'Auckland, New Zealand' }],
];

const PROMPTS = [
  'Ask AI to find your flight',
  'Cheapest flight to Bali in June',
  'Weekend in Tokyo under $600',
  'Direct flights SYD → SIN tomorrow',
];
const VOICE_PHRASE = 'Flights to Tokyo next Friday';

const TABS = [
  { id: 'home', label: 'Home', Icon: IconHome },
  { id: 'search', label: 'Search', Icon: IconSearch },
  { id: 'trips', label: 'My trips', Icon: IconCalendar },
  { id: 'chat', label: 'Support', Icon: IconChat },
  { id: 'profile', label: 'Profile', Icon: IconUser },
] as const;

/* ---------------------------------------------------------------------------
   Screen
--------------------------------------------------------------------------- */
export const HomeScreen: React.FC<{ active: boolean; enter: NavKind }> = ({ active, enter }) => {
  const { go, toast, autoAnimate, remaining, total, booking } = useSkyFly();
  const [stagger] = useState(enter !== 'pop');

  /* ---- category + form state ---- */
  const [cat, setCat] = useState<Cat>('flights');
  const cfg = CATS.find((c) => c.id === cat)!;
  const [routes, setRoutes] = useState<Record<Cat, { from: Place; to: Place }>>(() =>
    Object.fromEntries(CATS.map((c) => [c.id, { from: c.from, to: c.to }])) as Record<Cat, { from: Place; to: Place }>,
  );
  const [counts, setCounts] = useState<Record<Cat, Counts>>(
    () => Object.fromEntries(CATS.map((c) => [c.id, c.counts])) as Record<Cat, Counts>,
  );
  const [date, setDate] = useState(() => new Date(2026, 4, 28));
  const [swaps, setSwaps] = useState(0);
  const [routeAnim, setRouteAnim] = useState<'none' | 'swap' | 'ai'>('none');
  const [popover, setPopover] = useState<null | 'date' | 'pax'>(null);
  const [search, setSearch] = useState<'idle' | 'searching' | 'done'>('idle');
  const route = routes[cat];

  /* ---- AI bar ---- */
  const [aiMode, setAiMode] = useState<'idle' | 'focus' | 'listening' | 'transcribing' | 'thinking'>('idle');
  const [aiText, setAiText] = useState('');
  const [typed, setTyped] = useState(PROMPTS[0]);
  const inputRef = useRef<HTMLInputElement>(null);

  /* ---- chrome ---- */
  const [tab, setTab] = useState(0);
  const [bell, setBell] = useState(0);
  const [hasNotif, setHasNotif] = useState(true);

  /* ---- category pill ---- */
  const catsRef = useRef<HTMLDivElement>(null);
  const catBtns = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pill, setPill] = useState({ left: 0, width: 100 });
  useLayoutEffect(() => {
    const b = catBtns.current[cat];
    if (b) setPill({ left: b.offsetLeft, width: b.offsetWidth });
  }, [cat]);

  const pickCat = (c: Cat) => {
    if (c === cat) return;
    setCat(c);
    setPopover(null);
    setSearch('idle');
    setRouteAnim('none');
    const b = catBtns.current[c];
    const sc = catsRef.current;
    if (b && sc) {
      const pad = 17;
      if (b.offsetLeft + b.offsetWidth > sc.scrollLeft + sc.clientWidth - pad || b.offsetLeft < sc.scrollLeft + pad) {
        sc.scrollTo({ left: Math.max(0, b.offsetLeft - pad), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      }
    }
  };

  /* ---- typewriter placeholder ---- */
  const runTypewriter = autoAnimate && active && aiMode === 'idle' && !aiText && !prefersReducedMotion();
  useEffect(() => {
    if (!runTypewriter) {
      setTyped(PROMPTS[0]);
      return;
    }
    let cancelled = false;
    let timer = 0;
    const wait = (ms: number) => new Promise<void>((r) => (timer = window.setTimeout(r, ms)));
    (async () => {
      let i = 0;
      let text = PROMPTS[0];
      setTyped(text);
      await wait(2800);
      while (!cancelled) {
        while (text.length && !cancelled) {
          text = text.slice(0, -1);
          setTyped(text);
          await wait(18);
        }
        i = (i + 1) % PROMPTS.length;
        const next = PROMPTS[i];
        for (let k = 1; k <= next.length && !cancelled; k++) {
          text = next.slice(0, k);
          setTyped(text);
          await wait(34 + ((k * 37) % 40));
        }
        await wait(i === 0 ? 2800 : 1900);
      }
    })();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [runTypewriter]);

  /* ---- AI submit ---- */
  const timers = useRef<number[]>([]);
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const submitAi = useCallback(
    (raw: string) => {
      const q = raw.trim();
      if (!q) return;
      inputRef.current?.blur();
      setAiMode('thinking');
      later(() => {
        const hit = PLACES.find(([re]) => re.test(q));
        setAiMode('idle');
        setAiText('');
        if (!hit) {
          toast({ text: 'Try a city — e.g. “Flights to Tokyo”', icon: 'info' });
          return;
        }
        const place = hit[1];
        setCat('flights');
        setRoutes((r) => {
          const cur = r.flights;
          const from = cur.from.code === place.code ? cur.to : cur.from;
          return { ...r, flights: { from, to: place } };
        });
        setRouteAnim('ai');
        setSearch('idle');
        toast({ text: `AI filled your search: → ${place.code}`, icon: 'info' });
      }, 1250);
    },
    [later, toast],
  );

  const startVoice = () => {
    if (aiMode === 'listening' || aiMode === 'transcribing') {
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
      setAiMode('idle');
      setAiText('');
      return;
    }
    if (aiMode === 'thinking') return;
    setAiText('');
    setAiMode('listening');
    later(() => {
      setAiMode('transcribing');
      for (let k = 1; k <= VOICE_PHRASE.length; k++) {
        later(() => setAiText(VOICE_PHRASE.slice(0, k)), k * 42);
      }
      later(() => submitAi(VOICE_PHRASE), VOICE_PHRASE.length * 42 + 450);
    }, 2300);
  };

  /* ---- swap ---- */
  const swap = () => {
    if (!cfg.swappable) return;
    setSwaps((n) => n + 1);
    setRouteAnim('swap');
    setRoutes((r) => ({ ...r, [cat]: { from: r[cat].to, to: r[cat].from } }));
  };

  /* ---- search ---- */
  const runSearch = () => {
    if (search === 'searching') return;
    setPopover(null);
    setSearch('searching');
    later(() => setSearch('done'), 1900);
    later(() => setSearch((s) => (s === 'done' ? 'idle' : s)), 4600);
  };

  /* ---- popovers ---- */
  const dateRef = useRef<HTMLDivElement>(null);
  const paxRef = useRef<HTMLDivElement>(null);
  useOutsideClose(dateRef, popover === 'date', () => setPopover(null));
  useOutsideClose(paxRef, popover === 'pax', () => setPopover(null));

  /* ---- tab bar ---- */
  const pickTab = (i: number) => {
    setTab(i);
    const id = TABS[i].id;
    if (id === 'search') {
      inputRef.current?.focus();
    } else if (id === 'trips') {
      later(() => go('details', 'push'), 260);
      later(() => setTab(0), 900);
    } else if (id === 'chat') {
      toast({ text: 'Support replies in about 2 min', icon: 'info' });
      later(() => setTab(0), 1300);
    } else if (id === 'profile') {
      toast({ text: 'Signed in as Traveler', icon: 'check' });
      later(() => setTab(0), 1300);
    }
  };

  /* ---- today's flight ---- */
  const progress = Math.min(1, Math.max(0, (total - remaining) / total));
  const landed = remaining <= 0;
  const cancelled = booking.status === 'cancelled';

  const rise = (i: number): React.CSSProperties | undefined =>
    stagger ? ({ '--i': i } as React.CSSProperties) : undefined;
  const riseCls = stagger ? ' sf-rise' : '';

  const aiBusy = aiMode === 'listening' || aiMode === 'transcribing' || aiMode === 'thinking';
  const showTyped = !aiText && aiMode !== 'focus' && aiMode !== 'listening';

  return (
    <div className="sf-screen sf-home">
      {/* Header */}
      <header className={`sf-home__head${riseCls}`} style={rise(0)}>
        <div className="sf-home__avatar">
          <Avatar size={47} />
        </div>
        <div className="sf-home__hello">
          <span>Hello, Traveler</span>
          <strong>Where to next?</strong>
        </div>
        <button type="button" className="sf-round" aria-label="Search" onClick={() => inputRef.current?.focus()}>
          <IconSearch size={21} />
        </button>
        <button
          type="button"
          className="sf-round sf-round--bell"
          aria-label={hasNotif ? 'Notifications, 1 new' : 'Notifications'}
          onClick={() => {
            setBell((b) => b + 1);
            if (hasNotif) {
              setHasNotif(false);
              toast({ text: 'QZ 425 is on time · Gate B12', icon: 'bell' });
            } else {
              toast({ text: 'You’re all caught up', icon: 'check' });
            }
          }}
        >
          <span key={bell} className={bell ? 'sf-bell is-ringing' : 'sf-bell'}>
            <IconBell size={21} />
          </span>
          {hasNotif && <i className="sf-round__dot" />}
        </button>
      </header>

      {/* AI bar */}
      <div className={`sf-ai is-${aiMode}${riseCls}`} style={rise(1)}>
        <button
          type="button"
          className="sf-ai__spark"
          aria-label="Ask AI"
          onClick={() => (aiText ? submitAi(aiText) : inputRef.current?.focus())}
        >
          <IconSparkle size={20} strokeWidth={1.8} />
        </button>
        <div className="sf-ai__field">
          <input
            ref={inputRef}
            value={aiText}
            aria-label="Ask AI to find your flight"
            placeholder={aiMode === 'focus' ? 'Try “Flights to Bali in June”' : ''}
            readOnly={aiBusy}
            onFocus={() => !aiBusy && setAiMode('focus')}
            onBlur={() => setAiMode((m) => (m === 'focus' ? 'idle' : m))}
            onChange={(e) => setAiText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submitAi(aiText);
              if (e.key === 'Escape') inputRef.current?.blur();
            }}
          />
          {showTyped && (
            <span className={`sf-ai__typed${runTypewriter ? ' has-caret' : ''}`} aria-hidden="true">
              {typed}
            </span>
          )}
          {aiMode === 'listening' && (
            <span className="sf-ai__listen" aria-live="polite">
              <span className="sf-wave" aria-hidden="true">
                {Array.from({ length: 14 }).map((_, i) => (
                  <i key={i} style={{ animationDelay: `${(i * 97) % 600}ms` }} />
                ))}
              </span>
              Listening…
            </span>
          )}
          {aiMode === 'thinking' && <span className="sf-ai__shimmer" aria-hidden="true" />}
        </div>
        <button
          type="button"
          className="sf-ai__mic"
          aria-label={aiMode === 'listening' ? 'Stop listening' : 'Search by voice'}
          aria-pressed={aiMode === 'listening' || aiMode === 'transcribing'}
          onClick={startVoice}
        >
          <i className="sf-ai__ring" />
          <i className="sf-ai__ring sf-ai__ring--2" />
          <IconMic size={19} />
        </button>
      </div>

      {/* Categories */}
      <div className={`sf-cats${riseCls}`} style={rise(2)} ref={catsRef} role="tablist" aria-label="Travel type">
        <span className="sf-cats__pill" style={{ transform: `translateX(${pill.left}px)`, width: pill.width }} />
        {CATS.map((c) => (
          <button
            key={c.id}
            ref={(el) => {
              catBtns.current[c.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={cat === c.id}
            className={`sf-cat${cat === c.id ? ' is-active' : ''}`}
            onClick={() => pickCat(c.id)}
          >
            <span className="sf-cat__in">
              <c.Icon size={19} strokeWidth={1.7} />
              {c.label}
            </span>
          </button>
        ))}
      </div>

      {/* Search card */}
      <section className={`sf-card sf-search${riseCls}`} style={rise(3)} aria-label={`${cfg.label} search`}>
        <div className="sf-search__swapzone" key={cat}>
          <div className="sf-route">
            <div
              key={`f-${route.from.code}-${swaps}`}
              className={`sf-route__end${routeAnim === 'swap' ? ' is-swap-l' : ''}`}
            >
              <b>{route.from.code}</b>
              <span>{route.from.name}</span>
            </div>
            <button
              type="button"
              className={`sf-route__swap${cfg.swappable ? '' : ' is-hidden'}`}
              aria-label="Swap origin and destination"
              onClick={swap}
              style={{ transform: `rotate(${swaps * 180}deg)` }}
              tabIndex={cfg.swappable ? 0 : -1}
            >
              <IconSwap size={19} strokeWidth={2} />
            </button>
            <div
              key={`t-${route.to.code}-${swaps}`}
              className={`sf-route__end sf-route__end--to${routeAnim === 'swap' ? ' is-swap-r' : routeAnim === 'ai' ? ' is-ai' : ''}`}
            >
              <b>{route.to.code}</b>
              <span>{route.to.name}</span>
            </div>
          </div>

          <div className="sf-fields">
            <div className="sf-field-wrap" ref={dateRef}>
              <button
                type="button"
                className={`sf-field${popover === 'date' ? ' is-open' : ''}`}
                aria-expanded={popover === 'date'}
                onClick={() => setPopover((p) => (p === 'date' ? null : 'date'))}
              >
                <span className="sf-field__label">{cfg.dateLabel}</span>
                <span className="sf-field__value" key={cfg.fmtDate(date)}>
                  {cfg.fmtDate(date)}
                </span>
                <IconCalendar size={20} strokeWidth={1.6} />
              </button>
              {popover === 'date' && (
                <DatePopover
                  value={date}
                  onPick={(d) => {
                    setDate(d);
                    setPopover(null);
                  }}
                />
              )}
            </div>
            <div className="sf-field-wrap" ref={paxRef}>
              <button
                type="button"
                className={`sf-field${popover === 'pax' ? ' is-open' : ''}`}
                aria-expanded={popover === 'pax'}
                onClick={() => setPopover((p) => (p === 'pax' ? null : 'pax'))}
              >
                <span className="sf-field__label">{cfg.paxLabel}</span>
                <span className="sf-field__value" key={cfg.fmtPax(counts[cat], cfg.segs)}>
                  {cfg.fmtPax(counts[cat], cfg.segs)}
                </span>
                <IconChevronDown size={18} strokeWidth={1.8} className={popover === 'pax' ? 'is-flipped' : ''} />
              </button>
              {popover === 'pax' && (
                <PaxPopover
                  cfg={cfg}
                  value={counts[cat]}
                  onChange={(v) => setCounts((c) => ({ ...c, [cat]: v }))}
                  onDone={() => setPopover(null)}
                />
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          className={`sf-cta is-${search}`}
          onClick={runSearch}
          aria-live="polite"
          aria-busy={search === 'searching'}
        >
          <span className="sf-cta__label" key={`${search}-${cat}`}>
            {search === 'idle' && cfg.cta}
            {search === 'searching' && (
              <>
                Searching…
                {/* The plane flies its own route lane beside the label, never across it */}
                <span className="sf-cta__lane" aria-hidden="true">
                  <i />
                  <span className="sf-cta__trail" />
                  <span className="sf-cta__plane">
                    <cfg.Icon size={17} strokeWidth={2} />
                  </span>
                  <i />
                </span>
              </>
            )}
            {search === 'done' && (
              <>
                <IconCheck size={18} strokeWidth={2.4} />
                {cfg.found}
              </>
            )}
          </span>
        </button>
      </section>

      {/* Today's flight */}
      <div className={`sf-sec-head${riseCls}`} style={rise(4)}>
        <h2>Today’s Flight</h2>
        <button type="button" onClick={() => go('details', 'push')}>
          See all
        </button>
      </div>

      <button
        type="button"
        className={`sf-today${riseCls}${cancelled ? ' is-cancelled' : ''}`}
        style={rise(5)}
        onClick={() => go('details', 'push')}
        aria-label={`Today's flight New York to London, ${cancelled ? 'booking cancelled' : landed ? 'landed' : `${Math.round(progress * 100)}% complete`}. Open details`}
      >
        <span className="sf-today__bg">
          <img className="sf-today__scene" src={skyAsset('london.jpg')} alt="" draggable={false} />
        </span>
        <span className="sf-today__veil" />
        <span className="sf-today__top">
          <span className="sf-pill-status">
            <i className={cancelled ? 'is-off' : landed ? 'is-landed' : ''} />
            {cancelled ? 'Booking cancelled' : landed ? 'Landed in London' : 'Flight in progress'}
          </span>
          <span className="sf-pill-price">$180</span>
        </span>
        <span className="sf-today__cities">
          <span>New York</span>
          <span>London</span>
        </span>
        <span className="sf-track" style={{ '--p': progress } as React.CSSProperties}>
          <span className="sf-track__rail" />
          <span className="sf-track__fill" />
          <span className="sf-track__badge">
            <IconTakeoff size={15} strokeWidth={1.8} />
          </span>
        </span>
        <span className="sf-today__times">
          <span>USA, 9:00 AM</span>
          <span>UK, 11:00 AM</span>
        </span>
      </button>

      {/* Tab bar */}
      <nav className={`sf-tabbar${riseCls}`} style={rise(6)} aria-label="Main">
        <span className="sf-tabbar__pill" style={{ transform: `translateX(${tab * 58}px)` }} />
        {TABS.map((t, i) => (
          <button
            key={t.id}
            type="button"
            className={`sf-tab${tab === i ? ' is-active' : ''}`}
            aria-label={t.label}
            aria-current={tab === i ? 'page' : undefined}
            onClick={() => pickTab(i)}
          >
            <span className="sf-tab__in">
              <t.Icon size={21} strokeWidth={1.7} />
            </span>
          </button>
        ))}
      </nav>
    </div>
  );
};

/* ---------------------------------------------------------------------------
   Popovers
--------------------------------------------------------------------------- */
const DatePopover: React.FC<{ value: Date; onPick: (d: Date) => void }> = ({ value, onPick }) => {
  const [month, setMonth] = useState(() => new Date(value.getFullYear(), value.getMonth(), 1));
  const first = month.getDay();
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const min = new Date(2026, 4, 1);
  const max = new Date(2026, 8, 1);
  const cells: Array<number | null> = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const shift = (n: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));
  const isSel = (d: number) =>
    value.getFullYear() === month.getFullYear() && value.getMonth() === month.getMonth() && value.getDate() === d;

  return (
    <div className="sf-pop sf-pop--date" role="dialog" aria-label="Choose date">
      <div className="sf-cal__head">
        <button type="button" aria-label="Previous month" disabled={month <= min} onClick={() => shift(-1)}>
          <IconChevronLeft size={16} strokeWidth={2} />
        </button>
        <strong key={month.getMonth()}>
          {MONTHS_LONG[month.getMonth()]} {month.getFullYear()}
        </strong>
        <button type="button" aria-label="Next month" disabled={month >= max} onClick={() => shift(1)}>
          <IconChevronRight size={16} strokeWidth={2} />
        </button>
      </div>
      <div className="sf-cal__grid sf-cal__dow" aria-hidden="true">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      <div className="sf-cal__grid" key={month.getMonth()}>
        {cells.map((d, i) =>
          d === null ? (
            <span key={`e${i}`} />
          ) : (
            <button
              key={d}
              type="button"
              className={isSel(d) ? 'is-selected' : ''}
              onClick={() => onPick(new Date(month.getFullYear(), month.getMonth(), d))}
            >
              {d}
            </button>
          ),
        )}
      </div>
    </div>
  );
};

const PaxPopover: React.FC<{
  cfg: CatConfig;
  value: Counts;
  onChange: (v: Counts) => void;
  onDone: () => void;
}> = ({ cfg, value, onChange, onDone }) => {
  const keys: Array<'a' | 'b'> = ['a', 'b'];
  return (
    <div className="sf-pop sf-pop--pax" role="dialog" aria-label={cfg.paxLabel}>
      {cfg.rows.map((row, i) => {
        const k = keys[i];
        const v = value[k];
        return (
          <div className="sf-step" key={row.label}>
            <div>
              <strong>{row.label}</strong>
              <span>{row.hint}</span>
            </div>
            <button
              type="button"
              aria-label={`Fewer ${row.label}`}
              disabled={v <= row.min}
              onClick={() => onChange({ ...value, [k]: v - 1 })}
            >
              <IconMinus size={15} strokeWidth={2.2} />
            </button>
            <b key={v}>{v}</b>
            <button
              type="button"
              aria-label={`More ${row.label}`}
              disabled={v >= row.max}
              onClick={() => onChange({ ...value, [k]: v + 1 })}
            >
              <IconPlus size={15} strokeWidth={2.2} />
            </button>
          </div>
        );
      })}
      <div className="sf-seg" role="radiogroup" style={{ '--n': cfg.segs.length, '--i': value.seg } as React.CSSProperties}>
        <span className="sf-seg__pill" />
        {cfg.segs.map((s, i) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={value.seg === i}
            className={value.seg === i ? 'is-active' : ''}
            onClick={() => onChange({ ...value, seg: i })}
          >
            {s}
          </button>
        ))}
      </div>
      <button type="button" className="sf-pop__done" onClick={onDone}>
        Done
      </button>
    </div>
  );
};
