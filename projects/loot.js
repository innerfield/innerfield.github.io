/* Loot dialog builder. Makes the frame and plaque, then fills it from a plain description:

   LootBox.open({
     title: 'Cavern Hoard',
     heading: 'Loot Contents',                          // the count of filled slots is added
     slots: 15,                                         // tray size; unfilled slots show empty
     items: [{ name, icon, rarity: 'legendary'|'epic'|'rare'|'common', count, type, stats: [{ icon, label, value }],
               desc, link: { href, label } }],
     total: '18,750 Gold', bag: '68 / 120',
     actions: [{ label, icon, primary, onClick, href, close }],
     scale: 0.6,                                         // optional; by default it fits the window
   })

   LootBox.build(spec) returns the element without an overlay, for placing a dialog anywhere.
*/
(function () {
  const A = 'assets/loot/';
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const src = i => !i ? '' : /[/.]/.test(i) ? i : A + i + '.webp';

  function frame(root, title, onClose) {
    const f = el('div', 'lb-frame'); f.append(el('i', 'lb-bg'));
    for (const e of ['t', 'b', 'l', 'r']) f.append(el('i', 'lb-edge ' + e));
    for (const c of ['tl', 'tr', 'bl', 'br']) f.append(el('i', 'lb-corner ' + c));
    f.append(el('i', 'lb-gem-bottom'));
    const t = el('div', 'lb-title'); t.innerHTML = `<i class="cap"></i><div class="mid"><h2>${esc(title)}</h2><i class="crest"></i></div><i class="cap r"></i>`;
    f.append(t);
    if (onClose) {
      const x = el('button', 'lb-x', '<span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="#fff3e6" stroke-width="3.6" stroke-linecap="round"/></svg></span>');
      x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', onClose); f.append(x);
    }
    root.append(f); return f;
  }

  function detail(d, it, done) {
    d.innerHTML = '';
    if (!it) { d.append(el('p', 'lb-desc', done ? 'The chest is empty.' : 'Choose an item to see what it is.')); return; }
    const h = el('div', 'lb-dhead');
    h.innerHTML = `<div class="pic"><img alt="" src="${esc(src(it.big || it.icon))}"></div>
      <div><h3 class="lb-dname">${esc(it.name)}</h3>
      ${it.rarity ? `<div class="lb-rarity" data-r="${esc(it.rarity)}"><span>${esc(it.rarityLabel || it.rarity[0].toUpperCase() + it.rarity.slice(1))}</span></div>` : ''}
      ${it.type ? `<div class="lb-dtype">${esc(it.type)}</div>` : ''}
      ${it.bound ? `<div class="lb-bound">${esc(it.bound === true ? 'Soulbound: cannot be sold' : it.bound)}</div>` : ''}</div>`;
    d.append(h, el('div', 'lb-rule'));
    if (it.stats && it.stats.length) {
      const ul = el('ul', 'lb-stats');
      for (const s of it.stats) ul.append(el('li', '', `${s.icon ? `<img alt="" src="${esc(src(s.icon))}">` : '<span></span>'}<span>${esc(s.label)}</span><span class="v">${esc(s.value)}</span>`));
      d.append(ul, el('div', 'lb-rule'));
    }
    if (!it.bound && it.value) d.append(el('div', 'lb-value', `<img alt="" src="${A}ico-gold.webp"><span>Sells for</span><span class="gold">${Math.round(it.value).toLocaleString('en-US')} Gold</span>`));
    if (it.desc) d.append(el('p', 'lb-desc', esc(it.desc) + (it.link ? ` <a href="${esc(it.link.href)}" target="_blank" rel="noopener">${esc(it.link.label || 'Visit')} →</a>` : '')));
    if (it.visit) {   // a project's own site, as a button in the description area
      const v = el('div', 'lb-visit'), b = el(it.visit.href ? 'a' : 'button', 'lb-btn primary');
      if (it.visit.href) { b.href = it.visit.href; b.target = '_blank'; b.rel = 'noopener'; } else { b.type = 'button'; b.disabled = true; b.title = 'Coming soon'; }
      b.innerHTML = `<span>${esc(it.visit.label || 'Visit Site')}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
      v.append(b); d.append(v);
    }
  }

  const fmt = n => Math.round(n).toLocaleString('en-US');
  /* A dialog's running state: the player's gold stash and bag, kept across openings when spec.state is shared.
     Built-in actions: 'takeAll' (everything into the bag, coins into the stash, then close), 'store' (the selected
     item into the bag), 'sell' (the selected item for its value in gold). Items carry value (gold each); an item
     with gold: true (the coins) goes to the stash instead of the bag. */
  function build(spec, onClose) {
    const root = el('div', 'lb'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', spec.title || 'Loot');
    if (spec.scale) root.style.setProperty('--lb-s', spec.scale);
    const f = frame(root, spec.title || '', onClose);
    const body = el('div', 'lb-body'); f.append(body);
    const st = spec.state || { gold: spec.gold || 0, bag: (spec.bag && spec.bag.used) || 0, max: (spec.bag && spec.bag.max) || 0 };
    const items = (spec.items || []).slice();
    const live = new Set(items.map((_, i) => i));
    const head = spec.heading != null ? el('h4', 'lb-heading') : null;
    const setHead = () => { if (head) head.innerHTML = `<img alt="" src="${A}ico-chest.webp"><b>${esc(spec.heading)}</b> <span>(${live.size} ${live.size === 1 ? 'Item' : 'Items'})</span>`; };
    if (head) { setHead(); body.append(head); }
    const tray = el('div', 'lb-tray'); if (spec.cols) tray.style.setProperty('--cols', spec.cols);
    const d = el('div', 'lb-detail'); d.setAttribute('aria-live', 'polite');
    const n = Math.max(spec.slots || 0, items.length), slots = [];
    let holder = [];   // holder[j]: the item shown in slot j (-1 when empty); items keep their order and close up the gaps
    let sel = -1;
    const slotOf = i => holder.indexOf(i);
    const pick = i => {
      sel = i;
      slots.forEach((b, j) => { if (holder[j] >= 0) b.setAttribute('aria-pressed', holder[j] === i ? 'true' : 'false'); });
      if (i < 0) detail(d, null, true); else detail(d, items[i]);
      sync();
    };
    const needSel = [];   // Add to Inventory and Sell work on the selected item, so they grey out without one
    const sync = () => { for (const b of needSel) b.disabled = sel < 0 || !live.has(sel) || (b.dataset.do === 'sell' && !!items[sel].bound); };
    const empty = b => { b.dataset.rarity = 'empty'; b.disabled = true; b.innerHTML = ''; b.removeAttribute('aria-pressed'); b.setAttribute('aria-label', 'Empty slot'); };
    const fill = (b, it) => {
      b.disabled = false; b.dataset.rarity = it.rarity || 'common'; b.setAttribute('aria-label', it.name);
      b.innerHTML = `<img alt="" src="${esc(src(it.icon))}">${it.count ? `<span class="n">×${esc(it.count)}</span>` : ''}`;
    };
    const lay = () => {   // place the remaining items in order; anything that moved glides from where it was
      const before = new Map();
      holder.forEach((i, j) => { if (i >= 0 && live.has(i)) before.set(i, slots[j].getBoundingClientRect()); });
      const order = items.map((_, i) => i).filter(i => live.has(i));
      const next = slots.map((_, j) => order[j] == null ? -1 : order[j]);
      slots.forEach((b, j) => {
        b.classList.remove('taking');
        if (next[j] === holder[j] && next[j] >= 0) return;
        if (next[j] < 0) empty(b); else fill(b, items[next[j]]);
      });
      holder = next; pick(sel);
      holder.forEach((i, j) => {
        const r0 = before.get(i); if (!r0) return;
        const r1 = slots[j].getBoundingClientRect(), dx = r0.left - r1.left, dy = r0.top - r1.top;
        if (!dx && !dy) return;
        for (const c of slots[j].children) c.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }], { duration: 300, easing: 'cubic-bezier(.3,.7,.3,1)' });
      });
    };
    for (let j = 0; j < n; j++) {
      const b = el('button', 'lb-slot'); b.type = 'button'; slots.push(b); empty(b);
      b.addEventListener('click', () => { const i = holder[j]; if (i >= 0 && live.has(i)) pick(i); });
      tray.append(b);
    }
    lay();
    body.append(tray, d);
    // footer: the gold stash and the bag
    let goldEl = null, bagEl = null, bagGrp = null, goldGrp = null;
    if (spec.showGold !== false || spec.bag) {
      const ft = el('div', 'lb-foot');
      ft.innerHTML = `<div class="grp g"><img alt="" src="${A}ico-gold.webp"><span>${esc(spec.goldLabel || 'Gold Treasury')}:</span><span class="gold"></span></div>
        <div class="grp b"><img alt="" src="${A}ico-bag.webp"><span>Bag:&nbsp; <span class="bagn"></span></span><button type="button" class="lb-plus" aria-label="More room"><span>+</span></button></div>`;
      goldEl = ft.querySelector('.gold'); bagEl = ft.querySelector('.bagn'); goldGrp = ft.querySelector('.g'); bagGrp = ft.querySelector('.b');
      const plus = ft.querySelector('.lb-plus'), cost = spec.bagCost == null ? 10000 : spec.bagCost;   // 10 more slots, for gold
      plus.setAttribute('aria-label', `Buy 10 more bag slots for ${fmt(cost)} gold`); plus.title = `+10 slots: ${fmt(cost)} Gold`;
      plus.addEventListener('click', () => {
        if (st.gold < cost) { deny(goldGrp, 'Not enough gold'); return; }
        st.gold -= cost; st.max += 10; countGold(); paint(); bump(goldGrp, '−' + fmt(cost), 'spend'); bump(bagGrp, '+10 slots');
      });
      body.append(ft);
    }
    let shownGold = st.gold, raf = 0;
    const paint = () => { if (goldEl) goldEl.textContent = fmt(shownGold) + ' Gold'; if (bagEl) bagEl.textContent = `${st.bag} / ${st.max}`; };
    const countGold = () => {   // the stash counts up to its new total
      cancelAnimationFrame(raf); const from = shownGold, to = st.gold, t0 = performance.now();
      const step = now => { const k = Math.min(1, (now - t0) / 650), e = 1 - Math.pow(1 - k, 3); shownGold = from + (to - from) * e; paint(); if (k < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    };
    const bump = (grp, text, kind) => {   // a pulse on the counter, and the amount floating up from it
      if (!grp) return; grp.classList.remove('bump'); void grp.offsetWidth; grp.classList.add('bump');
      const fl = el('span', 'lb-float' + (kind ? ' ' + kind : ''), esc(text)); grp.append(fl); setTimeout(() => fl.remove(), 1100);
    };
    paint();
    const deny = (grp, text) => { bump(grp, text); grp && grp.classList.add('deny'); setTimeout(() => grp && grp.classList.remove('deny'), 450); };
    // take an item out of the tray: it shrinks into the bag or the stash, and the next one is selected
    let layT = 0;
    const removeAt = (i, then) => {
      live.delete(i); const j = slotOf(i); if (j >= 0) slots[j].classList.add('taking');
      clearTimeout(layT); layT = setTimeout(lay, 330);   // close the gap once the item has gone
      setHead();
      if (sel === i) { const nx = [...live].sort((a, c) => Math.abs(a - i) - Math.abs(c - i) || a - c)[0]; pick(nx == null ? -1 : nx); }
      if (then) then();
    };
    const store = i => {
      const it = items[i];
      if (it.gold) { st.gold += it.value || 0; removeAt(i); countGold(); bump(goldGrp, '+' + fmt(it.value || 0)); return true; }
      if (st.max && st.bag >= st.max) { deny(bagGrp, 'Bag full'); return false; }
      st.bag++; removeAt(i); paint(); bump(bagGrp, '+1'); return true;
    };
    const sell = i => {
      if (items[i].bound) return false;
      const it = items[i], v = it.value || 0;
      st.gold += v; removeAt(i); countGold(); bump(goldGrp, '+' + fmt(v)); return true;
    };
    let busy = false;
    const ACT = {
      store: () => { if (sel >= 0) store(sel); },
      sell: () => { if (sel >= 0) sell(sel); },
      takeAll: () => {
        if (busy) return; busy = true;
        const order = [...live]; let k = 0;
        const next = () => {
          if (k >= order.length || !live.size) { setTimeout(() => onClose && onClose(), 380); return; }
          const ok = store(order[k++]); if (!ok) { busy = false; return; }            // the bag filled up: stop and stay open
          setTimeout(next, 90);
        };
        if (!order.length) { onClose && onClose(); return; } next();
      },
    };
    if (spec.actions && spec.actions.length) {
      const ac = el('div', 'lb-actions');
      for (const a of spec.actions) {
        const b = el(a.href ? 'a' : 'button', 'lb-btn' + (a.primary ? ' primary' : '') + (a.style ? ' ' + a.style : ''));
        if (a.href) { b.href = a.href; b.target = '_blank'; b.rel = 'noopener'; } else b.type = 'button';
        if (a.do === 'store' || a.do === 'sell') { needSel.push(b); b.dataset.do = a.do; }
        b.innerHTML = `<span>${a.icon ? `<img alt="" src="${esc(src(a.icon))}">` : ''}${esc(a.label)}</span>`;
        b.addEventListener('click', e => {
          if (a.do && ACT[a.do]) ACT[a.do]();
          if (a.onClick) a.onClick(e, root);
          if (a.close && onClose) onClose();
        });
        ac.append(b);
      }
      body.append(ac);
    }
    const firstLive = [...live][0]; pick(firstLive == null ? -1 : firstLive);
    return root;
  }

  // Pick the layout and scale that show the whole dialog in the window with no scrolling: panels side by side or
  // stacked, whichever comes out larger. The dialog is measured small (so the window never squeezes it) and scaled up.
  const CAP = 0.62;
  function fit(root) {
    const vw = innerWidth, vh = innerHeight;
    if (root.dataset.fixed) { root.classList.toggle('stack', vw < 760); return; }
    const measure = stack => {
      root.classList.toggle('stack', stack);
      let s = 0.12;
      for (let i = 0; i < 3; i++) {
        root.style.setProperty('--lb-s', s.toFixed(4));
        s = Math.min(CAP, s * Math.min((vw - 24) / root.offsetWidth, (vh - 24) / (root.offsetHeight + 90 * s)));   // + plaque and gem
      }
      return s;
    };
    const side = measure(false), stacked = side >= CAP ? 0 : measure(true), stack = stacked > side * 1.04;
    root.classList.toggle('stack', stack);
    root.style.setProperty('--lb-s', ((stack ? stacked : side) * 0.995).toFixed(4));
  }

  let current = null;
  function open(spec) {
    close(true);
    const ov = el('div', 'lb-overlay');
    const shut = () => close();
    const root = build(spec, shut); if (spec.scale) root.dataset.fixed = 1;
    ov.append(root); document.body.append(ov);
    ov.addEventListener('pointerdown', e => { if (e.target === ov) shut(); });
    const key = e => { if (e.key === 'Escape') shut(); };
    const rs = () => fit(root);
    addEventListener('keydown', key); addEventListener('resize', rs); fit(root);
    // fit again once the dialog's fonts are in: they change its height
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(rs); document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', rs, { once: true }); }
    current = { ov, key, rs, onClose: spec.onClose };
    requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('on')));
    setTimeout(() => { const x = root.querySelector('.lb-x'); if (x) x.focus({ preventScroll: true }); }, 60);
    return root;
  }
  function close(now) {
    if (!current) return;
    const { ov, key, rs, onClose } = current; current = null;
    removeEventListener('keydown', key); removeEventListener('resize', rs);
    ov.classList.remove('on'); setTimeout(() => ov.remove(), now ? 0 : 380);
    if (onClose) onClose();
  }
  window.LootBox = { open, close, build, isOpen: () => !!current };
})();
