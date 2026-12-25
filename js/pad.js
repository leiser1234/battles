/* The gamepad. Buttons are named as they are printed on a Switch-style pad (VOYEE), so what the screen says is what the player presses.
   Many of these pads tell the browser they are an Xbox one, so the letters cannot be guessed: one press of A settles it, and that is remembered. */
(function (G) {
  const NIN = ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', 'Minus', 'Plus', 'LS', 'RS', 'Up', 'Down', 'Left', 'Right', 'Home'], XBX = ['A', 'B', 'X', 'Y', 'L', 'R', 'ZL', 'ZR', 'Minus', 'Plus', 'LS', 'RS', 'Up', 'Down', 'Left', 'Right', 'Home'];
  const SAY = { Plus: '+', Minus: '−', LS: 'Left stick press', RS: 'Right stick press', Up: 'D-pad up', Down: 'D-pad down', Left: 'D-pad left', Right: 'D-pad right' };
  const dz = v => Math.abs(v || 0) < .16 ? 0 : (v - Math.sign(v) * .16) / .84, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  let cfg = { nin: {}, turn: 1, invert: 0, rumble: 1, table: 0 }; try { cfg = Object.assign(cfg, JSON.parse(localStorage.getItem('rwc-pad') || '{}')); } catch (e) { }
  const P = G.Pad = {
    cfg, pad: null, used: false, ask: false, now: {}, was: {}, lx: 0, ly: 0, rx: 0, ry: 0,
    save() { try { localStorage.setItem('rwc-pad', JSON.stringify(cfg)); } catch (e) { } },
    say: n => SAY[n] || n,
    names() { const id = this.pad.id; return (id in cfg.nin ? cfg.nin[id] : /057e|nintendo|switch|pro controller/i.test(id)) ? NIN : XBX; },
    known() { return !!this.pad && this.pad.id in cfg.nin; },
    swap() { if (!this.pad) return; cfg.nin[this.pad.id] = this.names() === XBX; this.save(); },
    find() { let l = []; try { l = [...(navigator.getGamepads ? navigator.getGamepads() : [])]; } catch (e) { } const all = l.filter(q => q && q.connected && q.axes.length >= 2), std = all.filter(q => q.mapping === 'standard'), L = std.length ? std : all; return this.pad = L.find(q => q.buttons.some(b => b.pressed)) || L.find(q => this.pad && q.index === this.pad.index) || L[0] || null; },
    poll() { // read once a frame; hit(name) is true on the frame a button goes down
      this.was = this.now; const p = this.find(); if (!p) { this.now = {}; this.lx = this.ly = this.rx = this.ry = 0; return; }
      const n = this.names(), o = {}; p.buttons.forEach((b, i) => { if (n[i]) o[n[i]] = b.value || (b.pressed ? 1 : 0); }); const a = p.axes;
      if (p.mapping !== 'standard' && a.length > 9 && Math.abs(a[9]) <= 1.01) { const d = Math.round((a[9] + 1) * 3.5); o.Up = +(d === 7 || d <= 1); o.Right = +(d >= 1 && d <= 3); o.Down = +(d >= 3 && d <= 5); o.Left = +(d >= 5 && d <= 7); } // a D-pad sent as an eight-way hat
      this.lx = dz(a[0]); this.ly = dz(a[1]); this.rx = dz(a[2]); this.ry = dz(a[3]) * (cfg.invert ? -1 : 1);
      const raw = p.buttons.findIndex((b, i) => i < 2 && b.pressed); if (this.ask) { if (raw < 0) this.clear = true; else if (this.clear) { cfg.nin[p.id] = raw === 1; this.ask = this.clear = false; this.save(); this.eat = true; if (this.onKnown) this.onKnown(); } this.now = {}; this.was = {}; this.lx = this.ly = this.rx = this.ry = 0; return; }
      if (this.eat) { if (raw >= 0) { this.now = this.was = {}; return; } this.eat = false; }
      this.now = o; if (Object.values(o).some(v => v > .5) || this.lx || this.ly || this.rx || this.ry) this.used = true;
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
