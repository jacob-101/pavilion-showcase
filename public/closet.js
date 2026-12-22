/* ==========================================================================
   Closet — Interactive Mobile Outfit Builder ("getting dressed, but it's fun now")
   - 3-tier swipeable/clickable garment carousels (Tops, Bottoms, Shoes)
   - Split Closet Picker with live preview & ghosted worn-item silhouettes
   - Maya AI Stylist sheet with context-aware rain/outfit feedback & one-tap swap
   - Weekly Outfit Rail ("On the rail") with hanger physics & multi-day planning
   ========================================================================== */

(() => {
  const WARDROBE = {
    top: [
      { id: 'top-moto',   name: 'Black leather moto jacket', img: '/closet-assets/top-moto.webp',   tags: ['edgy', 'jacket', 'black'] },
      { id: 'top-orange', name: 'Burnt orange puffer',       img: '/closet-assets/top-orange.webp', tags: ['warm', 'puffer', 'orange'] },
      { id: 'top-pink',   name: 'Fuzzy pink cardigan',       img: '/closet-assets/top-pink.webp',   tags: ['cozy', 'pink', 'knit'] },
      { id: 'top-cream',  name: 'Cream cable turtleneck',    img: '/closet-assets/top-cream.webp',  tags: ['cozy', 'cream', 'knit'] },
      { id: 'top-yellow', name: 'Yellow hooded raincoat',    img: '/closet-assets/top-yellow.webp', tags: ['rain', 'coat', 'yellow'] },
      { id: 'top-blue',   name: 'Royal blue knit sweater',   img: '/closet-assets/top-blue.webp',   tags: ['cozy', 'blue', 'knit'] },
    ],
    bottom: [
      { id: 'bot-black',     name: 'Black pleated trousers',      img: '/closet-assets/bot-black.webp',     tags: ['black', 'smart'] },
      { id: 'bot-corduroy',  name: 'Brown corduroy pants',        img: '/closet-assets/bot-corduroy.webp',  tags: ['warm', 'brown'] },
      { id: 'bot-burgundy',  name: 'Burgundy satin trousers',     img: '/closet-assets/bot-burgundy.webp',  tags: ['dressy', 'burgundy'] },
      { id: 'bot-cream',     name: 'Cream carpenter jeans',       img: '/closet-assets/bot-cream.webp',     tags: ['casual', 'cream'] },
      { id: 'bot-pinstripe', name: 'Charcoal pinstripe trousers', img: '/closet-assets/bot-pinstripe.webp', tags: ['smart', 'grey'] },
      { id: 'bot-jeans',     name: 'Light-blue wide jeans',       img: '/closet-assets/bot-jeans.webp',     tags: ['casual', 'denim', 'blue'] },
    ],
    shoes: [
      { id: 'shoe-white',  name: 'White leather sneakers', img: '/closet-assets/shoe-white.webp',  tags: ['casual', 'white'] },
      { id: 'shoe-black',  name: 'Black Chelsea boots',    img: '/closet-assets/shoe-black.webp',  tags: ['boots', 'black', 'rain'] },
      { id: 'shoe-silver', name: 'Silver retro runners',   img: '/closet-assets/shoe-silver.webp', tags: ['casual', 'silver'] },
      { id: 'shoe-red',    name: 'Glossy red rain boots',  img: '/closet-assets/shoe-red.webp',    tags: ['rain', 'boots', 'red'] },
    ],
  };

  const state = {
    activeDayKey: 'tue',
    current: {
      top: 0,    // Black leather moto jacket (exact opening frame)
      bottom: 0, // Black pleated trousers
      shoes: 0,  // White leather sneakers
    },
    days: [
      {
        key: 'mon',
        label: 'Mon',
        dayName: 'Monday',
        date: '21 Dec',
        weather: '11°, crisp breeze',
        outfit: { top: 2, bottom: 4, shoes: 2 }, // Pink cardigan + pinstripe + silver runners
      },
      {
        key: 'tue',
        label: 'Today',
        dayName: 'Tuesday',
        date: 'Tue 22',
        weather: '9°, rain from four',
        outfit: { top: 4, bottom: 5, shoes: 3 },
      },
      {
        key: 'wed',
        label: 'Wed',
        dayName: 'Wednesday',
        date: '23 Dec',
        weather: '12°, sunny breaks',
        outfit: null,
      },
    ],
  };

  // DOM
  const viewBuilder = document.getElementById('viewBuilder');
  const viewCloset = document.getElementById('viewCloset');
  const viewRail = document.getElementById('viewRail');
  const builderDayTitle = document.getElementById('builderDayTitle');
  const builderWeather = document.getElementById('builderWeather');

  const imgs = {
    top:    { prev: document.getElementById('topPrevImg'),  curr: document.getElementById('topCurrImg'),  next: document.getElementById('topNextImg') },
    bottom: { prev: document.getElementById('botPrevImg'),  curr: document.getElementById('botCurrImg'),  next: document.getElementById('botNextImg') },
    shoes:  { prev: document.getElementById('shoePrevImg'), curr: document.getElementById('shoeCurrImg'), next: document.getElementById('shoeNextImg') },
  };

  const openClosetBtn = document.getElementById('openClosetBtn');
  const shuffleBtn = document.getElementById('shuffleBtn');
  const wearItBtn = document.getElementById('wearItBtn');
  const openMayaBtn = document.getElementById('openMayaBtn');

  const closetPrevTop = document.getElementById('closetPrevTop');
  const closetPrevBot = document.getElementById('closetPrevBot');
  const closetPrevShoe = document.getElementById('closetPrevShoe');
  const closetGrid = document.getElementById('closetGrid');
  const putItOnBtn = document.getElementById('putItOnBtn');

  const mayaScrim = document.getElementById('mayaScrim');
  const mayaSheet = document.getElementById('mayaSheet');
  const closeMayaBtn = document.getElementById('closeMayaBtn');
  const mayaThread = document.getElementById('mayaThread');
  const mayaForm = document.getElementById('mayaForm');
  const mayaInput = document.getElementById('mayaInput');

  const railBackBtn = document.getElementById('railBackBtn');
  const railSub = document.getElementById('railSub');
  const weeklyRailTrack = document.getElementById('weeklyRailTrack');
  const planNextBtn = document.getElementById('planNextBtn');

  function wrap(idx, len) {
    return ((idx % len) + len) % len;
  }

  function showScreen(name) {
    [viewBuilder, viewCloset, viewRail].forEach((v) => {
      const act =
        (name === 'builder' && v === viewBuilder) ||
        (name === 'closet' && v === viewCloset) ||
        (name === 'rail' && v === viewRail);
      v.classList.toggle('is-active', act);
      v.setAttribute('aria-hidden', String(!act));
    });
  }

  // --------------------------------------------------------------------------
  // 1. RENDER BUILDER 3-TIER CAROUSEL
  // --------------------------------------------------------------------------
  function renderTier(tier, animate = false) {
    const list = WARDROBE[tier];
    const i = state.current[tier];
    const prevItem = list[wrap(i - 1, list.length)];
    const currItem = list[i];
    const nextItem = list[wrap(i + 1, list.length)];

    imgs[tier].prev.src = prevItem.img;
    imgs[tier].prev.alt = prevItem.name;
    imgs[tier].curr.src = currItem.img;
    imgs[tier].curr.alt = currItem.name;
    imgs[tier].next.src = nextItem.img;
    imgs[tier].next.alt = nextItem.name;

    if (animate) {
      const centerEl = imgs[tier].curr.parentElement;
      centerEl.classList.remove('is-pop');
      void centerEl.offsetWidth;
      centerEl.classList.add('is-pop');
    }
  }

  function renderBuilder(animate = false) {
    const day = state.days.find((d) => d.key === state.activeDayKey) || state.days[1];
    builderDayTitle.textContent = day.dayName || day.label;
    builderWeather.textContent = day.weather;
    renderTier('top', animate);
    renderTier('bottom', animate);
    renderTier('shoes', animate);
  }

  function stepTier(tier, delta) {
    const list = WARDROBE[tier];
    state.current[tier] = wrap(state.current[tier] + delta, list.length);
    renderTier(tier, true);
  }

  ['top', 'bottom', 'shoes'].forEach((tier) => {
    const row = document.querySelector(`.tier-row[data-tier="${tier}"]`);
    const center = row.querySelector('.tier-center');

    row.querySelectorAll('.tier-peek').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        stepTier(tier, Number(btn.dataset.dir));
      });
    });

    let startX = null;
    let dx = 0;

    row.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.tier-peek')) return;
      startX = e.clientX;
      dx = 0;
      row.setPointerCapture(e.pointerId);
      center.style.transition = 'none';
    });

    row.addEventListener('pointermove', (e) => {
      if (startX === null) return;
      dx = e.clientX - startX;
      const damped = Math.max(-95, Math.min(95, dx * 0.65));
      center.style.transform = `translateX(${damped}px)`;
    });

    function finishDrag() {
      if (startX === null) return;
      center.style.transition = '';
      center.style.transform = '';
      if (dx < -34) stepTier(tier, 1);
      else if (dx > 34) stepTier(tier, -1);
      startX = null;
      dx = 0;
    }

    row.addEventListener('pointerup', finishDrag);
    row.addEventListener('pointercancel', finishDrag);
  });

  shuffleBtn.addEventListener('click', () => {
    shuffleBtn.classList.remove('is-spinning');
    void shuffleBtn.offsetWidth;
    shuffleBtn.classList.add('is-spinning');

    ['top', 'bottom', 'shoes'].forEach((tier, idx) => {
      setTimeout(() => {
        const len = WARDROBE[tier].length;
        let next = Math.floor(Math.random() * len);
        if (next === state.current[tier]) next = (next + 1) % len;
        state.current[tier] = next;
        renderTier(tier, true);
      }, idx * 80);
    });
  });

  // --------------------------------------------------------------------------
  // 2. CLOSET SPLIT PICKER
  // --------------------------------------------------------------------------
  const CLOSET_ORDER = [
    { tier: 'top', idx: 4 }, { tier: 'top', idx: 5 },
    { tier: 'top', idx: 0 }, { tier: 'top', idx: 1 },
    { tier: 'top', idx: 2 }, { tier: 'top', idx: 3 },
    { tier: 'bottom', idx: 5 }, { tier: 'bottom', idx: 0 },
    { tier: 'bottom', idx: 1 }, { tier: 'bottom', idx: 2 },
    { tier: 'bottom', idx: 3 }, { tier: 'bottom', idx: 4 },
    { tier: 'shoes', idx: 3 }, { tier: 'shoes', idx: 0 },
    { tier: 'shoes', idx: 1 }, { tier: 'shoes', idx: 2 },
  ];

  function renderCloset(swappedTier = null) {
    closetPrevTop.src = WARDROBE.top[state.current.top].img;
    closetPrevBot.src = WARDROBE.bottom[state.current.bottom].img;
    closetPrevShoe.src = WARDROBE.shoes[state.current.shoes].img;

    if (swappedTier) {
      const target =
        swappedTier === 'top' ? closetPrevTop : swappedTier === 'bottom' ? closetPrevBot : closetPrevShoe;
      target.classList.remove('is-swapped');
      void target.offsetWidth;
      target.classList.add('is-swapped');
    }

    closetGrid.innerHTML = '';
    CLOSET_ORDER.forEach(({ tier, idx }) => {
      const item = WARDROBE[tier][idx];
      const worn = state.current[tier] === idx;
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = `closet-cell ${worn ? 'is-worn' : ''}`;
      cell.setAttribute('aria-label', `${item.name}${worn ? ' (wearing)' : ''}`);
      cell.innerHTML = `<img src="${item.img}" alt="${item.name}" />`;
      cell.addEventListener('click', () => {
        state.current[tier] = idx;
        renderCloset(tier);
        renderTier(tier, false);
      });
      closetGrid.appendChild(cell);
    });
  }

  openClosetBtn.addEventListener('click', () => {
    renderCloset();
    showScreen('closet');
  });

  putItOnBtn.addEventListener('click', () => {
    renderBuilder(true);
    showScreen('builder');
  });

  // --------------------------------------------------------------------------
  // 3. MAYA AI STYLIST SHEET
  // --------------------------------------------------------------------------
  let mayaOutfitCardEl = null;

  function buildChatOutfitCard() {
    const div = document.createElement('div');
    div.className = 'chat-outfit-card';
    div.innerHTML = `
      <img class="co-top" src="${WARDROBE.top[state.current.top].img}" alt="Current top" />
      <img class="co-bot" src="${WARDROBE.bottom[state.current.bottom].img}" alt="Current bottoms" />
      <img class="co-shoe" src="${WARDROBE.shoes[state.current.shoes].img}" alt="Current shoes" />
    `;
    return div;
  }

  function updateChatOutfitCard() {
    if (!mayaOutfitCardEl) return;
    mayaOutfitCardEl.querySelector('.co-top').src = WARDROBE.top[state.current.top].img;
    mayaOutfitCardEl.querySelector('.co-bot').src = WARDROBE.bottom[state.current.bottom].img;
    mayaOutfitCardEl.querySelector('.co-shoe').src = WARDROBE.shoes[state.current.shoes].img;
  }

  function addBubble(text, who) {
    const b = document.createElement('div');
    b.className = `bubble bubble-${who}`;
    b.textContent = text;
    mayaThread.appendChild(b);
    mayaThread.scrollTop = mayaThread.scrollHeight;
    return b;
  }

  function addSuggestion(tier, idx, buttonLabel, followUpText) {
    const item = WARDROBE[tier][idx];
    const row = document.createElement('div');
    row.className = 'maya-suggest';
    row.innerHTML = `
      <img src="${item.img}" alt="${item.name}" />
      <button class="suggest-pill" type="button">${buttonLabel}</button>
    `;
    row.querySelector('.suggest-pill').addEventListener('click', () => {
      state.current[tier] = idx;
      renderTier(tier, true);
      updateChatOutfitCard();
      row.remove();
      addBubble(followUpText, 'maya');
    });
    mayaThread.appendChild(row);
    mayaThread.scrollTop = mayaThread.scrollHeight;
  }

  function openMaya() {
    mayaThread.innerHTML = '';
    mayaOutfitCardEl = buildChatOutfitCard();
    mayaThread.appendChild(mayaOutfitCardEl);

    const day = state.days.find((d) => d.key === state.activeDayKey);
    const isRainy = state.activeDayKey === 'tue';
    const promptText = isRainy ? 'Rain at four. Does this work?' : `${day.weather}. Does this work?`;
    addBubble(promptText, 'user');

    const typing = document.createElement('div');
    typing.className = 'bubble bubble-maya';
    typing.innerHTML = `<span class="typing-dots"><span></span><span></span><span></span></span>`;
    mayaThread.appendChild(typing);

    mayaScrim.classList.add('is-open');
    mayaSheet.classList.add('is-open');
    mayaScrim.setAttribute('aria-hidden', 'false');
    mayaSheet.setAttribute('aria-hidden', 'false');

    setTimeout(() => {
      typing.remove();
      const wearingYellowCoat = state.current.top === 4;
      const wearingRedBoots = state.current.shoes === 3;

      if (isRainy && !wearingRedBoots) {
        const line = wearingYellowCoat
          ? 'Love the coat. Red boots though!'
          : 'Great vibe, but rain at four! Red boots though!';
        addBubble(line, 'maya');
        addSuggestion('shoes', 3, 'Put them on', 'There she is.');
      } else if (isRainy && !wearingYellowCoat) {
        addBubble('Red boots are iconic. Grab the yellow raincoat too!', 'maya');
        addSuggestion('top', 4, 'Put it on', 'There she is.');
      } else if (wearingYellowCoat && wearingRedBoots) {
        addBubble('10/10. Rain doesn’t stand a chance.', 'maya');
      } else {
        addBubble('Really clean silhouette. Try the burgundy satin trousers for a pop!', 'maya');
        addSuggestion('bottom', 2, 'Put them on', 'Now we’re talking.');
      }
    }, 520);
  }

  function closeMaya() {
    mayaScrim.classList.remove('is-open');
    mayaSheet.classList.remove('is-open');
    mayaScrim.setAttribute('aria-hidden', 'true');
    mayaSheet.setAttribute('aria-hidden', 'true');
  }

  openMayaBtn.addEventListener('click', openMaya);
  closeMayaBtn.addEventListener('click', closeMaya);
  mayaScrim.addEventListener('click', closeMaya);

  mayaForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const txt = mayaInput.value.trim();
    if (!txt) return;
    mayaInput.value = '';
    addBubble(txt, 'user');
    const q = txt.toLowerCase();

    setTimeout(() => {
      if (q.includes('pink') || q.includes('cardigan')) {
        addBubble('Always yes to fuzzy pink.', 'maya');
        addSuggestion('top', 2, 'Put it on', 'Obsessed.');
      } else if (q.includes('cold') || q.includes('warm') || q.includes('puffer') || q.includes('sweater')) {
        addBubble('Layer up — the orange puffer hits hard.', 'maya');
        addSuggestion('top', 1, 'Put it on', 'Cozy and bold.');
      } else if (q.includes('jean') || q.includes('denim') || q.includes('pant') || q.includes('trouser')) {
        addBubble('Wide light-blue jeans go with literally everything.', 'maya');
        addSuggestion('bottom', 5, 'Put them on', 'Effortless.');
      } else if (q.includes('boot') || q.includes('shoe') || q.includes('rain')) {
        addBubble('Chunky black Chelsea boots never miss.', 'maya');
        addSuggestion('shoes', 1, 'Put them on', 'Sharp.');
      } else {
        addBubble('Trust your gut — or swap in the moto jacket for instant edge.', 'maya');
        addSuggestion('top', 0, 'Put it on', 'There she is.');
      }
    }, 340);
  });

  // --------------------------------------------------------------------------
  // 4. WEEKLY OUTFIT RAIL ("On the rail")
  // --------------------------------------------------------------------------
  const HANGER_SVG = `
    <svg class="hanger-svg" viewBox="0 0 120 58" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M60 4c5.5 0 9.5 3.6 9.5 8.5 0 4.2-3.5 6.8-9.5 9.5v4" />
      <path d="M60 26L10 50c-3.5 1.7-2.2 5 1.8 5h96.4c4 0 5.3-3.3 1.8-5L60 26z" />
    </svg>
  `;

  function renderWeeklyRail(swingDayKey = null) {
    const plannedCount = state.days.filter((d) => d.outfit).length + 2;
    railSub.textContent = `${plannedCount} days, no repeats`;

    weeklyRailTrack.innerHTML = '';
    state.days.forEach((day) => {
      const col = document.createElement('div');
      col.className = 'rail-day';
      col.dataset.day = day.key;

      let bodyHtml = '';
      if (day.outfit) {
        const top = WARDROBE.top[day.outfit.top];
        const bot = WARDROBE.bottom[day.outfit.bottom];
        const shoe = WARDROBE.shoes[day.outfit.shoes];
        bodyHtml = `
          <div class="rail-outfit-stack ${swingDayKey === day.key ? 'is-swing' : ''}">
            <img class="ro-top" src="${top.img}" alt="${top.name}" />
            <img class="ro-bot" src="${bot.img}" alt="${bot.name}" />
            <img class="ro-shoe" src="${shoe.img}" alt="${shoe.name}" />
          </div>
        `;
      } else {
        bodyHtml = `<div class="rail-empty-slot">Tap to plan</div>`;
      }

      col.innerHTML = `
        ${HANGER_SVG}
        ${bodyHtml}
        <div class="rail-day-meta">
          <div class="rail-day-name">${day.label}</div>
          <div class="rail-day-date">${day.date}</div>
        </div>
      `;

      col.addEventListener('click', () => {
        state.activeDayKey = day.key;
        if (day.outfit) {
          state.current = { ...day.outfit };
        } else {
          state.current = { top: 5, bottom: 1, shoes: 1 };
        }
        renderBuilder(true);
        showScreen('builder');
      });

      weeklyRailTrack.appendChild(col);
    });

    const wedPlanned = Boolean(state.days[2].outfit);
    planNextBtn.textContent = wedPlanned ? 'Edit Tuesday' : 'Plan Wednesday';

    requestAnimationFrame(() => {
      const target = weeklyRailTrack.querySelector(`[data-day="${swingDayKey || state.activeDayKey}"]`);
      if (target) {
        const left = target.offsetLeft - (weeklyRailTrack.clientWidth - target.clientWidth) / 2;
        weeklyRailTrack.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
      }
    });
  }

  wearItBtn.addEventListener('click', () => {
    const day = state.days.find((d) => d.key === state.activeDayKey);
    if (day) day.outfit = { ...state.current };
    renderWeeklyRail(state.activeDayKey);
    showScreen('rail');
  });

  railBackBtn.addEventListener('click', () => {
    renderBuilder(false);
    showScreen('builder');
  });

  planNextBtn.addEventListener('click', () => {
    const wed = state.days[2];
    if (!wed.outfit) {
      state.activeDayKey = 'wed';
      state.current = { top: 5, bottom: 1, shoes: 1 };
    } else {
      state.activeDayKey = 'tue';
      state.current = { ...state.days[1].outfit };
    }
    renderBuilder(true);
    showScreen('builder');
  });

  // Initial render
  renderBuilder(false);
})();
