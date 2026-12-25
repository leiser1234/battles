/* THE BATTLE ROAD — April 19, 1775, from Meriam's Corner to Lexington. The third stage of three.
   About six miles of road are drawn at one fifth of their length, so that the running fight fits in half an hour. Men, walls and musket ranges are full size.
   Axes: the column marches toward -z, which is east, toward Boston. +x is south of the road and -x is north. */
(function (G) {
  const KIT = G.TerrainKit || (typeof require !== 'undefined' ? require('./terrain.js') : null), A = G.April19 || require('./april19.js'), PI = Math.PI, { clamp, smooth } = KIT;
  const hill = (x, z, X, Z, h, a, b) => h * Math.exp(-(((x - X) / a) ** 2) - ((z - Z) / b) ** 2);
  const ROAD = [[-6, 1100], [0, 980], [2, 900], [14, 800], [6, 690], [0, 590], [10, 500], [16, 420], [12, 372], [-40, 322], [-84, 268], [-88, 226], [-70, 150], [-46, 50], [-18, -70], [4, -190], [10, -300], [6, -390], [22, -450], [14, -540], [0, -640], [6, -760], [2, -880], [-6, -960], [4, -1050], [0, -1230]];
  const BR1 = [[-330, 860], [-140, 876], [-40, 880], [2, 882], [90, 874], [330, 890]], BR2 = [[-330, 470], [-120, 440], [0, 424], [16, 420], [120, 430], [330, 410]];
  /* where the companies lay in wait: [x, z, how long a hold] */
  const N = -1, SO = 1;
  const Z = {
    id: 'battleroad', order: 0, group: A.GROUP, stage: 2, name: 'The Battle Road', date: 'April 19, 1775', year: 1775, place: 'The Bay Road, from Concord to Lexington, in the afternoon', startClock: 12 * 60 + 25, rate: 4.4, stale: 0, fresh: 1, skirmish: 1, roving: 1, sight: 520, los: 1,
    ground: {
      bounds: [-332, 332, -1280, 1120], treeMax: 1500,
      creeks: [{ name: 'Mill Brook', w: 7, drop: .9, bank: 6, line: BR1 }, { name: 'Elm Brook', w: 6, drop: .8, bank: 6, line: BR2 }],
      cross: [{ name: "Bridge at Meriam's Corner", x: 2, z: 882, r: 5, h: 0, bridge: 1, wood: 1, bw: 3, len: 9 }, { name: 'Lincoln Bridge', x: 16, z: 420, r: 5, h: .05, bridge: 1, wood: 1, bw: 3, len: 9 }, ...[[-90, 878, 12], [110, 876, 12], [-210, 868, 12], [220, 882, 12], [-96, 437, 12], [100, 428, 12], [210, 421, 12], [-220, 454, 12]].map(([x, z, r]) => ({ name: 'Ford', x, z, r, h: 0, len: 10 }))], // a man on foot could cross the brooks almost anywhere
      height(x, z) {
        let y = 5 + hill(x, z, -120, 1040, 13, 75, 90) + hill(x, z, 30, 570, 7, 260, 95) + hill(x, z, 0, 240, 9, 260, 130) + hill(x, z, -20, -40, 4, 220, 130) + hill(x, z, 74, -322, 9, 46, 60) + hill(x, z, -40, -470, 3, 100, 60) + hill(x, z, 66, -452, 11, 24, 30) + hill(x, z, 0, -590, 10, 200, 62) + hill(x, z, 60, -800, 4, 160, 70) + hill(x, z, 0, -1165, 12, 230, 70);
        for (const b of [BR1, BR2]) y -= 3.6 * smooth(70, 8, KIT.toLine(b, x, z)[0]); return y + (KIT.fbm(x / 46, z / 46) - .5) * 2.2;
      },
      after(T) { for (const c of T.cross) if (c.bridge) c.y = Math.max(T.height(c.x, c.z - 11), T.height(c.x, c.z + 11)) + .2; },
      roads: [{ name: 'The Bay Road', w: 4.6, line: ROAD }, { name: 'Old Bedford Road', w: 3, line: [[2, 900], [-60, 906], [-170, 930], [-332, 990]] }, { w: 2.6, line: [[0, 590], [90, 610], [220, 640], [332, 660]] }, { w: 2.8, line: [[-6, -960], [-60, -1000], [-150, -1080], [-240, -1230]] }],
      rough(x, z) { const w = KIT.vnoise(x / 60 + 2, z / 60); return KIT.toLine(ROAD, x, z)[0] < 5 ? 0 : w > .6 ? .16 : .05; },
      trees(x, z) {
        const d = KIT.toLine(ROAD, x, z)[0]; if (d < 9) return 0; if (x > -78 && x < 40 && z > 180 && z < 262 && d < 70) return .8; if (x < -100 && x > -190 && z > 200 && z < 400) return .16; if (Math.hypot((x - 74) / 62, (z + 322) / 66) < 1) return .62; if (Math.hypot(x - 66, z + 452) < 38) return .5; if (Math.abs(z + 590) < 60) return KIT.vnoise(x / 40, z / 40) > .55 ? .5 : .02;
        if (z < -860 && z > -1130) return .012; const v = KIT.vnoise(x / 66 + 21, z / 66); return v > .66 ? .55 : v > .5 ? .03 : .008; // woodlots here and there; by 1775 most of the land had been cleared
      }, pine: .24,
      orchards: [{ x: 64, z: 342, nx: 6, nz: 5, gap: 11, r: .2 }, { x: -60, z: 640, nx: 5, nz: 4, gap: 11, r: 0 }, { x: 62, z: -650, nx: 5, nz: 4, gap: 11, r: .1 }, { x: 80, z: 940, nx: 4, nz: 4, gap: 11, r: .3 }],
      buildings(T) {
        const R = KIT.mulberry(1904), B = [], P = (x, z, w, d, h, r, k) => KIT.put(B, { x, z, w, d, h, r, k, c: R() }, 1), F = (x, z, r, b) => { P(x, z, 12, 9, 5.7, r, 'frame'); if (b) P(x + b[0], z + b[1], 12, 9, 4.2, r, 'barn'); };
        F(-34, 928, 1.2, [-24, 22]); F(34, 1010, -1.6, [18, 14]); F(28, 662, -1.6, [20, -6]); F(-30, 588, 1.6, [-22, 8]); F(36, 540, -1.5); P(44, 446, 14, 9, 4, -1.5, 'shop'); // Meriam's, the Brooks houses and the tannery
        F(-112, 142, 1.4, [-22, -8]); F(-84, 62, 1.35, [-20, 14]); F(-42, -30, 1.4); F(34, -168, -1.6, [24, 6]); // Hartwell's tavern and Samuel Hartwell's, and beyond
        F(-32, -560, 1.7, [-18, -14]); F(-28, -700, 1.6); F(38, -790, -1.6, [22, 8]); // Fiske's
        P(-25, -1018, 17, 13, 9, PI / 2, 'mhouse'); P(46, -1010, 15, 11, 6, -1.7, 'frame'); P(-58, -958, 12, 9, 5.8, 1, 'frame'); P(-48, -1050, 12, 9, 5.8, 1.6, 'frame'); P(42, -1068, 12, 9, 5.8, -1.6, 'frame'); P(40, -930, 12, 9, 5.6, -1.6, 'frame'); P(-30, -1096, 11, 8, 5.6, 1.6, 'frame'); P(36, -1190, 16, 11, 6, -1.6, 'frame'); P(62, -1186, 12, 9, 4.2, -1.6, 'barn'); return B.filter(b => T.onRoad(b.x, b.z) > 2 || b.k === 'mhouse'); // Lexington, and Munroe's tavern on the hill
      }
    },
    env: Object.assign({}, A.SPRING, { sun: [.5, .66, .56], paint: (x, z, T, n, m, mix) => A.paint(x, z, T, n, m, mix) }),
    lines: [], gen: { us: [-120, 900], gb: [4, 1012] }, generals: { us: ['The Militia Colonels', 'American'], gb: ['Francis Smith', 'British'] }, gunName: 'A 6-pounder', ownGun: { us: 'field gun', gb: '6-pounder' }, gunLb: 6,
    kinds: Object.assign({}, A.kinds, { regular: Object.assign({}, A.kinds.regular, { quick: 1.55 }), militia: Object.assign({}, A.kinds.militia, { ranks: 2, sp: 1.3, form: 8, base: 64, hold: 78, run: 2.6 }) }),
    fatigue: { us: 14, gb: 30 }, aim: { us: .3, gb: .16 }, mortal: { us: .5, gb: .27 }, even: { us: [-6, .93], gb: [6, 1.06] }, yield: { us: [0, 0], gb: [.008, .006] }, yieldAny: 1, melee: .4, spots: { N, SO },
    units: [], flee: { us: { z: 0, pull: 1.6 }, gb: { x: 2, z: -1210, h: 0 } }, plans: { us: ['hist', 'block'], gb: ['hist', 'close'] }, zone: { us: [-300, 300, -900, 940], gb: [-120, 120, 930, 1100] }, box: [-318, 318, -1262, 1106], ky: 1.7, speeds: [0, 1, 2, 4],
    spent: { us: 'The column is stuck fast on the road.', gb: 'The militia have lost touch with the column.' },
    refuse: (S, u) => !u.own && u.side === 'gb' && u.role === 'road' && !(u.near && u.near.d < 44 && Math.abs(u.near.pt.x - Z.along(u.near.pt.z)) < 30), ROAD // the men on the road are kept to the road
  };
  const u = (id, side, name, short, n, x, z, o) => Z.units.push(Object.assign({ id, side, name, short, kind: side === 'us' ? 'militia' : 'regular', n, x, z, look: side === 'us' ? 'newe' : 'line_l', src: 'wiki', role: 'line' }, o));
  /* The column. Smith's force was about 700, from the grenadier and light companies of eleven regiments; how it was told off on the road is an estimate. */
  const E = { h: PI, form: 'column', ammo: 30 };
  u('van', 'gb', 'Advance guard', 'Advance guard', 60, 0, 968, Object.assign({ role: 'road', look: 'li_grn' }, E)); u('gr1', 'gb', 'Grenadiers, first division', 'Grenadiers (1st)', 100, -1, 1000, Object.assign({ role: 'road', look: 'gren' }, E)); u('gr2', 'gb', 'Grenadiers, second division', 'Grenadiers (2nd)', 100, -3, 1034, Object.assign({ role: 'road', look: 'gren' }, E)); u('gr3', 'gb', 'Grenadiers, third division', 'Grenadiers (3rd)', 100, -5, 1066, Object.assign({ role: 'road', look: 'gren' }, E)); u('rea', 'gb', 'Rear guard', 'Rear guard', 80, -6, 1098, Object.assign({ role: 'road', look: 'li_yel' }, E));
  u('fn1', 'gb', 'North flankers, leading', 'Flankers, north (1)', 60, -52, 990, Object.assign({ role: 'flank', look: 'line_l', side2: N }, E)); u('fn2', 'gb', 'North flankers, following', 'Flankers, north (2)', 60, -58, 1046, Object.assign({ role: 'flank', look: 'li_10' }, E)); u('fs1', 'gb', 'South flankers, leading', 'Flankers, south (1)', 60, 52, 984, Object.assign({ role: 'flank', look: 'line_l' }, E)); u('fs2', 'gb', 'South flankers, following', 'Flankers, south (2)', 60, 58, 1040, Object.assign({ role: 'flank', look: 'li_4' }, E));
  /* Percy's brigade, about 1,000 men and two 6-pounders, on the rise east of the common */
  u('p4', 'gb', "Percy: 4th Foot", '4th Foot', 240, -92, -1142, { role: 'percy', h: 0, look: 'f4', flag: 13, fat: 18, arrive: 1e9 }); u('p23', 'gb', 'Percy: 23rd Foot', '23rd Foot', 220, 0, -1148, { role: 'percy', h: 0, look: 'f23', flag: 14, fat: 18, arrive: 1e9 }); u('p47', 'gb', 'Percy: 47th Foot', '47th Foot', 240, 92, -1142, { role: 'percy', h: 0, look: 'f47', flag: 8, fat: 18, arrive: 1e9 }); u('pm', 'gb', 'Percy: 1st Marines', 'Marines', 260, 0, -1204, { role: 'percy', h: 0, look: 'marine', flag: 9, fat: 18, arrive: 1e9 });
  u('pg1', 'gb', "Percy's first 6-pounder", '6-pounder', 9, -36, -1136, { kind: 'gun', role: 'pgun', h: 0, look: 'ra', arrive: 1e9 }); u('pg2', 'gb', "Percy's second 6-pounder", '6-pounder', 9, 36, -1136, { kind: 'gun', role: 'pgun', h: 0, look: 'ra', arrive: 1e9 });
  /* The militia. Towns and places from the park's accounts and Coburn; numbers are from muster rolls where given, and rounded. s: the places each company tries in turn */
  const M = [
    ['con', "Concord men from the bridge", 'Concord', 110, -118, 1000, [[-96, 952], [-62, 850], [-70, 600], [-124, 250]], 'Following along the ridge north of the road.'], ['act', 'Acton, Bedford and Lincoln men', 'Acton', 110, -128, 930, [[-66, 910], [-74, 740], [-120, 300], [-122, 60]]],
    ['rea', 'Reading minutemen', 'Reading', 90, -84, 872, [[-54, 866], [-80, 640], [-126, 210], [-90, -120]], 'Major Brooks brought them down the Bedford road.', 'red'], ['bil', 'Billerica and Chelmsford men', 'Billerica', 130, -94, 836, [[-58, 832], [-76, 520], [-128, 340], [-90, -210]]], ['fra', 'Framingham and Sudbury men', 'Sudbury', 160, 96, 640, [[50, 640], [54, 560], [76, 240], [66, -40]], 'South of the road at Brooks Hill, some 500 strong with their neighbors.'], ['sud', 'Sudbury men, second body', 'Sudbury (2)', 140, 108, 580, [[52, 588], [74, 300], [62, 120], [70, -160]]],
    ['wob', "Baldwin's Woburn men", 'Woburn (1)', 90, 52, 336, [[46, 330], [6, 226], [-20, 92], [-52, -300]], 'Behind trees and walls on the high ground past the bridge.'], ['wo2', 'Woburn men, second body', 'Woburn (2)', 90, -8, 212, [[-8, 214], [16, 60], [-54, -160], [-60, -620]], 'In the young woods south of the second turn.'], ['nor', 'Men from the northern towns', 'Northern towns', 150, -136, 306, [[-128, 296], [-130, 130], [-60, -100], [-60, -520]], 'Under the big shade trees of a wood pasture west of the turn.'],
    ['par', "Parker's Lexington company", 'Parker, Lexington', 74, 62, -304, [[50, -300], [66, -430], [50, -620], [52, -820]], 'The men who had stood on the common that morning.'], ['cam', 'Cambridge men', 'Cambridge', 78, 70, -440, [[52, -462], [50, -560], [48, -720], [60, -880]]], ['mid', 'Middlesex companies', 'Middlesex', 130, -66, -600, [[-46, -596], [-50, -680], [-54, -780], [-64, -880]]], ['new', 'Newton and Watertown men', 'Newton', 130, 66, -720, [[48, -700], [54, -800], [60, -900]]]
  ];
  for (const [id, name, short, n, x, z, s, note] of M) u(id === 'rea' ? 'red' : id, 'us', name, short, n, x, z, { role: 'town', note, q: id === 'par' ? 1.1 : 1, h: Math.atan2(-Math.sign(x), 0), ammo: 22 });
  const SPOT = {}; for (const m of M) SPOT[m[0] === 'rea' ? 'red' : m[0]] = m[6];
  Z.SPOT = SPOT;
  const along = z => { for (let i = 0; i < ROAD.length - 1; i++) if (z <= ROAD[i][1] && z >= ROAD[i + 1][1]) { const t = (ROAD[i][1] - z) / (ROAD[i][1] - ROAD[i + 1][1]); return ROAD[i][0] + (ROAD[i + 1][0] - ROAD[i][0]) * t; } return z > ROAD[0][1] ? ROAD[0][0] : 0; };
  Z.along = along;
  Z.setup = function (S) {
    const W = (a, b, c) => S.works.push({ a, b, k: 'stone', cover: c || .5, h: 1.05 }), par = (z0, z1, off, c) => { const s = Math.sign(off), n = Math.max(1, Math.round(Math.abs(z0 - z1) / 46)); for (let i = 0; i < n; i++) { const p = z0 + (z1 - z0) * i / n, q = z0 + (z1 - z0) * (i + .86) / n; W([along(p) + off + s * 2 * (i % 2), p], [along(q) + off + s * 2 * (i % 2), q], c); } };
    // stone walls lined the road and ran back between the fields; these are typical, not a survey
    par(940, 890, -48); par(870, 815, -48); par(760, 600, -56); par(680, 520, 42); par(960, 900, 40); par(362, 300, 38); par(520, 470, -60); par(150, 20, -40); par(130, 40, 46); par(-60, -160, 48); par(-90, -230, -44); par(-420, -520, -44); par(-540, -640, 42); par(-560, -700, -44); par(-680, -830, 40); par(-740, -900, -46); par(-860, -920, 48);
    for (const [x, z, t] of [[-60, 960, 80], [44, 700, 70], [44, 470, 60], [-118, 230, 60], [-56, 90, 70], [54, -100, 60], [-50, -180, 70], [-52, -430, 60], [48, -700, 70], [-56, -800, 80]]) W([x, z], [x + Math.sign(x) * t, z + 14], .5);
    S.works.push({ a: [-120, 330], b: [-116, 232], k: 'trees', cover: .4, h: 1 }, { a: [-30, 246], b: [20, 204], k: 'trees', cover: .45, h: 1 }, { a: [46, -276], b: [58, -340], k: 'trees', cover: .55, h: 1 }, { a: [44, -430], b: [46, -480], k: 'trees', cover: .55, h: 1 });
    const c = A.before(S), g = A.lost(c.gb), U = S.by, road = ['rea', 'fn1', 'fn2', 'fs1', 'fs2', 'van']; road.forEach((id, i) => U[id].trim(Math.round(g / road.length))); if (S.opt.cut) { for (const id of ['fs2', 'fn2']) U[id].trim(32); } const l = Math.max(0, A.lost(c.us) - 24); if (l) U.par.trim(Math.min(40, l)); if (S.opt.carry && c.us[0] + c.us[1] < 12) U.par.q *= .95;
    for (const v of S.units) { v.home = [v.x, v.z, v.h]; if (v.role === 'town') { v.at = 0; v.flee = { x: v.x > 0 ? 250 : -250, z: v.z, h: 0 }; } }
    if (S.opt.when === 'early') { for (const id of ['nor', 'sud', 'mid', 'new']) { U[id].trim(Math.round(U[id].n * .5)); } S.flags.percy = 1; } if (S.opt.flank === 'close') for (const id of ['fn1', 'fn2', 'fs1', 'fs2']) U[id].tight = 1;
    S.flags.own = S.opt.lead !== false;
  };
  const pts = (z, off, end) => { const L = []; for (let q = z - 24; q > end; q -= 30) L.push([clamp(along(q) + off * (off && q < 340 && q > 190 ? .75 : 1), -200, 200), q]); return L; };
  /* The march. Everyone keeps moving east unless the enemy is close; the flankers go for any militia they can reach. */
  Z.march = function (S, U, t, give) {
    const F = S.flags, col = ['van', 'gr1', 'gr2', 'gr3', 'rea'].map(i => U[i]), end = -1168, slow = u => u.own && (u.pend || u.ord.type !== 'hold' || t - (u.ownT || 0) < 45);
    for (const u of S.units) if (u.own && (u.pend || u.ord.type !== 'hold')) u.ownT = t;
    const lead = col.filter(u => u.active)[0]; if (!lead) return;
    for (const u of col) { if (!u.active || u.pend || u.done || slow(u)) continue; const i = col.indexOf(u); if (u.z < end + 26 + i * 20 || u.z < -1120 && u.ord.type === 'hold' && u.done !== 0) { u.done = 1; continue; }
      const n = u.near, ahead = n && n.u.active && n.d < 42 && n.u.z < u.z - 6 && Math.abs(n.pt.x - along(n.pt.z)) < 30; if (ahead && u.mor > 42 && u.ord.type !== 'charge') { give(u, { type: 'charge', tgt: n.u }); continue; } // someone across the road
      if (u.ord.type === 'charge') { if (!n || n.d > 60 || t - u.chargeT > 16) give(u, { type: 'hold' }); continue; }
      if (n && n.u.active && n.d < 62 && !(u.halt > t) && u.v > .1 && u.ammo > 1 && S.R() < .04) { u.halt = t + 95; u.stopT = t + 7; give(u, { type: 'hold' }); u.fireNow = 2; continue; } // halt, one volley, and on
      if (u.stopT > t) continue; const f = col[i - 1]; if (f && f.active && f.z > u.z - 26 && f.z < u.z + 4 && u.z > -1100) { if (u.ord.type === 'move' && f.z > u.z - 19) give(u, { type: 'hold' }); continue; }
      if (u.ord.type === 'hold') give(u, { type: 'move', x: 0, z: end + 20 + i * 22, h: PI, path: pts(u.z, 0, -1090 + i * 20), form: 'column', pace: F.late ? 'quick' : t < 60 ? 'common' : 'quick' });
    }
    const mid = col.filter(u => u.active).reduce((a, u, i, L) => a + u.z / L.length, 0);
    [['fn1', -1, 18], ['fn2', -1, -44], ['fs1', 1, 24], ['fs2', 1, -38]].forEach(([id, s, ah]) => { const u = U[id]; if (!u.active || u.pend || u.done || slow(u)) return; const off = s * (u.tight ? 16 : 50); if (u.z < -1040) { u.done = 1; give(u, { type: 'move', x: s * 40, z: -1186, h: PI, path: [[s * 24, -1080]], form: 'column', pace: 'quick' }); return; }
      const n = u.near; if (u.ord.type === 'charge') { const e = u.ord.tgt; if (t - u.chargeT > 24 || !e.active || Math.abs(u.x - along(u.z)) > 118 || u.z > mid + 90) { u.rest = t + 9; give(u, { type: 'move', x: along(u.z - 60) + off, z: u.z - 60, h: PI, pace: 'quick' }); } return; }
      if (n && n.u.active && n.d < (u.tight ? 34 : 82) && !(u.rest > t) && u.mor > 44 && u.z < mid + 80) { give(u, { type: 'charge', tgt: n.u }); return; }
      const goal = F.met ? -1060 : Math.max(-1060, mid - ah - 30); if (u.ord.type === 'hold' && u.z > goal) give(u, { type: 'move', x: clamp(along(goal - 40) + off, -160, 160), z: goal - 40, h: PI, path: pts(u.z, off, goal), form: 'column', pace: u.z > mid + 46 ? 'run' : 'quick' }); });
  };
  /* The companies pick their own ground: fire on the column, draw back when the flankers come, then hurry ahead to the next wall. */
  Z.stalk = function (S, U, t, give) {
    const col = ['van', 'gr1', 'gr2', 'gr3', 'rea'].map(i => U[i]).filter(u => u.active); if (!col.length) return; const head = Math.min(...col.map(u => u.z)), tail = Math.max(...col.map(u => u.z)), stop = S.flags.relief && head < -880 ? 1 : 0;
    for (const id in SPOT) { const u = U[id], L = SPOT[id]; if (!u.active || u.pend) continue; if (u.own && (u.ord.type !== 'hold' || t - (u.ownT || 0) < 60)) { if (u.ord.type !== 'hold') u.ownT = t; continue; }
      const s = Math.sign(L[Math.min(u.at, L.length - 1)][0] - along(L[Math.min(u.at, L.length - 1)][1])) || 1; u.flee = { x: clamp(u.x + s * 90, -290, 290), z: clamp(u.z - 30, -940, 1000), h: s > 0 ? -PI / 2 : PI / 2 }; if (u.ord.type === 'charge') continue;
      const n = u.near; if (n && n.u.active && n.u.inf && n.u.role !== 'percy' && n.d < 58 && n.u.ord.type === 'charge' && u.ord.type !== 'fallback' && !(this.block && u.mor > 50)) { u.shy = t; give(u, { type: 'fallback', x: clamp(u.x + s * 85, -290, 290), z: u.z - 34, h: s > 0 ? -PI / 2 : PI / 2, pace: 'run' }); continue; } // give ground, come back
      if (u.ord.type !== 'hold') continue; const P = L[u.at]; if (stop) { if (Math.abs(u.x) < 130 && u.z < -840 && !u.off) { u.off = 1; give(u, { type: 'fallback', x: s * 170, z: u.z + 60, pace: 'quick' }); } continue; }
      if (P && tail < P[1] - 34 || P && u.shy && t - u.shy > 20 && Math.hypot(u.x - P[0], u.z - P[1]) > 60 && head < P[1] - 40) { u.at++; u.shy = 0; const Q = L[u.at]; if (Q) { const sx = Math.sign(Q[0] - along(Q[1])) || 1, wide = z => clamp(along(z) + sx * 128, -235, 235); give(u, { type: 'move', x: Q[0], z: Q[1], h: sx > 0 ? -PI / 2 : PI / 2, path: [[wide(u.z - 30), Math.max(u.z - 50, Q[1] + 30)], [wide(Q[1] + 30), Q[1] + 24]], pace: 'run' }); } else if (u.z > -860 && !u.last && u.fat < 80) { u.last = 1; give(u, { type: 'move', x: clamp(along(-840) + s * 92, -200, 200), z: -840, h: -s * PI / 2, path: [[clamp(along(u.z) + s * 120, -220, 220), u.z - 40]], pace: 'quick' }); } continue; }
      if (P && Math.hypot(u.x - P[0], u.z - P[1]) > 12 && !(n && n.d < 50) && head > P[1] - 60 && !(u.shy && t - u.shy < 12)) give(u, { type: 'move', x: P[0], z: P[1], h: s > 0 ? -PI / 2 : PI / 2, pace: 'quick' });
    }
  };
  Z.tick = function (S) {
    const t = S.t, F = S.flags, U = S.by, pl = S.opt.player, col = ['van', 'gr1', 'gr2', 'gr3', 'rea'].map(i => U[i]).filter(u => u.active), head = col.length ? Math.min(...col.map(u => u.z)) : 0;
    if (pl === 'gb' && F.own) this.march(S, U, t, (u, o) => { u.own0 = u.own; S.apply(u, o); }); if (pl === 'us' && F.own) this.stalk(S, U, t, (u, o) => S.apply(u, o));
    const say = (k, z, a, m) => { if (!F[k] && head < z) { F[k] = t; S.say('info', a); if (m && pl) S.ev.push({ e: 'moment', id: m }); } };
    say('mer', 905, 'Meriam’s Corner. The flankers come in to the narrow bridge, and the militia behind the walls open fire.'); say('brk', 640, 'Brooks Hill. Several hundred men from Sudbury and Framingham are firing from south of the road.'); say('elm', 440, 'The road drops to the Lincoln bridge, climbs, and bends sharply left through the woods.', 'elm'); say('two', 250, 'The second bend. There are militia on both sides of the road.'); say('hart', 120, 'Past Hartwell’s tavern the column is almost running.');
    if (!F.revenge && head < -250) { F.revenge = t; S.say(pl === 'us' ? 'good' : 'warn', 'Parker’s Lexington company is back in the fight, on a rocky hillside above the road.'); if (pl) S.ev.push({ e: 'moment', id: 'smith' }); } say('bluff', -430, 'The light infantry climb the Bluff to hold off the pursuit while officers try to re-form the column.'); if (!F.late && head < -520) { F.late = t; S.say(pl === 'gb' ? 'bad' : 'info', 'Fiske Hill. Cartridge boxes are nearly empty, and the men begin to run rather than march.'); for (const u of S.units) if (u.side === 'gb' && u.role !== 'percy' && u.role !== 'pgun') { u.ammo = Math.min(u.ammo, 5); u.base -= 6; } }
    if (!F.relief && (head < -760 || F.percy && head < -300)) { F.relief = t; for (const id of ['p4', 'p23', 'p47', 'pm', 'pg1', 'pg2']) U[id].later = t; S.say('info', 'Cheering from the front. Lord Percy’s brigade is drawn up on the rise past Lexington common, with two guns.'); }
    if (F.relief && !F.met && head < -1060) F.met = t; if (F.met && !F.guns && col.every(u => u.z < -1040)) { F.guns = t; for (const g of [U.pg1, U.pg2]) g.hold = 330; S.say('info', 'Percy’s two guns open on the militia, and the pursuit hangs back.'); }
  };
  Z.onArrive = (S, u) => { u.hold = u.kind === 'gun' ? 1 : 60; };
  Z.people = S => S.t < 30 ? [] : [];
  Z.judge = function (S) {
    const C = S.units.filter(u => u.side === 'gb' && u.role !== 'percy' && u.role !== 'pgun'), live = C.reduce((a, u) => a + (u.state === 'gone' || u.state === 'surr' ? 0 : u.n), 0), start = C.reduce((a, u) => a + u.n0, 0), inn = C.reduce((a, u) => a + (u.z < -1010 && u.state !== 'surr' ? u.n : 0), 0);
    if (live < start * .5) return S.finish('us', 'The column has broken up. Those who can still walk are throwing down their muskets.'); S.inn = inn / Math.max(1, live); if (inn > live * .74 && live) return S.finish('gb', 'The column staggers in behind Percy’s ranks, and the men lie down in the road. Twelve miles of fighting still lie between them and Boston.');
  };
  Z.late = S => S.inn > .5 ? 'gb' : 'us'; Z.limit = 3000;
  Z.end = (S, w) => { const g = S.units.filter(u => u.side === 'gb').reduce((a, u) => a + u.killed + u.wounded + u.capt, 0); return w === 'us' ? S.t < 2950 ? 'full' : 'win' : g < 70 ? 'full' : g < 105 ? 'win' : 'part'; };
  Z.brains = {
    gb(S, U, t) { const c = U.gr1.active ? U.gr1 : U.gr2, g = S.gen.gb; g.x += clamp(along(c.z - 14) + 5 - g.x, -6, 6); g.z += clamp(c.z + 9 - g.z, -6, 6); if (this.plan === 'close') for (const id of ['fn1', 'fn2', 'fs1', 'fs2']) U[id].tight = 1; if (t > 4) S.D.march(S, U, t, (u, o) => this.o(u, o)); for (const g of [U.pg1, U.pg2]) if (g.active && g.near) g.manual = 0; },
    us(S, U, t) { const c = U.gr3.active ? U.gr3 : U.rea, g = S.gen.us; g.x += clamp(along(c.z) - 118 - g.x, -4, 4); g.z += clamp(c.z + 20 - g.z, -7, 7); S.D.block = this.plan === 'block' ? 1 : 0; S.D.stalk(S, U, t, (u, o) => this.o(u, o)); }
  };
  Z.history = { minutes: 'About two and a half hours to Lexington', us: { killed: 'About 14 (49 all day)', wounded: 'About 15 (39 to 41 all day)', captured: 'Few' }, gb: { killed: 'About 30 (73 all day)', wounded: 'About 85 (174 all day)', captured: '26 to 53 missing all day', guns: '' } };
  Z.sources = Object.assign({}, A.SRC, { col: ['National Park Service, The Embattled British Column', 'https://www.nps.gov/articles/000/the-embattled-british-column-survival-against-the-odds-on-the-battle-road.htm'], elm: ['National Park Service, Elm Brook Hill', 'https://www.nps.gov/mima/learn/historyculture/elm-brook-hill.htm'], brooks: ['National Park Service, Brooks Hill', 'https://www.nps.gov/mima/learn/historyculture/brooks-hill.htm'], mer: ["Wikipedia, Meriam's Corner", 'https://en.wikipedia.org/wiki/Meriam%27s_Corner'], rev: ["National Park Service, Parker's Revenge archaeology", 'https://www.nps.gov/mima/learn/news/archaeology-report-released-on-parkers-revenge.htm'], bluff: ['National Park Service, The Bluff', 'https://www.nps.gov/places/the-bloody-bluff.htm'], fiske: ['National Park Service, Fiske Hill', 'https://home.nps.gov/mima/learn/historyculture/fiske-hill.htm'] });
  G.BATTLES = G.BATTLES || {}; G.BATTLES.battleroad = Z; if (typeof module !== 'undefined') module.exports = Z;
})(typeof window !== 'undefined' ? window : globalThis);
