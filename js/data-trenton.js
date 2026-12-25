/* TRENTON — December 26, 1776. Distances in yards; the town plan follows a written description of the streets, so exact lines and lots are estimates.
   Axes: -z is north, +z south, +x east. */
(function (G) {
  const KIT = G.TerrainKit || (typeof require !== 'undefined' ? require('./terrain.js') : null), PI = Math.PI, { clamp, smooth } = KIT;
  const KING = [[0, -4], [-22, 120], [-42, 260], [-62, 420], [-78, 566]], QUEEN = [[4, -4], [22, 120], [42, 260], [64, 430], [84, 590], [92, 664], [98, 720], [108, 800], [120, 896]];
  const TRENTON = {
    id: 'trenton', order: 2, name: 'Trenton', date: 'December 26, 1776', year: 1776, place: 'New Jersey, in a northeast storm', startClock: 8 * 60, rate: 3, limit: 2100, stale: 0, los: 1, sight: 300,
    ground: {
      bounds: [-620, 560, -520, 900], treeMax: 900,
      height(x, z) { const s = smooth(660, -160, z); return 5 + 11 * s + 3 * smooth(140, 420, x) * smooth(520, 100, z) + smooth(-150, -520, x) * 1.5 + (KIT.fbm(x / 80 + 11, z / 80) - .5) * 3 + (KIT.fbm(x / 24, z / 24) - .5) * .4; },
      creeks: [{ name: 'Assunpink Creek', w: 15, drop: 1.3, line: [[580, 318], [470, 392], [380, 470], [290, 556], [196, 634], [96, 690], [10, 736], [-60, 792], [-110, 850], [-140, 910]] }, { name: 'Delaware River', w: 250, drop: 3, bank: 16, line: [[-760, 600], [-560, 700], [-400, 806], [-270, 930], [-200, 1040]] }],
      cross: [{ name: 'Stone bridge', x: 95, z: 691, r: 9, h: 0, bridge: 1, len: 13 }, { name: 'Ford', x: 334, z: 513, r: 10, h: .78, len: 14 }],
      roads: [{ name: 'King Street', w: 6, line: KING }, { name: 'Queen Street', w: 6, line: QUEEN }, { name: 'Pennington Road', w: 3.6, line: [[0, -4], [-40, -90], [-120, -260], [-190, -420], [-230, -540]] }, { name: 'Princeton Road', w: 3.6, line: [[4, -4], [60, -90], [170, -240], [280, -420], [330, -540]] }, { name: 'River Road', w: 3.8, line: [[-78, 566], [-140, 548], [-196, 452], [-300, 350], [-450, 270], [-640, 214]] }, { name: 'Front Street', w: 4.4, line: [[-78, 566], [0, 580], [82, 578]] }, { name: 'Second Street', w: 4, line: [[-190, 446], [-62, 424], [64, 424], [190, 404], [330, 350], [470, 300], [580, 250]] }, { name: 'Third Street', w: 3.4, line: [[-30, 318], [50, 312], [150, 300], [240, 290]] }],
      trees(x, z, k, T) { if (x > -210 && x < 210 && z > -20 && z < 620) return .035; if (Math.hypot((x - 320) / 170, (z - 210) / 170) < 1) return .01; const v = KIT.vnoise(x / 70 + 5, z / 70 + 8); return (v > .56 ? .55 : .035) * (z < -60 || Math.abs(x) > 300 || z > 700 ? 1 : .4); }, pine: .18,
      orchards: [{ x: 322, z: 214, nx: 10, nz: 8, gap: 14, r: .2 }, { x: -230, z: 180, nx: 5, nz: 5, gap: 13, r: -.2 }],
      buildings(T) {
        const R = KIT.mulberry(1776), B = [], P = (x, z, w, d, h, r, k) => KIT.put(B, { x, z, w, d, h, r, k, c: R() }, 1), S = (L, o) => KIT.street(B, L, Object.assign({ kinds: ['frame', 'frame', 'frame', 'stone', 'brick'], tall: .55, gap: [5, 26], back: 8.5 }, o), R);
        P(-172, 520, 40, 9, 6, -.9, 'stone'); P(-150, 546, 9, 24, 6, -.9, 'stone'); P(-196, 500, 9, 24, 6, -.9, 'stone'); // the barracks of 1756, a stone range with two wings
        P(-92, 356, 12, 20, 6.5, 1.4, 'church'); P(128, 440, 12, 17, 6, 0, 'church2'); P(72, 306, 8, 10, 3.6, 1.5, 'log'); P(-52, 152, 15, 10, 6, 1.42, 'frame'); P(124, 668, 13, 10, 6, .1, 'mill'); P(18, 604, 18, 8, 3.2, 0, 'market'); P(-106, -196, 9, 7, 3.2, .5, 'frame'); P(-560, 172, 17, 12, 6, .3, 'brick');
        S(KING, { from: 30 }); S(QUEEN.slice(0, 5), { from: 30 }); S([[-190, 446], [-62, 424], [64, 424], [190, 404]], { gap: [10, 40], p: .75 }); S([[-78, 566], [0, 580], [82, 578]], { gap: [4, 16] }); S(QUEEN.slice(6), { gap: [12, 36], from: 8 }); S([[-140, 548], [-196, 452], [-300, 350]], { gap: [30, 80], p: .6 });
        for (const [x, z, r] of [[176, 250, .3], [-150, 250, .1], [150, 170, -.2], [-128, 90, .2], [210, 470, 0], [-440, 220, .3], [230, -330, .4]]) P(x, z, 12, 9, 4.2, r, 'barn'); return B.filter(b => !T.wet(b.x, b.z) && !T.creeks.some(c => KIT.toLine(c.L, b.x, b.z)[0] < c.w / 2 + 9));
      },
      after(T) { const c = T.cross[0]; c.y = Math.max(T.height(c.x, c.z - 13), T.height(c.x, c.z + 13)) + .5; }
    },
    env: {
      season: 'snow', sun: [-.5, .42, .5], fog: ['#b9c1c9', .0052], sunCol: ['#dfe6f0', 1.15], hemi: ['#d3dce6', '#a9adb3', 2.3], sky: [[.6, .65, .71], [.72, .75, .79], .1], grass: { cols: ['#a08f66', '#8c7c57', '#b5a57a', '#7e7050', '#988759'], h: .85, n: .22 }, water: '#3e4a52', water2: '#7f8d96', snowfall: [2.6, .9], roofs: 'snow',
      paint(x, z, T, n, m, mix) { let c = [226, 231, 238]; c = mix(c, [196, 204, 215], n * .75); c = mix(c, [170, 160, 138], Math.max(0, m - .62) * 1.4); const r = T.onRoad(x, z); if (r < 5.5) c = mix(c, [128, 112, 94], smooth(6, 1.5, r) * (.62 + m * .3)); { const d = T.bank(x, z); if (d < 4) c = mix(c, [120, 124, 126], smooth(4, 0, d) * .8); } return c; }
    },
    lines: [[[-120, 40], [-110, 200], [-124, 300]], [[100, 40], [120, 200], [128, 280]], [[232, 120], [420, 160], [400, 320], [250, 300], [232, 120]], [[-330, -60], [-160, -40], [-120, 30]], [[150, -60], [330, -30], [430, 60]], [[-320, 470], [-250, 560]], [[-420, 60], [-260, 100], [-250, 260]]],
    gen: { us: [-58, -200], gb: [-34, 158] }, generals: { us: ['George Washington', 'American'], gb: ['Johann Rall', 'Hessian'] }, gunName: 'A battery', ownGun: { us: 'field gun', gb: '3-pounder' }, foe: { gb: 'Hessian' },
    kinds: {
      regular: { common: .833, quick: 1.333, run: 2.6, reload: 24, weapon: 'musket', bay: 1, ranks: 2, sp: .62, base: 80, brk: 16, dis: .8, form: 25, hold: 60 },
      rifle: { common: .9, quick: 1.5, run: 3, reload: 40, weapon: 'rifle', bay: 0, ranks: 1, sp: 2.1, base: 62, brk: 24, dis: .6, form: 12, hold: 110 },
      dragoon: { common: 1.96, quick: 3.9, run: 8.2, reload: 0, weapon: 'sabre', bay: 0, ranks: 2, sp: 1.5, base: 66, brk: 24, dis: .5, form: 12, hold: 0 },
      gun: { common: .6, quick: 1.15, run: 1.15, lim: 12, unl: 22, reload: 26, weapon: 'gun', bay: 0, ranks: 1, sp: 1, base: 86, brk: 12, dis: .95, form: 40, hold: 380 }
    },
    fatigue: { us: 42, gb: 10 }, aim: { us: .8, gb: .2 }, mortal: { us: .25, gb: .21 }, wetCase: { us: .6, gb: .86 }, misfire: { us: .45, gb: .72 }, even: { us: [-6, .92], gb: [8, 1.12] }, yield: { us: [0, 0], gb: [.6, .5] }, yieldAny: 1,
    units: [ // 2,400 Americans in seven brigades with 18 guns; about 1,400 Hessians in three regiments with six guns. How men were divided within each side is an estimate.
      { id: 'ste', side: 'us', name: "Stephen's Virginians", short: 'Stephen', kind: 'regular', role: 'north', n: 270, x: -118, z: -300, h: .35, look: 'va76', src: 'enc', q: .98 },
      { id: 'mer', side: 'us', name: "Mercer's brigade", short: 'Mercer', kind: 'regular', role: 'north', n: 400, x: -230, z: -330, h: .3, form: 'column', look: 'cont76', src: 'enc', flag: 1 },
      { id: 'sti', side: 'us', name: "Stirling's brigade", short: 'Stirling', kind: 'regular', role: 'north', n: 340, x: -160, z: -400, h: .3, form: 'column', look: 'cont76', src: 'enc' },
      { id: 'fer', side: 'us', name: "Fermoy's brigade", short: 'Fermoy', kind: 'regular', role: 'north', n: 330, x: -70, z: -440, h: .3, form: 'column', look: 'pa76', src: 'enc', q: .96 },
      { id: 'plh', side: 'us', name: 'Philadelphia Light Horse', short: 'Light Horse', kind: 'dragoon', role: 'horse', n: 25, x: -40, z: -260, h: 0, look: 'mounted', src: 'enc' },
      { id: 'ham', side: 'us', name: "Hamilton's guns", short: 'Hamilton', kind: 'gun', role: 'gunN', n: 12, x: -104, z: -230, h: .35, look: 'usgun', src: 'enc' },
      { id: 'for', side: 'us', name: "Forrest's guns", short: 'Forrest', kind: 'gun', role: 'gunN', n: 12, x: -88, z: -222, h: .35, look: 'usgun', src: 'enc' },
      { id: 'stc', side: 'us', name: "St. Clair's brigade, Stark in front", short: 'St. Clair', kind: 'regular', role: 'west', n: 280, x: -400, z: 300, h: 1.1, form: 'column', look: 'nh76', src: 'enc', q: 1.06 },
      { id: 'sar', side: 'us', name: "Sargent's brigade", short: 'Sargent', kind: 'regular', role: 'west', n: 380, x: -466, z: 266, h: 1.1, form: 'column', look: 'cont76', src: 'enc' },
      { id: 'glo', side: 'us', name: "Glover's Marbleheaders", short: 'Glover', kind: 'regular', role: 'west', n: 400, x: -540, z: 242, h: 1.1, form: 'column', look: 'marble', src: 'enc', q: 1.05 },
      { id: 'nei', side: 'us', name: "Sullivan's guns", short: "Sullivan's guns", kind: 'gun', role: 'gunW', n: 12, x: -424, z: 268, h: 1.1, look: 'usgun', src: 'enc' },
      { id: 'pic', side: 'gb', name: "Wiederholdt's picket", short: 'Picket', kind: 'regular', role: 'picket', n: 24, x: -92, z: -172, h: PI + .3, look: 'loss', src: 'enc', hold: 90, note: 'About twenty men at a cooper’s shop on the Pennington Road.' },
      { id: 'jag', side: 'gb', name: "Grothausen's jägers", short: 'Jägers', kind: 'rifle', role: 'jager', n: 50, x: -330, z: 330, h: -1.2, look: 'jager', src: 'enc' },
      { id: 'ral', side: 'gb', name: "Rall's grenadier regiment", short: 'Rall', kind: 'regular', role: 'main', n: 460, x: -58, z: 372, h: PI + .12, form: 'column', look: 'rall', src: 'enc', q: 1.02, flag: 10, wake: 110 },
      { id: 'los', side: 'gb', name: "Lossberg's regiment", short: 'Lossberg', kind: 'regular', role: 'main', n: 380, x: 54, z: 356, h: PI + .1, form: 'column', look: 'loss', src: 'enc', flag: 11, wake: 165 },
      { id: 'kny', side: 'gb', name: "Knyphausen's regiment", short: 'Knyphausen', kind: 'regular', role: 'south', n: 400, x: 76, z: 540, h: PI + .1, form: 'column', look: 'knyp', src: 'enc', flag: 12, wake: 175 },
      { id: 'gr', side: 'gb', name: "Rall's two guns", short: "Rall's guns", kind: 'gun', role: 'gun', n: 14, x: -34, z: 200, h: PI + .15, look: 'hegun', src: 'enc', ammo: 11, wake: 70 },
      { id: 'gl', side: 'gb', name: "Lossberg's two guns", short: "Lossberg's guns", kind: 'gun', role: 'gun', n: 14, x: 34, z: 214, h: PI + .15, look: 'hegun', src: 'enc', ammo: 11, wake: 80 },
      { id: 'gk', side: 'gb', name: "Knyphausen's two guns", short: "Kny. guns", kind: 'gun', role: 'gun', n: 14, x: 92, z: 604, h: PI, look: 'hegun', src: 'enc', ammo: 11, wake: 120 },
      { id: 'ld', side: 'gb', name: '16th Light Dragoons', short: '16th Dragoons', kind: 'dragoon', role: 'horse', n: 20, x: 104, z: 640, h: PI, look: 'ld17', src: 'enc' }
    ],
    flee: { us: { x: -120, z: -440, h: .2 }, gb: { x: 116, z: 870, exit: 1, h: PI } },
    plans: { gb: ['hist', 'bridge', 'alert'], us: ['hist'] }, zone: { us: [-600, 200, -500, 340], gb: [-200, 420, 20, 660] }, box: [-600, 540, -500, 890], ky: 1.6,
    spent: { us: 'The Hessian brigade is spent.', gb: 'The American attack has run out of strength.' },
    setup(S) {
      if (S.opt.way === 'one') { let i = 0; for (const id of ['stc', 'sar', 'glo', 'nei']) { const u = S.by[id]; u.place(-60 - i * 46, -470 + (i % 2) * 24, .3); u.home = [u.x, u.z, u.h]; i++; } S.flags.one = 1; }
      const alert = S.opt.watch || (S.opt.player !== 'gb' && S.opt.force === 'alert'); if (!alert) for (const u of S.units) if (u.side === 'gb' && u.inf) { u.base -= 13; u.mor = u.morT = u.base; } // turned out of bed into a storm
      if (S.opt.watch) { for (const u of S.units) if (u.side === 'gb') u.formT = 0; S.flags.watch = 1; }
      if (S.opt.redoubt) { S.works.push({ a: [-34, 2], b: [-4, -20], k: 'earth', cover: .7, h: 1.9 }, { a: [-4, -20], b: [12, -20], k: 'earth', cover: .7, h: 1.9 }, { a: [12, -20], b: [40, 2], k: 'earth', cover: .7, h: 1.9 }); S.by.gr.place(-10, 0, PI); S.by.gl.place(12, 0, PI); S.by.gr.formT = S.by.gl.formT = 40; }
    },
    brief(S, b) { if (b.side === 'gb' && b.plan === 'alert') { for (const u of S.units) if (u.side === 'gb') u.formT = Math.min(u.formT, 25); } },
    refuse: () => false,
    tick(S) {
      const t = S.t, F = S.flags; if (!F.al && t > 25) { F.al = 1; S.say(S.opt.player === 'gb' ? 'bad' : 'info', S.opt.player === 'gb' ? 'Der Feind! The picket on the Pennington Road is firing. The regiments are turning out of their quarters.' : "Wiederholdt's picket opens fire. The Hessian drums are beating in the town."); }
      for (const id of ['ral', 'los', 'kny']) { const u = S.by[id]; if (!F['up' + id] && u.formT <= 0 && t > 5) { F['up' + id] = 1; S.say(S.opt.player === 'gb' ? 'good' : 'info', u.name + ' is formed.', u); }
        // hemmed in on every side, with wet muskets, a regiment lowers its colors
        if (u.active && !u.giveUp && t > 200) { let n = 0, sx = 0, sz = 0; for (const e of S.units) if (e.side === 'us' && e.active && e.n > 10) { const d = Math.hypot(e.x - u.x, e.z - u.z); if (d < 150 && S.T.sees(e.x, e.z, u.x, u.z, 1.8, 1.8)) { n++; sx += (e.x - u.x) / d; sz += (e.z - u.z) / d; } } const ring = n ? 1 - Math.hypot(sx, sz) / n : 0; u.hem = (u.hem || 0) + (n >= 3 && ring > .35 ? 1 : n >= 4 && u.mor < 42 ? 1 : -1); u.hem = Math.max(0, u.hem); if (u.hem > 26 && u.mor < 56) S.startSurr(u); } }
      if (!F.br && S.units.some(u => u.side === 'us' && u.active && Math.hypot(u.x - 95, u.z - 691) < 46)) { F.br = 1; S.say(S.opt.player === 'us' ? 'good' : 'bad', 'The Americans have the Assunpink bridge.'); }
      const left = S.units.reduce((a, u) => a + (u.side === 'gb' ? u.fled : 0), 0); if (left - (F.left || 0) > 60) { F.left = left; S.say(S.opt.player === 'us' ? 'warn' : 'good', left + ' Hessians are away over the creek.'); }
      // order: a unit south of the creek on the Bordentown road is out of it
      for (const u of S.units) if (u.side === 'gb' && u.active && u.z > 850) S.leave(u);
    },
    judge(S, us, gb) { const g = S.tally('gb'); if (g.fled >= 760) return S.finish('gb', 'Most of the brigade is safe across the Assunpink.'); const L = S.units.filter(u => u.side === 'gb' && u.inf && u.state === 'ok' && !u.giveUp && u.n > 30); if (!L.length) return S.finish('us', 'There is no Hessian regiment left under arms in Trenton.'); if (us < .34) return S.finish('gb', 'The American brigades have fallen apart.'); },
    late: (S, us, gb) => gb > .45 ? 'gb' : 'us',
    end(S, w) { if (w === 'us') { for (const u of S.units) if (u.side === 'gb' && u.n && u.state !== 'gone' && u.z < 690) { const e = S.nearest(u, 170, x => x.active); if (e || u.giveUp) S.surrender(u, u.n * (u.kind === 'dragoon' ? .3 : .92)); } const g = S.tally('gb'); return g.captured >= 780 ? 'full' : 'win'; } return S.tally('gb').fled >= 700 ? 'part' : S.units.some(u => u.side === 'gb' && u.inf && u.active && u.n > 100 && u.z < 640) ? 'full' : 'win'; },
    brains: {
      us(S, U, t) {
        const f = this.f, g = S.gen.us; g.x += clamp(-14 - g.x, -4, 4); g.z += clamp((t < 130 ? -160 : -26) - g.z, -3, 3); const foe = this.foe(e => e.inf && e.active && S.canSee('us', e));
        const go = (u, p, q) => this.press(u, p, Object.assign({ stand: 40, push: 26, pace: 'quick', see: 95, nerve: 36 }, q)); f.s = f.s || {}; const path = (u, L, q) => { if (!u.active || u.ring) return; const i = f.s[u.id] || 0, p = L[Math.min(i, L.length - 1)]; if (Math.hypot(u.x - p[0], u.z - p[1]) < 22 && i < L.length - 1) f.s[u.id] = i + 1; go(u, p, q); };
        path(U.ste, [[-60, -120, .3], [60, -70, .4], [180, 20, .5], [232, 130, .9]]); path(U.fer, [[30, -240, .5], [230, -90, .6], [400, 40, .3], [430, 130, -.3]]); path(U.mer, [[-190, -60, .3], [-150, 130, .9], [-104, 230, 1.2], [-70, 330, 1.3]]); path(U.sti, [[-60, -120, .2], [-6, -26, 0], [-12, 60, 0], [-30, 190, .1]], { see: 120 });
        if (S.flags.one) { path(U.stc, [[-160, -60, .2], [-140, 300, .8], [-60, 500, 1]]); path(U.sar, [[-190, 0, .2], [-190, 380, .8], [-90, 560, 1.2]]); path(U.glo, [[80, -120, .3], [180, 200, .3], [200, 480, .3], [120, 640, 0]]); }
        else { path(U.stc, [[-250, 392, 1.1], [-110, 520, 1.2], [20, 596, 1], [80, 560, PI]]); path(U.sar, [[-250, 392, 1.1], [-150, 420, 1.3], [-40, 440, 1.4], [60, 440, 1.5]]); path(U.glo, S.opt.bridge === false ? [[-250, 392, 1.1], [-160, 560, 1.3], [-20, 620, 1.4]] : [[-250, 392, 1.1], [-130, 590, 1.3], [70, 648, 1.2], [97, 724, PI]], { see: 44 }); }
        for (const [q, a, b] of [[U.ham, [-10, -14, .16], [-20, 96, .16]], [U.for, [16, -12, -.14], [18, 100, -.12]], [U.nei, [-206, 430, 1.2], [-150, 470, 1.3]]]) if (q.active && !q.pend && !q.unl) { const p = S.flags.one && q === U.nei ? [2, -10, 0] : f.ring && q !== U.nei ? [q.x, q.z, q.h] : t > 620 && !(q.near && q.near.d < 260) ? b : a; if (q.ord.type === 'hold' && Math.hypot(q.x - p[0], q.z - p[1]) > 16 && !(q.near && q.near.d < 130 && t - (q.fired || -99) < 30)) this.o(q, { type: 'move', x: p[0], z: p[1], h: p[2], pace: 'quick' }); }
        // once the streets are clear, close in on the orchard from every side
        const out = [U.ral, U.los].filter(u => u.active && !u.giveUp && u.x > 190 && u.z < 420); if (out.length && t > 520) { const ox = out.reduce((a, u) => a + u.x, 0) / out.length, oz = out.reduce((a, u) => a + u.z, 0) / out.length; if (!f.ring) { f.ring = 1; S.say('info', 'Washington sends his brigades round the orchard to shut the Hessians in.'); } for (const [u, dx, dz] of [[U.sti, -96, -30], [U.mer, -84, 74], [U.fer, 70, -84], [U.ste, -20, -104], [U.sar, 4, 104]]) if (u.active) { u.ring = 1; go(u, [ox + dx, oz + dz, Math.atan2(-dx, -dz)], { stand: 52, push: 400, see: 74 }); } }
        for (const [q, x, z] of [[U.ham, 196, 130], [U.for, 206, 206]]) if (out.length && t > 640 && q.active && !q.pend && !q.unl && q.ord.type === 'hold' && Math.hypot(q.x - x, q.z - z) > 20) this.o(q, { type: 'move', x, z, h: 1.6, pace: 'quick' });
        if (t > 60 && !f.said) { f.said = 1; S.say('info', 'Knox brings his guns up to the head of King and Queen Streets.'); }
      },
      gb(S, U, t) {
        const f = this.f; this.follow([U.ral, U.los], 20); const away = this.plan === 'bridge' || (f.lost && S.flags.br !== 1);
        if (U.pic.active && !U.pic.pend && U.pic.ord.type === 'hold' && (U.pic.near && U.pic.near.d < 75 || t > 110) && !f.pic) { f.pic = 1; S.issue([U.pic], { type: 'fallback', x: 70, z: 240, pace: 'quick' }, null); } if (U.jag.active && !f.jag && U.jag.near && U.jag.near.d < 95) { f.jag = 1; S.say('info', 'The jägers on the River Road fire once and run for the bridge.'); S.issue([U.jag], { type: 'fallback', x: 104, z: 862, pace: 'run' }, null); }
        if (U.ld.active && !f.ld && t > 70) { f.ld = 1; S.issue([U.ld], { type: 'move', x: 112, z: 864, h: 0, pace: 'quick' }, null); }
        const reg = [U.ral, U.los, U.kny], free = u => u.active && !u.pend && u.formT <= 0 && !u.giveUp;
        if (this.plan === 'bridge' && t > 250) { if (!f.b && reg.some(free)) { f.b = 1; S.say('info', 'The Hessians are making for the bridge.'); } for (const u of reg) if (free(u) && u.ord.type === 'hold') { const e = this.near(u, 34); if (e && S.flags.br) this.o(u, { type: 'charge', tgt: e }); else S.issue([u], { type: 'move', x: 112, z: 866, h: 0, pace: 'quick', form: 'column' }, null); } return; }
        if (this.plan === 'alert') { this.press(U.ral, [-14, 26, PI], { stand: 50, push: 60, pace: 'quick', see: 110 }); this.press(U.los, [40, 34, PI], { stand: 50, push: 60, pace: 'quick', see: 110 }); this.press(U.kny, [-110, 500, -1.9], { stand: 46, push: 70, pace: 'quick', see: 110 }); return; }
        // the attempt up King and Queen Streets, then out to the orchard, one counterattack, and the end
        if (!f.st) { if (free(U.ral)) { f.st = 1; f.t1 = t; this.o(U.ral, { type: 'move', x: -24, z: 130, h: PI + .12, pace: 'quick', form: 'column' }); } }
        if (f.st === 1 && free(U.los) && U.los.ord.type === 'hold' && !f.l1) { f.l1 = 1; this.o(U.los, { type: 'move', x: 26, z: 150, h: PI + .12, pace: 'quick', form: 'column' }); }
        if (f.st === 1 && (t - f.t1 > 170 || U.ral.mor < 52 || U.ral.n < U.ral.n0 * .93)) { f.st = 2; f.t2 = t; S.say('info', "Swept by the guns, Rall's men and Lossberg's leave the streets for the open ground to the east."); for (const [u, x, z] of [[U.ral, 262, 176], [U.los, 268, 262]]) if (u.active) this.o(u, { type: 'move', x, z, h: -1.75, pace: 'quick' }); }
        if (f.st === 2 && t - f.t2 > 330 && (free(U.ral) || free(U.los))) { f.st = 3; f.t3 = t; S.say('info', 'Rall turns his regiments about and leads them back at the town, band playing.'); for (const [u, x, z] of [[U.ral, 110, 150], [U.los, 118, 232]]) if (free(u)) this.o(u, { type: 'move', x, z, h: -1.6, pace: 'quick' }); }
        if (f.st === 3) { for (const u of [U.ral, U.los]) if (free(u) && u.ord.type === 'hold' && u.near && u.near.d < 70 && u.mor > 45) this.o(u, { type: 'charge', tgt: u.near.u }); if (t - f.t3 > 190 || U.ral.mor < 40 || !U.ral.active) { f.st = 4; S.say('info', 'The counterattack fails. The Hessians fall back into the apple orchard.'); for (const [u, x, z] of [[U.ral, 324, 200], [U.los, 326, 262]]) if (u.active) this.o(u, { type: 'fallback', x, z, pace: 'quick' }); } }
        if (free(U.kny) && U.kny.ord.type === 'hold' && !f.k && (t > 640 || (U.kny.near && U.kny.near.d < 60 && t > 480))) { f.k = 1; if (S.flags.br) { S.say('info', "Knyphausen's regiment finds the bridge held and tries for a ford upstream."); this.o(U.kny, { type: 'move', x: 322, z: 486, h: .8, pace: 'quick', form: 'column' }); } else { S.say('info', "Knyphausen's regiment heads for the bridge."); this.o(U.kny, { type: 'move', x: 112, z: 866, h: 0, pace: 'quick', form: 'column' }); } }
      }
    },
    history: { minutes: 'About 90 minutes', us: { killed: 'None in battle; two froze on the march', wounded: 'About 5', captured: 'None' }, gb: { killed: '22', wounded: '83', captured: '896 to 918', guns: 'All six' } },
    sources: {
      wiki: ['Wikipedia, Battle of Trenton', 'https://en.wikipedia.org/wiki/Battle_of_Trenton'], enc: ['Encyclopedia.com, Trenton (brigades, pickets, the storm)', 'https://encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/trenton-new-jersey'],
      town: ['Trenton Historical Society, the town in 1776', 'https://trentonhistory.org/Documents/OneHundred.html']
    }
  };
  G.BATTLES = G.BATTLES || {}; G.BATTLES.trenton = TRENTON; if (typeof module !== 'undefined') module.exports = TRENTON;
})(typeof window !== 'undefined' ? window : globalThis);
