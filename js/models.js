/* Soldiers, horses, guns and small things, all built from code. Units are yards; a man faces +z, his left hand is +x. */
(function (G) {
  const THREE = G.THREE, PI = Math.PI;
  /* colour slots */
  const S = { skin: 0, coat: 1, face: 2, legs: 3, hat: 4, trim: 5, belt: 6, black: 7, shoe: 8, hair: 9, wood: 10, steel: 11, brass: 12, flag: 13, blood: 14, vest: 15 };
  class Build {
    constructor() { this.p = []; this.n = []; this.s = []; this.a = []; this.v = []; this.slot = 0; this.part = 0; this.vr = 0; }
    set(slot, part, vr) { if (slot !== undefined) this.slot = slot; if (part !== undefined) this.part = part; if (vr !== undefined) this.vr = vr; return this; }
    tri(a, b, c, na, nb, nc) { if (!na) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l); na = nb = nc = n; } for (const [P, N] of [[a, na], [b, nb], [c, nc]]) { this.p.push(...P); this.n.push(...N); this.s.push(this.slot); this.a.push(this.part); this.v.push(this.vr); } return this; }
    quad(a, b, c, d, n) { return this.tri(a, b, c, n, n, n).tri(a, c, d, n, n, n); }
    box(x, y, z, w, h, d, rx, ry, rz) { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)).setPosition(x, y, z), g = new THREE.BoxGeometry(w, h, d); return this.geo(g, m); }
    geo(g, m) { g = g.index ? g.toNonIndexed() : g; if (m) g.applyMatrix4(m); const P = g.attributes.position.array, N = g.attributes.normal.array; for (let i = 0; i < P.length; i += 3) { this.p.push(P[i], P[i + 1], P[i + 2]); this.n.push(N[i], N[i + 1], N[i + 2]); this.s.push(this.slot); this.a.push(this.part); this.v.push(this.vr); } return this; }
    /* a body along a list of rings [x, y, z, rx, rz]; axis 'y' rings lie flat, axis 'z' rings stand up */
    loft(R, k, axis, cap) {
      const pt = (r, i) => { const a = i / k * PI * 2, c = Math.cos(a), s = Math.sin(a); return axis === 'z' ? [[r[0] + c * r[3], r[1] + s * r[4], r[2]], [c / r[3], s / r[4], 0]] : [[r[0] + c * r[3], r[1], r[2] + s * r[4]], [c / r[3], 0, s / r[4]]]; }, nn = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
      for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < k; i++) { const [a, na] = pt(R[j], i), [b, nb] = pt(R[j], i + 1), [c, nc] = pt(R[j + 1], i + 1), [d, nd] = pt(R[j + 1], i), A = nn(na), B = nn(nb), C = nn(nc), D = nn(nd); if (axis === 'z') { this.tri(a, b, c, A, B, C).tri(a, c, d, A, C, D); } else { this.tri(a, c, b, A, C, B).tri(a, d, c, A, D, C); } }
      if (cap !== false) for (const e of [0, R.length - 1]) { const r = R[e], up = e ? 1 : -1, n = axis === 'z' ? [0, 0, up] : [0, up, 0], o = [r[0], r[1], r[2]]; for (let i = 0; i < k; i++) { const a = pt(r, i)[0], b = pt(r, i + 1)[0]; const flip = axis === 'z' ? up > 0 : up < 0; flip ? this.tri(o, a, b, n, n, n) : this.tri(o, b, a, n, n, n); } } return this;
    }
    done() { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); const t = new Float32Array(this.s.length * 3); for (let i = 0; i < this.s.length; i++) { t[i * 3] = this.s[i]; t[i * 3 + 1] = this.a[i]; t[i * 3 + 2] = this.v[i]; } g.setAttribute('aT', new THREE.BufferAttribute(t, 3)); return g; }
  }

  /* parts: 0 torso, 1 head, 2/3 left/right upper arm, 8/9 forearm, 4/5 thigh, 6/7 shin, 10 hand-held piece, 11 coat skirts
     variants: 1-6 hats, 11-13 coats, 21-29 pieces, 31-34 stumps (left arm, right arm, left leg, right leg) */
  function soldier(near) {
    const b = new Build(), k = near ? 8 : 5;
    // torso
    b.set(S.coat, 0, 0).loft([[0, .92, 0, .17, .125], [0, 1.08, 0, .155, .115], [0, 1.3, .01, .19, .135], [0, 1.47, 0, .2, .115], [0, 1.56, -.01, .1, .08]], k, 'y');
    if (near) {
      b.set(S.vest, 0, 11).box(0, 1.2, .118, .1, .46, .03); b.set(S.face, 0, 11).box(-.085, 1.3, .118, .075, .33, .035, 0, .18).box(.085, 1.3, .118, .075, .33, .035, 0, -.18).box(0, 1.555, .0, .2, .07, .18);
      b.set(S.vest, 0, 13).box(0, 1.2, .122, .09, .42, .02); b.set(S.face, 0, 13).box(0, 1.555, 0, .2, .06, .18);
      b.set(S.belt, 0, 0).box(0, 1.24, .142, .05, .52, .02, 0, 0, .62).box(0, 1.24, -.13, .05, .52, .02, 0, 0, -.62); b.set(S.belt, 0, 11).box(0, 1.24, .145, .05, .52, .02, 0, 0, -.62).box(0, 1.24, -.133, .05, .52, .02, 0, 0, .62);
      b.set(S.black, 0, 0).box(-.2, .93, -.07, .09, .15, .19); b.set(S.legs, 0, 0).box(.21, .97, -.09, .08, .17, .18); b.set(S.wood, 0, 0).box(.16, 1.0, -.17, .12, .14, .07);
      b.set(S.hair, 1, 0).box(0, 1.62, -.13, .05, .18, .05); b.set(S.belt, 0, 0).box(0, 1.585, .01, .15, .06, .14);
    } else b.set(S.belt, 0, 0).box(0, 1.24, .135, .055, .5, .02, 0, 0, .62).box(0, 1.24, -.13, .055, .5, .02, 0, 0, -.62);
    // skirts: regimental tails, hunting shirt, short jacket
    b.set(S.coat, 11, 11).loft([[0, .5, -.09, .17, .1], [0, .75, -.06, .18, .125], [0, .95, 0, .18, .135]], k, 'y', false); if (near) b.set(S.face, 11, 11).box(-.1, .56, -.17, .08, .14, .02).box(.1, .56, -.17, .08, .14, .02);
    b.set(S.coat, 11, 12).loft([[0, .52, 0, .23, .19], [0, .75, 0, .205, .16], [0, .96, 0, .18, .135]], k, 'y', false); if (near) { b.set(S.face, 11, 12).loft([[0, .5, 0, .235, .195], [0, .54, 0, .23, .19]], k, 'y', false); b.set(S.face, 0, 12).loft([[0, 1.36, 0, .235, .17], [0, 1.5, 0, .19, .13]], k, 'y', false); b.set(S.belt, 0, 12).loft([[0, .96, 0, .185, .14], [0, 1.01, 0, .182, .137]], k, 'y', false); }
    b.set(S.coat, 11, 13).loft([[0, .82, 0, .185, .14], [0, .95, 0, .178, .13]], k, 'y', false);
    // head
    b.set(S.skin, 1, 0).loft([[0, 1.53, .0, .055, .055], [0, 1.6, .005, .06, .065], [0, 1.66, .015, .083, .098], [0, 1.74, .01, .09, .108], [0, 1.82, 0, .075, .09], [0, 1.86, 0, .03, .04]], near ? 8 : 5, 'y');
    if (near) b.set(S.skin, 1, 0).box(0, 1.705, .118, .028, .05, .035); b.set(S.hair, 1, 0).loft([[0, 1.64, -.035, .088, .075], [0, 1.76, -.03, .097, .09], [0, 1.86, -.01, .06, .07]], near ? 7 : 4, 'y');
    // hats: 1 cocked, 2 round, 3 light cap, 4 dragoon helmet, 5 highland bonnet, 6 workman's cap
    const hy = 1.8;
    b.set(S.hat, 1, 1).loft([[0, hy, 0, .1, .115], [0, hy + .1, 0, .085, .095]], near ? 8 : 5, 'y'); { const A = [0, hy + .03, .25], B = [.21, hy + .02, -.13], C = [-.21, hy + .02, -.13], up = .13; for (const [p, q] of [[A, B], [B, C], [C, A]]) { const n = [(p[0] + q[0]), .3, (p[2] + q[2])], P = [p[0] * .8, p[1] + up, p[2] * .8], Q = [q[0] * .8, q[1] + up, q[2] * .8]; b.set(S.hat, 1, 1).quad(p, q, Q, P, n).quad(q, p, P, Q, n.map(v => -v)); if (near) { b.set(S.trim, 1, 1); const w = .018; b.quad([P[0] * 1.02, P[1] - w, P[2] * 1.02], [Q[0] * 1.02, Q[1] - w, Q[2] * 1.02], [Q[0] * 1.02, Q[1] + .004, Q[2] * 1.02], [P[0] * 1.02, P[1] + .004, P[2] * 1.02], n); } } b.set(S.hat, 1, 1).tri(A, C, B); }
    b.set(S.hat, 1, 2).loft([[0, hy, 0, .235, .235], [0, hy + .015, 0, .235, .235]], near ? 12 : 6, 'y').loft([[0, hy, 0, .108, .118], [0, hy + .12, 0, .1, .108], [0, hy + .15, 0, .06, .07]], near ? 8 : 5, 'y'); if (near) b.set(S.face, 1, 2).loft([[0, hy + .012, 0, .113, .123], [0, hy + .04, 0, .11, .12]], 8, 'y', false);
    b.set(S.hat, 1, 3).loft([[0, hy - .03, 0, .108, .12], [0, hy + .09, 0, .105, .115], [0, hy + .16, 0, .05, .06]], near ? 8 : 5, 'y').box(0, hy + .06, .115, .15, .15, .025); b.set(S.trim, 1, 3).box(0, hy + .06, .13, .05, .06, .01); b.set(S.flag, 1, 3).box(.09, hy + .16, .02, .035, .16, .035);
    b.set(S.hat, 1, 4).loft([[0, hy - .04, 0, .112, .125], [0, hy + .07, 0, .108, .12], [0, hy + .15, 0, .05, .06]], near ? 8 : 5, 'y').box(0, hy, .15, .17, .015, .09, .25); b.set(S.trim, 1, 4).loft([[0, hy - .015, 0, .117, .13], [0, hy + .03, 0, .115, .128]], near ? 8 : 5, 'y', false); b.set(S.flag, 1, 4).loft([[0, hy + .13, .13, .03, .05], [0, hy + .19, .06, .045, .07], [0, hy + .19, -.06, .045, .07], [0, hy + .08, -.17, .03, .06]], 5, 'z');
    b.set(S.hat, 1, 5).loft([[0, hy + .01, 0, .105, .118], [0, hy + .045, 0, .15, .16], [0, hy + .1, -.01, .13, .14], [0, hy + .115, -.01, .05, .05]], near ? 9 : 5, 'y'); b.set(S.trim, 1, 5).loft([[0, hy - .025, 0, .11, .122], [0, hy + .02, 0, .11, .122]], near ? 9 : 5, 'y', false); b.set(S.flag, 1, 5).box(.1, hy + .13, .02, .03, .13, .03);
    b.set(S.hat, 1, 6).loft([[0, hy - .02, 0, .108, .12], [0, hy + .06, 0, .105, .115], [.02, hy + .13, -.03, .05, .05]], near ? 8 : 5, 'y');
    b.set(S.hat, 1, 7).loft([[0, hy - .05, 0, .112, .126], [0, hy + .12, 0, .122, .13], [0, hy + .3, -.01, .1, .1], [0, hy + .37, -.02, .04, .045]], near ? 9 : 5, 'y'); b.set(S.trim, 1, 7).box(0, hy + .04, .128, .13, .1, .012);
    b.set(S.vest, 1, 8).loft([[0, hy - .05, -.01, .112, .125], [0, hy + .08, -.01, .108, .118], [0, hy + .26, -.01, .05, .05], [0, hy + .33, 0, .012, .012]], near ? 8 : 5, 'y'); b.set(S.brass, 1, 8).loft([[0, hy - .04, .1, .11, .026], [0, hy + .1, .115, .105, .022], [0, hy + .24, .09, .06, .018], [0, hy + .35, .05, .012, .01]], near ? 8 : 5, 'y');
    b.set(S.coat, 11, 14).loft([[0, .06, 0, .36, .34], [0, .5, 0, .28, .25], [0, .95, 0, .17, .13]], k, 'y', false); if (near) b.set(S.vest, 11, 14).loft([[0, .2, .16, .2, .2], [0, .95, .03, .13, .115]], 8, 'y', false);
    // arms
    for (const [sx, up, fo] of [[1, 2, 8], [-1, 3, 9]]) { const x = .235 * sx, q = near ? 6 : 4; b.set(S.coat, up, 0).loft([[x, 1.17, 0, .052, .056], [x, 1.35, 0, .062, .066], [x * .96, 1.5, 0, .058, .06]], q, 'y'); b.set(S.coat, fo, 0).loft([[x, .99, 0, .046, .048], [x, 1.18, 0, .054, .057]], q, 'y'); if (near) { b.set(S.face, fo, 11).loft([[x, .955, 0, .056, .058], [x, 1.045, 0, .058, .06]], q, 'y'); b.set(S.face, fo, 13).loft([[x, .955, 0, .054, .056], [x, 1.02, 0, .056, .058]], q, 'y'); } b.set(S.skin, fo, 0).loft([[x, .86, .01, .028, .036], [x, .92, .01, .036, .046], [x, .97, 0, .03, .034]], q, 'y'); }
    // legs
    for (const [sx, th, sh] of [[1, 4, 6], [-1, 5, 7]]) { const x = .085 * sx, q = near ? 6 : 4; b.set(S.legs, th, 0).loft([[x, .5, 0, .062, .066], [x, .75, 0, .08, .086], [x, .96, 0, .085, .095]], q, 'y'); b.set(S.legs, sh, 0).loft([[x, .3, -.005, .06, .064], [x, .52, 0, .062, .066]], q, 'y'); b.set(S.shoe, sh, 0).loft([[x, .06, -.01, .042, .048], [x, .2, -.012, .055, .06], [x, .34, -.005, .062, .066]], q, 'y').box(x, .035, .045, .085, .07, .24); }
    // stumps shown when a limb is lost
    b.set(S.blood, 0, 31).loft([[.19, 1.48, 0, .055, .055], [.215, 1.42, 0, .05, .05]], 5, 'y'); b.set(S.blood, 0, 32).loft([[-.19, 1.48, 0, .055, .055], [-.215, 1.42, 0, .05, .05]], 5, 'y'); b.set(S.blood, 0, 33).loft([[.085, .8, 0, .075, .08], [.085, .92, 0, .08, .09]], 5, 'y'); b.set(S.blood, 0, 34).loft([[-.085, .8, 0, .075, .08], [-.085, .92, 0, .08, .09]], 5, 'y');
    // pieces, along +z from the grip
    const musket = (vr, len, bay) => { b.set(S.wood, 10, vr).box(0, -.045, -.2, .035, .1, .36, .16).box(0, -.005, .28, .036, .045, .66 * len); b.set(S.steel, 10, vr).box(0, .024, .5 * len, .022, .022, 1.22 * len); if (near) b.box(.02, .02, .02, .015, .05, .09); if (bay) b.set(S.steel, 10, vr).box(.01, .024, 1.1 * len + .22, .014, .014, .44); };
    musket(21, 1, 1); musket(22, 1, 0); musket(23, 1.04, 0);
    b.set(S.steel, 10, 24).box(0, .015, .3, .012, .035, .5, -.03).box(0, .04, .72, .01, .028, .4, -.12); b.set(S.brass, 10, 24).box(0, 0, .04, .07, .08, .02); b.set(S.black, 10, 24).box(0, 0, -.03, .03, .035, .12);
    b.set(S.wood, 10, 25).box(0, 0, 0, .035, .035, 2.1); b.set(S.vest, 10, 25).loft([[0, 0, .95, .065, .065], [0, 0, 1.2, .065, .065]], 6, 'z'); b.set(S.wood, 10, 25).loft([[0, 0, -1.15, .055, .055], [0, 0, -1.02, .055, .055]], 6, 'z');
    b.set(S.wood, 10, 26).box(0, 0, 0, .03, .03, 1.3); b.set(S.brass, 10, 26).box(0, 0, .68, .05, .06, .06); b.set(S.flag, 10, 26).box(0, .03, .72, .03, .03, .03);
    b.set(S.wood, 10, 28).box(0, 0, .6, .035, .035, 3); // colour staff; the cloth waves in the shader
    { const n = near ? 8 : 4; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const z0 = 2.05 - j * .33, z1 = z0 - .33, y0 = -(i / n) * 1.45, y1 = -((i + 1) / n) * 1.45; const cant = i < n * .38 && j < 2; b.set(cant ? S.trim : S.flag, 12, 28); b.quad([0, y0, z0], [0, y1, z0], [0, y1, z1], [0, y0, z1], [1, 0, 0]).quad([0, y0, z1], [0, y1, z1], [0, y1, z0], [0, y0, z0], [-1, 0, 0]); } }
    b.set(S.steel, 10, 30).box(0, .02, .16, .022, .022, .24); b.set(S.wood, 10, 30).box(0, 0, .08, .026, .035, .18).box(0, -.05, -.03, .028, .11, .04, .5);
    b.set(S.brass, 10, 29).loft([[0, 0, -.05, .035, .035], [0, 0, .3, .045, .045], [0, 0, .5, .05, .05]], 7, 'z');
    return b.done();
  }

  function tinyMan() {
    const b = new Build(); b.set(S.coat, 0, 0).box(0, 1.24, 0, .38, .62, .24); b.set(S.belt, 0, 0).box(0, 1.24, .13, .06, .5, .01, 0, 0, .6).box(0, 1.24, -.13, .06, .5, .01, 0, 0, -.6); b.set(S.coat, 11, 11).box(0, .74, -.06, .34, .44, .22); b.set(S.coat, 11, 12).box(0, .74, 0, .42, .46, .34);
    b.set(S.skin, 1, 0).box(0, 1.69, .01, .16, .24, .19); b.set(S.hat, 1, 1).box(0, 1.87, 0, .4, .13, .36); b.set(S.coat, 11, 14).loft([[0, .06, 0, .34, .32], [0, .95, 0, .17, .13]], 5, 'y', false); b.set(S.hat, 1, 7).box(0, 1.98, 0, .22, .38, .22); b.set(S.brass, 1, 8).box(0, 1.94, .05, .19, .34, .1); b.set(S.vest, 1, 8).box(0, 1.88, -.05, .19, .2, .14); b.set(S.hat, 1, 2).box(0, 1.81, 0, .44, .03, .44).box(0, 1.88, 0, .2, .14, .2); for (const h of [3, 4, 5, 6]) b.set(S.hat, 1, h).box(0, 1.87, 0, h === 5 ? .29 : .21, h === 4 ? .22 : .15, h === 4 ? .32 : .24);
    for (const [q, u, f] of [[1, 2, 8], [-1, 3, 9]]) { b.set(S.coat, u, 0).box(.235 * q, 1.34, 0, .11, .34, .12); b.set(S.coat, f, 0).box(.235 * q, 1.04, 0, .1, .3, .11); }
    for (const [q, t, h] of [[1, 4, 6], [-1, 5, 7]]) { b.set(S.legs, t, 0).box(.09 * q, .73, 0, .15, .46, .17); b.set(S.shoe, h, 0).box(.09 * q, .26, .01, .12, .5, .14); }
    for (const v of [21, 22, 23]) b.set(S.wood, 10, v).box(0, 0, .15, .04, .06, 1.05); b.set(S.steel, 10, 21).box(0, .02, .95, .025, .025, .8); b.set(S.steel, 10, 24).box(0, .02, .45, .02, .04, .85); b.set(S.wood, 10, 28).box(0, 0, .6, .04, .04, 3); b.set(S.flag, 12, 28).quad([0, 0, 2], [0, -1.4, 2], [0, -1.4, .7], [0, 0, .7], [1, 0, 0]).quad([0, 0, .7], [0, -1.4, .7], [0, -1.4, 2], [0, 0, 2], [-1, 0, 0]);
    return b.done();
  }

  /* parts for the horse: 0 body, 1 neck and head, 2-5 upper legs (LF RF LH RH), 6-9 lower legs, 10 tail; slots: 0 coat, 1 mane/points, 2 blanket, 3 leather, 4 steel, 5 blood */
  function horse(near) {
    const b = new Build(), k = near ? 9 : 5;
    b.set(0, 0, 0).loft([[0, 1.3, -.95, .1, .14], [0, 1.3, -.85, .25, .3], [0, 1.28, -.6, .31, .35], [0, 1.24, -.1, .31, .34], [0, 1.22, .35, .3, .37], [0, 1.27, .66, .25, .36], [0, 1.33, .84, .12, .2]], k, 'z');
    b.set(0, 1, 0); b.loft(near ? [[0, 1.32, .56, .16, .29], [0, 1.45, .7, .135, .25], [0, 1.6, .83, .112, .205], [0, 1.75, .94, .096, .175], [0, 1.88, 1.03, .086, .155], [0, 1.99, 1.11, .084, .135], [0, 2.02, 1.16, .07, .1]] : [[0, 1.32, .62, .15, .27], [0, 1.6, .84, .115, .2], [0, 1.88, 1.04, .09, .155], [0, 2.02, 1.12, .085, .13]], near ? 12 : 5, 'z');
    b.loft([[0, 2.03, 1.0, .08, .1], [0, 2.02, 1.14, .1, .135], [0, 1.9, 1.36, .075, .1], [0, 1.78, 1.55, .06, .075], [0, 1.74, 1.62, .045, .05]], near ? 7 : 4, 'z'); for (const e of [1, -1]) b.loft([[.055 * e, 2.1, 1.08, .02, .018], [.064 * e, 2.16, 1.075, .025, .016], [.069 * e, 2.22, 1.085, .015, .01], [.069 * e, 2.26, 1.1, .003, .003]], near ? 7 : 4, 'y');
    b.set(1, 1, 0); if (near) { for (let i = 0; i < 9; i++) { const u = i / 8, y = 1.62 + .5 * u, z = .55 + .47 * u; b.box((i % 2 ? .012 : -.012), y - .015, z, .026, .13, .13, .72, 0, i % 2 ? .1 : -.1); } } else b.box(0, 1.62, .66, .05, .34, .2, .62).box(0, 1.9, .86, .05, .34, .18, .62).box(0, 2.14, 1.1, .05, .12, .14, .3);
    for (const [x, z, u, l] of [[.17, .55, 2, 6], [-.17, .55, 3, 7], [.17, -.68, 4, 8], [-.17, -.68, 5, 9]]) { const h = z < 0; b.set(0, u, 0).loft([[x, .72, z, .065, .08], [x, .95, z, .09, h ? .14 : .11], [x, 1.25, z, .11, h ? .2 : .15]], near ? 6 : 4, 'y'); b.set(1, l, 0).loft([[x, .1, z, .045, .05], [x, .4, z, .045, .05], [x, .74, z, .062, .075]], near ? 6 : 4, 'y'); b.loft([[x, 0, z + .02, .07, .08], [x, .1, z, .05, .055]], near ? 6 : 4, 'y'); }
    b.set(1, 10, 0).loft([[0, .62, -1.12, .045, .05], [0, .85, -1.1, .075, .08], [0, 1.2, -1.03, .06, .06], [0, 1.4, -.94, .035, .035]], near ? 6 : 4, 'y');
    b.set(2, 0, 1).loft([[0, 1.28, -.42, .33, .345], [0, 1.28, -.05, .33, .345], [0, 1.27, .26, .32, .37]], k, 'z', false); b.set(3, 0, 1).loft([[0, 1.6, -.36, .16, .08], [0, 1.57, -.1, .15, .07], [0, 1.6, .14, .14, .1]], near ? 7 : 4, 'z');
    if (near) { b.set(3, 0, 1).box(.33, 1.05, .1, .02, .5, .04).box(-.33, 1.05, .1, .02, .5, .04).box(.19, 1.66, .16, .1, .14, .18).box(-.19, 1.66, .16, .1, .14, .18); b.set(4, 0, 1).box(.34, .8, .1, .09, .03, .08).box(-.34, .8, .1, .09, .03, .08); b.set(3, 1, 1).box(0, 1.88, 1.36, .165, .03, .2, .5).box(.085, 1.93, 1.28, .012, .03, .34, .62).box(-.085, 1.93, 1.28, .012, .03, .34, .62).box(.1, 1.72, 1.0, .012, .02, .95, .28).box(-.1, 1.72, 1.0, .012, .02, .95, .28); }
    return b.done();
  }

  /* one row per kind of man. Colours follow the 1779 American regulations and usual British practice; the historian should check them. */
  const C = { skin: '#c79a78', white: '#ded8c8', buff: '#c9b58a', red: '#a3241f', scar: '#b12a22', blue: '#1f2f52', green: '#2f4a2c', black: '#17171a', wood: '#5b3a22', steel: '#aeb3b5', brass: '#b8934a', linen: '#b9ab8c', brown: '#5d4530', tan: '#8d7450', grey: '#77756c', walnut: '#4a3626' };
  const ROWS = {}, LIST = []; const row = (name, o) => { ROWS[name] = LIST.length; LIST.push(Object.assign({ skin: C.skin, coat: C.red, face: C.white, legs: C.white, hat: C.black, trim: C.white, belt: C.white, black: C.black, shoe: C.black, hair: '#3a2a1c', wood: C.wood, steel: C.steel, brass: C.brass, flag: '#7b1b1b', blood: '#5e0d0b', vest: C.white, H: 1, B: 11, W: 21 }, o)); };
  row('md_a', { coat: C.blue, face: C.red }); row('md_b', { coat: C.blue, face: C.red, legs: '#a79f8c', hair: '#6b4a2b', skin: '#b98662' }); row('md_c', { coat: C.blue, face: C.red, legs: C.linen, skin: '#6e4a35', hair: '#15110e' }); row('md_d', { coat: C.linen, face: '#a5977a', legs: C.linen, B: 12, H: 1, belt: C.white });
  row('va_a', { coat: '#a8977a', face: '#94835f', legs: C.linen, B: 12, H: 2, belt: C.buff }); row('va_b', { coat: C.blue, face: C.red, legs: '#8d8371', H: 1 }); row('va_c', { coat: '#6e6a5c', face: '#5c584b', legs: C.tan, B: 12, H: 2, belt: C.buff }); row('va_d', { coat: '#7c6a4c', face: '#66563b', legs: '#8b8270', B: 12, H: 1, belt: C.buff });
  [['#9c8c6d', '#83744f', '#7d725c', '#3b3226'], ['#5e4c36', '#4a3b29', '#8a7a5a', '#2c2621'], ['#7a5b3a', '#5f4529', '#6b655a', '#4a3a28'], ['#77786f', '#5f6058', '#5c4a35', '#25211d'], ['#b3a78c', '#9a8d70', '#4f4537', '#6a5a43'], ['#4b5240', '#3b4132', '#8d8068', '#3a3128']].forEach((c, i) => row('mil_' + i, { coat: c[0], face: c[1], legs: c[2], hat: c[3], belt: '#6a5136', shoe: '#33261b', B: i === 3 ? 13 : 12, H: i === 4 ? 6 : 2, W: 22, hair: ['#3a2a1c', '#7a5a36', '#1f1712', '#5a4028', '#8d8378', '#46301d'][i], vest: c[1], skin: ['#c79a78', '#b98a66', '#cfa585', '#bd8e6c', '#c4957a', '#7a5540'][i] }));
  row('wash', { coat: '#d6d0c0', face: C.blue, legs: C.buff, hat: '#1d1a18', trim: C.brass, flag: '#cfc8b8', B: 13, H: 4, W: 24, belt: C.black }); row('mounted', { coat: '#6a5a41', face: '#4f4230', legs: '#8a7d63', hat: '#2b241d', belt: '#5a452e', B: 12, H: 2, W: 24 });
  row('fus', { coat: C.scar, face: C.blue }); row('li16', { coat: C.scar, face: '#c9a94a', H: 3, B: 13, legs: C.linen, flag: '#2f4a2c', trim: C.white }); row('li71', { coat: C.scar, face: C.white, H: 5, B: 13, hat: '#1c2740', trim: '#9a2a26', legs: '#8a8272', flag: '#17171a' }); row('high', { coat: C.scar, face: C.white, H: 5, B: 13, hat: '#1c2740', trim: '#b04038', legs: '#857d6c', flag: '#17171a' });
  row('leg', { coat: C.green, face: C.black, legs: C.linen, H: 3, B: 13, belt: C.black, flag: '#2f4a2c', trim: C.brass }); row('legdrag', { coat: C.green, face: C.black, legs: C.buff, H: 4, B: 13, W: 24, belt: C.black, hat: '#191716', trim: '#3a3a30', flag: '#0f0e0e' }); row('ld17', { coat: C.scar, face: C.white, legs: C.buff, H: 4, B: 13, W: 24, belt: C.white, hat: '#1b1918', trim: C.white, flag: '#8d1f1b' }); row('ra', { coat: C.blue, face: C.red, W: 27, legs: C.white });
  row('off_us', { coat: C.blue, face: C.buff, legs: C.buff, vest: C.buff, W: 24, trim: C.brass, belt: C.buff }); row('off_gb', { coat: C.green, face: C.black, legs: C.buff, vest: C.buff, H: 4, B: 13, W: 24, belt: C.black, hat: '#161413', flag: '#0f0e0e' }); row('rid_us', { coat: C.blue, face: C.buff, legs: C.buff, W: 27, H: 1 }); row('rid_gb', { coat: C.scar, face: C.blue, legs: C.buff, W: 27, H: 1 });
  row('fl_us', { coat: C.blue, face: C.red, W: 28, flag: '#26365e', trim: '#c9c0a6' }); row('fl_7', { coat: C.scar, face: C.blue, W: 28, flag: '#22335c', trim: '#a8332c' }); row('fl_71', { coat: C.scar, face: C.white, H: 5, B: 13, hat: '#1c2740', W: 28, flag: '#cfc7b3', trim: '#2a3a63', legs: '#857d6c' });
  row('sponge', { coat: C.blue, face: C.red, W: 25 }); row('match', { coat: C.blue, face: C.red, W: 26, flag: '#ff7a2a' }); row('captor', { coat: C.blue, face: C.red, W: 27 });
  /* ---- 1775: New England farmers in their working clothes ---- */
  [['#d5ccb6', '#7d6a4c', '#7c6b4f', '#2f2820', 1, 13], ['#6d4f33', '#5a4029', '#6f6552', '#2b241d', 2, 12], ['#cfc4aa', '#4d5a68', '#584a38', '#3b3226', 2, 13], ['#5f6a6a', '#4b5454', '#8a7c62', '#241f1a', 1, 11], ['#7a6a44', '#61532f', '#6b5a42', '#2c251d', 1, 12], ['#dcd4c2', '#a08a62', '#5f5442', '#55452f', 2, 13], ['#8a5b3a', '#6d4529', '#7a6d56', '#2a231c', 1, 11], ['#46505a', '#38414a', '#8f8268', '#26211b', 2, 12]].forEach((c, i) => row('ne_' + i, { coat: c[0], face: c[1], legs: c[2], hat: c[3], H: c[4], B: c[5], W: i === 3 ? 21 : 22, belt: '#6a5136', shoe: '#33261b', vest: c[1], trim: c[3], hair: ['#3a2a1c', '#7a5a36', '#1f1712', '#5a4028', '#8d8378', '#46301d', '#6b4a2b', '#2a1d14'][i], skin: ['#c79a78', '#b98a66', '#cfa585', '#bd8e6c', '#c4957a', '#c79a78', '#7a5540', '#5f3f2d'][i] }));
  row('ne_sp', { coat: '#d5ccb6', face: '#7d6a4c', legs: '#7c6b4f', B: 13, H: 1, W: 25, trim: C.black }); row('ne_ma', { coat: '#6d4f33', face: '#5a4029', legs: '#6f6552', B: 12, H: 2, W: 26, flag: '#ff7a2a' }); row('ne_gn', { coat: '#46505a', face: '#38414a', legs: '#8f8268', B: 13, H: 1, W: 27, trim: C.black });
  row('li_red', { coat: C.scar, face: C.white, H: 3, B: 13, trim: C.white, flag: '#7b1b1b' }); row('li_yel', { coat: C.scar, face: '#c9a94a', H: 3, B: 13, trim: C.white, flag: '#e8e2d2' }); row('li_grn', { coat: C.scar, face: '#5f7a48', H: 3, B: 13, trim: C.white, flag: '#2f4a2c' });
  row('gren_a', { coat: C.scar, face: C.white, H: 7, trim: C.brass }); row('gren_b', { coat: C.scar, face: '#c9a94a', H: 7, trim: C.brass }); row('gren_c', { coat: C.scar, face: C.blue, H: 7, trim: C.brass });
  row('f5', { coat: C.scar, face: '#5f7a48' }); row('f52', { coat: C.scar, face: C.buff, legs: C.buff, vest: C.buff }); row('f38', { coat: C.scar, face: '#c9a94a' }); row('f43', { coat: C.scar, face: C.white }); row('marine', { coat: C.scar, face: C.white }); row('gua', { coat: C.scar, face: C.blue, B: 13 });
  /* ---- 1776 and 1777: Continentals as they were, mended and mismatched ---- */
  row('ct_brn', { coat: '#5f4630', face: '#8d2f26', legs: '#8a7f68', H: 1 }); row('ct_blu', { coat: '#2a3a5c', face: C.red, legs: '#9b917c', H: 1 }); row('ct_gry', { coat: '#6f706a', face: '#575852', legs: '#75684f', H: 2, B: 12, belt: '#6a5136' }); row('ct_grn', { coat: '#3f4c39', face: '#7a2f28', legs: '#857a62', H: 1 }); row('ct_blk', { coat: '#8c8068', face: '#5d5341', legs: '#6b604a', H: 1, B: 12, belt: C.buff }); row('ct_hun', { coat: '#a4957a', face: '#8b7b5c', legs: C.linen, H: 2, B: 12, belt: C.buff }); row('ct_tan', { coat: '#7a5f3f', face: C.white, legs: '#c3bba6', H: 1 }); row('ct_dk', { coat: '#2b2f3a', face: '#a3241f', legs: '#6e6451', H: 1, skin: '#6e4a35', hair: '#15110e' });
  row('mar_a', { coat: '#2b3750', face: '#d8d0bc', legs: '#8d8470', H: 6, B: 13, belt: '#4a3b29', hat: '#5a2a22' }); row('mar_b', { coat: '#34405a', face: '#d8d0bc', legs: '#a59b84', H: 2, B: 13, belt: '#4a3b29', hat: '#1c1a18' }); row('mar_c', { coat: '#5c4a38', face: '#d8d0bc', legs: '#8d8470', H: 6, B: 13, belt: '#4a3b29', hat: '#2f3a4a', skin: '#5f3f2d', hair: '#120d0a' });
  /* ---- Hessians ---- */
  const HB = '#22335a'; row('rall', { coat: HB, face: C.red, H: 8, vest: C.red, hair: '#d8d2c4' }); row('loss', { coat: HB, face: '#c4642c', H: 8, vest: '#c4642c', brass: '#b9b4a6', hair: '#d8d2c4' }); row('knyp', { coat: HB, face: C.black, H: 8, vest: C.black, hair: '#d8d2c4' }); row('jager', { coat: '#35502f', face: '#8d1f2b', legs: C.buff, vest: '#35502f', H: 1, W: 22, belt: C.buff, trim: '#35502f' }); row('ha', { coat: HB, face: C.red, W: 27, H: 1, hair: '#d8d2c4' }); row('ha_sp', { coat: HB, face: C.red, W: 25, H: 1 }); row('ha_ma', { coat: HB, face: C.red, W: 26, H: 1, flag: '#ff7a2a' });
  row('ranger', { coat: '#3a5a34', face: C.white, H: 3, B: 13, trim: C.white, flag: '#e8e2d2', belt: C.black, W: 21 });
  /* ---- generals, colors, townspeople ---- */
  row('off_ne', { coat: '#8b8468', face: '#5c573f', legs: '#9b917c', vest: '#d8d0bc', H: 2, B: 12, hat: '#4b3f30', W: 24, belt: '#4a3b29' }); row('off_red', { coat: C.scar, face: C.blue, legs: C.white, vest: C.white, W: 27, trim: C.brass, H: 1 }); row('off_rall', { coat: HB, face: C.red, legs: C.white, vest: C.white, W: 24, trim: C.brass, H: 1, hair: '#e2ddd0' }); row('rid_ne', { coat: '#5f6a6a', face: '#4b5454', legs: '#8a7c62', W: 27, H: 1, trim: C.black }); row('rid_hes', { coat: HB, face: C.red, legs: C.buff, W: 27, H: 1 });
  // a general with a weapon in his hand, seen from behind: sword, pistol, musket and bayonet, plain musket or rifle
  for (const n of ['off_us', 'off_gb', 'off_ne', 'off_red', 'off_rall']) for (const [k, w] of [['_s', 24], ['_p', 30], ['_m', 21], ['_n', 22]]) row(n + k, Object.assign({}, LIST[ROWS[n]], { W: w }));
  const fl = (n, coat, face, flag, trim, o) => row(n, Object.assign({ coat, face, W: 28, flag, trim }, o)); fl('fl_5', C.scar, '#5f7a48', '#5f7a48', '#a8332c'); fl('fl_52', C.scar, C.buff, '#c3ae84', '#a8332c', { legs: C.buff }); fl('fl_38', C.scar, '#c9a94a', '#c9a94a', '#a8332c'); fl('fl_43', C.scar, C.white, '#d9d3c4', '#a8332c'); fl('fl_47', C.scar, C.white, '#d9d3c4', '#22335c'); fl('fl_mar', C.scar, C.white, '#d9d3c4', '#a8332c'); fl('fl_rall', HB, C.red, '#d8d2c2', '#b8934a', { H: 8, vest: C.red }); fl('fl_loss', HB, '#c4642c', '#4d6b4a', '#b8934a', { H: 8, vest: '#c4642c' }); fl('fl_knyp', HB, C.black, '#2b2b30', '#b8934a', { H: 8, vest: C.black });
  [['#4a4a4c', '#2d2d30', 11, 1], ['#6b513a', '#4f3b28', 12, 2], ['#5d6660', '#454d48', 11, 1]].forEach((c, i) => row('civ_m' + i, { coat: c[0], face: c[1], legs: '#6d6350', hat: '#1f1b18', B: c[2], H: c[3], W: 27, belt: c[0], trim: '#1f1b18' })); [['#5b6472', '#e0dacb'], ['#7a5a48', '#d8d0bc'], ['#6d6d5a', '#e0dacb'], ['#7d4a42', '#d8d0bc']].forEach((c, i) => row('civ_w' + i, { coat: c[0], face: c[1], vest: c[1], legs: c[0], hat: '#ded8c8', trim: '#ded8c8', B: 14, H: 6, W: 27, belt: c[0] }));
  /* ---- April 1775: Smith's light companies and Percy's battalions ---- */
  row('li_4', { coat: C.scar, face: C.blue, H: 3, B: 13, trim: C.white, flag: '#22335c' }); row('li_10', { coat: C.scar, face: '#d8c36a', H: 3, B: 13, trim: C.white, flag: '#e8e2d2' }); row('f4', { coat: C.scar, face: C.blue }); row('f23', { coat: C.scar, face: C.blue, H: 7, trim: C.brass }); fl('fl_4', C.scar, C.blue, '#22335c', '#a8332c'); fl('fl_23', C.scar, C.blue, '#22335c', '#b8934a');
  /* ---- 1777, Burgoyne's army: coats cut short, hats cut down to caps with a horsehair crest, linen trousers. The crest colors are a guess ---- */
  const cut = (n, face, crest, o) => row(n, Object.assign({ coat: C.scar, face, H: 3, B: 13, legs: '#cfc5ab', trim: C.white, flag: crest }, o)); cut('f9_77', '#d9c25c', '#e8e2d2'); cut('f20_77', '#dccf94', '#e8e2d2'); cut('f21_77', C.blue, '#a8332c'); cut('f24_77', '#7f9a5e', '#e8e2d2'); cut('f62_77', '#cbb58a', '#d8c9a0'); cut('li77_a', C.white, '#2f4a2c'); cut('li77_b', '#d9c25c', '#a8332c'); cut('li77_c', C.blue, '#2f4a2c');
  row('bw_ried', { coat: HB, face: '#d2b24e', H: 1, trim: C.white, legs: '#b9ab8c', hair: '#d8d2c4' }); row('bw_rhetz', { coat: HB, face: C.white, H: 1, trim: C.white, legs: '#b9ab8c', hair: '#d8d2c4' }); row('bw_gren', { coat: HB, face: '#d2b24e', H: 8, vest: '#d2b24e', brass: '#b9b4a6', legs: '#b9ab8c', hair: '#d8d2c4' }); row('hanau', { coat: HB, face: C.red, H: 1, trim: C.white, hair: '#d8d2c4' });
  row('cana_a', { coat: '#c9bda0', face: '#3a4f78', legs: '#7a6a4e', H: 6, B: 12, hat: '#8d2f2a', belt: '#8d2f2a', trim: '#8d2f2a' }); row('cana_b', { coat: '#5c4a38', face: '#4a3b2c', legs: '#8d8068', H: 6, B: 12, hat: '#2f4a6a', belt: '#6a5136' }); row('cana_c', { coat: '#8d2f28', face: C.black, legs: '#7a6a4e', H: 2, B: 12, hat: '#2b241d', belt: '#6a5136' });
  fl('fl_21', C.scar, C.blue, '#22335c', '#b8934a', { H: 3, B: 13 }); fl('fl_62', C.scar, '#cbb58a', '#cbb58a', '#a8332c', { H: 3, B: 13 }); fl('fl_20', C.scar, '#dccf94', '#dccf94', '#a8332c', { H: 3, B: 13 }); fl('fl_9', C.scar, '#d9c25c', '#d9c25c', '#a8332c', { H: 3, B: 13 }); fl('fl_24', C.scar, '#7f9a5e', '#7f9a5e', '#a8332c', { H: 3, B: 13 }); fl('fl_ried', HB, '#d2b24e', '#d2b24e', '#d8d2c2'); fl('fl_ma', '#5f4630', C.red, '#8d2f26', '#d8d0bc');
  row('off_md', { coat: '#46505a', face: '#38414a', legs: '#9b917c', vest: '#c9bfa6', W: 24, trim: C.black, belt: '#4a3b29', H: 1 }); for (const [k, w] of [['_s', 24], ['_p', 30], ['_m', 21], ['_n', 22]]) row('off_md' + k, Object.assign({}, LIST[ROWS.off_md], { W: w }));
  /* which rows each unit look draws from, and the gun crews' [sponge, match, others] */
  const seq = (p, n) => Array.from({ length: n }, (_, i) => p + i);
  const LOOKS = { maryland: ['md_a', 'md_a', 'md_b', 'md_a', 'md_d', 'md_b', 'md_c', 'md_a'], virginia: ['va_a', 'va_b', 'va_c', 'va_d', 'va_a'], militia: ['mil_0', 'mil_1', 'mil_2', 'mil_3', 'mil_4', 'mil_5', 'mil_1', 'mil_2'], fus: ['fus'], light: ['li71', 'li16', 'li71', 'li16', 'li71'], legion: ['leg'], highland: ['high'],
    newe: seq('ne_', 8), line_l: ['li_red', 'li_yel', 'li_grn', 'li_red'], gren: ['gren_a', 'gren_b', 'gren_c', 'gren_a'], f47: ['f43'],
    va76: ['ct_hun', 'ct_brn', 'ct_blk', 'ct_hun', 'ct_gry', 'ct_dk'], cont76: ['ct_brn', 'ct_blk', 'ct_blu', 'ct_gry', 'ct_tan', 'ct_brn', 'ct_dk'], pa76: ['ct_hun', 'ct_grn', 'ct_blk', 'ct_brn', 'ct_gry'], nh76: ['ct_grn', 'ct_brn', 'ct_blk', 'ct_gry', 'ne_3'], marble: ['mar_a', 'mar_b', 'mar_a', 'mar_c'],
    light77: ['ct_hun', 'ct_blu', 'ct_hun', 'ct_brn'], va77: ['ct_hun', 'ct_blu', 'va_b', 'ct_hun', 'ct_dk', 'ct_gry'], pa77: ['ct_blu', 'md_b', 'ct_brn', 'ct_blu', 'ct_hun'], md77: ['md_a', 'md_d', 'ct_brn', 'md_b', 'md_c'], nj77: ['ct_blu', 'ct_tan', 'md_b', 'ct_dk'], nc77: ['ct_hun', 'ct_brn', 'ct_gry', 'ct_blu', 'ct_dk'],
    rifle77: ['ct_hun', 'mil_4', 'ct_hun', 'mil_0', 'ct_blk'], nh77: ['ct_blu', 'ne_1', 'ct_brn', 'ct_gry', 'ne_4', 'ct_grn', 'ne_0'], ny77: ['ct_brn', 'ne_6', 'ct_blu', 'ct_hun', 'ne_2', 'ct_dk'], ma77: ['ne_1', 'ct_blu', 'ct_brn', 'ne_7', 'ct_gry', 'ct_dk', 'ne_5'], f9: ['f9_77'], f20: ['f20_77'], f21: ['f21_77'], f24: ['f24_77'], f62: ['f62_77'], li77: ['li77_a', 'li77_b', 'li77_c', 'li77_a'], riedesel: ['bw_ried'], rhetz: ['bw_rhetz'], brgren: ['bw_gren'], cana: ['cana_a', 'cana_b', 'cana_a', 'cana_c'] };
  const CREW = { ra: ['sponge', 'match', 'ra'], usgun: ['sponge', 'match', 'ra'], newegun: ['ne_sp', 'ne_ma', 'ne_gn'], hegun: ['ha_sp', 'ha_ma', 'ha'] };
  const FLAGS = ['', 'fl_us', 'fl_7', 'fl_71', 'fl_5', 'fl_52', 'fl_38', 'fl_43', 'fl_47', 'fl_mar', 'fl_rall', 'fl_loss', 'fl_knyp', 'fl_4', 'fl_23', 'fl_21', 'fl_62', 'fl_20', 'fl_9', 'fl_24', 'fl_ried', 'fl_ma'];
  const STAFF = { cowpens: { us: ['off_us', 'rid_us'], gb: ['off_gb', 'rid_gb'] }, bunker: { us: ['off_ne', 'rid_ne'], gb: ['off_red', 'rid_gb'] }, trenton: { us: ['off_us', 'rid_us'], gb: ['off_rall', 'rid_hes'] }, brandywine: { us: ['off_us', 'rid_us'], gb: ['off_red', 'rid_gb'] } };
  for (const id of ['lexington', 'concord', 'battleroad']) STAFF[id] = { us: ['off_md', 'rid_ne'], gb: ['off_red', 'rid_gb'] }; for (const id of ['freeman', 'bemis']) STAFF[id] = { us: ['off_us', 'rid_us'], gb: ['off_red', 'rid_gb'] };
  const HC = [['#6a4128', '#1d1612'], ['#7d4a28', '#2a1a12'], ['#241a14', '#0f0c0a'], ['#8a857c', '#4d4a46'], ['#3a2417', '#120d0a'], ['#7a5430', '#33231a']];
  const BL = { us: '#28375a', gb: '#23301f', r: '#7c211c', n: '#5b4a34' };

  function palette() { const w = 20, h = LIST.length, d = new Float32Array(w * h * 4), c = new THREE.Color(); LIST.forEach((r, j) => { Object.keys(S).forEach(k => { c.set(r[k]); const i = (j * w + S[k]) * 4; d[i] = c.r; d[i + 1] = c.g; d[i + 2] = c.b; d[i + 3] = 1; }); const i = (j * w + 16) * 4; d[i] = r.H; d[i + 1] = r.B; d[i + 2] = r.W; d[i + 3] = 1; }); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; }

  /* poses: [left arm pitch, yaw, elbow, lean] [right arm pitch, yaw, elbow, head] [piece x, y, z, pitch] [piece yaw, hips, knees, drop] */
  const P = { SHOULDER: 0, AIM: 1, LOAD: 2, CHARGE: 3, READY: 4, RUN: 5, DOWN: 6, CRAWL: 7, YIELD: 8, RIDE: 9, SABRE: 10, SPONGE: 11, EASE: 12, MATCH: 13, PUSH: 14, FLAG: 15, CUT: 16, PRIME: 17, POINT: 18 };
  const POSE = [
    [.35, -.1, 1.25, 0, .04, 0, .12, 0, .16, 1.02, .16, 1.5, 0, 0, 0, 0],
    [1.42, -.42, .1, .06, 1.15, .25, 1.35, .12, -.09, 1.5, .24, .01, 0, 0, 0, 0],
    [.95, -.35, .55, .04, 1.75, .2, .75, .15, .06, .42, .34, 1.42, 0, 0, 0, 0],
    [.95, -.45, .5, .22, -.25, .1, 1.25, 0, -.17, 1.04, .2, .17, -.12, 0, 0, 0],
    [.55, -.4, .8, .02, .12, .1, .75, 0, -.12, 1.02, .2, .85, -.35, 0, 0, 0],
    [.35, 0, 1.4, .22, .35, 0, 1.4, -.1, -.3, .78, .1, .05, 0, 0, 0, 0],
    [2.5, .35, .3, 0, .5, -.5, .4, .1, -.62, 1.1, -.02, 1.5, 0, .06, .1, 0],
    [2.6, -.1, .5, 0, 2.1, .1, .7, -.5, -.7, 1.3, 0, 1.5, 0, .1, .25, 0],
    [2.75, .25, .15, 0, 2.75, .25, .15, .05, .1, .05, .62, 0, 1.3, 0, 0, 0],
    [.6, -.25, .75, 0, .35, 0, 1.25, 0, -.27, 1.13, .28, 1.35, 0, 1.2, 1.15, 0],
    [.7, -.25, .6, .32, 1.75, .05, .25, 0, -.23, 1.66, .55, .42, 0, 1.15, 1.1, 0],
    [1.15, -.25, .35, .18, 1.0, -.2, .5, .1, 0, 1.12, .55, 0, 0, .1, .12, 0],
    [.08, .05, .2, 0, .08, .05, .2, 0, 0, -5, 0, 0, 0, 0, 0, 0],
    [.1, 0, .3, 0, 1.0, .15, .25, 0, -.24, 1.32, .75, .25, .35, 0, 0, 0],
    [1.1, -.1, .3, .42, 1.1, -.1, .3, -.25, 0, -5, 0, 0, 0, .1, .1, 0],
    [1.0, -.35, 1.1, 0, .75, -.2, 1.2, 0, 0, 1.0, .24, 1.5, 0, 0, 0, 0],
    [.7, -.25, .6, .28, 2.5, .1, .5, .1, -.23, 1.92, .3, 1.15, 0, 1.15, 1.1, 0],
    [.7, -.3, .8, .3, 1.15, -.3, .6, .3, 0, -5, 0, 0, 0, .05, .1, 0],
    [.6, -.25, .75, .06, 1.55, .1, .05, 0, -.22, 1.52, .72, .1, 0, 1.2, 1.15, 0]];

  /* ---- shaders ---- */
  const common = { uPal: { value: null }, uPose: { value: [] }, uTime: { value: 0 }, uScale: { value: 1.03 }, uBlood: { value: 1 } };
  const V_MAN = `
    attribute vec3 aT; attribute vec4 iA, iB, iC, iD; uniform sampler2D uPal; uniform vec4 uPose[${POSE.length * 4}]; uniform float uTime, uScale; varying vec3 vCol; varying float vStain;
    vec3 rx(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);} vec3 ry(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
    void man(out vec3 p,out vec3 n){
      p=position;n=normal;float slot=aT.x,part=aT.y,vr=aT.z;int row=int(iD.x+.5);vec4 look=texelFetch(uPal,ivec2(16,row),0);
      vec4 base=texelFetch(uPal,ivec2(int(slot+.5),row),0);vCol=base.rgb*(.86+.28*fract(iD.w*7.31+slot*.37));vStain=0.;
      bool hide=false;int miss=int(iD.y+.5);
      if(vr>.5){float d=min(min(abs(vr-look.x),abs(vr-look.y)),abs(vr-look.z));hide=d>.4;if(vr>30.5){int bit=int(vr-31.+.5);hide=(miss&(1<<bit))==0;}}
      if(part>1.5&&part<9.5){int lb=-1;if(part<2.5||(part>7.5&&part<8.5))lb=0;else if(part<3.5||part>8.5)lb=1;else if(part<4.5||(part>5.5&&part<6.5))lb=2;else lb=3;if((miss&(1<<lb))!=0)hide=true;}
      int a=int(iB.x+.5)*4,b=int(iB.y+.5)*4;float k=iB.z;vec4 q0=mix(uPose[a],uPose[b],k),q1=mix(uPose[a+1],uPose[b+1],k),q2=mix(uPose[a+2],uPose[b+2],k),q3=mix(uPose[a+3],uPose[b+3],k);
      float amp=iC.x,ph=iC.y,L=part<2.5||(part>3.5&&part<4.5)||(part>5.5&&part<6.5)||(part>7.5&&part<8.5)?1.:-1.;
      if(part>7.5&&part<9.5){float el=L>0.?q0.z:q1.z;vec3 e=vec3(.235*L,1.18,0.);p=rx(p-e,-el)+e;n=rx(n,-el);}
      if((part>1.5&&part<3.5)||(part>7.5&&part<9.5)){float pi=L>0.?q0.x:q1.x,yw=L>0.?q0.y:q1.y;pi+=(1.-min(1.,abs(q2.y)*.2))*0.+sin(ph+(L>0.?3.14:0.))*amp*(q2.y<-2.?.7:.12);vec3 s=vec3(.21*L,1.47,0.);p=ry(rx(p-s,-pi),yw*L)+s;n=ry(rx(n,-pi),yw*L);}
      if(part>5.5&&part<7.5){float kn=q3.z+max(0.,sin(ph+(L>0.?1.2:4.34)))*amp*1.25;vec3 e=vec3(.085*L,.52,0.);p=rx(p-e,kn)+e;n=rx(n,kn);}
      if(part>3.5&&part<7.5){float hp=q3.y+sin(ph+(L>0.?0.:3.14))*amp;float sp=q3.y>.5?.38*L:0.;vec3 e=vec3(.085*L,.95,0.);p=ry(rx(p-e,-hp),sp)+e;n=ry(rx(n,-hp),sp);if(q3.y>.5)p.x+=.1*L;}
      if(part>10.5&&part<11.5&&q3.y>.5){vec3 e=vec3(0.,.95,0.);p=rx(p-e,.5)+e;p.x*=1.25;}
      if(part>9.5&&part<10.5||part>11.5){if(part>11.5){float w=-p.y;p.x+=sin(uTime*3.2+w*4.+iD.w*9.)*.1*w;p.z-=w*w*.1;n.x+=cos(uTime*3.2+w*4.)*.3;}p=ry(rx(p,-q2.w),q3.x)+q2.xyz;n=ry(rx(n,-q2.w),q3.x);if(q2.y<-2.)hide=true;}
      if(part>.5&&part<1.5){vec3 e=vec3(0.,1.55,0.);p=rx(p-e,q1.w)+e;n=rx(n,q1.w);}
      if(part<3.5||part>7.5){if(part<10.5||part>10.5){float ln=q0.w;vec3 e=vec3(0.,.95,0.);if(p.y>.95||part>.5){p=rx(p-e,ln)+e;n=rx(n,ln);}}}
      p.y+=abs(sin(ph))*amp*.06;
      if(hide)p=vec3(0.,-9.,0.);
      if(iD.z>0.){float bl=smoothstep(.62,.0,distance(position.xy,vec2((fract(iD.w*13.)-.5)*.3,1.15+.35*(fract(iD.w*29.)-.5))));vStain=bl*iD.z*step(part,11.5)*step(.5,1.-step(9.5,part)*step(part,10.5));}
      float sz=uScale*(.95+.1*fract(iD.w*3.7));p*=sz;
      if(iC.z!=0.){float fa=iC.w;p=ry(p,-fa);n=ry(n,-fa);p=rx(p,iC.z);n=rx(n,iC.z);p=ry(p,fa);n=ry(n,fa);p.y+=.13*abs(sin(iC.z));}
      p=ry(p,iA.w)+iA.xyz;n=ry(n,iA.w);
    }`;
  const V_HORSE = `
    attribute vec3 aT; attribute vec4 iA, iB, iC; uniform float uTime, uScale; varying vec3 vCol; varying float vStain; uniform vec3 uHC[24];
    vec3 rx(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);} vec3 ry(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);} vec3 rz(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
    void man(out vec3 p,out vec3 n){p=position;n=normal;float slot=aT.x,part=aT.y;int hc=int(iB.x+.5);vStain=0.;
      if(slot<.5)vCol=uHC[hc*2];else if(slot<1.5)vCol=uHC[hc*2+1];else if(slot<2.5)vCol=uHC[12+int(iB.y+.5)];else if(slot<3.5)vCol=vec3(.06,.035,.02);else vCol=vec3(.4);
      vCol*=.88+.24*fract(iB.z*5.3);float amp=iC.x,ph=iC.y,gal=smoothstep(.45,.75,amp);
      if(part>1.5&&part<9.5){float i=part>5.5?part-6.:part-2.;bool hind=i>1.5;bool lf=mod(i,2.)<.5;float o=mix((lf==hind)?0.:3.14,hind?(lf?3.4:3.9):(lf?0.:.6),gal);vec3 h=vec3(lf?.17:-.17,1.2,hind?-.68:.55);
        if(part>5.5){vec3 e=vec3(h.x,.73,h.z);float kn=max(0.,sin(ph+o+1.3))*amp*1.9;kn=hind?-kn*.8:kn;p=rx(p-e,kn)+e;n=rx(n,kn);}
        float sw=sin(ph+o)*amp;p=rx(p-h,-sw)+h;n=rx(n,-sw);}
      if(part>.5&&part<1.5){vec3 e=vec3(0.,1.35,.6);float nd=iC.w+sin(ph*(gal>.5?1.:2.))*amp*.12;p=rx(p-e,nd)+e;n=rx(n,nd);}
      if(part>9.5){vec3 e=vec3(0.,1.4,-.94);float sw=-.2-amp*.9+sin(uTime*1.3+iB.z*20.)*.08;p=ry(rx(p-e,-sw),sin(uTime*.9+iB.z*9.)*.15)+e;n=rx(n,-sw);}
      if(aT.z>.5&&iB.y<-.5)p=vec3(0.,1.2,0.);
      float bob=gal*sin(ph)*.09;p=rx(p-vec3(0.,1.2,0.),bob)+vec3(0.,1.2,0.);p.y+=abs(sin(ph))*amp*.1;p*=uScale;
      if(iC.z!=0.){p=rz(p,iC.z);n=rz(n,iC.z);p.y+=.3*abs(sin(iC.z));}
      p=ry(p,iA.w)+iA.xyz;n=ry(n,iA.w);}`;
  function patch(m, vs, un, depth) { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, un); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + vs); if (depth) sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 mp,mn;man(mp,mn);vec3 transformed=mp;'); else { sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 mp,mn;man(mp,mn);vec3 objectNormal=normalize(mn);').replace('#include <begin_vertex>', 'vec3 transformed=mp;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol;varying float vStain;uniform float uBlood;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <color_fragment>', 'diffuseColor.rgb*=mix(vCol,vec3(.16,.012,.01),clamp(vStain*uBlood,0.,.92));'); } }; m.customProgramCacheKey = () => (depth ? 'd' : 'l') + vs.length + (un.uHC ? 'h' : 'm'); return m; }

  class Crowd { // many men or horses in one draw call
    constructor(geo, max, vs, un, na, shadow) { this.max = max; this.g = geo; this.at = {}; for (const a of na) { const b = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(a, b); this.at[a] = b.array; } this.na = na; this.n = 0; geo.instanceCount = 0; const u = Object.assign({}, un); this.u = u; this.mesh = new THREE.Mesh(geo, patch(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), vs, u)); this.mesh.frustumCulled = false; if (shadow) { this.mesh.castShadow = true; this.mesh.customDepthMaterial = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), vs, u, true); } }
    begin() { this.n = 0; }
    end() { this.g.instanceCount = this.n; for (const a of this.na) { const b = this.g.attributes[a]; b.clearUpdateRanges(); b.addUpdateRange(0, this.n * 4); b.needsUpdate = true; } this.mesh.visible = this.n > 0; }
  }
  function men(max, near, shadow, scale) { if (!common.uPal.value) { common.uPal.value = palette(); common.uPose.value = POSE.flatMap(p => [0, 4, 8, 12].map(i => new THREE.Vector4(p[i], p[i + 1], p[i + 2], p[i + 3]))); } const c = new Crowd(near === 'tiny' ? tinyMan() : soldier(near), max, V_MAN, Object.assign({}, common, { uScale: { value: scale || 1.03 } }), ['iA', 'iB', 'iC', 'iD'], shadow);
    c.add = function (x, y, z, h, pa, pb, k, amp, ph, fall, fdir, rw, miss, blood, seed) { const i = this.n * 4; if (this.n >= this.max) return; this.n++; const { iA, iB, iC, iD } = this.at; iA[i] = x; iA[i + 1] = y; iA[i + 2] = z; iA[i + 3] = h; iB[i] = pa; iB[i + 1] = pb; iB[i + 2] = k; iC[i] = amp; iC[i + 1] = ph; iC[i + 2] = fall; iC[i + 3] = fdir; iD[i] = rw; iD[i + 1] = miss; iD[i + 2] = blood; iD[i + 3] = seed; }; return c; }
  const hc = { value: [] }; function horses(max, near, shadow, scale) { if (!hc.value.length) { HC.forEach(c => c.forEach(x => { const q = new THREE.Color(x); hc.value.push(new THREE.Vector3(q.r, q.g, q.b)); })); ['us', 'gb', 'r', 'n'].forEach(k => { const q = new THREE.Color(BL[k]); hc.value.push(new THREE.Vector3(q.r, q.g, q.b)); }); while (hc.value.length < 24) hc.value.push(new THREE.Vector3()); } const c = new Crowd(horse(near), max, V_HORSE, { uTime: common.uTime, uScale: { value: scale || 1 }, uHC: hc, uBlood: common.uBlood }, ['iA', 'iB', 'iC'], shadow);
    c.add = function (x, y, z, h, coat, blanket, seed, amp, ph, roll, neck) { const i = this.n * 4; if (this.n >= this.max) return; this.n++; const { iA, iB, iC } = this.at; iA[i] = x; iA[i + 1] = y; iA[i + 2] = z; iA[i + 3] = h; iB[i] = coat; iB[i + 1] = blanket; iB[i + 2] = seed; iC[i] = amp; iC[i + 1] = ph; iC[i + 2] = roll; iC[i + 3] = neck || 0; }; return c; }

  /* 3-pounder "grasshopper": brass barrel, wooden carriage with shafts fore and aft */
  function gun() {
    const g = new THREE.Group(), brass = new THREE.MeshStandardMaterial({ color: '#b08a3e', metalness: .75, roughness: .38 }), wood = new THREE.MeshLambertMaterial({ color: '#6d737c' }), iron = new THREE.MeshLambertMaterial({ color: '#1d1d1f' }), raw = new THREE.MeshLambertMaterial({ color: '#6b4c30' });
    const put = (geo, mat, x, y, z, rx, ry, rz, par) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); m.castShadow = true; m.receiveShadow = true; (par || g).add(m); return m; };
    const barrel = new THREE.Group(); barrel.position.set(0, .82, .05); g.add(barrel); const prof = [[0, -.52], [.03, -.52], [.05, -.49], [.03, -.45], [.105, -.44], [.108, -.38], [.095, -.36], [.088, .05], [.092, .07], [.08, .09], [.064, .58], [.072, .6], [.085, .66], [.08, .7], [.045, .7], [.043, .5]].map(p => new THREE.Vector2(p[0], p[1])); const lat = new THREE.LatheGeometry(prof, 20); lat.rotateX(PI / 2); put(lat, brass, 0, 0, 0, 0, 0, 0, barrel); put(new THREE.CylinderGeometry(.03, .03, .36, 10), brass, 0, 0, 0, 0, 0, PI / 2, barrel); put(new THREE.CircleGeometry(.044, 14), new THREE.MeshBasicMaterial({ color: '#050505' }), 0, 0, .705, 0, 0, 0, barrel); put(new THREE.CylinderGeometry(.006, .006, .02, 6), iron, 0, .098, -.36, 0, 0, 0, barrel);
    for (const s of [1, -1]) { put(new THREE.BoxGeometry(.055, .22, 1.05), wood, s * .15, .72, -.12, -.12); put(new THREE.BoxGeometry(.06, .13, 1.0), wood, s * .13, .5, -.98, -.36); put(new THREE.CylinderGeometry(.028, .02, 1.25, 8), raw, s * .27, .62, 1.0, PI / 2 + .04); put(new THREE.CylinderGeometry(.028, .02, 1.1, 8), raw, s * .27, .52, -1.55, PI / 2 - .12);
      const w = new THREE.Group(); w.position.set(s * .5, .52, .02); w.rotation.y = PI / 2; g.add(w); const rim = new THREE.TorusGeometry(.49, .04, 8, 28); put(rim, wood, 0, 0, 0, 0, 0, 0, w); put(new THREE.TorusGeometry(.522, .02, 6, 28), iron, 0, 0, 0, 0, 0, 0, w); put(new THREE.CylinderGeometry(.075, .09, .2, 12), wood, 0, 0, 0, PI / 2, 0, 0, w); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2, q = put(new THREE.BoxGeometry(.035, .4, .04), wood, Math.cos(a) * .27, Math.sin(a) * .27, 0, 0, 0, a - PI / 2, w); } g['w' + (s > 0 ? 'L' : 'R')] = w; }
    put(new THREE.CylinderGeometry(.045, .045, 1.05, 8), iron, 0, .52, .02, 0, 0, PI / 2); put(new THREE.BoxGeometry(.3, .08, .2), wood, 0, .6, -.45); put(new THREE.BoxGeometry(.09, .06, .22), raw, 0, .7, -.4); put(new THREE.BoxGeometry(.28, .1, .3), wood, 0, .32, -1.42, -.36);
    const bk = new THREE.Group(); bk.position.set(-.95, 0, .55); g.add(bk); put(new THREE.CylinderGeometry(.13, .11, .26, 12, 1, true), raw, 0, .13, 0, 0, 0, 0, bk).material.side = THREE.DoubleSide; put(new THREE.CircleGeometry(.12, 12), new THREE.MeshLambertMaterial({ color: '#1c2830' }), 0, .22, 0, -PI / 2, 0, 0, bk); g.bucket = bk; g.barrel = barrel;
    const box = new THREE.Group(); box.position.set(1.5, 0, -4.6); g.add(box); put(new THREE.BoxGeometry(.75, .42, .45), wood, 0, .25, 0, 0, 0, 0, box); put(new THREE.BoxGeometry(.8, .05, .5), iron, 0, .48, 0, 0, 0, 0, box); g.box = box; return g;
  }
  /* loose limb, 0-1 arms, 2-3 legs */
  function limbGeo(leg) { const b = new Build(); if (leg) { b.set(0).loft([[0, -.4, 0, .06, .065], [0, -.1, 0, .07, .075], [0, .3, 0, .08, .085]], 6, 'y'); b.set(1).box(0, -.42, .06, .09, .08, .24); } else { b.set(0).loft([[0, -.25, 0, .046, .05], [0, .28, 0, .06, .064]], 6, 'y'); b.set(1).box(0, -.31, 0, .06, .13, .08); } b.set(2).loft([[0, leg ? .3 : .28, 0, .07, .075], [0, leg ? .34 : .32, 0, .05, .055]], 6, 'y'); const g = b.done(); return g; }
  G.Models = { LOOKS, CREW, FLAGS, STAFF, S, ROWS, LIST, P, POSE, men, horses, gun, limbGeo, common, Build };
})(window);
