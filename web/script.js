// term.sayerhs.com: everything that moves or can be pressed. theme.js runs first and sets data-theme and data-os on <html>.
// the wave on Copy: type, palette and any waveStyle numbers
// the library's own edge glow is off: it draws one corner radius only, and in a bar this low its sides meet in a triangle. .tm-cmd::after draws it instead
const WAVE = { type: 'center', palette: 'sunset', waveStyle: { rimStrength: 0, hairlineOpacity: 0 } };
// how far the things around the box move as the wave passes, in px (0 turns it off)
const NUDGE = 7;
const COMMANDS = { mac: 'curl -fsSL https://term.sayerhs.com/run | sh', win: 'powershell -c "irm https://term.sayerhs.com/run.ps1 | iex"' };
// t is the text, c its colour: p program, o option, u address, q punctuation, r what runs it
const paint = (cmd) => cmd.split(/(\s+|"|\|)/).filter(Boolean).map((t, i, a) => {
  const run = a.slice(0, i).includes('|');
  return { t, c: 'tk-' + (/^(\s+|"|\|)$/.test(t) ? 'q' : /^https?:/.test(t) ? 'u' : t[0] === '-' ? 'o' : run ? 'r' : 'p') };
});
const HELP = { mac: 'Paste it into Terminal. Nothing gets installed.', win: 'Paste it into PowerShell or Command Prompt. Nothing gets installed.' };
// where the Humans / Agents switch goes
const AGENTS = 'https://sayerhs.com/llms.txt';
class Page {
  _night() { return document.documentElement.dataset.theme === 'night'; }
  // Footer/Hills: a small brush that brings the painting through the pencil drawing and wears off in about a second.
  // Nothing runs until the pointer moves over it, and it stops again once the colour is gone.
  _footArt() {
    const el = document.querySelector('.ft-art'); if (!el || el._on) return; el._on = true;
    const DAY = '/img/hills-day.jpg', NIGHT = '/img/hills-night.jpg', FADE = '/img/hills-fade.png';
    const IW = 4076, IH = 421, WL = 331, SUN = 2440, P = el.querySelector('canvas'), p = P.getContext('2d'), M = document.createElement('canvas'), m = M.getContext('2d'), B = document.createElement('canvas');
    const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, pics = {}, dabs = [];
    const pic = (u) => { if (!pics[u]) { const i = pics[u] = new Image(); i.onload = () => { i.ok = true; wake(); }; i.src = u; } return pics[u].ok ? pics[u] : null; };
    let px = null, py = null, on = false, last = 0, baked = '';
    const draw = (now) => {
      const t = now / 1000, dt = Math.min(.05, last ? t - last : 0); last = t;
      const w = el.offsetWidth, h = el.offsetHeight, d = Math.min(2, window.devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(h * d), s = h / IH, x = (w <= 640 ? .56 : .64) * w - SUN * s;
      const night = this._night(), src = night ? NIGHT : DAY, img = pic(src), fade = pic(FADE);
      if (P.width !== W || P.height !== H) { P.width = W; P.height = H; M.width = Math.ceil(w / 3); M.height = Math.ceil(h / 3); }
      p.clearRect(0, 0, W, H);
      for (let i = dabs.length - 1; i >= 0; i--) { dabs[i].t += dt; if (dabs[i].t >= dabs[i].life) dabs.splice(i, 1); }
      if (!dabs.length || !w) { on = false; last = 0; return; }
      if (img && fade) {
        const key = [src, W, H].join();
        if (baked !== key) { baked = key; B.width = W; B.height = H; const b = B.getContext('2d'); b.imageSmoothingQuality = 'high'; b.setTransform(d, 0, 0, d, 0, 0); b.drawImage(img, x, 0, IW * s, h); b.globalCompositeOperation = 'destination-in'; b.drawImage(fade, x, 0, IW * s, h + 1); }
        m.setTransform(1 / 3, 0, 0, 1 / 3, 0, 0); m.clearRect(0, 0, w, h);
        dabs.forEach((q) => { const l = q.t / q.life, a = Math.min(1, q.t * 8) * (l < .55 ? 1 : 1 - (l - .55) / .45) * .5, g = m.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(.6, `rgba(0,0,0,${a * .8})`); g.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = g; m.fillRect(q.x - q.r, q.y - q.r, 2 * q.r, 2 * q.r); });
        const y0 = Math.round(WL * s * d), n = H - y0, st = Math.max(1, Math.round(d)); p.globalCompositeOperation = 'source-over'; p.drawImage(B, 0, 0, W, y0, 0, 0, W, y0);
        for (let i = 0; i < n; i += st) { const k = i / n, v = i / d, dx = still ? 0 : (Math.sin(v * .55 / (.5 + k) + t * 1.7) + .5 * Math.sin(v * .21 + t * .9)) * (.4 + 2.6 * k) * s * d; p.drawImage(B, 0, y0 + i, W, st, dx - 6, y0 + i, W + 12, st); }
        p.globalCompositeOperation = 'destination-in'; p.imageSmoothingQuality = 'high'; p.drawImage(M, 0, 0, W, H); p.globalCompositeOperation = 'source-over';
      }
      requestAnimationFrame(draw);
    };
    const wake = () => { if (!on && dabs.length) { on = true; last = 0; requestAnimationFrame(draw); } };
    const dab = (x, y) => { for (let i = 0; i < 3; i++) dabs.push({ x: x + (Math.random() - .5) * 30, y: y + (Math.random() - .5) * 24, r: 34 * (.55 + Math.random() * .6), t: 0, life: .9 * (.8 + Math.random() * .5) }); if (dabs.length > 700) dabs.splice(0, dabs.length - 700); };
    el.addEventListener('pointermove', (e) => {
      const b = el.getBoundingClientRect(), k = el.offsetWidth / b.width, x = (e.clientX - b.left) * k, y = (e.clientY - b.top) * k, n = px == null ? 1 : Math.min(12, Math.ceil(Math.hypot(x - px, y - py) / 13));
      for (let i = 1; i <= n; i++) dab(px == null ? x : px + (x - px) * i / n, py == null ? y : py + (y - py) * i / n);
      px = x; py = y; wake();
    });
    el.addEventListener('pointerleave', () => { px = py = null; });
  }
  // Copy: one wave leaves the key and bends the command in the box. It never plays back.
  _waveInit() {
    const box = document.querySelector('.tm-cmd'), W = window.DistortionWaves; if (!box || !W || this._wave) return;
    this._wave = new W.WaveController(box, box.querySelector('.tm-view'), null);
    this._wave.update(WAVE);
  }
  _waveOut() {
    this._waveInit(); if (this._wave) this._wave.play({ source: document.querySelector('.tm-copy') });
    this._ripple();
  }
  // Everything around the wave rides over it like something floating: it lifts as the front arrives, dips a little and settles.
  // One smooth curve, no stops in between. The words move one after another, so the line bends instead of tilting as a plank.
  _ripple() {
    const box = document.querySelector('.tm-cmd'), beam = document.querySelector('.tm-beam') || box, key = document.querySelector('.tm-copy');
    if (!box || !key || !box.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const b = box.getBoundingClientRect(), from = key.getBoundingClientRect().left, N = 48;
    const float = (u) => u * u * Math.exp(2 * (1 - u)) * Math.cos(1.45 * (u - 1)); // starts and ends at rest, peaks at u = 1
    const run = (e, frame, peak, delay) => {
      if (e._rip) e._rip.cancel();
      const k = []; for (let i = 0; i <= N; i++) k.push({ transform: i === 0 || i === N ? 'none' : frame(float(i / N * 6.5), float(Math.max(0, i / N * 6.5 - .45))) });
      e._rip = e.animate(k, { duration: peak * 6.5, delay, easing: 'linear' });
    };
    const ride = (e, y, turn) => {
      const r = e.getBoundingClientRect(), f = Math.min(1, Math.max(0, (from - (r.left + r.width / 2)) / b.width));
      run(e, (a, late) => `translate(${(-NUDGE * .35 * late).toFixed(2)}px,${(y * a).toFixed(2)}px) rotate(${(turn * late).toFixed(3)}deg)`, 230, 120 + 400 * f + 500 * f * f * f);
    };
    ride(document.querySelector('.tm-os'), -NUDGE, .7);
    document.querySelectorAll('.tm-os button').forEach((e) => ride(e, -NUDGE * .22, 0));
    document.querySelectorAll('.tm-note p b,.tm-note a').forEach((e) => ride(e, NUDGE, -1.6));
    // the glow is uncovered from the key to the far end, just behind the front, then fades
    if (this._glow) this._glow.cancel();
    const at = [[0, 1, 0], [250, .95, 0], [420, .66, 1], [600, .42, 1], [800, .24, 1], [1000, .1, 1], [1300, -.18, 1], [1600, -.18, .75], [2100, -.18, .25], [2600, -.18, 0]], W = b.width;
    this._glow = box.animate(at.map(([t, x, o]) => { const p = `${Math.round(x * W)}px 0`; return { offset: t / 2600, opacity: o, maskPosition: p, webkitMaskPosition: p }; }), { duration: 2600, pseudoElement: '::after' });
    if (this._sweep) this._sweep();
    // the box itself gives a little, on the same curve
    run(beam, (a, late) => `scale(${(1 - .006 * a + .004 * late).toFixed(4)},${(1 - .045 * a + .03 * late).toFixed(4)})`, 210, 60);
  }
  // Aurora: one pass of a small colour mesh at a time, never the same twice. Each picks its edge, direction, stretch, speed, height and five neighbouring colours, then a pause of its own.
  // Nothing runs off screen or with reduced motion.
  _aurora() {
    const beam = document.querySelector('.tm-beam'); if (!beam || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    const hosts = { up: beam.querySelector('.tm-aur.up'), dn: beam.querySelector('.tm-aur.dn') }; if (!hosts.up || !hosts.dn) return;
    // a ring: any five in a row blend cleanly, with no opposite colours meeting in a muddy grey
    const RING = ['255 170 66', '255 118 86', '255 84 142', '220 78 226', '142 92 255', '78 122 255', '46 176 240', '38 204 178', '136 208 104'];
    const rnd = (a, b) => a + Math.random() * (b - a), smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    // One lamp, one law, for everything the light lands on. Brightness falls with the square of the distance (S is the size of the glow, so it stays finite up close)
    // and with the angle it arrives at. The box is solid: from its far edge only a little scattered light gets round. Distances are measured, never set.
    const S = 26, SCATTER = .25, gap = { up: { pill: 12, bar: 160 }, dn: { pill: 74, bar: 96 } };
    const irradiance = (dx, h) => S * S / (S * S + h * h + dx * dx) * (h + S) / Math.hypot(h + S, dx);
    const os = document.querySelector('.tm-os'); let lit = false;
    const catchLight = (x) => {
      let sum = 0; const c = [0, 0, 0];
      ['up', 'dn'].forEach((side) => { if (live[side]) live[side].pts.forEach((d) => { const g = d.on * irradiance(Math.max(0, Math.abs(x - d.cx) - d.rx1 * .35), gap[side].pill) * (side === 'up' ? 1 : SCATTER); sum += g; d.rgb.forEach((n, i) => { c[i] += n * g; }); }); });
      return sum < .004 ? null : { c: c.map((n) => Math.round(n / sum)).join(' '), a: Math.min(1, sum * .85) };
    };
    const reflect = () => {
      if (!os || (!live.up && !live.dn && !lit)) return;
      const half = os.offsetWidth / 2, x0 = os.offsetLeft - beam.offsetLeft + 20 + (os.lastElementChild.getAttribute('aria-pressed') === 'true' ? half : 0); lit = false;
      [['l', .24, .85], ['r', .76, .85], ['m', .5, 1]].forEach(([n, at, max]) => { const v = catchLight(x0 + half * at); if (v) { lit = true; os.style.setProperty('--rf-' + n, v.c); } os.style.setProperty('--rf-' + n + 'a', v ? (v.a * max).toFixed(3) : 0); });
    };
    // the window under the box, by the same law. It is several times further away than the pill, so its light is faint and spread wider
    const bar = document.querySelector('.tm-bar'), spots = [...document.querySelectorAll('.tm-rf b')]; let shift = 0, warm = false;
    const measure = () => {
      const r = beam.getBoundingClientRect(), z = beam.offsetWidth / (r.width || 1), box = r.height * z;
      if (os) { gap.up.pill = Math.max(0, (r.top - os.getBoundingClientRect().bottom) * z); gap.dn.pill = gap.up.pill + box; }
      if (bar) { const w = bar.getBoundingClientRect(); shift = (r.left - w.left) * z - 20; gap.dn.bar = Math.max(0, (w.top - r.bottom) * z); gap.up.bar = gap.dn.bar + box; }
    };
    const spill = () => {
      if (!live.dn && !live.up && !warm) return; warm = !!(live.dn || live.up);
      spots.forEach((b, i) => { const near = i < 5, p = near ? live.dn : live.up, d = p && p.pts[i % 5]; if (!d) { b.style.opacity = 0; return; }
        b.style.setProperty('--c', d.rgb.join(' ')); b.style.transform = 'translate(' + (d.cx + shift).toFixed(1) + 'px,0) scale(' + (Math.hypot(d.rx1, gap[near ? 'dn' : 'up'].bar) / 100).toFixed(3) + ',.2)'; b.style.opacity = (d.on * (near ? irradiance(0, gap.dn.bar) : irradiance(0, gap.up.bar) * SCATTER)).toFixed(3); });
    };
    // the lit edge: each point again on the ring, a little paler, with white on the middle one
    const ring = beam.querySelector('.tm-edge'), rim = ring ? [...ring.querySelectorAll('b')] : [], tips = ring ? [...ring.querySelectorAll('u')] : []; let hot = false;
    const place = (el, x, y, rx, ry, on) => { el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + (rx / 100).toFixed(3) + ',' + (ry / 100).toFixed(3) + ')'; el.style.opacity = on.toFixed(3); };
    const light = () => {
      if (!ring || (!live.up && !live.dn && !hot)) return; hot = !!(live.up || live.dn);
      ['dn', 'up'].forEach((side, n) => {
        const p = live[side], y = side === 'up' ? 0 : beam.offsetHeight;
        for (let i = 0; i < 5; i++) { const b = rim[n * 5 + i], d = p && p.pts[i]; if (!d) { b.style.opacity = 0; continue; } b.style.setProperty('--c', d.rgb.map((v) => Math.round(v * .68 + 82)).join(' ')); place(b, d.cx - 20, y, d.rx1, 34, d.on); }
        const m = p && p.pts[2], white = hosts[side].querySelector('u'); if (!m) { tips[n].style.opacity = 0; return; }
        place(white, m.cx, side === 'up' ? 90 : beam.offsetHeight + 90, m.rx1 * .62, 19, m.on * .8);
        place(tips[n], m.cx - 20, y, m.rx1 * .7, 24, m.on * .8);
      });
    };
    // Copy: the wave takes the light with it. As the front reaches a point it flares, is pushed on and outwards, thins and goes out. Nothing new starts until it has been dark a moment.
    // The edge, the white and the reflections read the same points, so they leave together
    const key = beam.querySelector('.tm-copy'); let swept = 0, asked = false, from = 0;
    this._sweep = () => { asked = true; };
    const push = (d, side, now, W) => {
      const away = d.cx < from ? -1 : 1, f = Math.min(1, Math.abs(d.cx - from) / W), t = now - swept - (120 + 400 * f + 500 * f * f * f);
      if (t <= -140) return null;
      const flare = Math.exp(-Math.pow(t / 110, 2)) * .25, gone = t > 0 ? Math.exp(-Math.pow(t / 300, 1.6)) : 1, go = t > 0 ? 1 - Math.exp(-t / 280) : 0;
      return { on: Math.min(1, d.on * (1 + flare)) * gone, x: away * go * 95, y: (side === 'up' ? -1 : 1) * go * 22, wide: 1 + go * .55, tall: 1 + go * .3 };
    };
    // The menu at the top. Its flat body follows the law above. Its rim is a glossy curve, and a highlight there shrinks with the light's apparent size, so with the distance and not its square.
    // It sticks to the top while the page scrolls, so its distance is read as it goes
    const menu = document.querySelector('.ab-pill'); let gleam = false;
    const shine = () => {
      if (!menu || (!live.up && !live.dn && !gleam)) return; gleam = !!(live.up || live.dn);
      const r = beam.getBoundingClientRect(), m = menu.getBoundingClientRect(), z = beam.offsetWidth / (r.width || 1), left = (m.left - r.left) * z + 20, wide = m.width * z;
      for (let i = 0; i < 5; i++) {
        const x = left + wide * (.06 + .22 * i); let body = 0, edge = 0; const c = [0, 0, 0];
        ['up', 'dn'].forEach((side) => { const p = live[side]; if (!p) return;
          const away = ((side === 'up' ? r.top : r.bottom) - m.bottom) * z, h = Math.max(0, away), open = (side === 'up' ? 1 : SCATTER) * Math.max(0, Math.min(1, 1 + away / 20));
          p.pts.forEach((d) => { const dx = Math.max(0, Math.abs(x - d.cx) - d.rx1 * .35), g = d.on * open, e = g * S / Math.hypot(S, h, dx); body += g * irradiance(dx, h); edge += e; d.rgb.forEach((n, j) => { c[j] += n * e; }); });
        });
        const rgb = edge > .004 ? c.map((n) => Math.round(n / edge)).join(' ') : '255 255 255';
        menu.style.setProperty('--nb-' + i, 'rgb(' + rgb + '/' + Math.min(.85, body * .85).toFixed(3) + ')'); menu.style.setProperty('--nr-' + i, 'rgb(' + rgb + '/' + Math.min(1, edge).toFixed(3) + ')');
      }
    };
    // Sparks: they leave the edge where the mesh is lit, in its colour, drift outwards, slow down, twinkle and go out. SPARKS is how many a second at full light
    const SPARKS = 32, cv = beam.querySelector('.tm-dust'), g2 = cv && cv.getContext('2d'); let dust = [], was = 0, inked = false;
    const spark = (d, side, kick) => {
      if (dust.length > 140) return; const dir = side === 'up' ? -1 : 1, x = d.cx + rnd(-.55, .55) * d.rx1;
      dust.push({ x, y: side === 'up' ? 90 : cv.offsetHeight - 90, dir, side, vx: rnd(-9, 9) + (kick ? (x < from ? -1 : 1) * rnd(50, 170) : 0), vy: dir * (rnd(16, 46) + (kick ? rnd(15, 70) : 0)), r: rnd(.7, 1.6), c: d.rgb, t: 0, life: kick ? rnd(.6, 1.2) : rnd(1.5, 3), on: Math.min(1, d.on * 1.1), tw: rnd(3, 7), ph: rnd(0, 6.3), sway: rnd(4, 11), hit: !!kick });
    };
    const sparkle = (now, W) => {
      if (!g2) return; const dt = Math.min(.05, Math.max(0, (now - was) / 1000)); was = now;
      ['up', 'dn'].forEach((side) => { const p = live[side]; if (!p) return;
        p.pts.forEach((d) => {
          if (swept && !d.shed && d.lit > .15 && d.on < d.lit * .85) { d.shed = true; for (let i = 0; i < 6; i++) spark({ ...d, on: d.lit }, side, true); }
          if (!swept) { d.lit = d.on; if (Math.random() < SPARKS / 5 * d.on * dt) spark(d, side); }
        });
      });
      if (!dust.length && !inked) return;
      const q = Math.min(2, window.devicePixelRatio || 1), w = cv.offsetWidth, h = cv.offsetHeight; if (cv.width !== Math.round(w * q) || cv.height !== Math.round(h * q)) { cv.width = Math.round(w * q); cv.height = Math.round(h * q); }
      g2.setTransform(q, 0, 0, q, 0, 0); g2.clearRect(0, 0, w, h); inked = dust.length > 0;
      const night = this._night(), pale = night ? .6 : 0; g2.globalCompositeOperation = night ? 'lighter' : 'source-over';
      dust = dust.filter((m) => {
        if (swept && !m.hit) { const f = Math.min(1, Math.abs(m.x - from) / W); if (now - swept > 120 + 400 * f + 500 * f * f * f) { m.hit = true; m.vx += (m.x < from ? -1 : 1) * rnd(60, 180); m.vy += m.dir * rnd(10, 60); m.life = Math.min(m.life, m.t + rnd(.4, .9)); } }
        m.t += dt; if (m.t >= m.life) return false;
        const drag = Math.exp(-(m.hit ? 2.2 : .7) * dt); m.vx *= drag; m.vy *= drag; m.x += (m.vx + Math.sin(m.t * 1.7 + m.ph) * m.sway) * dt; m.y += m.vy * dt;
        const u = m.t / m.life, far = Math.abs(m.y - (m.side === 'up' ? 90 : h - 90)) / 86, a = m.on * smooth(u / .18) * smooth((1 - u) / .5) * Math.max(0, 1 - far * far) * (.68 + .32 * Math.sin(m.t * m.tw + m.ph));
        if (a <= .01) return true;
        const c = m.c.map((n) => Math.round(n + (255 - n) * pale)).join(',');
        g2.fillStyle = 'rgba(' + c + ',' + (a * .2).toFixed(3) + ')'; g2.beginPath(); g2.arc(m.x, m.y, m.r * 2.6, 0, 6.3); g2.fill();
        g2.fillStyle = 'rgba(' + c + ',' + a.toFixed(3) + ')'; g2.beginPath(); g2.arc(m.x, m.y, m.r, 0, 6.3); g2.fill();
        return true;
      });
    };
    const live = {}, N = RING.length; let last = '', tone = 0, run = 0, next = 0, seen = true;
    const start = (side, now, echo) => {
      const long = Math.random() < .6, a = long ? rnd(.12, .25) : rnd(.15, .5), b = long ? rnd(.75, .88) : a + rnd(.25, .38), back = Math.random() < .45;
      // the colours always start at least three steps round the ring from the pass before, so top and bottom never match
      tone = (tone + 3 + Math.floor(Math.random() * (N - 5))) % N; const turn = Math.random() < .5 ? -1 : 1, el = hosts[side];
      const p = { t0: now, dur: rnd(3400, 5600) * (long ? 1 : .85), from: back ? b : a, to: back ? a : b, peak: rnd(.86, 1) * (side === 'up' ? .85 : 1) * (echo ? .75 : 1), tall: rnd(.8, 1.2), pts: [...el.querySelectorAll('i')].map((dot, i) => {
        const c = RING[(tone + turn * i + N * 2) % N]; dot.style.setProperty('--c', c);
        return { dot, rgb: c.split(' ').map(Number), on: 0, cx: 0, rx1: 1, o: (i - 2) / 2 + rnd(-.07, .07), rx: rnd(1, 1.3), ry: rnd(.75, 1.2), out: rnd(-12, -4), a: [rnd(0, 6.3), rnd(0, 6.3), rnd(0, 6.3)], v: [rnd(.5, .9), rnd(.6, 1.1), rnd(.5, 1)] };
      }) };
      measure(); el.style.visibility = 'visible'; live[side] = p; return p;
    };
    const step = (now) => {
      if (!this._alive) return;
      this._auroraRaf = requestAnimationFrame(step);
      if (!seen) { next = now + 400; }
      if (asked && swept) asked = false;
      if (asked) { asked = false; swept = now; from = key ? key.getBoundingClientRect().left - beam.getBoundingClientRect().left + 20 : hosts.dn.clientWidth; next = Math.max(next, now + 3400); }
      if (swept && now - swept > 1900) { swept = 0; ['up', 'dn'].forEach((side) => { if (live[side]) { delete live[side]; hosts[side].style.visibility = 'hidden'; } }); }
      if (seen && !swept && now >= next && !live.up && !live.dn) {
        // mostly below, about one in four above, and never two in a row up there
        let side = Math.random() < .3 ? 'up' : 'dn'; if (last === 'up') side = 'dn'; else if (run >= 4) side = 'up';
        run = side === last ? run + 1 : 1; last = side;
        const p = start(side, now), other = side === 'up' ? 'dn' : 'up';
        // now and then the other edge follows: later, shorter and slower, so the two are never at the same spot
        if (Math.random() < .16) { const e = start(other, now + p.dur * rnd(.42, .6), true); e.from = p.from; e.to = p.from + (p.to - p.from) * rnd(.4, .6); e.dur = p.dur * rnd(.9, 1.15); }
      }
      const W = hosts.dn.clientWidth, H = hosts.dn.clientHeight, s = now / 1000, span = Math.max(.17 * W, 92), wide = Math.max(.15 * W, 78);
      ['up', 'dn'].forEach((side) => {
        const p = live[side]; if (!p) return;
        const u = (now - p.t0) / p.dur, dir = side === 'up' ? -1 : 1, edge = side === 'up' ? 90 : H - 90;
        if (u >= 1) { delete live[side]; hosts[side].style.visibility = 'hidden'; next = Math.max(next, now + (Math.random() < .25 ? rnd(1500, 2800) : rnd(200, 900))); return; }
        const q = Math.max(0, u), glow = smooth(q / .35) * smooth((1 - q) / .38) * p.peak, x = p.from + (p.to - p.from) * q, open = .7 + .45 * Math.sin(Math.PI * q);
        p.pts.forEach((d) => {
          const w = (i) => Math.sin(s * d.v[i] + d.a[i]);
          const cx = x * W + d.o * span * open + w(0) * wide * .16, cy = edge + dir * (d.out + w(1) * 4), rx = wide * d.rx * open, ry = (44 + w(2) * 9) * d.ry * p.tall;
          d.on = glow * (.9 - .2 * d.o * d.o + .1 * w(2)); d.cx = cx; d.rx1 = rx; let y = cy, tall = Math.min(ry, 60);
          const s1 = swept && push(d, side, now, W); if (s1) { d.on = s1.on; d.cx += s1.x; d.rx1 *= s1.wide; y += s1.y; tall *= s1.tall; }
          d.dot.style.transform = 'translate(' + d.cx.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + (d.rx1 / 100).toFixed(3) + ',' + (tall / 100).toFixed(3) + ')'; d.dot.style.opacity = d.on.toFixed(3);
        });
      });
      light(); reflect(); spill(); shine(); sparkle(now, W);
    };
    if (window.IntersectionObserver) { this._auroraIo = new IntersectionObserver((es) => es.forEach((e) => { seen = e.isIntersecting; })); this._auroraIo.observe(beam); }
    next = performance.now() + 700; this._auroraRaf = requestAnimationFrame(step);
  }
  start() {
    const computer = document.documentElement.dataset.os !== 'phone';
    this._alive = true;
    if (computer) this._waveInit();
    this._footArt();
    this._ui();
    if (computer) this._aurora(); // phones see no command, so no light either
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
  // Framer-style smooth scroll: the wheel sets a target and the page eases toward it (frame-rate independent).
  // Touch devices keep native momentum; reduced motion keeps native scrolling.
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
  // the parts a visitor can press: system switch, Copy, day and night, Humans and Agents
  _ui() {
    const root = document.documentElement, $ = (q) => document.querySelector(q), tabs = [...document.querySelectorAll('.tm-os button')], copy = $('#copy'), word = copy.querySelector('span'), icon = copy.querySelector('.tm-ci');
    const cmd = () => (root.dataset.os === 'win' ? COMMANDS.win : COMMANDS.mac), fill = (el, parts) => el.replaceChildren(...parts.map(([t, c, hide]) => { const b = document.createElement('b'); b.textContent = t; if (c) b.className = c; if (hide) b.setAttribute('aria-hidden', 'true'); return b; }));
    let copied = false, t1 = 0, t2 = 0;
    const setCopied = (on) => { copied = on; icon.dataset.copied = String(on); word.textContent = on ? 'Copied' : 'Copy'; copy.setAttribute('aria-label', (on ? 'Copied: ' : 'Copy the command: ') + cmd()); };
    const show = (os) => {
      const win = os === 'win', help = HELP[win ? 'win' : 'mac'], words = help.split(' '); root.dataset.os = os;
      tabs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.os === (win ? 'win' : 'mac'))));
      $('.tm-dollar').textContent = win ? '>' : '$'; fill($('.tm-line'), paint(cmd()).map((k) => [k.t, k.c]));
      $('#help').setAttribute('aria-label', help); fill($('#help'), words.map((w, i) => [i < words.length - 1 ? w + ' ' : w, '', true]));
      clearTimeout(t1); setCopied(false); if (this._wave) this._wave.reset();
    };
    tabs.forEach((b) => b.addEventListener('click', () => show(b.dataset.os)));
    if (root.dataset.os === 'win') show('win');
    const done = () => { const first = !copied; setCopied(true); clearTimeout(t1); if (first) this._waveOut(); t1 = setTimeout(() => setCopied(false), 2400); };
    const old = () => { const a = document.createElement('textarea'); a.value = cmd(); a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (_) {} a.remove(); copy.focus(); if (ok) done(); };
    copy.addEventListener('click', () => { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(cmd()).then(done, old); else old(); });
    const theme = $('#theme'), page = $('.sp'), say = () => { const n = this._night(); theme.setAttribute('aria-pressed', String(n)); theme.setAttribute('aria-label', n ? 'Switch to day' : 'Switch to night'); };
    say(); theme.addEventListener('click', () => {
      page.classList.add('sp-theming'); clearTimeout(t2); t2 = setTimeout(() => page.classList.remove('sp-theming'), 1450);
      root.dataset.theme = this._night() ? 'day' : 'night'; say(); try { localStorage.setItem('sp-theme', root.dataset.theme); } catch (_) {}
    });
    // Agents: the switch slides, then opens the version of the site written for them
    const sw = $('#built-for'), agents = (on) => { sw.setAttribute('aria-checked', String(on)); sw.querySelector('.thumb').className = 'thumb ' + (on ? 'agents' : 'humans'); sw.querySelectorAll('.lab').forEach((l, i) => l.classList.toggle('on', on === (i === 1))); };
    sw.addEventListener('click', () => { agents(true); setTimeout(() => { location.href = AGENTS; }, 380); });
    window.addEventListener('pageshow', () => agents(false));
  }
}
new Page().start();
