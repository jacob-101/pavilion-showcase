(() => {
  'use strict';

  /* =========================================================================
     TELEMETRY DATASETS (EXACT NUMBERS FROM CACHE FLOW SPEC)
     ========================================================================= */
  const DATASETS = {
    '24h': {
      label: 'last 24 hours',
      heroPct: 60.7,
      deltaPts: '1.1 pts',
      totalReq: 391,
      toModel: 154,
      errorRate: 0.40,
      sources: {
        intercom: { name: 'Intercom', total: 188, hit: 138, miss: 50, fast: 38, large: 12, errRate: 0.27 },
        slack: { name: 'Slack', total: 52, hit: 31, miss: 21, fast: 15, large: 6, errRate: 0.41 },
        api: { name: 'API', total: 151, hit: 68, miss: 83, fast: 60, large: 23, errRate: 0.56 },
      },
    },
    '7d': {
      label: 'last 7 days',
      heroPct: 61.9,
      deltaPts: '1.3 pts',
      totalReq: 437,
      toModel: 167,
      errorRate: 0.39,
      sources: {
        intercom: { name: 'Intercom', total: 210, hit: 156, miss: 54, fast: 41, large: 13, errRate: 0.26 },
        slack: { name: 'Slack', total: 58, hit: 35, miss: 23, fast: 16, large: 7, errRate: 0.40 },
        api: { name: 'API', total: 169, hit: 79, miss: 90, fast: 65, large: 25, errRate: 0.54 },
      },
    },
    '30d': {
      label: 'last 30 days',
      heroPct: 58.2,
      deltaPts: '1.1 pts',
      totalReq: 397,
      toModel: 166,
      errorRate: 0.43,
      sources: {
        intercom: { name: 'Intercom', total: 186, hit: 134, miss: 52, fast: 39, large: 13, errRate: 0.29 },
        slack: { name: 'Slack', total: 54, hit: 31, miss: 23, fast: 16, large: 7, errRate: 0.44 },
        api: { name: 'API', total: 157, hit: 66, miss: 91, fast: 64, large: 27, errRate: 0.59 },
      },
    },
  };

  const SOURCE_ORDER = ['intercom', 'slack', 'api'];

  /* =========================================================================
     VERTICAL ROLLING DIGIT-DRUM ODOMETER
     ========================================================================= */
  class Odometer {
    constructor(el, initialValue) {
      this.el = el;
      this.current = '';
      this.set(initialValue, true);
    }

    set(strVal, immediate = false) {
      const text = String(strVal);
      if (text === this.current && !immediate) return;

      // Rebuild slots if character layout (length or decimal positions) changed
      const prevMask = this.current.replace(/\d/g, '#');
      const nextMask = text.replace(/\d/g, '#');

      if (immediate || prevMask !== nextMask) {
        this.el.innerHTML = '';
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          if (/\d/.test(ch)) {
            const slot = document.createElement('span');
            slot.className = 'odo-slot';
            const reel = document.createElement('span');
            reel.className = 'odo-reel';
            for (let d = 0; d <= 9; d++) {
              const dig = document.createElement('span');
              dig.className = 'odo-digit';
              dig.textContent = String(d);
              reel.appendChild(dig);
            }
            slot.appendChild(reel);
            this.el.appendChild(slot);

            const targetDigit = Number(ch);
            if (immediate) {
              reel.style.transition = 'none';
              reel.style.transform = `translateY(-${targetDigit * 1.15}em)`;
              // Restore transition on next frame
              requestAnimationFrame(() => {
                reel.style.transition = '';
              });
            } else {
              // Start from previous nearby digit or 0 so newly added digits roll smoothly
              const startD = (targetDigit + 7) % 10;
              reel.style.transition = 'none';
              reel.style.transform = `translateY(-${startD * 1.15}em)`;
              reel.offsetHeight; // force reflow
              reel.style.transition = '';
              reel.style.transitionDelay = `${i * 28}ms`;
              reel.style.transform = `translateY(-${targetDigit * 1.15}em)`;
            }
          } else {
            const punct = document.createElement('span');
            punct.className = 'odo-punct';
            punct.textContent = ch;
            this.el.appendChild(punct);
          }
        }
      } else {
        const children = this.el.children;
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          if (/\d/.test(ch) && children[i]) {
            const reel = children[i].querySelector('.odo-reel');
            if (reel) {
              reel.style.transitionDelay = `${i * 28}ms`;
              reel.style.transform = `translateY(-${Number(ch) * 1.15}em)`;
            }
          }
        }
      }

      this.current = text;
    }
  }

  /* =========================================================================
     STATE & DOM REFERENCES
     ========================================================================= */
  const state = {
    theme: 'light', // 'light' | 'dark'
    range: '7d', // '24h' | '7d' | '30d'
    activeFilter: null, // null | 'intercom' | 'slack' | 'api'
    hoveredLaneId: null,
    hoveredSource: null,
    pointer: { active: false, x: 0, y: 0 },
  };

  const btnLight = document.getElementById('btnLight');
  const btnDark = document.getElementById('btnDark');
  const rangeBtns = Array.from(document.querySelectorAll('.range-btn'));
  const filterBtns = Array.from(document.querySelectorAll('.filter-pill'));
  const sourceNodeBtns = Array.from(document.querySelectorAll('.source-node'));

  const heroDeltaText = document.getElementById('heroDeltaText');
  const heroCaption = document.getElementById('heroCaption');

  const heroPctDrum = new Odometer(document.getElementById('heroPctDrum'), '61.9');
  const kpiReqDrum = new Odometer(document.getElementById('kpiReqDrum'), '437');
  const kpiModelDrum = new Odometer(document.getElementById('kpiModelDrum'), '167');
  const kpiErrDrum = new Odometer(document.getElementById('kpiErrDrum'), '0.39');

  const flowStage = document.getElementById('flowStage');
  const canvas = document.getElementById('flowCanvas');
  const ctx = canvas.getContext('2d');
  const tooltip = document.getElementById('flowTooltip');
  const ttTitle = document.getElementById('ttTitle');
  const ttMetric = document.getElementById('ttMetric');
  const ttSub = document.getElementById('ttSub');

  const nodeEls = {
    intercom: document.getElementById('nodeIntercom'),
    slack: document.getElementById('nodeSlack'),
    api: document.getElementById('nodeApi'),
    cacheHit: document.getElementById('nodeCacheHit'),
    miss: document.getElementById('nodeMiss'),
    fast: document.getElementById('nodeFast'),
    large: document.getElementById('nodeLarge'),
    answered: document.getElementById('nodeAnswered'),
    errors: document.getElementById('nodeErrors'),
  };

  /* =========================================================================
     PIXEL-MATRIX SANKEY LAYOUT & GEOMETRY
     ========================================================================= */
  const W = 904;
  const H = 306;
  const COL_X = [138, 344, 550, 756];
  const BAR_W = 3.5;

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Smoothly evaluate horizontal S-curve cubic Bezier Y at horizontal fraction u in [0, 1]
  function sCurveY(y0, y1, u) {
    const t = clamp(u, 0, 1);
    const e = t * t * (3 - 2 * t);
    return y0 + (y1 - y0) * e;
  }

  // Build exact node bars and connected lanes for a given timeframe dataset
  function computeLayout(rangeKey) {
    const ds = DATASETS[rangeKey];
    const srcs = ds.sources;
    const total = ds.totalReq;
    const scaleY = 148 / total; // px per req/s so total vertical volume stays harmoniously balanced

    // Column 0: Sources stacked with clean gaps
    const srcGap = 17;
    const hIntercom = Math.max(16, srcs.intercom.total * scaleY);
    const hSlack = Math.max(15, srcs.slack.total * scaleY);
    const hApi = Math.max(16, srcs.api.total * scaleY);
    const srcStackH = hIntercom + hSlack + hApi + srcGap * 2;
    const srcStartY = 66 + (176 - srcStackH) * 0.5;

    const bars = {};
    bars.intercom = { x: COL_X[0], y0: srcStartY, y1: srcStartY + hIntercom };
    bars.slack = { x: COL_X[0], y0: bars.intercom.y1 + srcGap, y1: bars.intercom.y1 + srcGap + hSlack };
    bars.api = { x: COL_X[0], y0: bars.slack.y1 + srcGap, y1: bars.slack.y1 + srcGap + hApi };

    // Column 1: Cache hit (upper) & Miss (lower)
    const hitTotal = srcs.intercom.hit + srcs.slack.hit + srcs.api.hit;
    const missTotal = srcs.intercom.miss + srcs.slack.miss + srcs.api.miss;
    const hHit = hitTotal * scaleY;
    const hMiss = missTotal * scaleY;

    bars.cacheHit = { x: COL_X[1], y0: 44, y1: 44 + hHit };
    bars.miss = { x: COL_X[1], y0: 204, y1: 204 + hMiss };

    // Column 2: Fast model & Large model
    const fastTotal = srcs.intercom.fast + srcs.slack.fast + srcs.api.fast;
    const largeTotal = srcs.intercom.large + srcs.slack.large + srcs.api.large;
    const hFast = Math.max(14, fastTotal * scaleY);
    const hLarge = Math.max(12, largeTotal * scaleY);

    bars.fast = { x: COL_X[2], y0: 196, y1: 196 + hFast };
    bars.large = { x: COL_X[2], y0: 282, y1: 282 + hLarge };

    // Column 3: Answered (upper-to-mid tall bar) & Errors (small dot below)
    const hAns = hHit + hFast + hLarge;
    bars.answered = { x: COL_X[3], y0: 44, y1: 44 + hAns };
    bars.errors = { x: COL_X[3], y0: 274, y1: 274 };

    // Allocate exact sub-slices on each bar so incoming/outgoing ribbons connect seamlessly
    const lanes = [];
    let hitCursor = bars.cacheHit.y0;
    let missCursor = bars.miss.y0;
    let fastCursor = bars.fast.y0;
    let largeCursor = bars.large.y0;
    let ansCursor = bars.answered.y0;

    // 1. Source -> Cache hit -> Answered (direct bypass across top!)
    for (const sk of SOURCE_ORDER) {
      const s = srcs[sk];
      const bar = bars[sk];
      const srcHitH = (s.hit / s.total) * (bar.y1 - bar.y0);
      const hitSliceH = (s.hit / hitTotal) * hHit;
      const pctOfSrc = ((s.hit / s.total) * 100).toFixed(1);

      // Stage 1: Source -> Cache hit
      lanes.push({
        id: `${sk}-to-hit`,
        source: sk,
        stage: 'src-hit',
        x0: COL_X[0],
        y0a: bar.y0,
        y0b: bar.y0 + srcHitH,
        x1: COL_X[1],
        y1a: hitCursor,
        y1b: hitCursor + hitSliceH,
        rps: s.hit,
        ttTitle: `${s.name}, found in the cache`,
        ttMetric: `${s.hit} requests a second`,
        ttSub: `${pctOfSrc}% of its requests`,
      });

      // Stage 2: Cache hit -> Answered (per-source horizontal lane!)
      lanes.push({
        id: `${sk}-hit-to-ans`,
        source: sk,
        stage: 'hit-ans',
        x0: COL_X[1],
        y0a: hitCursor,
        y0b: hitCursor + hitSliceH,
        x1: COL_X[3],
        y1a: ansCursor,
        y1b: ansCursor + hitSliceH,
        rps: s.hit,
        ttTitle: `${s.name}, answered from cache`,
        ttMetric: `${s.hit} requests a second`,
        ttSub: 'No model call',
      });

      hitCursor += hitSliceH;
      ansCursor += hitSliceH;

      // Stage 1b: Source -> Miss
      const missSliceH = (s.miss / missTotal) * hMiss;
      const missPctOfSrc = ((s.miss / s.total) * 100).toFixed(1);
      lanes.push({
        id: `${sk}-to-miss`,
        source: sk,
        stage: 'src-miss',
        x0: COL_X[0],
        y0a: bar.y0 + srcHitH,
        y0b: bar.y1,
        x1: COL_X[1],
        y1a: missCursor,
        y1b: missCursor + missSliceH,
        rps: s.miss,
        ttTitle: `${s.name}, not in the cache`,
        ttMetric: `${s.miss} requests a second`,
        ttSub: `${missPctOfSrc}% of its requests`,
      });

      // Stage 2b: Miss -> Fast model & Miss -> Large model (per-source slices so hovering shows "API, sent to Fast model / 65 requests a second / 72.0% of the misses"!)
      const fastSliceFromMiss = (s.fast / s.miss) * missSliceH;
      const fastTargetH = (s.fast / fastTotal) * hFast;
      const largeTargetH = (s.large / largeTotal) * hLarge;
      const fastPctOfMiss = ((s.fast / s.miss) * 100).toFixed(1);
      const largePctOfMiss = ((s.large / s.miss) * 100).toFixed(1);

      lanes.push({
        id: `${sk}-miss-to-fast`,
        source: sk,
        stage: 'miss-fast',
        x0: COL_X[1],
        y0a: missCursor,
        y0b: missCursor + fastSliceFromMiss,
        x1: COL_X[2],
        y1a: fastCursor,
        y1b: fastCursor + fastTargetH,
        rps: s.fast,
        ttTitle: `${s.name}, sent to Fast model`,
        ttMetric: `${s.fast} requests a second`,
        ttSub: `${fastPctOfMiss}% of the misses`,
      });

      lanes.push({
        id: `${sk}-miss-to-large`,
        source: sk,
        stage: 'miss-large',
        x0: COL_X[1],
        y0a: missCursor + fastSliceFromMiss,
        y0b: missCursor + missSliceH,
        x1: COL_X[2],
        y1a: largeCursor,
        y1b: largeCursor + largeTargetH,
        rps: s.large,
        ttTitle: `${s.name}, sent to Large model`,
        ttMetric: `${s.large} requests a second`,
        ttSub: `${largePctOfMiss}% of the misses`,
      });

      // Stage 3: Fast model -> Answered (per-source slice so filtering isolates cleanly!)
      const ansFastStart = ansCursor;
      lanes.push({
        id: `${sk}-fast-to-ans`,
        source: sk,
        stage: 'fast-ans',
        x0: COL_X[2],
        y0a: fastCursor,
        y0b: fastCursor + fastTargetH,
        x1: COL_X[3],
        y1a: bars.answered.y0 + hHit + (fastCursor - bars.fast.y0),
        y1b: bars.answered.y0 + hHit + (fastCursor - bars.fast.y0) + fastTargetH,
        rps: s.fast,
        ttTitle: `${s.name}, answered by Fast model`,
        ttMetric: `${s.fast} requests a second`,
        ttSub: `${(100 - s.errRate * 0.7).toFixed(2)}% success rate`,
      });

      // Stage 3b: Large model -> Answered
      lanes.push({
        id: `${sk}-large-to-ans`,
        source: sk,
        stage: 'large-ans',
        x0: COL_X[2],
        y0a: largeCursor,
        y0b: largeCursor + largeTargetH,
        x1: COL_X[3],
        y1a: bars.answered.y0 + hHit + hFast + (largeCursor - bars.large.y0),
        y1b: bars.answered.y0 + hHit + hFast + (largeCursor - bars.large.y0) + largeTargetH,
        rps: s.large,
        ttTitle: `${s.name}, answered by Large model`,
        ttMetric: `${s.large} requests a second`,
        ttSub: `${(100 - s.errRate * 1.4).toFixed(2)}% success rate`,
      });

      missCursor += missSliceH;
      fastCursor += fastTargetH;
      largeCursor += largeTargetH;
    }

    // Two delicate coral-red error curves from bottom of Fast model & Large model -> Errors dot
    const errCurves = [
      {
        id: 'err-fast',
        source: null,
        stage: 'err',
        x0: COL_X[2],
        y0: bars.fast.y1 - 2,
        x1: COL_X[3] - 4,
        y1: bars.errors.y0,
        ttTitle: 'Fast model, request errors',
        ttMetric: `${(ds.totalReq * (ds.errorRate / 100) * 0.56).toFixed(2)} requests a second`,
        ttSub: `${(ds.errorRate * 0.56).toFixed(2)}% of total traffic`,
      },
      {
        id: 'err-large',
        source: null,
        stage: 'err',
        x0: COL_X[2],
        y0: bars.large.y1 - 1,
        x1: COL_X[3] - 4,
        y1: bars.errors.y0,
        ttTitle: 'Large model, request errors',
        ttMetric: `${(ds.totalReq * (ds.errorRate / 100) * 0.44).toFixed(2)} requests a second`,
        ttSub: `${(ds.errorRate * 0.44).toFixed(2)}% of total traffic`,
      },
    ];

    return { bars, lanes, errCurves, ds };
  }

  // Smoothly interpolated live layout so timeframe changes animate bar heights fluidly!
  let targetLayout = computeLayout(state.range);
  let liveLayout = computeLayout(state.range);

  // Build deterministic travelling pulse trains per lane + row
  const pulseBank = new Map();
  function getLanePulses(laneId, rowCount) {
    const key = `${laneId}:${rowCount}`;
    if (pulseBank.has(key)) return pulseBank.get(key);
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) {
      h ^= key.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const rand = mulberry32(h);
    const rows = [];
    for (let r = 0; r < rowCount; r++) {
      const trains = [];
      const trainCount = 2 + Math.floor(rand() * 2);
      for (let t = 0; t < trainCount; t++) {
        trains.push({
          phase: rand(),
          speed: 0.14 + rand() * 0.15, // fraction of lane per second
          tailLen: 2 + Math.floor(rand() * 3), // 2..4 lit cells
          intensity: 0.72 + rand() * 0.28,
        });
      }
      rows.push(trains);
    }
    pulseBank.set(key, rows);
    return rows;
  }

  /* =========================================================================
     SYNC OVERLAY NODE POSITIONS TO BARS
     ========================================================================= */
  function positionNodeOverlays(bars) {
    const setPos = (el, x, y) => {
      el.style.left = `${(x / W) * 100}%`;
      el.style.top = `${(y / H) * 100}%`;
    };

    setPos(nodeEls.intercom, bars.intercom.x - 14, (bars.intercom.y0 + bars.intercom.y1) * 0.5);
    setPos(nodeEls.slack, bars.slack.x - 14, (bars.slack.y0 + bars.slack.y1) * 0.5);
    setPos(nodeEls.api, bars.api.x - 14, (bars.api.y0 + bars.api.y1) * 0.5);

    setPos(nodeEls.cacheHit, bars.cacheHit.x, bars.cacheHit.y0 - 11);
    setPos(nodeEls.miss, bars.miss.x, bars.miss.y0 - 11);
    setPos(nodeEls.fast, bars.fast.x, bars.fast.y0 - 11);
    setPos(nodeEls.large, bars.large.x, bars.large.y0 - 11);

    setPos(nodeEls.answered, bars.answered.x + 14, (bars.answered.y0 + bars.answered.y1) * 0.5);
    setPos(nodeEls.errors, bars.errors.x + 14, bars.errors.y0);
  }

  function syncSourceNodeStyles() {
    const focusSrc = state.hoveredSource || state.activeFilter;
    for (const sk of SOURCE_ORDER) {
      const el = nodeEls[sk];
      const isDim = focusSrc !== null && focusSrc !== sk;
      const isAct = state.activeFilter === sk;
      el.classList.toggle('is-dimmed', isDim);
      el.classList.toggle('is-active', isAct);
    }
  }

  /* =========================================================================
     KPI & FILTER UPDATE LOGIC
     ========================================================================= */
  function updateMetrics(immediate = false) {
    const ds = DATASETS[state.range];
    heroPctDrum.set(ds.heroPct.toFixed(1), immediate);
    heroDeltaText.textContent = ds.deltaPts;
    heroCaption.textContent = `Answered from cache, ${ds.label}`;

    if (state.activeFilter) {
      const s = ds.sources[state.activeFilter];
      kpiReqDrum.set(String(s.total), immediate);
      kpiModelDrum.set(String(s.miss), immediate);
      kpiErrDrum.set(s.errRate.toFixed(2), immediate);
    } else {
      kpiReqDrum.set(String(ds.totalReq), immediate);
      kpiModelDrum.set(String(ds.toModel), immediate);
      kpiErrDrum.set(ds.errorRate.toFixed(2), immediate);
    }

    filterBtns.forEach((btn) => {
      const active = btn.dataset.filter === state.activeFilter;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    syncSourceNodeStyles();
  }

  function toggleFilter(sourceKey) {
    state.activeFilter = state.activeFilter === sourceKey ? null : sourceKey;
    updateMetrics(false);
  }

  function setRange(rangeKey) {
    if (state.range === rangeKey) return;
    state.range = rangeKey;
    rangeBtns.forEach((btn) => {
      const active = btn.dataset.range === rangeKey;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', String(active));
    });
    targetLayout = computeLayout(rangeKey);
    updateMetrics(false);
  }

  function setTheme(theme) {
    state.theme = theme;
    document.body.dataset.theme = theme;
    const isDark = theme === 'dark';
    btnLight.classList.toggle('is-active', !isDark);
    btnLight.setAttribute('aria-checked', String(!isDark));
    btnDark.classList.toggle('is-active', isDark);
    btnDark.setAttribute('aria-checked', String(isDark));
  }

  btnLight.addEventListener('click', () => setTheme('light'));
  btnDark.addEventListener('click', () => setTheme('dark'));
  rangeBtns.forEach((btn) => btn.addEventListener('click', () => setRange(btn.dataset.range)));
  filterBtns.forEach((btn) => btn.addEventListener('click', () => toggleFilter(btn.dataset.filter)));
  sourceNodeBtns.forEach((btn) => btn.addEventListener('click', () => toggleFilter(btn.dataset.source)));

  /* =========================================================================
     INTERACTIVE PATH HIT-TESTING & TOOLTIP POSITIONING
     ========================================================================= */
  function hitTestFlow(mx, my) {
    // Check blue pixel-matrix lanes first
    let best = null;
    let bestDist = Infinity;

    for (const lane of liveLayout.lanes) {
      if (mx < lane.x0 + 4 || mx > lane.x1 - 4) continue;
      // If a source filter is active, prioritize its lanes cleanly
      if (state.activeFilter && lane.source !== state.activeFilter) continue;

      const u = (mx - lane.x0) / (lane.x1 - lane.x0);
      const yTop = sCurveY(lane.y0a, lane.y1a, u);
      const yBot = sCurveY(lane.y0b, lane.y1b, u);
      const pad = 4.5;
      if (my >= yTop - pad && my <= yBot + pad) {
        const mid = (yTop + yBot) * 0.5;
        const d = Math.abs(my - mid);
        if (d < bestDist) {
          bestDist = d;
          best = lane;
        }
      }
    }

    if (best) return best;

    // Check delicate red error curves
    for (const ec of liveLayout.errCurves) {
      if (mx < ec.x0 + 4 || mx > ec.x1 - 2) continue;
      const u = (mx - ec.x0) / (ec.x1 - ec.x0);
      const cy = sCurveY(ec.y0, ec.y1, u);
      const d = Math.abs(my - cy);
      if (d < 10 && d < bestDist) {
        bestDist = d;
        best = ec;
      }
    }

    return best;
  }

  function updateTooltip(hit, clientX, clientY) {
    if (!hit) {
      tooltip.classList.remove('is-visible');
      tooltip.setAttribute('aria-hidden', 'true');
      canvas.style.cursor = 'default';
      return;
    }

    canvas.style.cursor = 'pointer';
    ttTitle.textContent = hit.ttTitle;
    ttMetric.textContent = hit.ttMetric;
    ttSub.textContent = hit.ttSub;
    tooltip.classList.add('is-visible');
    tooltip.setAttribute('aria-hidden', 'false');

    const stageRect = flowStage.getBoundingClientRect();
    const relX = clientX - stageRect.left;
    const relY = clientY - stageRect.top;
    const ttW = tooltip.offsetWidth || 210;
    const ttH = tooltip.offsetHeight || 82;

    let left = relX + 16;
    let top = relY + 14;
    if (left + ttW > stageRect.width - 10) left = relX - ttW - 14;
    if (top + ttH > stageRect.height - 6) top = relY - ttH - 12;
    left = clamp(left, 8, Math.max(8, stageRect.width - ttW - 8));
    top = clamp(top, 6, Math.max(6, stageRect.height - ttH - 6));

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  }

  canvas.addEventListener('pointermove', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const mx = ((ev.clientX - rect.left) / rect.width) * W;
    const my = ((ev.clientY - rect.top) / rect.height) * H;
    state.pointer.active = true;
    state.pointer.x = mx;
    state.pointer.y = my;

    const hit = hitTestFlow(mx, my);
    state.hoveredLaneId = hit ? hit.id : null;
    state.hoveredSource = hit ? hit.source : null;
    syncSourceNodeStyles();
    updateTooltip(hit, ev.clientX, ev.clientY);
  });

  canvas.addEventListener('pointerleave', () => {
    state.pointer.active = false;
    state.hoveredLaneId = null;
    state.hoveredSource = null;
    syncSourceNodeStyles();
    updateTooltip(null, 0, 0);
  });

  // Clicking a flow lane toggles that source filter directly!
  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const mx = ((ev.clientX - rect.left) / rect.width) * W;
    const my = ((ev.clientY - rect.top) / rect.height) * H;
    const hit = hitTestFlow(mx, my);
    if (hit && hit.source) {
      toggleFilter(hit.source);
    }
  });

  /* =========================================================================
     RETINA CANVAS RENDER LOOP
     ========================================================================= */
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const tw = Math.round(W * dpr);
    const th = Math.round(H * dpr);
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function blendLayout(dt) {
    const k = Math.min(1, dt * 8.5);
    for (const bk of Object.keys(targetLayout.bars)) {
      const tb = targetLayout.bars[bk];
      const lb = liveLayout.bars[bk];
      lb.y0 = lerp(lb.y0, tb.y0, k);
      lb.y1 = lerp(lb.y1, tb.y1, k);
    }
    for (let i = 0; i < targetLayout.lanes.length; i++) {
      const tl = targetLayout.lanes[i];
      const ll = liveLayout.lanes[i];
      ll.y0a = lerp(ll.y0a, tl.y0a, k);
      ll.y0b = lerp(ll.y0b, tl.y0b, k);
      ll.y1a = lerp(ll.y1a, tl.y1a, k);
      ll.y1b = lerp(ll.y1b, tl.y1b, k);
      ll.rps = tl.rps;
      ll.ttTitle = tl.ttTitle;
      ll.ttMetric = tl.ttMetric;
      ll.ttSub = tl.ttSub;
    }
    for (let i = 0; i < targetLayout.errCurves.length; i++) {
      const te = targetLayout.errCurves[i];
      const le = liveLayout.errCurves[i];
      le.y0 = lerp(le.y0, te.y0, k);
      le.y1 = lerp(le.y1, te.y1, k);
      le.ttTitle = te.ttTitle;
      le.ttMetric = te.ttMetric;
      le.ttSub = te.ttSub;
    }
  }

  function drawRoundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }

  let lastTs = performance.now();

  function render(now) {
    const dt = Math.min((now - lastTs) / 1000, 0.05);
    lastTs = now;
    const t = now / 1000;

    blendLayout(dt);
    positionNodeOverlays(liveLayout.bars);

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const isDark = state.theme === 'dark';

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const focusSource = state.hoveredSource || state.activeFilter;
    const hoveredLaneId = state.hoveredLaneId;

    // 1. Draw subtle dotted coral-red error paths first (behind node bars)
    for (let idx = 0; idx < liveLayout.errCurves.length; idx++) {
      const ec = liveLayout.errCurves[idx];
      const isErrHovered = hoveredLaneId === ec.id;
      const errDimmed = focusSource !== null && !isErrHovered && state.hoveredSource !== null;
      const alpha = isErrHovered ? 1 : errDimmed ? 0.25 : 0.78;

      ctx.save();
      ctx.globalAlpha = alpha;
      const dx = ec.x1 - ec.x0;
      const steps = 30;
      const pulsePhase = (t * (0.28 + idx * 0.07) + idx * 0.45) % 1;

      for (let s = 1; s < steps; s++) {
        const u = s / steps;
        const px = ec.x0 + dx * u;
        const py = sCurveY(ec.y0, ec.y1, u);
        const dist = Math.abs(u - pulsePhase);
        const isPulse = dist < 0.045;
        ctx.fillStyle = isPulse
          ? (isDark ? '#FF6B7F' : '#DC263F')
          : (isDark ? 'rgba(229, 86, 106, 0.55)' : 'rgba(218, 92, 110, 0.52)');
        const sz = isPulse ? 2.5 : 1.9;
        ctx.fillRect(px - sz * 0.5, py - sz * 0.5, sz, sz);
      }
      ctx.restore();
    }

    // 2. Draw all Pixel-Matrix Sankey Flow Lanes!
    const colStep = 6.8;
    const rowStep = 6.6;
    const cellSize = 3.2;

    // Palette definitions matching exact Light & Dark modes of c_01 / c_14 / c_15
    const dormantBase = isDark ? '#262A34' : '#E5E8EF';
    const dormantDim = isDark ? '#1E2027' : '#F2F4F7';
    const dormantFocus = isDark ? '#2B3548' : '#DAE5F7';

    // Pulse tail shades [head -> tail]
    const pulseLight = ['#1968EF', '#4A8FF5', '#8AB7FA', '#C7DEFD'];
    const pulseDark = ['#EAF4FF', '#7FC0FF', '#2E80F5', '#1B4A91'];
    const pulsePal = isDark ? pulseDark : pulseLight;

    for (const lane of liveLayout.lanes) {
      const spanX = lane.x1 - lane.x0;
      const avgH = ((lane.y0b - lane.y0a) + (lane.y1b - lane.y1a)) * 0.5;
      const rowCount = Math.max(1, Math.round(avgH / rowStep));
      const colCount = Math.max(6, Math.floor((spanX - 14) / colStep));

      const isSourceMatch = focusSource === null || lane.source === focusSource;
      const isDirectHover = hoveredLaneId === lane.id;
      const lanePulses = getLanePulses(lane.id, rowCount);

      // Compute exact vertical lane alpha
      const gridColor = isDirectHover
        ? dormantFocus
        : isSourceMatch
          ? dormantBase
          : dormantDim;

      const pulseAlpha = isSourceMatch ? 1.0 : 0.14;

      for (let r = 0; r < rowCount; r++) {
        const frac = (r + 0.5) / rowCount;
        const rowY0 = lerp(lane.y0a + 2, lane.y0b - 2, frac);
        const rowY1 = lerp(lane.y1a + 2, lane.y1b - 2, frac);
        const trains = lanePulses[r];

        for (let c = 0; c < colCount; c++) {
          const u = (c + 0.5) / colCount;
          const px = lane.x0 + 7 + u * (spanX - 14);
          const py = sCurveY(rowY0, rowY1, u);

          // Check if any travelling pulse train lights up this exact pixel cell!
          let bestTailIdx = -1;
          for (let ti = 0; ti < trains.length; ti++) {
            const tr = trains[ti];
            const headPos = ((tr.phase + t * tr.speed) % 1.18) * colCount;
            const behind = headPos - c;
            if (behind >= 0 && behind < tr.tailLen) {
              const tailIdx = Math.min(pulsePal.length - 1, Math.floor(behind));
              if (bestTailIdx === -1 || tailIdx < bestTailIdx) {
                bestTailIdx = tailIdx;
              }
            }
          }

          if (bestTailIdx !== -1 && (isSourceMatch || pulseAlpha > 0.05)) {
            ctx.globalAlpha = pulseAlpha;
            ctx.fillStyle = pulsePal[bestTailIdx];
            ctx.fillRect(px - cellSize * 0.5, py - cellSize * 0.5, cellSize, cellSize);
          } else {
            ctx.globalAlpha = isSourceMatch ? 0.95 : 0.45;
            ctx.fillStyle = gridColor;
            ctx.fillRect(px - cellSize * 0.5, py - cellSize * 0.5, cellSize, cellSize);
          }
        }
      }
    }

    ctx.globalAlpha = 1;

    // 3. Draw crisp vertical blue node bars & coral-red Errors endpoint dot!
    const barBlue = isDark ? '#328EFD' : '#1E82F7';
    const barDim = isDark ? '#2B3C59' : '#B7D5FB';

    const drawBar = (bar, dimmed = false) => {
      ctx.fillStyle = dimmed ? barDim : barBlue;
      const bh = Math.max(8, bar.y1 - bar.y0);
      drawRoundedRect(bar.x - BAR_W * 0.5, bar.y0, BAR_W, bh, BAR_W * 0.5);
    };

    // Left source bars dim gracefully when another source is hovered/filtered!
    for (const sk of SOURCE_ORDER) {
      const dim = focusSource !== null && focusSource !== sk;
      drawBar(liveLayout.bars[sk], dim);
    }

    // Middle & right anchor bars stay crisp blue
    drawBar(liveLayout.bars.cacheHit, false);
    drawBar(liveLayout.bars.miss, false);
    drawBar(liveLayout.bars.fast, false);
    drawBar(liveLayout.bars.large, false);
    drawBar(liveLayout.bars.answered, false);

    // Coral-red Errors endpoint dot
    ctx.fillStyle = isDark ? '#F06275' : '#DC384E';
    ctx.beginPath();
    ctx.arc(liveLayout.bars.errors.x, liveLayout.bars.errors.y0, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    requestAnimationFrame(render);
  }

  // Initial sync & kick off 60fps loop
  positionNodeOverlays(liveLayout.bars);
  updateMetrics(true);
  requestAnimationFrame(render);
})();
