/* The ground of a battle: height, water, fords, roads, buildings, cover and trees. Shared by the rules and the drawing code. */
(function (G) {
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hash(i, j) { let h = i * 374761393 + j * 668265263 | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
  function vnoise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; }
  function fbm(x, y) { return vnoise(x, y) * .55 + vnoise(x * 2.1 + 7, y * 2.1) * .28 + vnoise(x * 4.3, y * 4.3 + 3) * .17; }
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  /* distance to a line of points: [distance, position along it (point index + fraction)] */
  function toLine(L, x, z) { let b = 1e9, at = 0; for (let i = 0; i < L.length - 1; i++) { const [ax, az] = L[i], dx = L[i + 1][0] - ax, dz = L[i + 1][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < b) { b = d; at = i + t; } } return [b, at]; }
  /* a line of points rounded off, one every few yards */
  function curve(L, step) { const out = []; for (let i = 0; i < L.length - 1; i++) { const p = L[Math.max(0, i - 1)], a = L[i], b = L[i + 1], q = L[Math.min(L.length - 1, i + 2)], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / (step || 12))); for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = j => .5 * (2 * a[j] + (b[j] - p[j]) * t + (2 * p[j] - 5 * a[j] + 4 * b[j] - q[j]) * t2 + (3 * a[j] - p[j] - 3 * b[j] + q[j]) * t3); out.push([f(0), f(1)]); } } out.push(L[L.length - 1].slice(0, 2)); return out; }
  const PI2 = Math.PI * 2;
  class Terrain {
    constructor(def) {
      this.def = def; const b = def.bounds || [-520, 520, -700, 860], C = this.cell = 4; [this.X0, this.X1, this.Z0, this.Z1] = b; this.nx = (b[1] - b[0]) / C + 1; this.nz = (b[3] - b[2]) / C + 1; const N = this.nx * this.nz; this.h = new Float32Array(N); this.wt = new Uint8Array(N); this.bh = null;
      this.creeks = (def.creeks || []).map(c => { const L = curve(c.line, 14), y = L.map(p => this.raw(p[0], p[1]) - (c.drop === undefined ? .7 : c.drop)); for (let i = 1; i < y.length; i++) y[i] = Math.min(y[i], y[i - 1]); return { L, y, w: c.w, name: c.name, bank: c.bank || 9 }; });
      this.roads = (def.roads || []).map(r => ({ L: curve(r.line, 10), w: r.w || 3.4, name: r.name }));
      for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) { const x = this.X0 + i * C, z = this.Z0 + j * C; this.h[j * this.nx + i] = this.raw(x, z); }
      for (const c of this.creeks) this.carve(c); this.cross = def.cross || []; // fords and bridges: {x, z, r, h (heading across), bridge}
      if (def.sea !== undefined) for (let k = 0; k < N; k++) if (this.h[k] < def.sea) this.wt[k] = 1;
      for (const f of this.cross) this.each(f.x, f.z, f.r + 26, (k, x, z) => { const on = this.onDeck(f, x, z, 3); if (on && this.wt[k] === 1) this.wt[k] = f.bridge ? 3 : 2; });
      if (def.after) def.after(this); this.box = {}; this.builds = def.buildings ? def.buildings(this) : []; if (this.builds.length) this.raise(); this.trees = this.plant();
    }
    /* is this spot on a ford or bridge? A bridge with bw set is a straight deck bw yards to each side of its middle; anything else is a round patch */
    onDeck(f, x, z, pad) { const dx = x - f.x, dz = z - f.z; if (!f.bw) return Math.hypot(dx, dz) < f.r + pad; const c = Math.cos(f.h), s = Math.sin(f.h); return Math.abs(dx * s + dz * c) < f.r + pad + 3 && Math.abs(dx * c - dz * s) < f.bw + Math.min(2, pad); }
    each(x, z, r, f) { const C = this.cell, i0 = Math.max(0, Math.floor((x - r - this.X0) / C)), i1 = Math.min(this.nx - 1, Math.ceil((x + r - this.X0) / C)), j0 = Math.max(0, Math.floor((z - r - this.Z0) / C)), j1 = Math.min(this.nz - 1, Math.ceil((z + r - this.Z0) / C)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * this.nx + i, this.X0 + i * C, this.Z0 + j * C); }
    carve(c) { const best = new Map(); for (let q = 0; q < c.L.length - 1; q++) { const [ax, az] = c.L[q]; this.each(ax, az, c.w / 2 + c.bank + 16, (k, x, z) => { const [d, t] = toLine([c.L[q], c.L[q + 1]], x, z), o = best.get(k); if (!o || d < o[0]) best.set(k, [d, c.y[q] + (c.y[q + 1] - c.y[q]) * t]); }); } for (const [k, [d, y]] of best) { const hw = c.w / 2, s = smooth(hw * .75, hw + c.bank, d); this.h[k] = (y - .75) * (1 - s) + this.h[k] * s; if (d < hw + .5) this.wt[k] = 1; } }
    raise() { // buildings block sight and movement
      this.bh = new Float32Array(this.nx * this.nz); for (const b of this.builds) { b.y = Math.min(this.height(b.x - b.w * .4, b.z), this.height(b.x + b.w * .4, b.z), this.height(b.x, b.z)); b.c = Math.cos(b.r || 0); b.s = Math.sin(b.r || 0); const r = Math.hypot(b.w, b.d) / 2; this.each(b.x, b.z, r + 2, (k, x, z) => { const [u, v] = this.local(b, x, z); if (Math.abs(u) < b.w / 2 + 1 && Math.abs(v) < b.d / 2 + 1) this.bh[k] = Math.max(this.bh[k], b.h + 2); }); for (let i = Math.floor((b.x - r - 7) / 24); i <= Math.floor((b.x + r + 7) / 24); i++) for (let j = Math.floor((b.z - r - 7) / 24); j <= Math.floor((b.z + r + 7) / 24); j++) (this.box[i + ',' + j] = this.box[i + ',' + j] || []).push(b); }
    }
    local(b, x, z) { const dx = x - b.x, dz = z - b.z; return [dx * b.c - dz * b.s, dx * b.s + dz * b.c]; }
    /* move a man out of a house: writes to m.x, m.z */
    push(m, pad) { const L = this.box[Math.floor(m.x / 24) + ',' + Math.floor(m.z / 24)]; if (!L) return false; pad = pad || .45; let hit = false; for (const b of L) { const [u, v] = this.local(b, m.x, m.z), a = b.w / 2 + pad - Math.abs(u), q = b.d / 2 + pad - Math.abs(v); if (a > 0 && q > 0) { let U = u, V = v; if (a < q) U = (u < 0 ? -1 : 1) * (b.w / 2 + pad); else V = (v < 0 ? -1 : 1) * (b.d / 2 + pad); m.x = b.x + U * b.c + V * b.s; m.z = b.z - U * b.s + V * b.c; hit = true; } } return hit; }
    /* ---- finding a way round houses and water ---- */
    /* yards from a point to the nearest house wall (7 or more reads as 7; below zero is indoors) */
    gap(x, z) { if (!this.bh) return 7; const L = this.box[Math.floor(x / 24) + ',' + Math.floor(z / 24)]; let g = 7; if (L) for (const b of L) { const [u, v] = this.local(b, x, z), p = Math.abs(u) - b.w / 2, q = Math.abs(v) - b.d / 2, d = p > 0 && q > 0 ? Math.hypot(p, q) : Math.max(p, q); if (d < g) g = d; } return g; }
    solid(x, z, pad) { return this.wt[this.at(x, z)] === 1 || (this.bh !== null && this.gap(x, z) < pad); }
    /* can a body of men walk straight from a to b, with r yards clear of every house on both sides? */
    walk(ax, az, bx, bz, r) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 2); r = Math.max(.5, Math.min(r, this.gap(ax, az), this.gap(bx, bz))); const s = this.wt[this.at(ax, az)] === 1; let out = !s; for (let i = 1; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (this.wt[this.at(x, z)] === 1) { if (out) return false; } else out = true; if (this.bh && this.gap(x, z) < r - .01) return false; } return true; }
    nav() { // what each square costs to cross; 0 = no way through
      const N = this.nx * this.nz, g = this.cost = new Float32Array(N), cl = new Float32Array(N).fill(12); for (const b of this.builds) this.each(b.x, b.z, Math.hypot(b.w, b.d) / 2 + 12, (k, x, z) => { const [u, v] = this.local(b, x, z), p = Math.abs(u) - b.w / 2, q = Math.abs(v) - b.d / 2, d = p > 0 && q > 0 ? Math.hypot(p, q) : Math.max(p, q); if (d < cl[k]) cl[k] = d; });
      for (let j = 0, k = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++, k++) g[k] = this.wt[k] === 1 || cl[k] < 2.9 || !i || !j || i === this.nx - 1 || j === this.nz - 1 ? 0 : 1 / Math.max(.25, this.drag(this.X0 + i * this.cell, this.Z0 + j * this.cell)) + Math.max(0, 9 - cl[k]) * .11;
      this.gs = new Float32Array(N); this.from = new Int32Array(N); this.mark = new Int32Array(N); this.turnNo = 0;
    }
    free(x, z) { // the nearest square men can stand in
      const g = this.cost, k0 = this.at(x, z); if (g[k0]) return k0; const i0 = k0 % this.nx, j0 = k0 / this.nx | 0; let b = -1, bd = 1e9; for (let r = 1; r < 14; r++) { for (let j = Math.max(0, j0 - r); j <= Math.min(this.nz - 1, j0 + r); j++) for (let i = Math.max(0, i0 - r); i <= Math.min(this.nx - 1, i0 + r); i++) { if (Math.max(Math.abs(i - i0), Math.abs(j - j0)) !== r) continue; const k = j * this.nx + i; if (!g[k]) continue; const d = Math.hypot(this.X0 + i * this.cell - x, this.Z0 + j * this.cell - z); if (d < bd) { bd = d; b = k; } } if (b >= 0 && bd <= (r + 1) * this.cell) break; } return b;
    }
    /* the best way from a to b: a list of turning points ending at b, or null when there is none */
    route(ax, az, bx, bz, r) {
      if (!this.cost) this.nav(); const g = this.cost, nx = this.nx, C = this.cell, A = this.free(ax, az), B = this.free(bx, bz); if (A < 0 || B < 0) return null; const no = ++this.turnNo * 2, gs = this.gs, from = this.from, mk = this.mark, bi = B % nx, bj = B / nx | 0;
      const H = [], F = [], h = k => { const p = Math.abs(k % nx - bi), q = Math.abs((k / nx | 0) - bj); return p > q ? p + q * .4142 : q + p * .4142; };
      const push = (k, f) => { let i = H.length; H.push(k); F.push(f); while (i) { const p = i - 1 >> 1; if (F[p] <= f) break; H[i] = H[p]; F[i] = F[p]; i = p; } H[i] = k; F[i] = f; }, pop = () => { const top = H[0], k = H.pop(), f = F.pop(), n = H.length; if (n) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && F[c + 1] < F[c]) c++; if (F[c] >= f) break; H[i] = H[c]; F[i] = F[c]; i = c; } H[i] = k; F[i] = f; } return top; };
      gs[A] = 0; mk[A] = no; from[A] = -1; push(A, h(A)); let ok = false; const D = [1, -1, nx, -nx, nx + 1, nx - 1, -nx + 1, -nx - 1];
      while (H.length) { const k = pop(); if (mk[k] === no + 1) continue; mk[k] = no + 1; if (k === B) { ok = true; break; } for (let q = 0; q < 8; q++) { const m = k + D[q], c = g[m]; if (!c || mk[m] === no + 1 || (q > 3 && (!g[k + (D[q] > 0 ? nx : -nx)] || !g[m - (D[q] > 0 ? nx : -nx)]))) continue; const v = gs[k] + (q > 3 ? 1.4142 : 1) * (c + g[k]) / 2; if (mk[m] !== no || v < gs[m]) { gs[m] = v; mk[m] = no; from[m] = k; push(m, v + h(m)); } } }
      if (!ok) return null; const P = []; for (let k = B; k >= 0; k = from[k]) P.push([this.X0 + k % nx * C, this.Z0 + (k / nx | 0) * C]); P.reverse(); if (this.gap(bx, bz) > .5 && this.wt[this.at(bx, bz)] !== 1) P.push([bx, bz]);
      const out = []; let a = [ax, az], i = 0; while (i < P.length - 1) { let j = Math.min(P.length - 1, i + 60), c = r || 3.2; while (j > i + 1 && !this.walk(a[0], a[1], P[j][0], P[j][1], c)) j -= j - i > 12 ? 3 : 1; j = Math.max(j, i + 1); out.push(a = P[j]); i = j; } if (!out.length) out.push(P[P.length - 1]); return out;
    }
    /* a place near this one with room for men to stand */
    room(x, z, r) { if (!this.solid(x, z, r)) return [x, z]; for (let d = 1.5; d < 40; d += 1.5) { let b = null, bg = 0; for (let i = 0; i < 16; i++) { const X = x + Math.sin(i * PI2 / 16) * d, Z = z + Math.cos(i * PI2 / 16) * d; if (this.solid(X, Z, r)) continue; const g = this.gap(X, Z); if (!b || g > bg) { b = [X, Z]; bg = g; } } if (b) return b; } return [x, z]; }
    /* the next step for one man at (x,z) who wants to be at (X,Z): straight there, or the corner to round first */
    round(L, x, z, X, Z, out) {
      let hit = null, best = 2, U, V, P, Q, pd = .3; for (const b of L) { const dx = x - b.x, dz = z - b.z, u = dx * b.c - dz * b.s, v = dx * b.s + dz * b.c, ex = X - b.x, ez = Z - b.z, p = ex * b.c - ez * b.s, q = ex * b.s + ez * b.c, near = Math.abs(u) < b.w / 2 + .5 && Math.abs(v) < b.d / 2 + .5, t = this.enter(u, v, p, q, b.w / 2 + (near ? .05 : .5), b.d / 2 + (near ? .05 : .5)); if (t < best) { best = t; hit = b; pd = near ? .04 : .3; U = u; V = v; P = p; Q = q; } }
      if (!hit) return false; const w = hit.w / 2, d = hit.d / 2; let c = null, bd = 1e9; for (let i = 0; i < 4; i++) { const cu = (i & 1 ? 1 : -1) * (w + .95), cv = (i & 2 ? 1 : -1) * (d + .95), a = Math.hypot(cu - U, cv - V); if (a < .5 || this.enter(U, V, cu, cv, w + pd, d + pd) < 1) continue; let k = a + Math.hypot(P - cu, Q - cv) + (this.enter(cu, cv, P, Q, w + pd, d + pd) < 1 ? w + d : 0); if (k >= bd) continue; const x1 = hit.x + cu * hit.c + cv * hit.s, z1 = hit.z - cu * hit.s + cv * hit.c; if (this.solid(x1, z1, .35)) k += 30; if (k < bd) { bd = k; c = [x1, z1]; } }
      if (!c) return false; out[0] = c[0]; out[1] = c[1]; return true;
    }
    enter(u, v, p, q, w, d) { // where along the way (0 to 1) a line enters a box; 2 = it misses
      if (Math.abs(u) < w && Math.abs(v) < d) { return Math.abs(p) < w && Math.abs(q) < d ? 2 : 0; } let a = 0, b = 1; const du = p - u, dv = q - v; if (Math.abs(du) < 1e-6) { if (Math.abs(u) >= w) return 2; } else { let s = (-w - u) / du, e = (w - u) / du; if (s > e) { const t = s; s = e; e = t; } if (s > a) a = s; if (e < b) b = e; } if (Math.abs(dv) < 1e-6) { if (Math.abs(v) >= d) return 2; } else { let s = (-d - v) / dv, e = (d - v) / dv; if (s > e) { const t = s; s = e; e = t; } if (s > a) a = s; if (e < b) b = e; } return a < b ? a : 2;
    }
    profile(z) {
      const p = this.def.profile; let i = 0; while (i < p.length - 2 && z > p[i + 1][0]) i++;
      const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], t = Math.max(0, Math.min(1, (z - b[0]) / (c[0] - b[0])));
      const m1 = (c[1] - a[1]) / (c[0] - a[0] || 1) * (c[0] - b[0]), m2 = (d[1] - b[1]) / (d[0] - b[0] || 1) * (c[0] - b[0]), t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[1] + (t3 - t2) * m2;
    }
    ravineX(r, z) { return r.x + r.amp * Math.sin(z / r.wl + r.ph) + 7 * Math.sin(z / 31 + r.ph * 3); }
    ravine(x, z) { let s = 0; if (this.def.ravines) for (const r of this.def.ravines) { const d = (x - this.ravineX(r, z)) / r.w; s = Math.max(s, Math.exp(-d * d) * Math.min(1, Math.max(.25, (z + 200) / 200))); } return s; }
    raw(x, z) {
      if (this.def.height) return this.def.height(x, z, G_);
      let y = this.profile(z); const rv = this.ravine(x, z); y -= rv * 4.5;
      const out = Math.max(0, Math.abs(x) - 300) / 220; y += out * out * 7 + (fbm(x / 90 + 40, z / 90 + 40) - .5) * 2.2 * (1 - rv * .5) + (fbm(x / 22, z / 22) - .5) * .35;
      return y;
    }
    at(x, z) { return clamp(Math.round((z - this.Z0) / this.cell), 0, this.nz - 1) * this.nx + clamp(Math.round((x - this.X0) / this.cell), 0, this.nx - 1); }
    height(x, z) {
      let fx = (x - this.X0) / this.cell, fz = (z - this.Z0) / this.cell; fx = Math.max(0, Math.min(this.nx - 1.001, fx)); fz = Math.max(0, Math.min(this.nz - 1.001, fz));
      const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * this.nx + i, h = this.h;
      return u + v < 1 ? h[k] + (h[k + 1] - h[k]) * u + (h[k + this.nx] - h[k]) * v : h[k + this.nx + 1] + (h[k + this.nx] - h[k + this.nx + 1]) * (1 - u) + (h[k + 1] - h[k + this.nx + 1]) * (1 - v);
    }
    wet(x, z) { return this.wt[this.at(x, z)]; } // 0 land, 1 deep water, 2 ford, 3 bridge
    /* where feet stand: bridges carry men above the water */
    foot(x, z) { const y = this.height(x, z); if (this.cross.length && this.wt[this.at(x, z)] === 3) for (const c of this.cross) if (c.bridge && (c.bw ? this.onDeck(c, x, z, 3) : Math.hypot(x - c.x, z - c.z) < c.r + 6)) return Math.max(y, c.y || y); return y; }
    roadX(z) { return 22 * Math.sin(z / 170 + .4) + 9 * Math.sin(z / 67) - 8; }
    /* distance to the nearest road or bank, worked out once on a two-yard grid and read off after that */
    field(list, off, far) {
      const C = 2, nx = Math.ceil((this.X1 - this.X0) / C) + 1, nz = Math.ceil((this.Z1 - this.Z0) / C) + 1, g = new Float32Array(nx * nz).fill(far);
      for (const r of list) for (let q = 0; q < r.L.length - 1; q++) { const [ax, az] = r.L[q], [bx, bz] = r.L[q + 1], o = off(r), R = far - o, i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R - this.X0) / C)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + R - this.X0) / C)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - R - this.Z0) / C)), j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz) + R - this.Z0) / C)), dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = this.X0 + i * C - ax, z = this.Z0 + j * C - az, t = clamp((x * dx + z * dz) / L2, 0, 1), d = Math.hypot(x - dx * t, z - dz * t) + o, k = j * nx + i; if (d < g[k]) g[k] = d; } }
      return (x, z) => { const u = clamp((x - this.X0) / C, 0, nx - 1.001), v = clamp((z - this.Z0) / C, 0, nz - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * nx + i; return (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + nx] * (1 - a) + g[k + nx + 1] * a) * b; };
    }
    onRoad(x, z) { if (!this.def.roads) return Math.abs(x - this.roadX(z)); return (this.rf || (this.rf = this.field(this.roads, r => 3.4 - r.w, 34)))(x, z); }
    bank(x, z) { if (!this.creeks.length) return 99; return (this.bf || (this.bf = this.field(this.creeks, c => -c.w / 2, 34)))(x, z); } // yards from the nearest stream's edge; below zero is water
    cane(x, z) { let m = 0; if (this.def.cane) for (const c of this.def.cane) { const a = (x - c.x) / c.rx, b = (z - c.z) / c.rz, d = a * a + b * b; if (d < 1) m = Math.max(m, Math.min(1, (1 - d) * 2.2)); } return m; }
    /* how much slower a formed body moves here: 1 = open ground */
    drag(x, z) { let v = 1 - Math.max(this.cane(x, z) * .5, this.def.ravines ? this.ravine(x, z) * .55 : 0); const w = this.wt[this.at(x, z)]; if (w === 1) v *= .12; else if (w === 2) v *= .5; if (this.def.rough) v *= 1 - this.def.rough(x, z, G_); if (this.bh && this.bh[this.at(x, z)]) v *= .7; return v; }
    /* does the straight way from a to b cross deep water? If so, the ford or bridge to make for first */
    dry(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.max(2, d / 5 | 0); for (let i = 1; i < n; i++) { const t = i / n; if (this.wt[this.at(ax + (bx - ax) * t, az + (bz - az) * t)] === 1) return false; } return true; }
    via(ax, az, bx, bz) {
      if (!this.cross.length || this.dry(ax, az, bx, bz)) return null; let b = null, bd = 1e9; for (const c of this.cross) for (const s of [1, -1]) { const k = c.r + (c.len || 14), p = [c.x + Math.sin(c.h) * k * s, c.z + Math.cos(c.h) * k * s], q = [c.x - Math.sin(c.h) * k * s, c.z - Math.cos(c.h) * k * s]; if (!this.dry(ax, az, p[0], p[1])) continue; const d = Math.hypot(p[0] - ax, p[1] - az) + Math.hypot(bx - q[0], bz - q[1]) + (this.dry(q[0], q[1], bx, bz) ? 0 : 500); if (d < bd) { bd = d; b = Math.hypot(p[0] - ax, p[1] - az) < 11 ? q : p; } }
      return b;
    }
    sees(ax, az, bx, bz, h1, h2) {
      const d = Math.hypot(bx - ax, bz - az), n = Math.min(this.bh ? 40 : 24, Math.max(3, d / (this.bh ? 8 : 14) | 0)), ya = this.height(ax, az) + h1, yb = this.height(bx, bz) + h2;
      for (let i = 1; i < n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; let y = this.height(x, z); if (this.bh) y += this.bh[this.at(x, z)]; if (y > ya + (yb - ya) * t) return false; } return true;
    }
    plant() {
      const D = this.def, R = mulberry(1781), out = [], g = {}, key = (x, z) => (x / 9 | 0) + ',' + (z / 9 | 0), W = this.X1 - this.X0, H = this.Z1 - this.Z0, max = D.treeMax || 2500;
      if (D.orchards) for (const o of D.orchards) for (let i = 0; i < o.nx; i++) for (let j = 0; j < o.nz; j++) { const c = Math.cos(o.r || 0), s = Math.sin(o.r || 0), u = (i - (o.nx - 1) / 2) * o.gap, v = (j - (o.nz - 1) / 2) * o.gap, x = o.x + u * c + v * s + (R() - .5) * 1.4, z = o.z - u * s + v * c + (R() - .5) * 1.4; g[key(x, z)] = 1; out.push({ x, z, k: 5, s: .8 + R() * .4, r: R() * 6.28 }); }
      for (let k = 0; k < 16000 && out.length < max; k++) {
        const x = this.X0 + 6 + R() * (W - 12), z = this.Z0 + 6 + R() * (H - 12), ax = Math.abs(x); let den, pf;
        if (D.trees) { den = D.trees(x, z, G_, this); pf = D.pine || 0; if (!den || this.wt[this.at(x, z)] || (this.bh && this.bh[this.at(x, z)])) { R(); continue; } }
        else { den = ax < 235 ? .17 : ax < 290 ? .3 : .75; if (z < -330) den = Math.max(den, .32); if (z > 690) den = Math.max(den, .3); den *= .5 + fbm(x / 60, z / 60); pf = ax > 235 ? .42 : .22; }
        if (R() > den || this.onRoad(x, z) < 7 || this.cane(x, z) > .2) continue; const c = key(x, z); if (g[c]) continue; g[c] = 1;
        const pine = R() < pf; out.push({ x, z, k: pine ? 3 + (R() * 2 | 0) : R() * 3 | 0, s: .8 + R() * .55, r: R() * 6.28 });
      } return out;
    }
  }
  /* houses along both sides of a street. Each: x, z, w (front), d (depth), h (wall height), r (heading), k (kind), c (color pick) */
  function street(out, L, o, R) {
    o = Object.assign({ gap: [2, 9], back: 7, w: [8, 13], d: [7, 10], p: .9, sides: [1, -1], kinds: ['frame'], tall: .5 }, o); const C = curve(L, 6); let len = [0]; for (let i = 1; i < C.length; i++) len.push(len[i - 1] + Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1])); const tot = len[len.length - 1];
    for (const s of o.sides) { let p = o.from || 3; while (p < tot - 4) { const w = o.w[0] + R() * (o.w[1] - o.w[0]), d = o.d[0] + R() * (o.d[1] - o.d[0]), m = p + w / 2; p += w + o.gap[0] + R() * R() * (o.gap[1] - o.gap[0]); if (m > tot || R() > o.p) continue; let i = 1; while (i < len.length - 1 && len[i] < m) i++; const a = C[i - 1], b = C[i], t = (m - len[i - 1]) / (len[i] - len[i - 1] || 1), dx = (b[0] - a[0]), dz = (b[1] - a[1]), q = Math.hypot(dx, dz) || 1, nx = -dz / q * s, nz = dx / q * s, x = a[0] + dx * t + nx * (o.back + d / 2), z = a[1] + dz * t + nz * (o.back + d / 2); put(out, { x, z, w, d, h: R() < o.tall ? 5.6 : 3.4, r: Math.atan2(-nx, -nz), k: o.kinds[R() * o.kinds.length | 0], c: R() }); } } return out;
  }
  function put(out, b, force) { const r = Math.hypot(b.w, b.d) * .42; if (!force) for (const q of out) if (Math.hypot(q.x - b.x, q.z - b.z) < r + Math.hypot(q.w, q.d) * .42) return null; out.push(b); return b; }
  /* signed distance to a coastline: positive on land */
  function shore(P, x, z) { let d = 1e9, inside = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[j], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), q = Math.hypot(ax + dx * t - x, az + dz * t - z); if (q < d) d = q; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside; } return inside ? d : -d; }
  const G_ = { mulberry, vnoise, fbm, clamp, smooth, toLine, curve, street, put, shore };
  Object.assign(G, G_, { Terrain }); G.TerrainKit = G_;
  if (typeof module !== 'undefined') module.exports = Object.assign({ Terrain }, G_);
})(typeof window !== 'undefined' ? window : globalThis);
