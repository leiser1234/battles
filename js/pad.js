/* The gamepad. Buttons are named as they are printed on a Switch-style pad (VOYEE), so what the screen says is what the player presses.
   Many of these pads tell the browser they are something else, so nothing is guessed: a short test asks for each button once and remembers what the pad really sends. */
(function (G) {
  const NIN = ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', 'Minus', 'Plus', 'LS', 'RS', 'Up', 'Down', 'Left', 'Right', 'Home'], XBX = ['A', 'B', 'X', 'Y', 'L', 'R', 'ZL', 'ZR', 'Minus', 'Plus', 'LS', 'RS', 'Up', 'Down', 'Left', 'Right', 'Home'];
  const SAY = { Plus: '+', Minus: '−', LS: 'Left stick press', RS: 'Right stick press', Up: 'D-pad up', Down: 'D-pad down', Left: 'D-pad left', Right: 'D-pad right' };
  const NAME = { LX: 'the left stick', LY: 'the left stick', RX: 'the right stick', RY: 'the right stick' };
  const dz = v => Math.abs(v || 0) < .16 ? 0 : (v - Math.sign(v) * .16) / .84, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  /* the test, in order: buttons, then a push of each stick */
  const ASK = ['A', 'B', 'X', 'Y', 'L', 'R', 'ZL', 'ZR', 'Minus', 'Plus', 'Up', 'Right', 'Down', 'Left', 'LS', 'RS', 'LX', 'LY', 'RX', 'RY'], AXIS = { LX: 1, LY: 1, RX: 1, RY: 1 }, LOOSE = { ZL: 1, ZR: 1, Up: 1, Right: 1, Down: 1, Left: 1 };
  const hat = v => Math.abs(v) <= 1.01 ? Math.round((v + 1) * 3.5) % 8 : -1;
  let cfg = { play: null, map: {}, nin: {}, turn: 1, invert: 0, rumble: 1, table: 0 }; try { cfg = Object.assign(cfg, JSON.parse(localStorage.getItem('rwc-pad') || '{}')); } catch (e) { }
  const P = G.Pad = {
    cfg, ASK, NAME, pad: null, used: cfg.play === 'pad', test: null, woke: false, now: {}, was: {}, lx: 0, ly: 0, rx: 0, ry: 0,
    save() { try { localStorage.setItem('rwc-pad', JSON.stringify(cfg)); } catch (e) { } },
    say: n => SAY[n] || n,
    names() { const id = this.pad.id; return (id in cfg.nin ? cfg.nin[id] : /057e|nintendo|switch|pro controller/i.test(id)) ? NIN : XBX; },
    known() { return !!this.pad && this.pad.id in cfg.map; },
    choose(p) { cfg.play = p; this.save(); this.used = p === 'pad'; this.now = this.was = {}; this.hd = {}; this.lx = this.ly = this.rx = this.ry = 0; }, // 'pad' or 'kb'
    get label() { return this.pad ? this.pad.id.replace(/\s*\(.*$/, '').trim().slice(0, 40) || 'Gamepad' : ''; },
    find() { let l = []; try { l = [...(navigator.getGamepads ? navigator.getGamepads() : [])]; } catch (e) { } const all = l.filter(q => q && q.connected && q.axes.length >= 2), std = all.filter(q => q.mapping === 'standard' || q.id in cfg.map), L = std.length ? std : all; if (this.test) return this.pad = all.find(q => q.index === this.test.index) || null; return this.pad = L.find(q => q.buttons.some(b => b.pressed)) || L.find(q => this.pad && q.index === this.pad.index) || L[0] || null; },
    /* one input, as the test found it: b a button, h one way on an eight-way hat, a an axis pushed toward s from its resting place r */
    val1(p, e) { if (!e) return 0; if (e.b !== undefined) { const q = p.buttons[e.b]; return q ? q.value || (q.pressed ? 1 : 0) : 0; } const v = p.axes[e.h === undefined ? e.a : e.h] || 0; if (e.h !== undefined) { const d = hat(v), k = Math.abs(d - e.d); return d >= 0 && Math.min(k, 8 - k) < 2 ? 1 : 0; } return clamp((v - e.r) / ((e.s > 0 ? 1 : -1) - e.r || 1), 0, 1); },
    stick(p, e, i) { return e && e.a !== undefined ? dz(clamp((p.axes[e.a] - e.r) * e.s, -1, 1)) : dz(p.axes[i]); },
    poll() { // read once a frame; hit(name) is true on the frame a button goes down
      this.was = this.now; const p = this.find(), none = () => { this.now = {}; this.lx = this.ly = this.rx = this.ry = 0; }; if (!p) { none(); this.dn = 0; return; }
      const dn = p.buttons.some(q => q.pressed); if (dn && !this.dn && !this.test) this.woke = true; this.dn = dn; if (this.test) { none(); this.learn(p); if (this.test) return; }
      if (!this.used && !this.live) { none(); return; } const o = {}, m = cfg.map[p.id], a = p.axes;
      if (m && m !== 'std') { for (const n of ASK) if (!AXIS[n] && m[n]) o[n] = this.val1(p, m[n]); this.lx = this.stick(p, m.LX, 0); this.ly = this.stick(p, m.LY, 1); this.rx = this.stick(p, m.RX, 2); this.ry = this.stick(p, m.RY, 3); }
      else { const n = this.names(); p.buttons.forEach((b, i) => { if (n[i]) o[n[i]] = b.value || (b.pressed ? 1 : 0); }); if (p.mapping !== 'standard' && a.length > 9 && Math.abs(a[9]) <= 1.01) { const d = hat(a[9]); o.Up = +(d === 7 || d <= 1); o.Right = +(d >= 1 && d <= 3); o.Down = +(d >= 3 && d <= 5); o.Left = +(d >= 5 && d <= 7); } this.lx = dz(a[0]); this.ly = dz(a[1]); this.rx = dz(a[2]); this.ry = dz(a[3]); }
      if (cfg.invert) this.ry = -this.ry; if (this.eat) { this.lx = this.ly = this.rx = this.ry = 0; if (Object.values(o).some(v => v > .3)) { this.now = this.was = {}; return; } this.eat = false; } this.now = o;
    },
    /* ---- the test ---- */
    begin() { const p = this.find(); if (!p) return false; this.test = { index: p.index, id: p.id, i: 0, map: {}, st: 'quiet', msg: '', since: performance.now(), last: null, base: null }; return true; },
    skip() { const t = this.test; if (t) { t.i++; t.msg = ''; t.st = 'quiet'; t.since = performance.now(); this.end(); } },
    back() { const t = this.test; if (t && t.i) { t.i--; delete t.map[ASK[t.i]]; t.msg = ''; t.st = 'quiet'; t.since = performance.now(); } },
    end() { const t = this.test; if (t.i < ASK.length) return; cfg.map[t.id] = t.map; this.save(); this.test = null; this.eat = true; this.live = true; this.missing = ASK.filter(n => !t.map[n]); if (this.onDone) this.onDone(); },
    plain() { const p = this.pad; if (p) { cfg.map[p.id] = 'std'; this.save(); } this.test = null; this.eat = true; }, // go without the test
    learn(p) {
      const t = this.test, now = performance.now(), ax = [...p.axes], bt = p.buttons.map(b => b.pressed || b.value > .5), n = ASK[t.i];
      if (t.st === 'quiet') { // wait until everything is let go and still
        const L = t.last, moved = !L || ax.some((v, i) => Math.abs(v - L.ax[i]) > .06) || bt.some((v, i) => v !== L.bt[i]); if (moved) t.since = now; t.last = { ax, bt }; const h = t.held, off = h && (h.b !== undefined ? bt[h.b] : h.h !== undefined ? hat(ax[h.h]) >= 0 && hat(t.rest[h.h]) < 0 : AXIS[t.hn] ? Math.abs(ax[h.a] - h.r) > .3 : Math.abs(ax[h.a] - t.peak) < .5); if (off) t.since = now;
        if (now - t.since < (t.base ? 130 : 350)) return; if (h && h.a !== undefined && !AXIS[t.hn]) h.r = ax[h.a]; t.held = null; t.rest = ax; t.base = bt; t.st = 'wait'; t.pend = null; return;
      }
      let e = null; const b = bt.findIndex((v, i) => v && !t.base[i]); if (!AXIS[n] && b >= 0) e = { b };
      else if (LOOSE[n] || AXIS[n]) { let k = -1, big = AXIS[n] ? .7 : .55; ax.forEach((v, i) => { if (Math.abs(t.rest[i]) > 1.01) { if (!AXIS[n] && hat(v) >= 0 && hat(v) % 2 === 0) e = e || { h: i, d: hat(v) }; return; } const d = Math.abs(v - t.rest[i]); if (d > big) { big = d; k = i; } }); if (!e && k >= 0) e = { a: k, s: Math.sign(ax[k] - t.rest[k]), r: t.rest[k] };
        if (e && !AXIS[n]) { t.pend = t.pend || now; if (now - t.pend < 110) return; } } // a trigger may send an axis first and its button a moment later
      if (!e) { t.pend = null; return; }
      const same = Object.keys(t.map).find(q => { const m = t.map[q]; return e.b !== undefined ? m.b === e.b : e.h !== undefined ? m.h === e.h && m.d === e.d : m.a === e.a && (AXIS[n] || m.s === e.s) && !(LOOSE[q] && AXIS[n]); }); t.held = e; t.hn = n; if (e.a !== undefined) t.peak = ax[e.a];
      if (same) t.msg = `Your gamepad sends the same signal for that as for ${NAME[same] || this.say(same)}.`; else { t.map[n] = e; t.i++; t.msg = ''; } t.st = 'quiet'; t.since = now; t.last = null; if (!same) this.end();
    },
    held(n) { return (this.now[n] || 0) > .4; }, val(n) { return this.now[n] || 0; }, hit(n) { return (this.now[n] || 0) > .5 && !((this.was[n] || 0) > .5); }, take(n) { const h = this.hit(n); if (h) this.was[n] = 1; return h; },
    /* a quick press or a held one, told apart when it is known which */
    press(n) { const h = this.hd || (this.hd = {}), t = performance.now(); if (this.hit(n)) { h[n] = t; return ''; } if (!h[n]) return ''; if (this.held(n)) { if (t - h[n] > 380) { h[n] = 0; return 'hold'; } return ''; } const d = t - h[n]; h[n] = 0; return d < 2000 ? 'tap' : ''; },
    rumble(s, ms) { if (!cfg.rumble || !this.used || !this.pad) return; try { const v = this.pad.vibrationActuator; if (v && v.playEffect) { const q = v.playEffect('dual-rumble', { duration: ms, strongMagnitude: clamp(s, 0, 1), weakMagnitude: clamp(s * .8, 0, 1) }); if (q && q.catch) q.catch(() => { }); } else if (this.pad.hapticActuators && this.pad.hapticActuators[0]) this.pad.hapticActuators[0].pulse(clamp(s, 0, 1), ms); } catch (e) { } },
    /* move the highlight between the buttons of whatever sheet is on top */
    nav(box, stick) {
      const L = [...box.querySelectorAll('button,a[href]')].filter(b => !b.disabled && b.offsetParent !== null); if (!L.length) return; if (!this.foc || !L.includes(this.foc)) { this.foc = L.find(b => b.classList.contains('go')) || L[0]; this.mark(true); }
      const t = performance.now(), s = stick ? [this.lx, this.ly] : [0, 0], big = Math.hypot(...s) > .55, go = big && !(this.nt > t); if (!big) this.nt = 0; let dx = (this.hit('Right') ? 1 : 0) - (this.hit('Left') ? 1 : 0), dy = (this.hit('Down') ? 1 : 0) - (this.hit('Up') ? 1 : 0); if (go) { this.nt = t + (this.nt ? 170 : 330); Math.abs(s[0]) > Math.abs(s[1]) ? dx = Math.sign(s[0]) : dy = Math.sign(s[1]); }
      if (dx || dy) { const r = this.foc.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; let b = null, bd = 1e9; for (const q of L) { if (q === this.foc) continue; const c = q.getBoundingClientRect(), X = clamp(x, c.left, c.right) - x, Y = clamp(y, c.top, c.bottom) - y, cx = c.left + c.width / 2 - x, cy = c.top + c.height / 2 - y, f = dx ? cx * dx : cy * dy, o = dx ? Math.abs(Y) : Math.abs(X); if (f < 6 || (dx && o > r.height)) continue; const d = f + o * 2.5; if (d < bd) { bd = d; b = q; } } if (b) { this.foc = b; this.mark(); } }
      if (stick && this.ry) box.scrollTop += this.ry * 16 * (cfg.invert ? -1 : 1); if (this.take('A')) { const b = this.foc; this.foc = null; this.mark(); b.click(); }
    },
    mark(still) { document.querySelectorAll('.pf').forEach(q => q.classList.remove('pf')); if (this.foc && this.used) { this.foc.classList.add('pf'); if (!still) this.foc.scrollIntoView({ block: 'nearest' }); } }
  };
})(window);
