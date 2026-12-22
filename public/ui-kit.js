/* ==========================================================================
   14 Interactive Mobile UI Components
   - Full genuine interactivity on every card (click, drag, type, scrub)
   - Synchronized 12s ambient showcase choreography matching the reference loop
   - Interacting with any card hands manual control of that card to the user
   ========================================================================== */

(() => {
  const manual = new Set();
  let demoEnabled = true;
  let demoElapsed = 0; // 0..12s
  const DEMO_PERIOD = 12.0;

  // Subtle toast notification for courier actions etc.
  const toastEl = document.getElementById('microToast');
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-open');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-open'), 2200);
  }

  // --------------------------------------------------------------------------
  // 1. SMART THERMOSTAT
  // --------------------------------------------------------------------------
  const thermoTicksG = document.getElementById('thermoTicks');
  const thermoTens = document.getElementById('thermoDigitTens');
  const thermoOnes = document.getElementById('thermoDigitOnes');
  const thermoMode = document.getElementById('thermoMode');
  const thermoMinus = document.getElementById('thermoMinus');
  const thermoPlus = document.getElementById('thermoPlus');
  const thermoDialWrap = document.getElementById('thermoDialWrap');

  const TICK_COUNT = 46;
  const MIN_TEMP = 15;
  const MAX_TEMP = 30;
  let currentTemp = 22;

  const tickEls = [];
  for (let i = 0; i < TICK_COUNT; i++) {
    const t = i / (TICK_COUNT - 1);
    const angleDeg = -135 + t * 270;
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    const rOuter = 86;
    const rInner = 73;
    const x1 = 100 + rInner * Math.cos(rad);
    const y1 = 100 + rInner * Math.sin(rad);
    const x2 = 100 + rOuter * Math.cos(rad);
    const y2 = 100 + rOuter * Math.sin(rad);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', x1.toFixed(2));
    line.setAttribute('y1', y1.toFixed(2));
    line.setAttribute('x2', x2.toFixed(2));
    line.setAttribute('y2', y2.toFixed(2));
    line.setAttribute('class', 'thermo-tick');
    thermoTicksG.appendChild(line);
    tickEls.push(line);
  }

  function rollDigit(slot, nextChar, dir) {
    const prevSpan = slot.querySelector('span:last-child');
    if (prevSpan && prevSpan.textContent === nextChar) return;

    const enterCls = dir >= 0 ? 'enter-up' : 'enter-down';
    const leaveCls = dir >= 0 ? 'leave-up' : 'leave-down';

    if (prevSpan) {
      prevSpan.className = leaveCls;
      setTimeout(() => prevSpan.remove(), 350);
    }
    const nextSpan = document.createElement('span');
    nextSpan.textContent = nextChar;
    nextSpan.className = enterCls;
    slot.appendChild(nextSpan);
  }

  function renderThermostat(nextTemp, animate = true) {
    const clamped = Math.max(MIN_TEMP, Math.min(MAX_TEMP, Math.round(nextTemp)));
    const dir = clamped >= currentTemp ? 1 : -1;
    const prevStr = String(currentTemp);
    const nextStr = String(clamped);
    currentTemp = clamped;

    if (animate) {
      if (prevStr[0] !== nextStr[0]) rollDigit(thermoTens, nextStr[0], dir);
      if (prevStr[1] !== nextStr[1]) rollDigit(thermoOnes, nextStr[1], dir);
    } else {
      thermoTens.innerHTML = `<span>${nextStr[0]}</span>`;
      thermoOnes.innerHTML = `<span>${nextStr[1]}</span>`;
    }

    // Active tick fraction: 22° fills ~60%, 23° fills ~66%, 21° fills ~54%
    const frac = (clamped - 13) / (MAX_TEMP - 13);
    const activeCount = Math.round(frac * TICK_COUNT);
    tickEls.forEach((el, idx) => {
      el.classList.toggle('is-active', idx < activeCount);
    });

    if (clamped <= 18) thermoMode.textContent = 'Cooling';
    else if (clamped <= 20) thermoMode.textContent = 'Eco';
    else thermoMode.textContent = 'Heating';
  }

  thermoMinus.addEventListener('click', () => {
    manual.add('thermo');
    renderThermostat(currentTemp - 1, true);
  });

  thermoPlus.addEventListener('click', () => {
    manual.add('thermo');
    renderThermostat(currentTemp + 1, true);
  });

  // Drag directly around dial
  let draggingDial = false;
  function updateTempFromPointer(e) {
    const rect = thermoDialWrap.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let deg = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI + 90;
    if (deg > 180) deg -= 360;
    const clampedDeg = Math.max(-135, Math.min(135, deg));
    const norm = (clampedDeg + 135) / 270;
    const t = Math.round(MIN_TEMP + norm * (MAX_TEMP - MIN_TEMP));
    if (t !== currentTemp) renderThermostat(t, true);
  }

  thermoDialWrap.addEventListener('pointerdown', (e) => {
    manual.add('thermo');
    draggingDial = true;
    thermoDialWrap.setPointerCapture(e.pointerId);
    updateTempFromPointer(e);
  });
  thermoDialWrap.addEventListener('pointermove', (e) => {
    if (draggingDial) updateTempFromPointer(e);
  });
  thermoDialWrap.addEventListener('pointerup', () => {
    draggingDial = false;
  });

  renderThermostat(22, false);

  // --------------------------------------------------------------------------
  // 2. QUIET HOURS TOGGLE
  // --------------------------------------------------------------------------
  const cardQuiet = document.getElementById('cardQuiet');
  const quietToggle = document.getElementById('quietToggle');
  const quietSub = document.getElementById('quietSub');
  const [quietOffEl, quietOnEl] = quietSub.querySelectorAll('.swap-item');
  let quietOn = false;

  function setQuiet(on) {
    if (quietOn === on) return;
    quietOn = on;
    quietToggle.classList.toggle('is-on', on);
    quietToggle.setAttribute('aria-checked', String(on));
    if (on) {
      quietOffEl.className = 'swap-item is-above';
      quietOnEl.className = 'swap-item is-current';
    } else {
      quietOffEl.className = 'swap-item is-current';
      quietOnEl.className = 'swap-item is-below';
    }
  }

  cardQuiet.addEventListener('click', () => {
    manual.add('quiet');
    setQuiet(!quietOn);
  });

  // --------------------------------------------------------------------------
  // 3. MONTHLY SAVINGS BAR CHART
  // --------------------------------------------------------------------------
  const savingsData = [
    { key: 'J', month: 'July',      amount: 1420, pct: 38 },
    { key: 'A', month: 'August',    amount: 1890, pct: 54 },
    { key: 'S', month: 'September', amount: 1640, pct: 46 },
    { key: 'O', month: 'October',   amount: 2480, pct: 66 },
    { key: 'N', month: 'November',  amount: 3120, pct: 92 },
    { key: 'D', month: 'December',  amount: 2760, pct: 78 },
  ];

  const savingsAmountEl = document.getElementById('savingsAmount');
  const savingsSubEl = document.getElementById('savingsSub');
  const savingsBarsEl = document.getElementById('savingsBars');

  let activeMonthIdx = 3; // October
  let displayedSavings = 2480;
  let savingsAnimRaf = null;

  const barButtons = savingsData.map((d, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `bar-col ${i === activeMonthIdx ? 'is-active' : ''}`;
    btn.setAttribute('aria-label', `${d.month}: $${d.amount.toLocaleString()}`);
    btn.innerHTML = `
      <span class="bar-pill" style="height:${d.pct}%"></span>
      <span class="bar-label">${d.key}</span>
    `;
    btn.addEventListener('click', () => {
      manual.add('savings');
      selectSavingsMonth(i);
    });
    savingsBarsEl.appendChild(btn);
    return btn;
  });

  function selectSavingsMonth(idx) {
    if (idx === activeMonthIdx) return;
    activeMonthIdx = idx;
    barButtons.forEach((b, i) => b.classList.toggle('is-active', i === idx));
    const target = savingsData[idx].amount;
    savingsSubEl.textContent = `Saved in ${savingsData[idx].month}`;

    const startVal = displayedSavings;
    const startTs = performance.now();
    const dur = 420;
    cancelAnimationFrame(savingsAnimRaf);
    function tick(now) {
      const p = Math.min(1, (now - startTs) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      displayedSavings = Math.round(startVal + (target - startVal) * eased);
      savingsAmountEl.textContent = `$${displayedSavings.toLocaleString()}`;
      if (p < 1) savingsAnimRaf = requestAnimationFrame(tick);
    }
    savingsAnimRaf = requestAnimationFrame(tick);
  }

  // --------------------------------------------------------------------------
  // 4. LIKE MINI CARD
  // --------------------------------------------------------------------------
  const cardLike = document.getElementById('cardLike');
  const likeCountEl = document.getElementById('likeCount');
  let liked = false;

  function setLiked(val) {
    if (liked === val) return;
    liked = val;
    cardLike.classList.toggle('is-liked', val);
    cardLike.setAttribute('aria-pressed', String(val));
    likeCountEl.textContent = val ? '1,285' : '1,284';
  }

  cardLike.addEventListener('click', () => {
    manual.add('like');
    setLiked(!liked);
  });

  // --------------------------------------------------------------------------
  // 5. CIRCULAR TIMER MINI CARD
  // --------------------------------------------------------------------------
  const cardTimer = document.getElementById('cardTimer');
  const timerRing = document.getElementById('timerRing');
  const timerText = document.getElementById('timerText');
  const RING_CIRC = 2 * Math.PI * 11; // 69.115
  let timerRemaining = 12.0;
  let timerRunning = true;

  function renderTimer(sec) {
    const clamped = Math.max(0, Math.min(12, sec));
    const shown = Math.ceil(clamped - 0.05);
    const s = Math.max(0, shown);
    timerText.textContent = `0:${String(s).padStart(2, '0')}`;
    const frac = clamped / 12;
    timerRing.style.strokeDashoffset = (RING_CIRC * (1 - frac)).toFixed(2);
  }

  cardTimer.addEventListener('click', () => {
    manual.add('timer');
    if (timerRemaining <= 0.1) {
      timerRemaining = 12.0;
      timerRunning = true;
    } else {
      timerRunning = !timerRunning;
    }
    renderTimer(timerRemaining);
  });

  cardTimer.addEventListener('dblclick', () => {
    manual.add('timer');
    timerRemaining = 12.0;
    timerRunning = true;
    renderTimer(timerRemaining);
  });

  // --------------------------------------------------------------------------
  // 6. FOOD DELIVERY LIVE TRACKER
  // --------------------------------------------------------------------------
  const deliveryStages = [
    { status: 'In the kitchen',    eta: '12 min' },
    { status: 'On the way',        eta: '8 min' },
    { status: 'Around the corner', eta: '2 min' },
    { status: 'Delivered',         eta: '19:42' },
  ];
  const deliveryStatusEl = document.getElementById('deliveryStatus');
  const deliveryEtaEl = document.getElementById('deliveryEta');
  const segFills = Array.from(document.querySelectorAll('#deliverySegments .seg-fill'));
  const segBtns = Array.from(document.querySelectorAll('#deliverySegments .seg-track'));
  let lastDeliveryStage = 0;

  function renderDelivery(progress0to4) {
    const p = Math.max(0, Math.min(4, progress0to4));
    const stageIdx = p >= 3.98 ? 3 : Math.min(2, Math.floor(p));
    if (stageIdx !== lastDeliveryStage) {
      lastDeliveryStage = stageIdx;
      deliveryStatusEl.textContent = deliveryStages[stageIdx].status;
      deliveryEtaEl.textContent = deliveryStages[stageIdx].eta;
    }
    segFills.forEach((fill, idx) => {
      const segP = Math.max(0, Math.min(1, p - idx));
      fill.style.width = `${(segP * 100).toFixed(1)}%`;
    });
  }

  segBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      manual.add('delivery');
      const stage = Number(btn.dataset.stage);
      const targetProgress = stage === 3 ? 4 : stage + 0.65;
      lastDeliveryStage = -1;
      renderDelivery(targetProgress);
    });
  });

  document.getElementById('courierChatBtn').addEventListener('click', () => {
    showToast('Message sent to Dario: "Thanks, see you soon!"');
  });
  document.getElementById('courierCallBtn').addEventListener('click', () => {
    showToast('Calling Dario (Your courier)...');
  });

  // --------------------------------------------------------------------------
  // 7. ENAMEL KETTLE PRODUCT CARD
  // --------------------------------------------------------------------------
  const kettleImgs = Array.from(document.querySelectorAll('.kettle-img'));
  const swatches = Array.from(document.querySelectorAll('#kettleSwatches .swatch'));
  const addCartBtn = document.getElementById('addCartBtn');
  let kettleColor = 'blue';
  let inCart = false;

  function setKettleColor(color) {
    if (kettleColor === color) return;
    kettleColor = color;
    kettleImgs.forEach((img) => img.classList.toggle('is-active', img.dataset.color === color));
    swatches.forEach((sw) => {
      const active = sw.dataset.color === color;
      sw.classList.toggle('is-selected', active);
      sw.setAttribute('aria-checked', String(active));
    });
  }

  function setInCart(val) {
    if (inCart === val) return;
    inCart = val;
    addCartBtn.classList.toggle('is-added', val);
  }

  swatches.forEach((sw) => {
    sw.addEventListener('click', () => {
      manual.add('product');
      setKettleColor(sw.dataset.color);
    });
  });

  addCartBtn.addEventListener('click', () => {
    manual.add('product');
    setInCart(!inCart);
    if (inCart) showToast(`Added ${kettleColor} Enamel kettle ($64) to bag`);
  });

  // --------------------------------------------------------------------------
  // 8. OTP VERIFICATION CODE
  // --------------------------------------------------------------------------
  const cardOtp = document.getElementById('cardOtp');
  const otpTitleEl = document.getElementById('otpTitle');
  const otpBoxes = Array.from(document.querySelectorAll('#otpBoxes .otp-box'));
  const otpInput = document.getElementById('otpHiddenInput');
  let otpCode = '';
  let otpVerified = false;

  function renderOtp(code, verified) {
    otpCode = code;
    otpVerified = verified;
    otpTitleEl.textContent = verified ? "You're in" : 'Enter the code';
    otpBoxes.forEach((box, idx) => {
      const ch = code[idx] || '';
      const wasEmpty = box.textContent === '';
      box.textContent = ch;
      box.classList.toggle('is-active', !verified && idx === Math.min(code.length, 3) && ch === '');
      box.classList.toggle('is-verified', verified);
      if (ch && wasEmpty) {
        box.classList.remove('is-filled');
        void box.offsetWidth;
        box.classList.add('is-filled');
      } else if (!ch) {
        box.classList.remove('is-filled');
      }
    });
  }

  cardOtp.addEventListener('click', () => {
    manual.add('otp');
    if (otpVerified) {
      otpInput.value = '';
      renderOtp('', false);
    }
    otpInput.focus();
  });

  otpInput.addEventListener('input', () => {
    manual.add('otp');
    const digits = otpInput.value.replace(/\D/g, '').slice(0, 4);
    otpInput.value = digits;
    if (digits.length === 4) {
      renderOtp(digits, false);
      setTimeout(() => {
        if (otpCode.length === 4) renderOtp(digits, true);
      }, 260);
    } else {
      renderOtp(digits, false);
    }
  });

  // --------------------------------------------------------------------------
  // 9. BILL SPLIT CARD
  // --------------------------------------------------------------------------
  const BILL_TOTAL = 84.6;
  const splitAvatarBtns = Array.from(document.querySelectorAll('#splitAvatars .split-avatar'));
  const splitFourth = document.getElementById('splitFourthAvatar');
  const splitAddBtn = document.getElementById('splitAddBtn');
  const splitCta = document.getElementById('splitCta');
  const splitCtaMain = document.getElementById('splitCtaMain');
  const splitCtaDone = document.getElementById('splitCtaDone');

  let splitMembers = [true, true, true, false];
  let splitRequested = false;

  function renderSplit() {
    const fourthIn = splitMembers[3];
    splitFourth.classList.toggle('is-visible', fourthIn);
    splitAddBtn.classList.toggle('is-hidden', fourthIn);

    splitAvatarBtns.forEach((btn, i) => {
      btn.classList.toggle('is-in', splitMembers[i]);
    });

    const count = Math.max(1, splitMembers.filter(Boolean).length);
    const each = (BILL_TOTAL / count).toFixed(2);
    splitCtaMain.textContent = `Request $${each} each`;
    splitCtaMain.classList.toggle('is-visible', !splitRequested);
    splitCtaDone.classList.toggle('is-visible', splitRequested);
  }

  splitAddBtn.addEventListener('click', () => {
    manual.add('split');
    splitMembers[3] = true;
    splitRequested = false;
    renderSplit();
  });

  splitAvatarBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      manual.add('split');
      const idx = Number(btn.dataset.person);
      const activeCount = splitMembers.filter(Boolean).length;
      if (idx === 3) {
        splitMembers[3] = false;
      } else if (splitMembers[idx] && activeCount > 1) {
        splitMembers[idx] = false;
      } else {
        splitMembers[idx] = true;
      }
      splitRequested = false;
      renderSplit();
    });
  });

  splitCta.addEventListener('click', () => {
    manual.add('split');
    splitRequested = !splitRequested;
    renderSplit();
  });

  renderSplit();

  // --------------------------------------------------------------------------
  // 10. FILE TRANSFER PROGRESS
  // --------------------------------------------------------------------------
  const transferPctEl = document.getElementById('transferPct');
  const transferSizeEl = document.getElementById('transferSize');
  const transferFillEl = document.getElementById('transferFill');
  const transferBtn = document.getElementById('transferBtn');
  const tPause = transferBtn.querySelector('.t-pause');
  const tPlay = transferBtn.querySelector('.t-play');
  const tDone = transferBtn.querySelector('.t-done');

  let transferProg = 0.04;
  let transferPaused = false;

  function renderTransfer(p01) {
    transferProg = Math.max(0, Math.min(1, p01));
    const pct = Math.round(transferProg * 100);
    const mb = Math.round(transferProg * 28);
    transferPctEl.textContent = `${pct}%`;
    transferSizeEl.textContent = `${mb} of 28 MB`;
    transferFillEl.style.width = `${(transferProg * 100).toFixed(1)}%`;

    const done = pct >= 100;
    tDone.classList.toggle('is-shown', done);
    tPause.classList.toggle('is-shown', !done && !transferPaused);
    tPlay.classList.toggle('is-shown', !done && transferPaused);
  }

  transferBtn.addEventListener('click', () => {
    manual.add('transfer');
    if (transferProg >= 0.999) {
      transferProg = 0;
      transferPaused = false;
    } else {
      transferPaused = !transferPaused;
    }
    renderTransfer(transferProg);
  });

  // --------------------------------------------------------------------------
  // 11. VOICE / AUDIO MESSAGE PLAYER
  // --------------------------------------------------------------------------
  const waveformEl = document.getElementById('waveform');
  const audioPlayBtn = document.getElementById('audioPlayBtn');
  const aPause = audioPlayBtn.querySelector('.a-pause');
  const aPlay = audioPlayBtn.querySelector('.a-play');
  const audioTimeEl = document.getElementById('audioTime');

  // 52 organic speech waveform heights (px) closely matching reference
  const WAVE_HEIGHTS = [
    12, 18, 10, 22, 16, 28, 14, 24, 18, 12,
    20, 26, 15, 22, 30, 18, 26, 32, 20, 28,
    14, 24, 16, 12, 22, 18, 28, 24, 14, 26,
    22, 30, 18, 14, 24, 28, 16, 20, 12, 26,
    18, 22, 14, 28, 20, 16, 24, 18, 14, 22,
    16, 10,
  ];
  const AUDIO_DURATION = 10.0;
  let audioTime = 0;
  let audioPlaying = true;

  const waveBars = WAVE_HEIGHTS.map((h) => {
    const bar = document.createElement('span');
    bar.className = 'wave-bar';
    bar.style.height = `${h}px`;
    waveformEl.appendChild(bar);
    return bar;
  });

  function renderAudio(tSec, playing) {
    audioTime = Math.max(0, Math.min(AUDIO_DURATION, tSec));
    audioPlaying = playing;
    const frac = audioTime / AUDIO_DURATION;
    const playedCount = Math.round(frac * waveBars.length);
    waveBars.forEach((b, i) => b.classList.toggle('is-played', i < playedCount));
    const shown = Math.floor(audioTime);
    audioTimeEl.textContent = `0:${String(shown).padStart(2, '0')}`;
    waveformEl.setAttribute('aria-valuenow', String(shown));
    aPause.classList.toggle('is-shown', playing);
    aPlay.classList.toggle('is-shown', !playing);
  }

  audioPlayBtn.addEventListener('click', () => {
    manual.add('audio');
    if (audioTime >= AUDIO_DURATION - 0.05) {
      renderAudio(0, true);
    } else {
      renderAudio(audioTime, !audioPlaying);
    }
  });

  let scrubbingAudio = false;
  function scrubFromPointer(e) {
    const rect = waveformEl.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    renderAudio(frac * AUDIO_DURATION, audioPlaying);
  }

  waveformEl.addEventListener('pointerdown', (e) => {
    manual.add('audio');
    scrubbingAudio = true;
    waveformEl.setPointerCapture(e.pointerId);
    scrubFromPointer(e);
  });
  waveformEl.addEventListener('pointermove', (e) => {
    if (scrubbingAudio) scrubFromPointer(e);
  });
  waveformEl.addEventListener('pointerup', () => {
    scrubbingAudio = false;
  });

  // --------------------------------------------------------------------------
  // 12. STAR RATING CARD
  // --------------------------------------------------------------------------
  const ratingTitleEl = document.getElementById('ratingTitle');
  const starsRowEl = document.getElementById('starsRow');
  let starRating = 0;
  let starHover = 0;

  const starBtns = [];
  for (let i = 1; i <= 5; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'star-btn';
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-label', `${i} star${i > 1 ? 's' : ''}`);
    btn.innerHTML = `
      <svg width="33" height="33" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M11.1 2.7c.35-.74 1.45-.74 1.8 0l2.26 4.74c.14.3.42.5.75.55l5.2.72c.82.11 1.15 1.12.55 1.69l-3.79 3.63c-.24.23-.35.56-.29.89l.92 5.17c.14.81-.72 1.44-1.45 1.05l-4.61-2.46a1 1 0 0 0-.93 0l-4.61 2.46c-.73.39-1.59-.24-1.45-1.05l.92-5.17a1 1 0 0 0-.29-.89L2.34 10.4c-.6-.57-.27-1.58.55-1.69l5.2-.72c.33-.05.61-.25.75-.55L11.1 2.7z" />
      </svg>
    `;
    btn.addEventListener('mouseenter', () => {
      starHover = i;
      updateStarPreview();
    });
    btn.addEventListener('mouseleave', () => {
      starHover = 0;
      updateStarPreview();
    });
    btn.addEventListener('click', () => {
      manual.add('rating');
      setRating(starRating === i ? 0 : i, true);
    });
    starsRowEl.appendChild(btn);
    starBtns.push(btn);
  }

  function updateStarPreview() {
    starBtns.forEach((b, idx) => {
      const n = idx + 1;
      b.classList.toggle('is-preview', starHover > 0 && n <= starHover && n > starRating);
    });
  }

  function setRating(n, immediateTitle = false) {
    if (starRating === n && !immediateTitle) return;
    starRating = n;
    starBtns.forEach((b, idx) => {
      const lit = idx + 1 <= n;
      b.classList.toggle('is-lit', lit);
      b.setAttribute('aria-checked', String(idx + 1 === n));
    });
    if (immediateTitle) {
      ratingTitleEl.textContent = n > 0 ? 'Thanks, Noa' : 'How was your stay?';
    }
  }

  // --------------------------------------------------------------------------
  // 13. FLIGHT STATUS CARD
  // --------------------------------------------------------------------------
  const flightBody = document.getElementById('flightBody');
  const flightTrail = document.getElementById('flightTrail');
  const flightPlane = document.getElementById('flightPlane');
  const railTopNode = document.querySelector('.rail-top');
  let flightProgress = 0;
  let flightAnimatingManual = false;

  function renderFlight(p01) {
    flightProgress = Math.max(0, Math.min(1, p01));
    const pct = flightProgress * 82; // spans cleanly between top node and bottom node
    flightTrail.style.height = `${pct.toFixed(1)}%`;
    flightPlane.style.top = `${pct.toFixed(1)}%`;
    railTopNode.classList.toggle('is-active', flightProgress > 0.06);
  }

  flightBody.addEventListener('click', () => {
    manual.add('flight');
    flightAnimatingManual = true;
    const startTs = performance.now();
    const dur = 2600;
    function step(now) {
      if (!flightAnimatingManual) return;
      const p = Math.min(1, (now - startTs) / dur);
      const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      renderFlight(eased);
      if (p < 1) requestAnimationFrame(step);
      else flightAnimatingManual = false;
    }
    requestAnimationFrame(step);
  });

  // --------------------------------------------------------------------------
  // 14. LANGUAGE FLASHCARD (3D FLIP)
  // --------------------------------------------------------------------------
  const flashInner = document.getElementById('flashInner');
  const flashFront = document.getElementById('flashFront');
  const flashAgain = document.getElementById('flashAgain');
  const flashGot = document.getElementById('flashGot');
  let flashFlipped = false;

  function setFlashFlipped(val) {
    if (flashFlipped === val) return;
    flashFlipped = val;
    flashInner.classList.toggle('is-flipped', val);
  }

  flashFront.addEventListener('click', () => {
    manual.add('flash');
    setFlashFlipped(true);
  });
  flashFront.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      manual.add('flash');
      setFlashFlipped(true);
    }
  });
  flashAgain.addEventListener('click', () => {
    manual.add('flash');
    setFlashFlipped(false);
  });
  flashGot.addEventListener('click', () => {
    manual.add('flash');
    setFlashFlipped(false);
    showToast('Marked "limone" as learned!');
  });

  // --------------------------------------------------------------------------
  // SYNCHRONIZED 12s SHOWCASE CHOREOGRAPHY LOOP (MATCHES REFERENCE VIDEO)
  // --------------------------------------------------------------------------
  function applyChoreography(t) {
    // 1. Thermostat: 22° (0-1.3s) -> 23° (1.3-8.0s) -> 22° (8.0-8.4s) -> 21° (8.4-11.2s) -> 22° (11.2-12s)
    if (!manual.has('thermo')) {
      let targetTemp = 22;
      if (t >= 1.3 && t < 8.0) targetTemp = 23;
      else if (t >= 8.0 && t < 8.45) targetTemp = 22;
      else if (t >= 8.45 && t < 11.2) targetTemp = 21;
      if (targetTemp !== currentTemp) renderThermostat(targetTemp, true);
    }

    // 2. Quiet hours: Off (0-1.6s) -> On (1.6-9.4s) -> Off (9.4-12s)
    if (!manual.has('quiet')) {
      setQuiet(t >= 1.6 && t < 9.4);
    }

    // 3. Monthly Savings: Oct (0-2.8s) -> Nov (2.8-5.8s) -> Dec (5.8-9.2s) -> Oct (9.2-12s)
    if (!manual.has('savings')) {
      let mIdx = 3;
      if (t >= 2.8 && t < 5.8) mIdx = 4;
      else if (t >= 5.8 && t < 9.2) mIdx = 5;
      selectSavingsMonth(mIdx);
    }

    // 4. Like Counter: 1,284 (0-4.2s) -> 1,285 (4.2-9.5s) -> 1,284 (9.5-12s)
    if (!manual.has('like')) {
      setLiked(t >= 4.2 && t < 9.5);
    }

    // 5. Countdown Timer: smoothly counts 0:12 -> 0:00 across 12s
    if (!manual.has('timer')) {
      renderTimer(12.0 - t);
    }

    // 6. Food Delivery Tracker: fills 4 segments across 0.0 -> 8.2s, holds Delivered until 11.2s
    if (!manual.has('delivery')) {
      if (t < 8.2) {
        // Start slightly filled at 0.65 like frame 1
        renderDelivery(0.62 + (t / 8.2) * 3.38);
      } else if (t < 11.2) {
        renderDelivery(4.0);
      } else {
        const resetP = (t - 11.2) / 0.8;
        renderDelivery(0.62 * resetP);
      }
    }

    // 7. Enamel Kettle: Blue (0-1.5s) -> Yellow (1.5-4.3s) -> Red (4.3-7.6s) -> Blue (7.6-12s); + -> check at 5.8-9.8s
    if (!manual.has('product')) {
      if (t < 1.5) setKettleColor('blue');
      else if (t < 4.3) setKettleColor('yellow');
      else if (t < 7.6) setKettleColor('red');
      else setKettleColor('blue');
      setInCart(t >= 5.8 && t < 9.8);
    }

    // 8. OTP Code: empty (0-3.7s) -> 4, 8, 1, 6 (3.7-5.0s) -> verified mint "You're in" (5.3-9.5s) -> reset
    if (!manual.has('otp')) {
      let code = '';
      let verified = false;
      if (t >= 3.7 && t < 9.5) {
        if (t >= 4.7) code = '4816';
        else if (t >= 4.35) code = '481';
        else if (t >= 4.0) code = '48';
        else code = '4';
        verified = t >= 5.3;
      }
      if (code !== otpCode || verified !== otpVerified) {
        renderOtp(code, verified);
      }
    }

    // 9. Bill Split: 3 people (0-2.6s) -> 4th person pops in (2.6-9.5s) -> "✓ Requested" (6.4-9.5s) -> reset
    if (!manual.has('split')) {
      const fourth = t >= 2.6 && t < 9.5;
      const req = t >= 6.4 && t < 9.5;
      if (splitMembers[3] !== fourth || splitRequested !== req) {
        splitMembers = [true, true, true, fourth];
        splitRequested = req;
        renderSplit();
      }
    }

    // 10. File Transfer: 4% -> 100% over 0..6.2s, holds 100% ✓ until 11.1s
    if (!manual.has('transfer')) {
      transferPaused = false;
      if (t < 6.2) {
        renderTransfer(0.04 + (t / 6.2) * 0.96);
      } else if (t < 11.1) {
        renderTransfer(1.0);
      } else {
        renderTransfer(0.04);
      }
    }

    // 11. Audio Player: plays 0:00 -> 0:10 over 0..10s, pauses at 0:10 until 11.4s
    if (!manual.has('audio')) {
      if (t < 10.0) {
        renderAudio(t, true);
      } else if (t < 11.4) {
        renderAudio(10.0, false);
      } else {
        renderAudio(0, true);
      }
    }

    // 12. Star Rating: 0 stars (0-5.4s) -> staggered 1..5 stars (5.4-6.4s) -> "Thanks, Noa" (7.0-11.2s) -> reset
    if (!manual.has('rating')) {
      let stars = 0;
      if (t >= 5.4 && t < 11.2) {
        stars = Math.min(5, Math.floor((t - 5.4) / 0.16) + 1);
      }
      setRating(stars, false);
      ratingTitleEl.textContent = t >= 7.0 && t < 11.2 ? 'Thanks, Noa' : 'How was your stay?';
    }

    // 13. Flight Status: plane smoothly flies Lisbon -> Oslo over 1.8..8.6s, holds until 11.2s
    if (!manual.has('flight')) {
      if (t < 1.8) renderFlight(0);
      else if (t < 8.6) renderFlight((t - 1.8) / (8.6 - 1.8));
      else if (t < 11.2) renderFlight(1);
      else renderFlight(0);
    }

    // 14. Language Flashcard: Front (0-3.1s) -> flips to Back (3.1-8.1s) -> flips back to Front (8.1-12s)
    if (!manual.has('flash')) {
      setFlashFlipped(t >= 3.1 && t < 8.1);
    }
  }

  // Main 60fps loop (handles both ambient choreography and manual live timers/audio/transfer)
  let lastFrameTs = performance.now();
  function mainLoop(now) {
    const dt = Math.min(0.08, (now - lastFrameTs) / 1000);
    lastFrameTs = now;

    if (demoEnabled) {
      demoElapsed = (demoElapsed + dt) % DEMO_PERIOD;
      applyChoreography(demoElapsed);
    }

    // Independent live motion for manually-controlled time-based components
    if (manual.has('timer') && timerRunning && timerRemaining > 0) {
      timerRemaining = Math.max(0, timerRemaining - dt);
      if (timerRemaining <= 0) timerRunning = false;
      renderTimer(timerRemaining);
    }

    if (manual.has('transfer') && !transferPaused && transferProg < 1) {
      renderTransfer(transferProg + dt * 0.17);
    }

    if (manual.has('audio') && audioPlaying && !scrubbingAudio) {
      if (audioTime + dt >= AUDIO_DURATION) {
        renderAudio(AUDIO_DURATION, false);
      } else {
        renderAudio(audioTime + dt, true);
      }
    }

    requestAnimationFrame(mainLoop);
  }
  requestAnimationFrame(mainLoop);

  // --------------------------------------------------------------------------
  // DEMO CONTROL BAR
  // --------------------------------------------------------------------------
  const demoModeBtn = document.getElementById('demoModeBtn');
  const demoModeLabel = document.getElementById('demoModeLabel');
  const demoResetBtn = document.getElementById('demoResetBtn');

  demoModeBtn.addEventListener('click', () => {
    demoEnabled = !demoEnabled;
    demoModeBtn.classList.toggle('is-on', demoEnabled);
    demoModeLabel.textContent = demoEnabled ? 'Live choreography' : 'Interactive only';
    if (demoEnabled) {
      manual.clear();
      showToast('Live choreography resumed');
    } else {
      // Let interactive timers/audio/transfer keep running cleanly on their own
      ['timer', 'transfer', 'audio'].forEach((k) => manual.add(k));
      showToast('Interactive mode — tap any card to control it');
    }
  });

  demoResetBtn.addEventListener('click', () => {
    manual.clear();
    demoElapsed = 0;
    demoEnabled = true;
    demoModeBtn.classList.add('is-on');
    demoModeLabel.textContent = 'Live choreography';
    otpInput.value = '';
    applyChoreography(0);
    showToast('All 14 components reset');
  });
})();
