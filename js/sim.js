/* The battle rules. No drawing here: this file also runs by itself for automatic test battles. */
(function (G) {
  const T_ = G.Terrain ? { Terrain: G.Terrain, mulberry: G.mulberry, toLine: G.toLine } : require('./terrain.js');
  const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const wrap = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
  const WALL = { earth: 2.5, fleche: 1.7, rail: .6, stone: .6, fence: .45, log: 1.1, abatis: 1.6 }; // half the thickness of each kind of work, in yards
  const SIDE = { us: 'American', gb: 'British' }, INF = 1e9, FOE = { us: 'gb', gb: 'us' };

  function segGap(a, b) { // shortest distance between two unit fronts; also returns the point on b
    const A = a.ends(), B = b.ends(); let best = 1e9, px = b.x, pz = b.z;
    const pt = (x, z, S, flip) => { const dx = S[2] - S[0], dz = S[3] - S[1], L = dx * dx + dz * dz || 1, t = clamp(((x - S[0]) * dx + (z - S[1]) * dz) / L, 0, 1), qx = S[0] + dx * t, qz = S[1] + dz * t, d = Math.hypot(qx - x, qz - z); if (d < best) { best = d; if (flip) { px = x; pz = z; } else { px = qx; pz = qz; } } };
    pt(A[0], A[1], B); pt(A[2], A[3], B); pt(a.x, a.z, B); pt(B[0], B[1], A, 1); pt(B[2], B[3], A, 1); pt(b.x, b.z, A, 1);
    return { d: best, x: px, z: pz };
  }

  const pace_ = u => u.v < u.k.quick * 1.2;

  class Unit {
    constructor(sim, d, i) {
      Object.assign(this, { sim, id: d.id, side: d.side, name: d.name, short: d.short, kind: d.kind, role: d.role, look: d.look, note: d.note, src: d.src, flag: d.flag || 0, idx: i });
      this.k = sim.D.kinds[d.kind]; this.q = d.q || 1; this.n0 = d.n; this.x = d.x; this.z = d.z; this.h = d.h !== undefined ? d.h : d.side === 'us' ? 0 : PI; this.sp = this.k.sp * (d.open || 1); this.home = [d.x, d.z, this.h];
      this.form = d.form || (d.kind === 'rifle' ? 'open' : 'line'); this.formT = 0; this.ord = { type: 'hold' }; this.pend = null; this.state = 'ok'; // ok | rout | surr | gone
      this.fat = d.side === 'us' ? sim.D.fatigue.us : (sim.opt.rest ? sim.D.fatigue.gbRested : sim.D.fatigue.gb); if (d.fat !== undefined) this.fat = d.fat; if (d.kind === 'dragoon') this.fat *= .7;
      this.base = this.k.base * (d.kind === 'dragoon' || d.kind === 'gun' ? 1 : 1) * (.55 + .45 * this.q); if (sim.opt.odds === 'even' && sim.D.even) { const e = sim.D.even[d.side]; this.base += e[0]; this.q *= e[1]; } this.mor = this.morT = this.base; this.coh = 100; this.off = 1;
      this.hold = d.hold || this.k.hold; this.volleys = 0; this.shots = 0; this.ammo = d.ammo || (d.kind === 'gun' ? 40 : 24); this.cov = 0; this.balky = d.balky || 0; this.flee = d.flee; this.boat = d.boat; this.veil = d.veil; this.tgt = null; this.gap = 1e9; this.pt = [0, 0, 0, 0]; this.first = true; this.smoke = 0; this.strain = 0;
      this.killed = 0; this.wounded = 0; this.capt = 0; this.fled = 0; this.lossT = 0; this.v = 0; this.moving = 0; this.shot = 'ball'; this.relay = 0; this.plan = null; this.steady = 0; this.fireNow = 0; this.selT = i * .13; this.melee = null; this.owner = d.side; this.horsesDown = 0;
      this.cap = 0; this.shift = 0; this.tr = null; this.way = null; this.wayT = 0; this.sqT = i * .07; this.lag = 0; this.men = []; const R = sim.R;
      for (let m = 0; m < d.n; m++) this.men.push({ u: this, i: m, x: d.x, z: d.z, h: this.h, sx: 0, sd: 0, st: 0, v: 0, fireAt: 0, loadT: -99, loadD: 20, seed: R(), miss: 0, blood: 0, fall: 0, dir: 0, y: 0, horse: d.kind === 'dragoon' ? 1 : 0 });
      this.alive = this.men.slice(); this.layout(true); if (d.wake) this.formT = d.wake; if (d.arrive !== undefined) { this.later = d.arrive; this.state = 'gone'; }
    }
    get n() { return this.alive.length; }
    get ranks0() { return this.form === 'column' ? Math.max(1, Math.ceil(this.n / 6)) : this.form === 'open' ? 1 : this.k.ranks; }
    get ranks() { const r = this.ranks0; return this.cap ? Math.max(r, Math.ceil(this.n / this.cap)) : r; } // cap: the most files the ground lets through
    get spx() { return this.kind === 'gun' ? 1 : this.form === 'column' ? (this.kind === 'dragoon' ? 1.6 : .9) : this.form === 'open' ? (this.kind === 'dragoon' ? 3 : 2.1) : this.sp; }
    get files() { return Math.max(1, Math.ceil(this.n / this.ranks)); }
    get full() { return this.kind === 'gun' ? 6 : Math.max(2, Math.ceil(this.n / this.ranks0) * this.spx); }
    get width() { return this.kind === 'gun' ? 6 : Math.max(2, this.files * this.spx); }
    get depth() { return this.kind === 'gun' ? 5 : this.ranks * (this.kind === 'dragoon' ? 3.6 : 1.5); }
    ends() { const w = this.width / 2, c = Math.cos(this.h), s = Math.sin(this.h); const x = this.x + c * this.shift, z = this.z - s * this.shift; return [x - c * w, z + s * w, x + c * w, z - s * w]; }
    get active() { return this.state === 'ok' && this.n > 0; }
    get inf() { return this.kind !== 'dragoon' && this.kind !== 'gun'; }
    layout(snap) {
      if (this.kind === 'gun') { // crew posts around the gun
        const P = [[-1.25, -1.5], [1.25, -1.5], [-1.1, 1.1], [1.1, 1.1], [0, 3.2], [-2.1, 2.2], [2.5, 4.6], [-2.5, 5], [2.6, 7], [-2.4, 7.5], [.8, 8], [-.8, 6.4]];
        this.alive.forEach((m, i) => { const p = P[i % P.length]; m.post = i; m.sx = p[0]; m.sd = p[1]; if (snap) this.snap(m); }); this.relay = this.sim.t; return;
      }
      const c = Math.cos(this.h), s = Math.sin(this.h), rk = this.ranks, f = this.files, sx = this.spx, sd = this.kind === 'dragoon' ? 3.6 : this.form === 'column' ? 1.7 : 1.15;
      const L = this.alive; if (!snap && this.deep && this.tr && this.tr.length > 4) { // already in a deep column: keep each man near his rank
        for (const m of L) { let b = 1e9, k = 0; for (let i = 0; i < this.tr.length; i++) { const d = Math.hypot(m.x - this.tr[i][0], m.z - this.tr[i][1]); if (d < b) { b = d; k = i; } } const p = this.tr[k], a = this.tr[Math.max(0, k - 1)], e = this.tr[Math.min(this.tr.length - 1, k + 1)], dx = a[0] - e[0], dz = a[1] - e[1], l = Math.hypot(dx, dz) || 1; m.lz = -k; m.lx = ((m.x - p[0]) * dz - (m.z - p[1]) * dx) / l; }
        L.sort((a, b) => b.lz - a.lz); for (let r = 0; r * f < L.length; r++) { const g = L.slice(r * f, r * f + f).sort((a, b) => a.lx - b.lx), o = (g.length - 1) / 2; g.forEach((m, i) => { m.sx = this.shift + (i - o) * sx + (m.seed - .5) * (this.kind === 'militia' ? .3 : .08); m.sd = r * sd + (this.kind === 'militia' ? m.seed * .5 : 0); m.rank = r; }); } this.relay = this.sim.t; this.dirty = 0; return;
      }
      if (snap) L.forEach((m, i) => m.lx = i); else L.forEach(m => { const dx = m.x - this.x, dz = m.z - this.z; m.lx = dx * c - dz * s; m.lz = dx * s + dz * c; }); L.sort((a, b) => a.lx - b.lx);
      for (let i = 0, fi = 0; i < L.length; i += rk, fi++) { const g = L.slice(i, i + rk); if (!snap) g.sort((a, b) => b.lz - a.lz); g.forEach((m, r) => { m.sx = this.shift + (fi - (f - 1) / 2) * sx + (m.seed - .5) * (this.kind === 'militia' ? .3 : .08); m.sd = r * sd + (this.form === 'open' && rk < 3 ? (m.seed - .5) * 5 : (this.kind === 'militia' ? m.seed * .5 : 0)); m.rank = r; if (snap) this.snap(m); }); }
      this.relay = this.sim.t; this.dirty = 0;
    }
    snap(m) { const c = Math.cos(this.h), s = Math.sin(this.h); m.x = this.x + c * m.sx - s * m.sd; m.z = this.z - s * m.sx - c * m.sd; m.h = this.h; }
    get deep() { return this.kind !== 'gun' && this.depth > 9; }
    /* start the battle with fewer men: losses carried over from an earlier stage */
    trim(k) { k = Math.min(k, this.n - 4); if (k <= 0) return; this.alive.length -= k; this.men = this.alive.slice(); this.n0 = this.alive.length; this.layout(true); }
    place(x, z, h) { this.tr = null; this.way = null; this.cap = 0; this.shift = 0; this.x = x; this.z = z; if (h !== undefined) this.h = h; this.alive.forEach(m => this.snap(m)); }
  }

  class Sim {
    constructor(D, opt) {
      this.D = D; this.opt = Object.assign({ player: null, mode: 'hist', seed: 1, strength: 'babits', volleys: 2, brief: true, lines: 'hist', rest: false, scout: false, odds: 'real', initiative: true }, opt);
      this.R = T_.mulberry(this.opt.seed * 7919 + 17); this.T = this.opt.terrain || new T_.Terrain(D.ground); this.t = 0; this.ev = []; this.log = []; this.over = null; this.couriers = []; this.balls = []; this.flags = {}; this.decisions = [];
      const S = (D.strengths || {})[this.opt.strength] || { mil: 1, cav: 1 }; this.units = []; this.works = []; this.aim = D.aim || { us: 1, gb: 1 }; this.sight = D.sight || 640; this.foot = (x, z) => this.T.foot(x, z);
      for (const d0 of D.units) { const d = Object.assign({}, d0); if (d.side === 'us') { if (d.role === 'militia' || d.role === 'skirmish') d.n = Math.max(20, Math.round(d.n * (d.role === 'skirmish' ? Math.max(.5, S.mil) : S.mil))); if (d.kind === 'dragoon') d.n = Math.round(d.n * S.cav); } this.units.push(new Unit(this, d, this.units.length)); }
      this.by = {}; this.units.forEach(u => this.by[u.id] = u);
      this.gen = { us: { x: D.gen.us[0], z: D.gen.us[1] }, gb: { x: D.gen.gb[0], z: D.gen.gb[1] } }; this.seen = {}; this.brain = {};
      if (D.setup) D.setup(this);
      for (const s of ['us', 'gb']) if (this.opt.player !== s) this.brain[s] = new Brain(this, s);
      if (this.opt.drill) this.drill(); for (const u of this.units) this.fit(u, 1); this.look(1);
    }
    drill() { this.D.drill(this); }
    say(kind, text, u) { this.log.push({ t: this.t, kind, text, u: u && u.id }); this.ev.push({ e: 'log', kind, text, u }); }
    note(text) { this.decisions.push({ t: this.t, text }); }
    side(s) { return this.units.filter(u => u.owner === s); }
    foes(s) { return this.units.filter(u => u.side !== s); }
    /* ---- orders ---- */
    issue(units, o, from) { // from: the general's position. Near units hear him; the rest wait for a rider.
      const src = from || null; const out = [];
      for (const u of units) {
        if (!u.active) continue; const ord = Object.assign({}, o, o.offs ? { x: o.x + o.offs[u.id][0], z: o.z + o.offs[u.id][1] } : {}); delete ord.offs; if (o.spots) { const s = o.spots[u.id]; ord.x = s[0]; ord.z = s[1]; ord.h = s[2]; delete ord.spots; }
        const d = src ? Math.max(0, Math.hypot(u.x - src.x, u.z - src.z) - (this.opt.player ? u.width * .3 : 0)) : 0; this.couriers = this.couriers.filter(c => c.u !== u);
        if (!src || d < 60) { u.pend = null; if (src) { u.pend = { ord, at: this.t + .8 }; } else this.apply(u, ord); }
        else { const c = { x: src.x + 5 + out.length * 2.5, z: src.z + (u.owner === 'us' ? -2 : 2), u, ord, h: 0, v: 0, wait: 3 + this.R() * 2, side: u.owner, seed: this.R() }; this.couriers.push(c); u.pend = { ord, rider: c }; }
        out.push(u);
      } return out;
    }
    apply(u, o) {
      u.pend = null; if (!u.active) return; const T = this.T; if (u.balky && (o.type === 'move' || o.type === 'attack' || o.type === 'charge')) { const g = this.gen[u.owner]; if (Math.hypot(g.x - u.x, g.z - u.z) > 90 && this.R() < u.balky) { if (!(u.balkT > this.t)) { u.balkT = this.t + 60; this.say('warn', u.name + ' will not go forward without someone to lead them.', u); } return; } u.balky *= .4; }
      if (o.type === 'hold') { u.ord = { type: 'hold' }; u.steady = this.t + 40; u.hT = undefined; u.dirty = 9; return; }
      if (o.type === 'range') { u.hold = o.r; u.fireNow = 0; return; }
      if (o.type === 'form') { if (u.form !== o.form && u.kind !== 'gun') { u.form = o.form; u.formT = u.k.form * (o.form === 'column' ? .5 : 1); u.layout(); } return; }
      if (o.type === 'fire') { // after "hold your fire", every loaded piece goes off together on the word
        if (u.wait) { u.wait = 0; if (u.gap < 160) { u.hold = Math.max(u.hold, Math.min(160, u.gap + 12)); u.fireNow = 2; if (this.t - (u.lastF === undefined ? -99 : u.lastF) > u.k.reload) { u.pt.fill(this.t); u.heldT = this.t; } } return; } u.fireNow = 1; u.hold = Math.max(u.hold, 90); return; }
      if (o.type === 'still') { if (u.inf) { u.wait = this.t || .1; u.fireNow = 0; for (const m of u.alive) m.fireAt = 0; } return; }
      if (o.type === 'shot') { u.shot = o.shot; return; }
      if (o.type === 'about') { // face the enemy and give one volley together
        const f = this.nearest(u, 160); if (f) u.h = Math.atan2(f.pt.x - u.x, f.pt.z - u.z); u.ord = { type: 'hold' }; u.back = 0; u.layout(); u.fireNow = 2; u.hold = Math.max(35, Math.min(u.hold, 60)); u.pt.fill(this.t + 1.6); u.abT = this.t; u.coh = Math.max(u.coh, 70); u.steady = this.t + 25;
        this.ev.push({ e: 'about', u }); return;
      }
      if (o.type === 'fallback' && !o.x && !o.z && o.x !== 0) { const d = o.d || 100; o.x = u.x - Math.sin(u.h) * d; o.z = u.z - Math.cos(u.h) * d; if (T.wet(o.x, o.z) === 1) { const F = this.D.flee[u.side], q = Math.atan2((F.x === undefined ? u.x : F.x) - u.x, F.z - u.z); o.x = u.x + Math.sin(q) * d; o.z = u.z + Math.cos(q) * d; } }
      if (o.type === 'attack' || o.type === 'charge') { if (!o.tgt || !o.tgt.active) return; if (o.type === 'charge') { u.chargeT = this.t; u.shock = 0; u.wild = 0; } }
      if (o.type === 'charge' && this.D.refuse && this.D.refuse(this, u)) return;
      u.ord = Object.assign({ pace: 'common' }, o); u.hT = undefined; u.way = null; u.wayT = 0; u.about = 0; if (T.bh && u.ord.x !== undefined && !o.tgt) [u.ord.x, u.ord.z] = T.room(u.ord.x, u.ord.z, 2.2); if (o.path) o.path = o.path.map(p => p.slice()); u.back = o.type === 'fallback' ? 1 : 0; if (o.type !== 'fallback') u.plan = o.keep ? u.plan : null;
    }
    lineBroken(s) { const L = this.units.filter(u => u.side === s && (u.role === 'line' || u.role === 'main' || u.role === 'reserve')); let a = 0, b = 0; for (const u of L) { a += u.n0; if (u.state === 'ok' && u.mor > 32) b += u.n; } return b / a < .42; }
    nearest(u, max, f) { let best = null; for (const e of this.units) { if (e.side === u.owner || !(e.state === 'ok' || e.state === 'rout') || !e.n || (f && !f(e))) continue; if (Math.hypot(e.x - u.x, e.z - u.z) - (e.width + u.width) / 2 > max) continue; const g = segGap(u, e); if (g.d < max && (!best || g.d < best.d)) best = { u: e, d: g.d, pt: g }; } return best; }
    /* ---- sight ---- */
    look() {
      for (const s of ['us', 'gb']) {
        const eyes = this.units.filter(u => u.owner === s && u.active).map(u => [u.x, u.z, u.kind === 'dragoon' ? 2.6 : 1.7]); eyes.push([this.gen[s].x, this.gen[s].z, 2.7]);
        for (const e of this.units) { if (e.side === s) continue; const k = s + e.id; let v = false; if (e.state !== 'gone' && e.n) for (const p of eyes) { const d = Math.hypot(e.x - p[0], e.z - p[1]); if (d < (e.veil && s === 'us' ? e.veil : this.sight) && this.T.sees(p[0], p[1], e.x, e.z, p[2], e.kind === 'dragoon' ? 2.4 : 1.7)) { v = true; break; } }
          if (e.later !== undefined) { this.seen[k] = this.seen[k] || { now: false, t: -1, x: 0, z: 0, n: 0 }; continue; } const o = this.seen[k] || (this.seen[k] = { now: false, t: -1, x: 0, z: 0, n: 0 }); if (v && !o.now && o.t < 0 && this.t > 1 && this.opt.player === s) this.ev.push({ e: 'spot', u: e }); o.now = v; if (v) { o.t = this.t; o.x = e.x; o.z = e.z; o.h = e.h; o.n = e.n; } }
      }
      if (this.opt.scout && this.t < 1) for (const e of this.units) if (e.side === 'us' && this.seen['gb' + e.id]) { const o = this.seen['gb' + e.id]; o.t = 0; o.x = e.x + (this.R() - .5) * 30; o.z = e.z + (this.R() - .5) * 30; o.h = e.h; o.n = Math.round(e.n * (.8 + this.R() * .4) / 10) * 10; }
    }
    canSee(s, u) { return u.side === s || this.seen[s + u.id].now; }
    /* ---- harm ---- */
    hit(m, cause, dx, dz, own) {
      if (m.st) return; this.lastHit = this.t; const u = m.u, R = this.R;
      const nv = this.D.nerve && this.D.nerve[u.side]; if (nv && !own && R() > 1 / nv) { u.strain += u.kind === 'gun' ? .12 : 1; u.mor -= 105 / Math.max(40, u.n0) * (u.kind === 'dragoon' ? 1.5 : u.kind === 'gun' ? .4 : 1); u.coh -= 45 / Math.max(40, u.n0); u.lossT = this.t; return; } // where one figure is ten men, most near misses only shake a brigade
      u.alive.splice(u.alive.indexOf(m), 1); u.dirty++;
      const big = cause === 'ball', kill = R() < (this.D.mortal ? this.D.mortal[u.side] : big ? .6 : cause === 'sabre' ? .26 : .33); m.st = kill ? 1 : 2; m.fall = this.t; m.dir = Math.atan2(dx, dz); m.blood = .4 + R() * .6; m.crawl = !kill && R() < .55 ? 1 : 0; m.x0 = m.x; m.z0 = m.z; if (big && R() < .8) m.miss = [1, 2, 4, 8, 4, 8][R() * 6 | 0]; else if (cause === 'case' && R() < .15) m.miss = R() < .5 ? 1 : 4;
      if (kill) u.killed++; else u.wounded++; if (own) kill ? u.ownK = (u.ownK || 0) + 1 : u.ownW = (u.ownW || 0) + 1; if (m.horse) { if (R() < .45) { m.horse = 2; u.horsesDown++; } else m.horse = 3; m.hx = m.x; m.hz = m.z; m.hh = m.h; }
      this.ev.push({ e: 'hit', m, cause, dx, dz });
      const n0 = Math.max(40, u.n0); u.mor -= 100 / n0 * (u.kind === 'dragoon' ? 1.5 : u.kind === 'gun' ? .4 : 1.05); u.coh -= 45 / n0; u.lossT = this.t;
      if (R() < .045 * (cause === 'rifle' ? 2.2 : 1)) { u.off = Math.max(0, u.off - .2); u.mor -= 4; u.coh -= 8; }
      if (u.kind === 'gun') u.layout();
    }
    victim(t, x, z, h) { let b = null, bd = 1e9; const n = t.alive.length; if (!n) return null; const s = Math.sin(h), c = Math.cos(h); for (let i = 0; i < 5; i++) { const m = t.alive[this.R() * n | 0], dx = m.x - x, dz = m.z - z, lat = Math.abs(dx * c - dz * s) + (dx * s + dz * c) * .15; if (lat < bd) { bd = lat; b = m; } } return b; }
    shoot(u, m) { // one man's shot
      const t = u.tgt; if (this.D.misfire && this.R() < this.D.misfire[u.side]) { m.loadT = this.t; m.loadD = u.k.reload * 1.1; this.ev.push({ e: 'snap', m }); return; } m.loadT = this.t; m.loadD = u.k.reload * (.85 + m.seed * .5) * (1 + u.fat * .004); u.shots++; u.smoke = Math.min(1, u.smoke + 1.1 / Math.max(40, u.n)); this.ev.push({ e: 'shot', m, w: u.k.weapon }); if (!t || !t.n) return;
      const d = Math.max(3, u.gap + (m.sd || 0)), rifle = u.k.weapon === 'rifle'; let p = rifle ? .062 * Math.exp(-d / 170) : .115 * Math.exp(-d / 40);
      p *= (.5 + .5 * u.coh / 100) * (1 - u.fat * .0035) * (1 - .4 * u.smoke) * (u.kind === 'militia' ? .85 : 1) * u.q * this.aim[u.side] * (1 - t.cov) * (1 + u.cov * .45); if (m.vol && u.cov && d < 60) p *= 1.9; m.vol = 0; // the first volley from behind a wall is aimed and rested
      if (u.heldT !== undefined && this.t - u.heldT < 4) p *= 1.2; if (u.abT !== undefined && this.t - u.abT < 6) p *= t.coh < 65 ? 2.2 : 1.25; // muskets held for one close, aimed volley
      p *= (t.form === 'open' ? .5 : t.form === 'column' ? 1.2 : 1) * (t.kind === 'dragoon' ? 1.25 : t.kind === 'gun' ? .35 : 1); if (t.state === 'rout') p *= .5;
      if (this.R() < p) { const v = this.victim(t, m.x, m.z, m.h); if (v) this.hit(v, u.k.weapon, v.x - m.x, v.z - m.z); }
    }
    cannon(u, aim) { // aim: {h, r} heading and range; canister inside about 200 yards
      const R = this.R, F = u.gunPos ? u.gunPos() : u, h = aim.h + (aim.exact ? 0 : (R() - .5) * .022), kind = u.shot === 'case' ? 'case' : 'ball'; u.shots++; u.ammo--; u.fired = this.t; u.smoke = Math.min(1, u.smoke + .5);
      const s = Math.sin(h), c = Math.cos(h), x = u.x + s * 2, z = u.z + c * 2; this.ev.push({ e: 'cannon', u, x, z, h, kind }); let n = 0;
      if (kind === 'case') { for (let i = 0; i < 44; i++) { if (this.D.wetCase && R() < this.D.wetCase[u.owner]) continue; const a = h + (R() + R() - 1) * .12, r = 230 * (.25 + R() * .75); n += this.ray(x, z, a, 8, r, .55, 1, 'case'); } }
      else { const graze = Math.max(30, aim.r * (aim.exact ? 1 : .8 + R() * .2)); // first graze a little short, then it skips through
        const b = { x, z, h, d: 0, graze, v: 260, e: 1, max: Math.min(900, graze + 330), y: 1, hits: 0, u }; this.balls.push(b); }
      return n;
    }
    ray(x, z, h, a, b, w, pierce, cause) { const s = Math.sin(h), c = Math.cos(h); let best = []; for (const u of this.units) { if (!u.n || u.state === 'gone') continue; const dx0 = u.x - x, dz0 = u.z - z, al0 = dx0 * s + dz0 * c, R0 = u.width / 2 + u.depth + 12; if (al0 < a - R0 || al0 > b + R0 || Math.abs(dx0 * c - dz0 * s) > R0) continue; for (const m of u.alive) { const dx = m.x - x, dz = m.z - z, al = dx * s + dz * c; if (al < a || al > b) continue; if (Math.abs(dx * c - dz * s) < w * (m.horse ? 1.6 : 1)) best.push([al, m]); } } best.sort((p, q) => p[0] - q[0]); let n = 0; for (const [, m] of best) { if (n >= pierce) break; if (cause === 'case' && this.R() < .35) continue; if (m.u.cov && this.R() < m.u.cov * .92) { if (cause === 'ball') break; continue; } this.hit(m, cause, s, c); n++; } return n; }
    rout(u) {
      if (u.state !== 'ok') return; u.wait = 0; const led = u.led !== undefined && this.t - u.led < 12; u.led = undefined; u.state = 'rout'; u.routT = this.t; if (u.kind === 'gun') { u.gx = u.x; u.gz = u.z; } u.back = 0; u.ord = { type: 'hold' }; u.pend = null; u.melee = null; this.couriers = this.couriers.filter(c => c.u !== u);
      if (!u.broke) this.say(u.side === this.opt.player ? 'bad' : 'good', u.name + (u.kind === 'dragoon' ? ' break and ride for the rear.' : ' break and run.'), u); u.broke = (u.broke || 0) + 1; this.ev.push({ e: 'rout', u });
      for (const f of this.units) if (f.side === u.side && f !== u && f.active && Math.hypot(f.x - u.x, f.z - u.z) < 110) f.mor -= (this.D.shake ? this.D.shake(this, u, f) : 7 * (1 - f.cov * .6)) * (led ? 1.6 : 1); if (led) this.ev.push({ e: 'ledback', u });
      if (u.kind === 'gun' && this.nearest(u, 170, e => e.state === 'ok' && e.kind !== 'gun')) this.gunTake(u);
    }
    gunTake(u) { if (u.taken) return; const f = this.nearest(u, 60, e => e.inf); u.taken = f ? f.u.side : FOE[u.side]; if (u.gx === undefined) { u.gx = u.x; u.gz = u.z; } this.say(u.side === this.opt.player ? 'bad' : 'good', (this.D.gunName || 'A 3-pounder') + ' is taken.', u); this.ev.push({ e: 'gun', u }); }
    surrender(u, frac) { const k = Math.min(u.n, Math.max(1, Math.ceil(frac))); for (let i = 0; i < k; i++) { const m = u.alive.pop(); if (!m) break; m.st = 3; m.fall = this.t; u.capt++; } u.dirty++; if (!u.n) { u.state = 'surr'; if (u.kind === 'gun') this.gunTake(u); } }
    /* ---- main step ---- */
    step(dt) {
      if (this.over) dt *= 1; this.t += dt; const t = this.t;
      if (!(this.lookT > t)) { this.lookT = t + .9; this.look(); }
      for (const s in this.brain) if (!this.over) this.brain[s].step(dt); if (!(this.tickT > t)) { this.tickT = t + 1; for (const u of this.units) if (u.later !== undefined && t >= u.later) this.arrive(u); if (this.D.tick && !this.over && !this.opt.drill) this.D.tick(this); }
      for (const u of this.units) if (u.state === 'ok') this.think(u, dt); else if (u.state === 'rout') this.flee(u, dt);
      for (const u of this.units) this.men(u, dt);
      this.ride(dt); this.fly(dt); if (this.opt.player) this.peril(dt);
      if (!(this.endT > t)) { this.endT = t + 2; if (!this.over && !this.opt.drill) { this.judge(); } }
    }
    arrive(u) { delete u.later; u.came = this.t; u.state = 'ok'; this.say(u.side === this.opt.player ? 'good' : 'info', u.name + (u.boat ? ' have landed.' : ' have come up.'), u); this.ev.push({ e: 'come', u }); if (this.D.onArrive) this.D.onArrive(this, u); }
    think(u, dt) {
      const t = this.t, R = this.R, k = u.k; if (u.pend && u.pend.at && t >= u.pend.at) this.apply(u, u.pend.ord);
      u.smoke = Math.max(0, u.smoke - dt / 45);
      if (t > u.selT) { u.selT = t + .7; const f = this.nearest(u, u.kind === 'gun' ? 480 : 320, e => this.canSee(u.owner, e) && (e.state === 'ok' || u.kind !== 'gun')); u.near = f; u.gap = f ? f.d : 1e9; let g = f; if (g && g.u.state === 'rout') { const h = this.nearest(u, u.hold + 20, e => e.state === 'ok' && this.canSee(u.owner, e)); if (h) g = h; } if (this.D.los && g && u.kind !== 'dragoon' && !this.T.sees(u.x, u.z, g.pt.x, g.pt.z, 1.75, 1.8)) { const h = this.nearest(u, u.hold + 20, e => e.state === 'ok' && this.canSee(u.owner, e) && this.T.sees(u.x, u.z, e.x, e.z, 1.75, 1.8)); g = h; } u.tgt = g ? g.u : null; if (!g) u.gap = f ? f.d : 1e9; this.shelter(u); if (g) { u.gap = g.d; u.aimP = g.pt; } this.mood(u); }
      const near = u.near, gap = near ? near.d : 1e9;
      // morale drifts toward its present level; shocks come off at once
      u.mor += clamp(u.morT - u.mor, -1.4 * dt, (gap > 130 ? 1.6 : .5) * dt); u.mor = clamp(u.mor, 0, 100); u.coh = clamp(u.coh, 0, 100);
      if (u.giveUp) { this.surrender(u, u.n * dt * .12 + .3); return; }
      if (u.mor < k.brk) { if (u.inf && gap < 32 && near.u.active && u.fat > 34 && R() < (this.D.yield ? this.D.yield[u.side][0] : 0)) { this.startSurr(u); } else this.rout(u); return; }
      if (u.kind === 'gun' && near && near.u.active && near.u.kind !== 'gun' && gap < 5) { if (R() < dt * .5) { this.surrender(u, 99); return; } }
      // plan: so many volleys, then fall back
      if (u.plan && u.ord.type === 'hold') { const near2 = gap < u.plan.near; if (u.volleys >= u.plan.n || (near2 && near.u.active)) { const p = u.plan; u.plan = null; this.say('info', u.name + (u.volleys >= p.n ? ' have given their volleys and fall back.' : ' fall back as the enemy closes.'), u); this.apply(u, { type: 'fallback', x: p.to[0], z: p.to[1], pace: p.pace }); u.retired = t; u.planned = 1; } }
      this.move(u, dt); if (u.state !== 'ok') return; this.fire(u, dt); this.fight(u, dt);
      if (u.dirty > 3 && t - u.relay > (u.dirty > 8 ? 2 : 5)) u.layout();
    }
    /* do men with powder behind this wall keep the attacker outside it? */
    kept(u, e) { if (!e.cov || e.cov < .35 || e.ammo <= .6 || e.state !== 'ok' || !e.wk) return false; const f = this.fort; if (f && e.cov > .7) return Math.max(Math.abs(u.x - f.x), Math.abs(u.z - f.z)) > 22; const w = e.wk, dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], s = (x, z) => (x - w.a[0]) * dz - (z - w.a[1]) * dx; return s(u.x, u.z) * s(e.x, e.z) < 0 && Math.abs(s(u.x, u.z)) / Math.hypot(dx, dz) > .8; }
    shelter(u) { // which wall, if any, this unit is behind
      u.cov = 0; u.wk = null; if (u.kind === 'dragoon' || u.state !== 'ok') return; for (const w of this.works) { const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], L = Math.hypot(dx, dz) || 1, t = ((u.x - w.a[0]) * dx + (u.z - w.a[1]) * dz) / (L * L); if (t < -.12 || t > 1.12) continue; const off = ((u.x - w.a[0]) * dz - (u.z - w.a[1]) * dx) / L; if (Math.abs(off) < 7 && w.cover > u.cov) { u.cov = w.cover; u.wk = w; } }
      if (u.kind === 'gun') u.cov *= .8;
    }
    atWall(x, z) { let b = 1e9, W = null; for (const w of this.works) { if (w.k === 'trees') continue; const d = T_.toLine([w.a, w.b], x, z)[0]; if (d < b) { b = d; W = w; } } return b < 5 ? W : null; }
    startSurr(u) { if (u.giveUp) return; u.giveUp = 1; this.say(u.side === this.opt.player ? 'bad' : 'good', u.name + ' ground their arms and ask for quarter.', u); this.ev.push({ e: 'surr', u }); }
    mood(u) { // where morale is heading
      const g = this.gen[u.owner], gd = Math.hypot(g.x - u.x, g.z - u.z), loss = 1 - (u.n - u.strain) / u.n0; if (u.strain && this.t - u.lossT > 60) u.strain *= .996; let m = u.base - loss * 62 - u.fat * .2 + (gd < 70 ? 9 : 0) - (1 - u.off) * 14, sup = 0, flank = 0;
      for (const e of this.units) { if (e === u || !e.n) continue; const d = Math.hypot(e.x - u.x, e.z - u.z); if (d > 170) continue;
        if (e.side === u.side) { if (e.state === 'ok' && u.inf && e.inf && this.opt.player !== u.side && !u.back && !e.back && u.idx > e.idx) { const c = Math.cos(u.h), s = Math.sin(u.h), dx = e.x - u.x, dz = e.z - u.z, la = dx * c - dz * s, de = Math.abs(dx * s + dz * c), ov = (u.width + e.width) / 2 + 3 - Math.abs(la); if (ov > 0 && de < 9 && !u.melee) { const k = Math.min(1.6, ov * .1) * (la > 0 ? -1 : 1); if (!this.T.bh || this.T.gap(u.x + c * k, u.z - s * k) > 1.6) { u.x += c * k; u.z -= s * k; } } } if (e.state === 'ok' && d < 110) sup += 2.5; else if ((e.state === 'rout' || e.giveUp) && d < 100) m -= 6; }
        else if (e.state === 'ok' && d < 110 + e.width / 2) { const a = Math.abs(wrap(Math.atan2(e.x - u.x, e.z - u.z) - u.h)); if (a > 1.25 && d < 95 + u.width * .3) flank += (a > 2 ? 17 : 10) * (e.kind === 'dragoon' ? 1.2 : 1) * Math.min(1, e.n / 60); } }
      m += Math.min(7, sup) - Math.min(38, flank) * (u.form === 'open' ? .7 : 1) * (u.cov > .7 ? .2 : 1 - u.cov * .5) + u.cov * 22; if (u.ammo <= 0 && u.inf && u.near && u.near.d < 150) m -= 20; u.flankP = flank; if (u.ord.type === 'charge') m += 8; if (u.led !== undefined && this.t - u.led < 2) m += 7; if (u.ord.type === 'fallback') m -= 3;
      u.morT = clamp(m, 0, 100);
    }
    move(u, dt) {
      const o = u.ord, T = this.T, k = u.k, t = this.t; if (u.formT > 0) u.formT -= dt; u.v = 0;
      let dx = 0, dz = 0, dist = 0, stop = 1.2, pace = o.pace || 'common', near = u.near;
      if (o.type === 'attack' || o.type === 'charge') {
        const e = o.tgt; if (!e || e.state === 'gone' || e.state === 'surr' || !e.n || e.giveUp || (o.type === 'attack' && e.state === 'rout')) { u.ord = { type: 'hold' }; u.tail = t; return; }
        if (!(u.segT > t)) { u.segT = t + .4; u.seg = segGap(u, e); } const g = u.seg; let gx = o.type === 'charge' && u.width > e.width * 1.5 ? e.x : g.x, gz = o.type === 'charge' && u.width > e.width * 1.5 ? e.z : g.z; if (g.d < 45 && o.type === 'charge') { gx = (gx + e.x) / 2; gz = (gz + e.z) / 2; }
        dx = gx - u.x; dz = gz - u.z; dist = Math.max(0, g.d); if (o.type === 'attack') { stop = o.range || Math.min(48, u.hold); if (u.kind === 'gun') stop = 230; } else { stop = .8; const rn = g.d < (u.kind === 'dragoon' ? 110 : 45) && (u.runS || 0) < (u.kind === 'dragoon' ? 60 : 24); pace = rn ? 'run' : 'quick'; if (rn) u.runS = (u.runS || 0) + dt;
          if (e.back || e.state === 'rout') { const chased = t - u.chargeT; if (u.inf && !(u.blkT > t)) { u.blkT = t + 1; const b = this.nearest(u, 52, q => q !== e && q.state === 'ok' && q.inf && !q.back && Math.abs(wrap(Math.atan2(q.x - u.x, q.z - u.z) - u.h)) < 1.2); if (b || (u.wild && chased > 26)) { u.wild = 0; this.apply(u, { type: 'hold' }); return; } } } }
        const kept = o.type === 'charge' && this.kept(u, e); if (kept) stop = 3.4;
        if (dist <= stop) { if (o.type === 'attack' && u.form === 'column' && u.n > 20 && o.form !== 'column') { u.form = 'line'; u.formT = k.form * .5; u.layout(); return; } if (o.type === 'attack') { const w = wrap(Math.atan2(dx, dz) - u.h); this.turn(u, w, dt, .6); } else { u.ord.contact = 1; const w = wrap(Math.atan2(e.x - u.x, e.z - u.z) - u.h); this.turn(u, w, dt, .8); if (!kept && (!T.bh || T.gap(u.x + Math.sin(u.h), u.z + Math.cos(u.h)) > .8)) { u.x += Math.sin(u.h) * dt * .6; u.z += Math.cos(u.h) * dt * .6; } } return; }
      } else if (o.type === 'move' || o.type === 'fallback') { if (o.path && o.path.length) { const p = o.path[0]; dx = p[0] - u.x; dz = p[1] - u.z; dist = Math.hypot(dx, dz); if (dist < 11) o.path.shift(); dist = Math.max(dist, 60); } else { dx = o.x - u.x; dz = o.z - u.z; dist = Math.hypot(dx, dz); } if (dist < stop) { const h = o.h !== undefined ? o.h : u.about ? u.h0 : undefined; u.about = 0; u.ord = { type: 'hold' }; u.back = 0; if (h !== undefined) u.hT = h; if (u.form === 'column' && o.form !== 'column') { if (h !== undefined) { u.h = h; u.hT = undefined; } u.form = 'line'; u.formT = k.form; u.layout(); } this.ev.push({ e: 'arrive', u }); return; } }
      else { // holding: finish the wheel, or bring the front round to a close enemy
        if (u.hT !== undefined) { const w = wrap(u.hT - u.h); if (Math.abs(w) < .02) u.hT = undefined; else this.turn(u, w, dt, 1); }
        else if (u.tgt && u.gap < Math.max(110, u.hold) && u.kind !== 'gun') { const w = wrap(Math.atan2(u.aimP.x - u.x, u.aimP.z - u.z) - u.h); if (Math.abs(w) > .35 && Math.abs(w) < 2) this.turn(u, w * .8, dt, .5); }
        else if (u.kind === 'gun' && u.tgt && !u.manual) { const w = wrap(Math.atan2(u.tgt.x - u.x, u.tgt.z - u.z) - u.h); if (Math.abs(w) < 1.2) this.turn(u, w, dt, .4); }
        return;
      }
      if (u.formT > 0 && u.kind !== 'gun') return; if (u.kind === 'gun') { if (!u.limber) { u.limber = 1; u.limT = t + (k.lim || 45); } if (u.limT > t) return; }
      const w8 = this.steer(u, u.x + dx, u.z + dz, dt); if (w8) { dx = w8[0] - u.x; dz = w8[1] - u.z; dist = Math.max(20, u.togo);
        if (u.wet && u.form !== 'column' && u.n > 20 && u.kind !== 'gun' && !(near && near.d < 90)) { u.form = 'column'; u.formT = k.form * .3; u.h = Math.atan2(dx, dz); u.layout(); u.forded = 1; return; } // over a ford or bridge in column
        if (u.back && !u.about && u.togo > 30) { u.about = 1; u.h0 = u.h; } }
      else if (u.forded && !u.wet) { u.forded = 0; if (u.form === 'column' && o.form !== 'column' && dist < 170) { u.form = 'line'; u.formT = k.form * .7; u.h = Math.atan2(dx, dz); u.layout(); return; } }
      let dir = Math.atan2(dx, dz); if (!w8 && T.wt[T.at(u.x + Math.sin(dir) * 7, u.z + Math.cos(dir) * 7)] === 1 && !T.wt[T.at(u.x, u.z)]) { for (const q of [.5, -.5, 1, -1, 1.5, -1.5]) if (T.wt[T.at(u.x + Math.sin(dir + q) * 8, u.z + Math.cos(dir + q) * 8)] !== 1) { dir += q; break; } } const rel = wrap(dir - u.h); if (u.back && u.inf && near && near.d < 45 && near.u.active && k.dis < .7) pace = 'run'; let v = Math.min(k[pace] || k.common, o.cap || 99); v *= T.drag(u.x + Math.sin(dir) * 3, u.z + Math.cos(dir) * 3) * (1 - u.fat * .0028); if (u.form === 'column') v *= 1.12; if (this.works.length) { const w = this.atWall(u.x + Math.sin(dir) * 2, u.z + Math.cos(dir) * 2); if (w) { v *= .45; if (u.coh > 45) u.coh -= dt * 5; } }
      if (u.lag > 5) v *= u.lag > 11 ? .3 : .65; // the head of a column waits for its tail
      if (u.back && !u.about) { /* the men turn about and walk; the unit keeps its front in mind */ }
      else if (Math.abs(rel) > .85 && dist > (u.kind === 'dragoon' ? 14 : 40)) { if (u.form === 'line' && dist > 90 && u.kind !== 'gun' && Math.abs(rel) > 1.1 && o.type === 'move' && !(near && near.d < 70)) { u.form = 'column'; u.formT = k.form * .35; u.h = dir; u.layout(); return; } this.turn(u, rel, dt, u.kind === 'dragoon' ? 3 : 1.1); v *= Math.abs(rel) > 1.3 ? .15 : .5; }
      else if (dist > 12) this.turn(u, rel, dt, .55);
      // close friends slow a line down a little so units do not stack
      const dq = Math.hypot(dx, dz), sp = w8 ? Math.min(v * dt, dq) : v * dt; u.x += Math.sin(dir) * sp; u.z += Math.cos(dir) * sp; if (T.bh) T.push(u, 1.2); u.v = v; u.dir = dir; u.moving = t; this.trail(u);
      const f = v > k.quick * 1.15 ? .17 : v > k.common * 1.1 ? .032 : .008; u.fat = clamp(u.fat + f * dt * (u.kind === 'dragoon' ? .6 : 1), 0, 100);
      const rough = Math.min(.6, 1 - T.drag(u.x, u.z)), floor = v > k.quick * 1.15 ? 35 : 78; if (u.coh > floor || (rough > .1 && u.coh > 40)) u.coh -= dt * ((v > k.quick * 1.15 ? 1.5 : .12) + rough * 2.6) * (1.4 - k.dis * .7);
      // men who think they have won outrun their officers
      if (u.inf && !this.D.skirmish && near && near.u.active && near.u.back && near.d < 85 && t > u.steady && u.ord.type !== 'fallback' && (k.dis * u.q < .95)) { if (this.R() < dt * .035 * (1.25 - k.dis * u.q) * 2) { this.apply(u, { type: 'charge', tgt: near.u }); u.wild = 1; if (!this.flags['wild' + u.id]) { this.flags['wild' + u.id] = 1; this.say(u.side === this.opt.player ? 'warn' : 'info', u.name + ' break ranks to chase the retreating line.', u); } } }
    }
    /* Which way to go: null when the straight way is open, or the next turning point round the houses and water. */
    steer(u, X, Z) {
      const T = this.T, t = this.t; if (!T.bh && !T.cross.length && T.def.sea === undefined) return null; const w = u.way;
      if (w && Math.hypot(w[0][0] - u.x, w[0][1] - u.z) < 1.5) { w.shift(); if (!w.length) u.way = null; }
      if (t > u.wayT) { u.wayT = t + .9 + u.idx * .01; const r = u.kind === 'gun' ? 3 : 3.2, e = u.way && u.way[u.way.length - 1];
        if (T.walk(u.x, u.z, X, Z, r)) u.way = null; else if (!u.way || Math.hypot(u.wx - X, u.wz - Z) > 14 || t > u.wayR) { u.way = T.route(u.x, u.z, X, Z, r); u.wx = X; u.wz = Z; u.wayR = t + 12; if (!u.way) u.wayT = t + 6; } else while (u.way.length > 1 && T.walk(u.x, u.z, u.way[1][0], u.way[1][1], r)) u.way.shift();
        u.togo = 0; u.wet = 0; if (u.way) { let a = [u.x, u.z]; for (const p of u.way) { const d = Math.hypot(p[0] - a[0], p[1] - a[1]); if (!u.wet) for (let i = 0; i <= d; i += 4) if (T.wt[T.at(a[0] + (p[0] - a[0]) * i / d, a[1] + (p[1] - a[1]) * i / d)]) { u.wet = 1; break; } u.togo += d; a = p; } } }
      return u.way ? u.way[0] : null;
    }
    wayTo(u, o) { // the road a unit will take, for the command table; worked out afresh about once a second
      const T = this.T, x = o.tgt ? o.tgt.x : o.x, z = o.tgt ? o.tgt.z : o.z; if (x === undefined || (!T.bh && !T.cross.length && T.def.sea === undefined)) return null; const c = u.see; if (c && Math.hypot(c.x - x, c.z - z) < 6 && Math.hypot(c.a - u.x, c.b - u.z) < 6) return c.w;
      const w = T.walk(u.x, u.z, x, z, 3.2) ? null : T.route(u.x, u.z, x, z, 3.2); u.see = { x, z, a: u.x, b: u.z, w }; return w;
    }
    /* the ground a unit's leader has walked, a point every yard, so a deep column can follow him round corners */
    trail(u) {
      if (!u.tr) { u.tr = []; const s = Math.sin(u.h), c = Math.cos(u.h), n = Math.min(230, u.depth + 12); for (let i = 0; i <= n; i++) u.tr.push([u.x - s * i, u.z - c * i]); return; }
      const L = u.tr; let a = L[0], d = Math.hypot(u.x - a[0], u.z - a[1]); if (d > 12) { u.tr = null; return; } while (d >= 1) { a = [a[0] + (u.x - a[0]) / d, a[1] + (u.z - a[1]) / d]; L.unshift(a); d -= 1; } if (L.length > 240) L.length = 240;
    }
    /* Look ahead and to both sides: how wide a front will the ground let through here? A line first slides sideways to miss a house,
       then drops its outer files to the rear; it opens out again once the ground does. */
    squeeze(u) {
      const T = this.T, t = this.t; if (u.kind === 'gun' || t < u.sqT) return; u.sqT = t + .5; const mv = t - u.moving < .6; if (!mv && !u.cap && !u.shift) { u.nb = null; if (u.fitted || T.bh) this.hood(u); return; }
      this.hood(u); const full = u.full, W = full / 2, dir = mv && (!u.back || u.about) ? u.dir : u.h; let l = W, r = W; const water = T.cross.length || T.def.sea !== undefined;
      if (u.nb || water) { let x = u.x, z = u.z, a = dir, k = 0, g = mv ? Math.min(30, 6 + W * .8) : 0; const w = mv && u.way;
        for (let d = 0; d <= g; d += 3) { if (d) { if (w && k < w.length) { const e = Math.hypot(w[k][0] - x, w[k][1] - z); if (e < 3) { k++; } if (k < w.length) a = Math.atan2(w[k][0] - x, w[k][1] - z); } x += Math.sin(a) * 3; z += Math.cos(a) * 3; } const c = Math.cos(a), s = Math.sin(a), ease = Math.max(0, d - 5) * .8;
          for (let q = 1; q < l - ease; q += .7) if (T.solid(x - c * q, z + s * q, .7)) { l = Math.min(l, q - .4 + ease); break; } for (let q = 1; q < r - ease; q += .7) if (T.solid(x + c * q, z - s * q, .7)) { r = Math.min(r, q - .4 + ease); break; } } }
      // nobody opens out until the rear has cleared the narrow place too
      const H = u.nar = u.nar || []; if (mv) { H.push([t, l, r]); const back = u.depth / Math.max(.6, u.v) + 2; while (H.length && H[0][0] < t - back) H.shift(); for (const e of H) { l = Math.min(l, e[1]); r = Math.min(r, e[2]); } }
      const room = l + r, sp = u.spx; let cap = 0, sh = 0; if (room < full - .5) { cap = Math.max(u.kind === 'dragoon' ? 2 : 4, Math.floor(room / sp) + 1); sh = (r - l) / 2; } else { sh = clamp(0, W - l, r - W); if (Math.abs(sh) < .3) sh = 0; }
      const f0 = Math.ceil(u.n / u.ranks0); if (cap >= f0) cap = 0; const now = u.cap || f0, want = cap || f0; let re = false; if (want < now || want > now + 2 && t - u.relay > 3 || (!cap && u.cap && t - u.relay > 3)) { u.cap = cap; re = true; }
      if (Math.abs(sh - u.shift) > .6 || (!sh && u.shift)) { const st = clamp(sh - u.shift, -3, 3); u.shift += st; if (!re) for (const m of u.alive) m.sx += st; } if (re) u.layout();
    }
    hood(u) { // the houses close enough to matter to this unit's men
      const T = this.T; u.nb = null; if (!T.bh) return; const R = u.full / 2 + 14, D = u.depth + 14, L = []; for (const b of T.builds) { const r = Math.hypot(b.w, b.d) / 2; if (Math.hypot(b.x - u.x, b.z - u.z) < Math.max(R, D) + r) L.push(b); } if (L.length) u.nb = L;
    }
    turn(u, w, dt, m) { const v = u.k.quick * m, r = clamp(v / Math.max(3, u.width / 2), .02, u.kind === 'dragoon' ? 1.6 : .7); u.h = wrap(u.h + clamp(w, -r * dt, r * dt)); }
    fire(u, dt) {
      const t = this.t, k = u.k; if (u.runS && pace_(u)) u.runS = Math.max(0, u.runS - dt * .5); if (u.v < .05 && !u.melee) { u.fat = Math.max(0, u.fat - .012 * dt); if (u.gap > 25) u.coh = Math.min(100, u.coh + dt * (u.gap > 120 ? 2.6 : 1.1) * (.5 + k.dis * .7)); }
      if (u.kind === 'dragoon' || u.melee) return;
      if (u.kind === 'gun') { this.serve(u, dt); return; }
      if (u.v > .05 || u.formT > 0 || u.ammo <= 0) return; const e = u.tgt; if (!e || !e.n) return;
      if (u.wait) { // told to hold their fire: steady men wait for the word, raw ones may not
        if (t - u.wait > 240 || (u.gap < 45 && this.R() < dt * .05 * (1 - k.dis) * (u.gap < 25 ? 2.5 : 1) * (u.mor < 45 ? 2 : 1))) { const early = t - u.wait <= 240; u.wait = 0; u.fireNow = 1; if (early) this.say(u.side === this.opt.player ? 'warn' : 'info', 'Someone in ' + u.name + ' fires without the word, and the rest follow.', u); } else return; }
      if (u.gap > (u.fireNow ? Math.max(u.hold, 100) : u.cov && t - u.lossT < 9 && u.lossT ? Math.max(u.hold, 72) : u.hold)) return; const a = Math.abs(wrap(Math.atan2(u.aimP.x - u.x, u.aimP.z - u.z) - u.h)); if (a > 1.15) return;
      if (!u.first && t - (u.lastF || 0) > 60) u.first = true; const vol = u.first || u.fireNow === 2; u.lastF = t; if (vol) { if (u.pt.some(p => p > t)) return; u.first = false; u.fireNow = 0; const spread = k.dis > .7 ? .45 : 2.4; for (const m of u.alive) { m.vol = 1; this.level(u, m, t + .5 + this.R() * spread); } u.pt = u.pt.map((_, i) => t + k.reload * (1 + u.fat * .004) + 1 + i * (k.dis > .7 ? 2.2 : 3)); this.volleyDone(u, 1); this.ev.push({ e: 'volley', u }); return; }
      for (let p = 0; p < 4; p++) if (t > u.pt[p]) { u.pt[p] = t + k.reload * (1 + u.fat * .004) * (.95 + this.R() * .25) + 1; const w = u.width / 4, lo = u.shift - u.width / 2 + p * w; for (const m of u.alive) if ((m.sx >= lo && m.sx < lo + w) || (p === 3 && m.sx >= lo + w)) this.level(u, m, t + .5 + this.R() * (k.dis > .7 ? .5 : 3)); this.volleyDone(u, .25); this.ev.push({ e: 'platoon', u }); }
    }
    volleyDone(u, f) { u.volleys = Math.round((u.volleys + f) * 4) / 4; u.ammo -= f; u.fat = Math.min(100, u.fat + f * .25); }
    level(u, m, at) { m.fireAt = at; }
    serve(u, dt) { // the gun crew
      const t = this.t; if (u.limber && u.v < .05 && u.ord.type === 'hold') { if (!u.unl) u.unl = t + (u.k.unl || 40); if (t > u.unl) { u.limber = 0; u.unl = 0; u.gunT = t; } return; } if (u.limber) { u.unl = 0; return; }
      if (u.manual) { if (t < u.manual) return; u.manual = 0; }
      const crew = u.n, rel = u.k.reload * (crew >= 8 ? 1 : crew >= 5 ? 1.35 : 2) * (1 + u.fat * .003); u.gunT = u.gunT || t - rel * .5; u.gunP = clamp((t - u.gunT) / rel, 0, 1); if (u.gunP < 1 || u.v > .05 || crew < 2 || u.ammo <= 0) return;
      const e = u.tgt; if (!e || !e.active || u.gap > u.hold) return; const h = Math.atan2(e.x - u.x, e.z - u.z); if (Math.abs(wrap(h - u.h)) > .12) return; // never through your own men
      const s = Math.sin(h), c = Math.cos(h); for (const f of this.units) if (f.side === u.owner && f !== u && f.n) { const dx = f.x - u.x, dz = f.z - u.z, al = dx * s + dz * c, lat = Math.abs(dx * c - dz * s); if (al > 0 && al < u.gap + 10 && lat < f.width / 2 + 5) return; }
      u.shot = u.gap < 190 ? 'case' : 'ball'; this.cannon(u, { h, r: u.gap }); u.gunT = t; u.volleys++;
    }
    fight(u, dt) { // charges and hand-to-hand
      const t = this.t, o = u.ord; if (o.type === 'charge') { const e = o.tgt, g = u.seg ? u.seg.d : 99; if (!e || !e.n) return;
        if (!u.shock && g < (u.kind === 'dragoon' ? 40 : 26) && e.state === 'ok') { u.shock = 1; const back = Math.abs(wrap(Math.atan2(u.x - e.x, u.z - e.z) - e.h)) > 1.35 && !e.back || (e.back && !e.planned), tired = e.fat * .16, r = clamp(u.n / Math.max(20, e.n), .45, 1.6); let s = u.kind === 'dragoon' ? 15 : 17 * Math.max(.35, u.k.bay); if (e.cov) s *= e.ammo > .6 ? (1 - e.cov * .75) * (e.k.bay > .5 ? 1 : .52) : 1.3; s *= r * (.4 + .6 * u.coh / 100) * u.q * (back ? 1.8 : 1) * (1.65 - e.coh / 100) * (e.k.bay > .5 ? 1 : 1.75); if (u.kind === 'dragoon' && e.k.bay > .5 && e.coh > 60 && !back) { s *= .3; u.mor -= 18; } if (u.abT !== undefined && t - u.abT < 40) s *= e.coh < 65 ? 1.7 : 1.05; if (u.led !== undefined && t - u.led < 2) { s *= 1.22; u.mor += 4; } e.mor -= s + tired; u.mor -= clamp((e.coh - 55) * .12, 0, 6) * (e.kind === 'dragoon' ? .5 : 1); this.ev.push({ e: 'charge', u, tgt: e }); }
        if (g < (this.kept(u, e) ? 4.6 : 2.4) && e.n) { u.melee = e; u.meleeT = t; } }
      if (u.melee) { const e = u.melee; if (!e.n || e.state === 'surr' || t - u.meleeT > 2.2) { u.melee = null; return; }
        const run = e.state === 'rout'; const back = Math.abs(wrap(Math.atan2(u.x - e.x, u.z - e.z) - e.h)) > 1.35, eng = Math.min(u.n, e.n * 1.6 + 12, 75), R = this.R; let rate = .0085 * eng * (.4 + .6 * u.coh / 100) * u.q * (1 - u.fat * .004) * (u.k.bay > .5 || u.kind === 'dragoon' ? 1 : .45); if (u.kind === 'dragoon') rate *= run || back || e.coh < 50 ? 1.5 : .55; if (run) rate *= u.kind === 'dragoon' ? .4 : .16; const hold = !run && this.kept(u, e) ? (e.cov > .55 ? .16 : .4) : 1; rate *= hold * (this.D.melee || 1); // men with powder behind a wall keep the attackers outside it
        let c = rate * dt; while (R() < c) { c--; const v = this.victim(e, u.x, u.z, u.h); if (v) this.hit(v, u.kind === 'dragoon' ? 'sabre' : 'bayonet', Math.sin(u.h), Math.cos(u.h)); }
        if (!run) { e.mor -= dt * (back ? 1.7 : .75) * clamp(eng / Math.max(25, e.n), .3, 1.2) * (hold < 1 ? hold * .6 : 1); e.coh -= dt * 1.2 * hold; if (hold === 1) { if (!e.melee && e.state === 'ok') { e.melee = u; e.meleeT = t; } else if (e.melee === u) e.meleeT = t; } else u.mor -= dt * 1.3 * (1 - hold); } u.coh -= dt * .8; u.fat = Math.min(100, u.fat + dt * .13); if (R() < dt * 3) this.ev.push({ e: 'clash', u });
        if (run && e.inf && (e.fat > 35 || this.D.yieldAny) && R() < dt * .7 && this.D.yield && R() < this.D.yield[e.side][0]) this.surrender(e, 6); }
    }
    flee(u, dt) {
      const t = this.t, T = this.T, F = u.flee || this.D.flee[u.side], e = this.nearest(u, 130, x => x.state === 'ok'), out = u.refuse || (u.kind === 'dragoon' && F.horseOut); let tx = F.x === undefined ? u.x * (F.pull || .85) : F.x + (u.idx % 5 - 2) * 16, tz = out ? F.out || F.z : F.z + (F.x === undefined ? 0 : (u.idx % 3 - 1) * 14), d = Math.hypot(tx - u.x, tz - u.z), rest = d < 26 && !F.exit && !out; const w8 = rest ? null : this.steer(u, tx, tz); if (w8) { tx = w8[0]; tz = w8[1]; } let dir = Math.atan2(tx - u.x, tz - u.z), v = rest ? 0 : u.k.run * (u.kind === 'dragoon' ? .8 : .78) * (1 - u.fat * .004) * Math.max(.35, T.drag(u.x, u.z)) * (u.slowT > t ? .5 : 1);
      if (!w8 && T.wt[T.at(u.x + Math.sin(dir) * 7, u.z + Math.cos(dir) * 7)] === 1) for (const q of [.5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3]) if (T.wt[T.at(u.x + Math.sin(dir + q) * 8, u.z + Math.cos(dir + q) * 8)] !== 1) { dir += q; break; }
      u.x += Math.sin(dir) * v * dt; u.z += Math.cos(dir) * v * dt; if (T.bh) T.push(u, 1.2); u.v = v; u.dir = dir; if (v) u.moving = t; this.trail(u); u.fat = clamp(u.fat + (rest ? -dt * .2 : dt * .1), 0, 100); u.coh = 15;
      const Y = this.D.yield ? this.D.yield[u.side] : [0, .03]; if (u.inf && e && e.d < 30 && e.u.active && (u.fat > 45 || this.D.yieldAny) && this.R() < dt * Y[1]) this.surrender(u, 4 + u.n * .06);
      if ((F.exit || out) && d < 40 || u.z > T.Z1 - 5 || u.z < T.Z0 + 60 && F.z < T.Z0 + 80 || u.x < T.X0 + 5 || u.x > T.X1 - 5) { this.leave(u); return; }
      if (!u.refuse && t - u.routT > 35 && (!e || e.d > 120)) { u.mor = Math.min(u.base, u.mor); u.mor += dt * (1 + (Math.hypot(this.gen[u.owner].x - u.x, this.gen[u.owner].z - u.z) < 80 ? 2.5 : 0)) * (rest ? 2 : F.r ? F.r(u) : .5); if (u.mor > u.k.brk + 16 && u.n > u.n0 * .3) this.stand(u, F.h !== undefined ? F.h : u.home[2], u.broke < 2); }
    }
    stand(u, h, tell) { if (u.kind === 'gun' && u.gx !== undefined && !u.taken) { u.x = u.gx; u.z = u.gz; u.gx = u.gz = undefined; } u.state = 'ok'; u.h = h; u.coh = 45; u.form = 'line'; u.formT = u.k.form; u.tr = null; u.way = null; u.layout(); u.plan = null; u.first = true; if (tell) this.say(u.side === this.opt.player ? 'good' : 'warn', u.name + ' have rallied.', u); }
    /* the general shouts to running men. He does best squarely in their path, with no enemy at their heels */
    rally(u, g) {
      const t = this.t; if (u.state !== 'rout' || !u.n) return null; if (t < (u.callT || 0)) return 'wait'; u.callT = t + 3; const d = Math.hypot(g.x - u.x, g.z - u.z); if (d > 60 + u.width * .3) return 'far';
      if (u.n < u.n0 * .22) return 'few'; const e = this.nearest(u, 130, x => x.state === 'ok'), near = e ? e.d : 999, front = Math.cos(wrap(Math.atan2(g.x - u.x, g.z - u.z) - (u.dir || u.h))) > .3; if (near < 28) return 'close';
      u.mor = Math.max(u.mor, 0) + (front ? 11 : 5) * (near < 70 ? .5 : 1) * (.55 + .45 * u.q) * (u.broke > 1 ? .6 : 1) * (u.k.dis > .7 ? 1.15 : .9); if (front) u.slowT = t + 5;
      if (u.mor > u.k.brk + 12) { const f = e ? Math.atan2(e.pt.x - u.x, e.pt.z - u.z) : wrap((u.dir || 0) + PI); this.stand(u, f, false); u.mor = Math.max(u.mor, u.k.brk + 20); u.steady = t + 40; return 'done'; } return front ? 'front' : 'behind';
    }
    /* infantry take over a captured gun: a scratch crew, slower than trained gunners, with what is left in the box */
    turnGun(old, from) {
      const side = from.owner, id = old.id + '_c' + (this.units.length); if (!old.taken && old.gx !== undefined) this.gunTake(old); if (!old.taken || old.turned || from.n < 20) return null; old.turned = 1; const u = new Unit(this, { id, side, name: 'Captured ' + (this.D.gunLb ? this.D.gunLb + '-pounder' : 'gun'), short: 'Captured gun', kind: 'gun', role: 'gun', n: 0, x: old.gx === undefined ? old.x : old.gx, z: old.gz === undefined ? old.z : old.gz, h: old.h, look: old.look, q: .7, fat: from.fat, ammo: Math.max(4, Math.min(12, Math.round(old.ammo * .3))) }, this.units.length);
      u.k = Object.assign({}, u.k, { reload: u.k.reload * 1.5 }); const L = from.alive.slice().sort((a, b) => Math.hypot(a.x - u.x, a.z - u.z) - Math.hypot(b.x - u.x, b.z - u.z)).slice(0, 8); for (const m of L) { from.alive.splice(from.alive.indexOf(m), 1); from.men.splice(from.men.indexOf(m), 1); m.u = u; m.fireAt = 0; m.horse = 0; m.crew = 1; u.men.push(m); u.alive.push(m); }
      from.n0 -= L.length; u.n0 = L.length; const fe = this.nearest(u, 480, e => e.state === 'ok'); u.h = fe ? Math.atan2(fe.u.x - u.x, fe.u.z - u.z) : wrap(old.h + PI); u.mor = u.morT = u.base; u.layout(); u.gunT = this.t; from.layout(); this.units.push(u); this.by[id] = u; for (const s of ['us', 'gb']) this.seen[s + id] = { now: false, t: -1, x: u.x, z: u.z, n: 0 }; this.look(); this.ev.push({ e: 'turned', u, old }); return u;
    }
    /* What a prisoner or a local says about the enemy: often right, sometimes stale or simply wrong. Returns null when he knows nothing new. */
    tellOf(side, right, not) {
      const L = this.units.filter(e => e.side !== side && e.n && (e.later === undefined ? e.state === 'ok' : e.later < this.t + 900) && e !== not && !(e.told > this.t - 240)); if (!L.length) return null; const hid = L.filter(e => !this.seen[side + e.id].now), A = hid.length ? hid : L, e = A[Math.random() * A.length | 0]; e.told = this.t; const ok = Math.random() < right, r = ok ? 25 : 190, a = Math.random() * TAU, d = r * (ok ? Math.random() : .6 + Math.random() * .5), n = Math.max(1, Math.round(e.n * (ok ? .85 + Math.random() * .35 : Math.random() < .5 ? .45 : 1.9)));
      return { u: e, x: clamp(e.x + Math.sin(a) * d, this.T.X0 + 20, this.T.X1 - 20), z: clamp(e.z + Math.cos(a) * d, this.T.Z0 + 20, this.T.Z1 - 20), n, ok, later: e.later !== undefined };
    }
    leave(u) { u.fled += u.n; u.alive.forEach(m => m.st = 4); u.alive = []; u.state = 'gone'; this.ev.push({ e: 'left', u }); }
    /* Ranks that would stand in a wall, in a house or on the wrong side of a parapet close up behind the men who have room.
       Each man keeps his ordinary place in line (sx, sd); a halted unit near an obstacle gets a second one (fx, fd). */
    fit(u, snap) {
      const key = Math.round(u.x * 2) + ',' + Math.round(u.z * 2) + ',' + Math.round(u.h * 20) + ',' + u.relay + ',' + Math.round(u.shift) + ',' + u.form; if (u.fitK === key && !snap) return; u.fitK = key; u.fitted = false; if (u.kind === 'gun' || u.state !== 'ok') return;
      const T = this.T, c = Math.cos(u.h), s = Math.sin(u.h), R = u.width / 2 + u.depth + 6, L = []; for (const w of this.works) { if (w.k === 'trees') continue; const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], l2 = dx * dx + dz * dz || 1, t = clamp(((u.x - w.a[0]) * dx + (u.z - w.a[1]) * dz) / l2, 0, 1); if (Math.hypot(u.x - w.a[0] - dx * t, u.z - w.a[1] - dz * t) < R) L.push([w.a[0], w.a[1], w.b[0], w.b[1], (WALL[w.k] || .6) + .3]); }
      let near = L.length > 0; if (!near && T.bh) for (const b of T.builds) if (Math.hypot(b.x - u.x, b.z - u.z) < R + Math.hypot(b.w, b.d) / 2) { near = true; break; } const wet = T.cross.length || T.def.sea !== undefined; if (wet && T.wt[T.at(u.x, u.z)] !== 1) T.each(u.x, u.z, R, k => { if (T.wt[k] === 1) near = true; }); if (!near) return;
      const pos = (x, d) => [u.x + c * x - s * d, u.z - s * x - c * d], side = (w, x, z) => (w[2] - w[0]) * (z - w[1]) - (w[3] - w[1]) * (x - w[0]);
      const inside = (x, z) => { if (wet && T.wt[T.at(x, z)] === 1) return true; if (T.bh) { const m = { x, z }; if (T.push(m, .4)) return true; } for (const w of L) { const dx = w[2] - w[0], dz = w[3] - w[1], t = clamp(((x - w[0]) * dx + (z - w[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(x - w[0] - dx * t, z - w[1] - dz * t) < w[4]) return true; } return false; };
      let back = 0; if (L.length) { while (back < 7 && inside(...pos(0, back))) back += .5; if (back >= 7) back = 0; } const [ax, az] = pos(0, back + .01), cut = (x, z) => { for (const w of L) if (side(w, ax, az) * side(w, x, z) < 0) { const o = [ax, az, x, z]; if (side(o, w[0], w[1]) * side(o, w[2], w[3]) < 0) return true; } return false; };
      const used = new Set(), cell = (x, z) => Math.round(x / .62) + ',' + Math.round(z / .62); for (const o of this.units) if (o !== u && o.side === u.side && o.state === 'ok' && (o.idx < u.idx || !snap) && o.moving < this.t - .3 && Math.hypot(o.x - u.x, o.z - u.z) < o.width / 2 + R) for (const m of o.alive) used.add(cell(m.x, m.z));
      const ok = (x, d) => { const [X, Z] = pos(x, d); return !inside(X, Z) && !cut(X, Z) && !used.has(cell(X, Z)); }, bad = []; for (const m of u.alive) { m.fx = m.sx; m.fd = m.sd + back; if (ok(m.fx, m.fd)) used.add(cell(...pos(m.fx, m.fd))); else bad.push(m); } if (!bad.length && !back) return;
      const sp = Math.max(.7, u.spx), sd = u.kind === 'dragoon' ? 3.6 : 1.15, F = Math.ceil(u.width / 2 / sp) + 1, r0 = u.kind === 'dragoon' ? 1 : 0; let i = 0; for (let r = r0; r < 40 && i < bad.length; r++) for (let f = 0; f <= F * 2 && i < bad.length; f++) { const x = (f % 2 ? 1 : -1) * Math.ceil(f / 2) * sp, d = back + r * sd; if (!ok(x, d)) continue; const m = bad[i++]; m.fx = x; m.fd = d; used.add(cell(...pos(x, d))); }
      u.fitted = true; if (snap) for (const m of u.alive) { [m.x, m.z] = pos(m.fx, m.fd); m.h = u.h; }
    }
    men(u, dt) {
      if (u.state === 'gone') return; this.squeeze(u); const t = this.t, c = Math.cos(u.h), s = Math.sin(u.h), run = u.state === 'rout', mv = t - u.moving < .3, dis = (100 - u.coh) * .012, mh = u.back || run ? u.dir : u.h, snake = !run && u.deep && u.tr && (mv ? !u.back || u.about : u.form === 'column'), fit = !mv && !run && !u.melee && !snake && (this.fit(u), u.fitted), vmax = Math.max(u.v * 1.45, u.kind === 'dragoon' ? 3 : 1.5) * (run ? 1.05 : 1), T = this.T, A = u.alive, nb = u.nb, out = this.tmp = this.tmp || [0, 0]; let lag = 0;
      if (!snake && !run && (!mv || u.back) && u.tr && !(u.form === 'column')) u.tr = null;
      const L = u.tr, e = snake ? Math.hypot(u.x - L[0][0], u.z - L[0][1]) : 0, pt = d => { const k = d - e; if (k <= 0) return [u.x, u.z]; const z9 = L.length - 1; if (k > z9 && z9 > 1) { const a = L[z9 - 1], b = L[z9], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [b[0] + (b[0] - a[0]) / l * (k - z9), b[1] + (b[1] - a[1]) / l * (k - z9)]; } const i = Math.min(L.length - 1, k | 0), a = L[i], b = L[Math.min(L.length - 1, i + 1)], f = k - (k | 0); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }, rows = snake ? {} : null;
      for (let i = 0; i < A.length; i++) { const m = A[i];
        let sx = m.sx, sd = m.sd, tx, tz, hm = mh; if (fit) { sx = m.fx; sd = m.fd; } else if (run) { sx = sx * .8 + Math.sin(m.seed * 40) * 9; sd = (m.seed - .5) * 34; } else if (dis > .15 && !u.cap) { sx += Math.sin(m.seed * 91 + t * .05) * dis * 1.6; sd += Math.sin(m.seed * 57 + 1) * dis * (u.ord.type === 'charge' ? 5 : 1.3); }
        if (snake && sd > 1) { const k = Math.round(sd * 2); let p = rows[k]; if (!p) { const o = pt(sd), a = pt(Math.max(0, sd - 1.8)), b = pt(sd + 1.8), dx = a[0] - b[0], dz = a[1] - b[1], l = Math.hypot(dx, dz); p = rows[k] = l > .5 ? [o[0], o[1], dx / l, dz / l, Math.atan2(dx, dz)] : [o[0], o[1], s, c, u.h]; } tx = p[0] + p[3] * sx; tz = p[1] - p[2] * sx; if (mv) hm = p[4]; }
        else { tx = u.x + c * sx - s * sd; tz = u.z - s * sx - c * sd; }
        if (m.foeT > t) { tx = m.foe[0]; tz = m.foe[1]; }
        if (nb && mv && T.gap(tx, tz) < .5) { // his place in the ranks is inside a house: close in on the middle
          for (let q = .7; q > -.1; q -= .35) { const X = u.x + (tx - u.x) * q, Z = u.z + (tz - u.z) * q; if (T.gap(X, Z) > .5) { tx = X; tz = Z; break; } } }
        let gx = tx, gz = tz, off = 0; if (nb && T.round(nb, m.x, m.z, tx, tz, out)) { gx = out[0]; gz = out[1]; off = 1; } // go round the corner, not into the wall
        const dx = gx - m.x, dz = gz - m.z, d = Math.hypot(dx, dz), D = off ? d + Math.hypot(tx - gx, tz - gz) : d; lag += D; let hh = hm, v = 0;
        let shut = false; if (d > .06) { const cap = m.foeT > t ? Math.max(vmax, m.horse ? 4 : 2.6) : D > 6 ? vmax * 1.25 : vmax, st = Math.min(d, cap * dt * (D < 1 && !mv ? .7 : 1)); m.x += dx / d * st; m.z += dz / d * st; v = st / dt; if (nb && T.push(m) && !mv && !off) { v = 0; shut = true; } if (m.foeT > t) hh = m.foe[2]; else if ((!mv || off || D > 5) && D > .8 && !shut || run || (u.back && mv)) hh = Math.atan2(dx, dz); }
        m.v += (v - m.v) * Math.min(1, dt * 6); let w = wrap(hh - m.h); m.h += clamp(w, -5 * dt, 5 * dt);
        if (m.fireAt) { if (u.v > .3 && t < m.fireAt) m.fireAt = 0; else if (t >= m.fireAt) { m.fireAt = 0; this.shoot(u, m); } } }
      u.lag = (nb || u.cap || snake) && A.length && !run ? lag / A.length : 0;
    }
    ride(dt) { for (const c of this.couriers) { if (c.wait > 0) { c.wait -= dt; continue; } const u = c.u; if (!u.active) { c.done = 1; continue; } let dx = u.x - c.x, dz = u.z - c.z; const d = Math.hypot(dx, dz), v = 8.6; if (c.k === undefined) { c.k = -1; c.idx = 0; c.wayT = 0; } const p = d > 12 ? this.steer(c, u.x, u.z) : null; if (p) { dx = p[0] - c.x; dz = p[1] - c.z; const e = Math.hypot(dx, dz) || 1; dx *= d / e; dz *= d / e; } c.h = Math.atan2(dx, dz); c.v = v; if (d < 9) { c.done = 1; if (u.pend && u.pend.rider === c) { this.apply(u, c.ord); this.ev.push({ e: 'deliver', u }); } } else { c.x += dx / d * v * dt; c.z += dz / d * v * dt; } } if (this.couriers.some(c => c.done)) this.couriers = this.couriers.filter(c => !c.done); }
    fly(dt) { for (const b of this.balls) { const st = b.v * dt, s = Math.sin(b.h), c = Math.cos(b.h), a = b.d, e = a + st; if (e > b.graze - 25 && b.e > 0) { const n = this.ray(b.x, b.z, b.h, Math.max(a, b.graze - 25), e, .5, Math.ceil(b.e * 4), 'ball'); b.hits += n; b.e -= n * .24; } b.d = e; if (a < b.graze && e >= b.graze) this.ev.push({ e: 'graze', x: b.x + s * b.graze, z: b.z + c * b.graze, h: b.h }); if (e > b.graze) { b.v = Math.max(40, b.v - 230 * dt); } const k = b.d < b.graze ? 1 - b.d / b.graze : Math.abs(Math.sin((b.d - b.graze) / 60 * PI)) * .5 * Math.max(0, 1 - (b.d - b.graze) / 330); b.y = .35 + k * (b.d < b.graze ? 1.4 : 1.3); if (b.d > b.max || b.e <= 0) { b.done = 1; this.ev.push({ e: 'graze', x: b.x + s * b.d, z: b.z + c * b.d, h: b.h, end: 1 }); } } this.balls = this.balls.filter(b => !b.done); }
    peril(dt) { // the player's general cannot be killed. Unless he is set to be beyond all harm, his staff will not let him stay under fire
      if (this.opt.safe) { this.danger = 0; return; }
      const s = this.opt.player, g = this.gen[s]; let p = 0; for (const e of this.units) if (e.side !== s && e.state === 'ok' && e.n) { const d = Math.hypot(e.x - g.x, e.z - g.z) - e.width * .35; if (d < 28) p += this.bold ? .05 : .3; else if (d < 75 && e.gap < 100 && e.inf) p += this.bold ? .02 : .035; } this.danger = clamp((this.danger || 0) + (p ? p : -.12) * dt * .5, 0, 1.05); if (this.danger >= 1) { this.danger = 0; this.ev.push({ e: 'aides' }); }
    }
    tally(s) { const r = { killed: 0, wounded: 0, captured: 0, fled: 0, start: 0, left: 0 }; for (const u of this.units) if (u.side === s) { const f = 1 - 1 / (this.D.per || 1); r.killed += u.killed - (u.ownK || 0) * f; r.wounded += u.wounded - (u.ownW || 0) * f; r.captured += u.capt; r.fled += u.fled; r.start += u.n0; r.left += u.n; } return r; }
    power(s) { let a = 0, b = 0; for (const u of this.units) if (u.side === s && u.inf && !(this.D.fresh && u.later !== undefined)) { const w = u.role === 'militia' || u.role === 'skirmish' ? .35 : 1; a += u.n0 * w; if (u.state === 'ok' && !u.giveUp) b += u.n * w * clamp((u.mor - 10) / 40, .2, 1); } return b / a; }
    judge() {
      const us = this.power('us'), gb = this.power('gb'); this.pw = { us, gb }; if (this.D.judge) { this.D.judge(this, us, gb); if (this.over) return; }
      const lim = this.D.limit || 3300; if (this.t > lim || (this.D.stale !== 0 && this.t > 1500 && this.t - (this.lastHit || 0) > (this.D.stale || 270))) { const w = this.D.late ? this.D.late(this, us, gb) : us > gb ? 'us' : 'gb'; this.finish(w, this.D.spent[w]); }
    }
    pull(s, d) { const g = this.gen[s], F = this.D.flee[s], T = this.T; const a = Math.atan2((F.x === undefined ? g.x * .5 : F.x) - g.x, F.z - g.z); for (const q of [0, .5, -.5, 1, -1, 1.5, -1.5]) { const x = clamp(g.x + Math.sin(a + q) * d, T.X0 + 20, T.X1 - 20), z = clamp(g.z + Math.cos(a + q) * d, T.Z0 + 20, T.Z1 - 20); if (T.wet(x, z) !== 1 && !(T.bh && T.bh[T.at(x, z)])) { g.x = x; g.z = z; return; } } }
    quit(s) { this.finish(FOE[s], SIDE[s] + ' forces quit the field.'); this.flags.quit = s; }
    finish(w, why) {
      if (this.over) return; const L = FOE[w], level = (this.D.end && this.D.end(this, w)) || 'win', guns = this.units.filter(u => u.kind === 'gun' && u.taken && u.side === L).length; this.over = { winner: w, why, level, t: this.t, guns }; this.ev.push({ e: 'over' });
    }
  }

  /* ---- the opposing general, and both generals in test battles ---- */
  class Brain {
    constructor(sim, side) { this.s = sim; this.side = side; this.next = 0; this.f = {}; const P = sim.D.plans[side]; this.plan = sim.opt.force && P.includes(sim.opt.force) ? sim.opt.force : sim.opt.mode === 'whatif' ? P[sim.R() * P.length | 0] : P[0]; if (sim.D.brief) sim.D.brief(sim, this); }
    o(u, o) { if (u && u.active) this.s.issue([u], o, this.s.gen[this.side]); }
    foe(f) { return this.s.units.filter(u => u.side !== this.side && u.n && u.state !== 'gone' && f(u)); }
    step() { const S = this.s; if (S.t < this.next) return; this.next = S.t + 1.5; S.D.brains[this.side].call(this, S, S.by, S.t); }
    near(u, d) { const n = u.near; return n && n.d < d && n.u.active ? n.u : null; }
    follow(L, back, side) { const g = this.s.gen[this.side], A = L.filter(u => u.active); if (!A.length) return; const x = A.reduce((a, u) => a + u.x - Math.sin(u.h) * back, 0) / A.length, z = A.reduce((a, u) => a + u.z - Math.cos(u.h) * back, 0) / A.length; g.x += clamp(x - g.x, -7, 7); g.z += clamp(z - g.z, -7, 7); }
    /* go forward to a place, stop and fire when an enemy is in reach, then go in with the bayonet */
    press(u, to, q) {
      const t = this.s.t; q = Object.assign({ stand: 46, push: 80, pace: 'common', nerve: 42, see: 150 }, q); if (!u || !u.active || u.pend || u.formT > 0) return; const o = u.ord, e = this.near(u, q.see); if (o.type === 'charge' || o.type === 'fallback') return;
      if (e) { if (u.near.d < q.stand + 12) { u.engT = u.engT || t; if (t - u.engT > q.push && u.mor > q.nerve && u.k.bay !== 0) { u.engT = t; this.o(u, { type: 'charge', tgt: e }); return; } } else u.engT = 0; if (o.type !== 'attack' && (u.near.d > q.stand + 12 || !u.tgt)) this.o(u, { type: 'attack', tgt: e, range: q.stand, pace: q.pace }); return; }
      u.engT = 0; if (o.type === 'hold' && Math.hypot(to[0] - u.x, to[1] - u.z) > 12) this.o(u, { type: 'move', x: to[0], z: to[1], h: to[2], pace: q.pace, form: q.form, path: q.path });
    }
    keep(u, to, pace) { if (!u || !u.active || u.pend || u.ord.type !== 'hold' || u.formT > 0) return; if (Math.hypot(to[0] - u.x, to[1] - u.z) > 14 && !(u.near && u.near.d < 60)) this.o(u, { type: 'move', x: to[0], z: to[1], h: to[2], pace: pace || 'quick' }); }
  }
  const api = { Sim, Unit, Brain, segGap, wrap, clamp, SIDE, FOE }; Object.assign(G, { WarSim: api }); if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
