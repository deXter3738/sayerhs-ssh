// term.sayerhs.com: theme switch, copy button, Mumbai time, construction lines and nav hover.
class Page {
  start() {
    this._alive = true;
    this._theme();
    this._copy();
    this._pillInit();
    this._smoothInit();
    // Mumbai time on the flip clock
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
    const tick = () => {
      const str = fmt.format(new Date()).replace(/\D/g, '');
      document.querySelectorAll('[data-flipclock] .fd').forEach((c, i) => {
        const ch = str[i], ti = c.querySelector('.t i');
        if (!ti || ti.textContent === ch) return;
        const old = ti.textContent, q = (sel, x) => { const e = c.querySelector(sel + ' i'); if (e) e.textContent = x; };
        q('.t', ch); q('.b', old); q('.ft', old); q('.fb', ch);
        c.classList.remove('flp'); void c.offsetWidth; c.classList.add('flp');
        clearTimeout(c._t); c._t = setTimeout(() => { q('.b', ch); q('.ft', ch); q('.fb', ch); c.classList.remove('flp'); }, 520);
      });
    };
    // the same time inside the terminal preview
    const f12 = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true });
    const term = () => { const t = f12.format(new Date()).toLowerCase().replace(/\s/g, ' '); document.querySelectorAll('[data-term-time]').forEach((e) => { if (e.textContent !== t) e.textContent = t; }); };
    term(); this._term = setInterval(term, 5000);
    tick(); this._tick = setInterval(tick, 200);
    // the construction lines follow the page's rules, as on About
    const run = () => { cancelAnimationFrame(this._geoRaf); this._geoRaf = requestAnimationFrame(() => { this._geom(); }); };
    this._run = run;
    window.addEventListener('resize', run);
    if (window.ResizeObserver) { this._ro = new ResizeObserver(run); const m = document.querySelector('main.sp-col'); if (m) this._ro.observe(m); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
    run(); this._geoT = setTimeout(run, 700);
  }
  _theme() {
    const html = document.documentElement, btn = document.getElementById('theme'), root = document.querySelector('.sp');
    const say = () => { const n = html.dataset.theme === 'night'; btn.setAttribute('aria-pressed', String(n)); btn.setAttribute('aria-label', n ? 'Switch to day' : 'Switch to night'); };
    let t = 0; say();
    btn.addEventListener('click', () => {
      root.classList.add('sp-theming'); clearTimeout(t); t = setTimeout(() => root.classList.remove('sp-theming'), 1450);
      html.dataset.theme = html.dataset.theme === 'night' ? 'day' : 'night'; say();
      try { localStorage.setItem('sp-theme', html.dataset.theme); } catch (_) {}
    });
  }
  _copy() {
    const cmd = 'ssh term.sayerhs.com', btn = document.getElementById('copy'), word = btn.querySelector('span'), said = document.getElementById('said');
    let t = 0;
    const show = (w, msg) => { word.textContent = w; said.textContent = msg; clearTimeout(t); t = setTimeout(() => { word.textContent = 'Copy'; said.textContent = ''; }, 1600); };
    const done = () => show('Copied', 'Command copied');
    const old = () => {
      const a = document.createElement('textarea'); a.value = cmd; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (_) {} a.remove(); btn.focus();
      if (ok) done(); else show('Failed', 'Could not copy. Select the command and copy it by hand.');
    };
    btn.addEventListener('click', () => { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(cmd).then(done, old); else old(); });
  }
  _geom() {
    if (!this._alive) return;
    const wrap = document.querySelector('.sp-wrap'), main = document.querySelector('main.sp-col'), svg = document.querySelector('.sp-lines svg');
    if (!wrap || !main || !svg) return;
    const wr = wrap.getBoundingClientRect(), mr = main.getBoundingClientRect();
    const W = Math.max(2600, Math.ceil(wr.width / 2) * 2 + 400), H = Math.max(1500, Math.ceil(wr.height) + 200);
    if (+svg.getAttribute('width') !== W || +svg.getAttribute('height') !== H) { svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); }
    const sr = svg.getBoundingClientRect(), k = W / (sr.width || W), r1 = (v) => Math.round(v * 10) / 10;
    const colL = (mr.left - sr.left) * k, colR = (mr.right - sr.left) * k, Y = (v) => (v - sr.top) * k;
    const gut = parseFloat(getComputedStyle(document.querySelector('.sp')).getPropertyValue('--gut')) || 0;
    const vl = (sel, px) => { const e = wrap.querySelector(sel); if (e) e.style.left = Math.round(px) + 'px'; };
    vl('.sp-vl.l', mr.left - wr.left); vl('.sp-vl.r', mr.right - wr.left); vl('.sp-vl.v1-g', mr.left - wr.left - gut);
    const rules = [...main.querySelectorAll('.sp-rule')].map((e) => Y(e.getBoundingClientRect().top));
    if (!rules.length) return;
    // three circles from the crossing of the first rule and the column's left edge; the inner one touches the second rule
    const y0 = rules[0], w = colR - colL, r0 = Math.min(rules[1] ? rules[1] - y0 : w / 2, w * 0.6);
    [r0, w * 1.15, w * 1.66].forEach((r, i) => { const c = svg.querySelector('circle[data-c="' + i + '"]'); if (c) { c.setAttribute('cx', r1(colL)); c.setAttribute('cy', r1(y0)); c.setAttribute('r', r1(r)); } });
    // a plus where a rule meets each column edge, a dot on the dashed guide
    let d = '';
    rules.forEach((y) => { const yy = r1(y + 0.5); [colL, colR].forEach((x) => { const xx = r1(x + 0.5); d += 'M' + (xx - 2) + ' ' + yy + 'h4M' + xx + ' ' + (yy - 2) + 'v4'; }); });
    const plus = svg.querySelector('[data-x="plus"]'), dots = svg.querySelectorAll('[data-x="dots"] circle');
    if (plus) plus.setAttribute('d', d);
    dots.forEach((c, i) => { if (rules[i] == null) { c.setAttribute('r', 0); return; } c.setAttribute('r', 2.2); c.setAttribute('cx', r1(colL - gut + 0.5)); c.setAttribute('cy', r1(rules[i] + 0.5)); });
  }
  _smoothInit() {
    const mm = (q) => window.matchMedia && window.matchMedia(q).matches;
    if (mm('(prefers-reduced-motion: reduce)') || (mm('(pointer: coarse)') && !mm('(pointer: fine)'))) return;
    let target = window.scrollY, cur = window.scrollY, running = false, lastT = 0;
    const max = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const step = (now) => {
      if (!this._alive) return;
      const dt = Math.min(0.05, lastT ? (now - lastT) / 1000 : 1 / 60); lastT = now;
      cur += (target - cur) * (1 - Math.exp(-dt * 5.6));
      if (Math.abs(target - cur) < 0.35) { cur = target; running = false; }
      this._smoothSelf = true; window.scrollTo(0, cur);
      if (running) this._smoothRaf = requestAnimationFrame(step);
    };
    const canScrollInside = (el, dy) => {
      for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
        const cs = getComputedStyle(el);
        if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) {
          if ((dy < 0 && el.scrollTop > 0) || (dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1)) return true;
        }
      }
      return false;
    };
    this._onWheel = (e) => {
      if (e.ctrlKey || e.defaultPrevented || this._locked) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const M = max(); if (M <= 1) return; // not scrollable here (e.g. a board on the design canvas)
      let dy = e.deltaY; if (e.deltaMode === 1) dy *= 16; else if (e.deltaMode === 2) dy *= window.innerHeight;
      if (canScrollInside(e.target, dy)) return;
      e.preventDefault();
      if (!running) { cur = target = window.scrollY; lastT = 0; }
      target = Math.max(0, Math.min(M, target + dy));
      if (!running) { running = true; this._smoothRaf = requestAnimationFrame(step); }
    };
    // keyboard, scrollbar drags and anchor jumps stay native: keep the target in sync with them
    this._onNativeScroll = () => { if (this._smoothSelf) { this._smoothSelf = false; return; } if (!running) cur = target = window.scrollY; };
    window.addEventListener('wheel', this._onWheel, { passive: false });
    window.addEventListener('scroll', this._onNativeScroll, { passive: true });
  }
  _pillInit() {
    const over = (e) => {
      const a = e.target && e.target.closest && e.target.closest('.ab-pill .ab-pl'); if (!a) return;
      const nav = a.closest('.ab-pill'), h = nav.querySelector('.ab-hov'), first = !nav.classList.contains('hv');
      if (first) h.style.transition = 'opacity .2s';
      h.style.width = a.offsetWidth + 'px'; h.style.transform = 'translateX(' + a.offsetLeft + 'px)';
      if (first) { void h.offsetWidth; h.style.transition = ''; }
      nav.classList.add('hv');
    };
    const out = (e) => { const nav = e.target && e.target.closest && e.target.closest('.ab-pill'); if (nav && !(e.relatedTarget && nav.contains(e.relatedTarget))) nav.classList.remove('hv'); };
    const ev = [['mouseover', over], ['focusin', over], ['mouseout', out], ['focusout', out]];
    ev.forEach(([n, f]) => document.addEventListener(n, f));
    this._pillOff = () => ev.forEach(([n, f]) => document.removeEventListener(n, f));
  }
}
new Page().start();
