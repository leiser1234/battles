/* THE NORTH BRIDGE, CONCORD — April 19, 1775, mid-morning. The second stage of three. Distances are in yards.
   Axes: +z runs east over the bridge toward the town, which is the way the militia faced; +x is north, upstream or down is along x; -x is south. */
(function (G) {
  const KIT = G.TerrainKit || (typeof require !== 'undefined' ? require('./terrain.js') : null), A = G.April19 || require('./april19.js'), PI = Math.PI, { clamp, smooth } = KIT;
  const RIVER = [[-480, 40], [-360, 60], [-230, 34], [-110, 6], [0, 0], [110, -4], [230, 18], [330, 70], [420, 130]];
  const hill = (x, z, X, Z, h, a, b) => h * Math.exp(-(((x - X) / a) ** 2) - ((z - Z) / b) ** 2), HOME = [[0, 44], [-14, 92], [-70, 126], [-170, 150], [-290, 190], [-460, 236]]; // from the bridge back to the town
  const C = {
    id: 'concord', order: 0, group: A.GROUP, stage: 1, name: 'The North Bridge', date: 'April 19, 1775', year: 1775, place: 'Concord, Massachusetts, in the forenoon', startClock: 9 * 60 + 20, rate: 3, limit: 1500, stale: 0, fresh: 1, sight: 900, los: 1,
    ground: {
      bounds: [-480, 400, -480, 380], treeMax: 520,
      creeks: [{ name: 'Concord River', w: 25, drop: 0, bank: 12, line: RIVER }], cross: [{ name: 'North Bridge', x: 0, z: 0, r: 15, h: 0, bridge: 1, wood: 1, bw: 2.6, arch: .9, len: 8 }],
      height(x, z) { const d = Math.abs(KIT.toLine(RIVER, x, z)[0]), up = smooth(26, 170, d); return 1.6 + up * (z < 0 ? hill(x, z, 70, -330, 15, 240, 150) + hill(x, z, -210, -330, 8, 130, 110) + 2.2 : hill(x, z, 60, 300, 15, 260, 105) + hill(x, z, -260, 330, 9, 150, 90) + 1.8) + (KIT.fbm(x / 55, z / 55) - .5) * 1.3 * up; }, // flooded meadow by the river, the muster field on the rise beyond it, and a ridge behind the road to town
      after(T) { const c = T.cross[0]; c.y = Math.max(T.height(0, -24), T.height(0, 24)) + .35; },
      roads: [{ name: 'Road to the bridge', w: 3.6, line: [[0, 22], [0, 44], [-14, 92], [-70, 126], [-170, 150], [-290, 190], [-480, 240]] }, { name: 'Causeway', w: 3.4, line: [[0, -22], [0, -120], [14, -150], [60, -172], [170, -196], [400, -240]] }, { name: "Road to Barrett's farm", w: 3, line: [[0, -138], [-60, -190], [-160, -286], [-250, -400], [-300, -480]] }],
      rough(x, z) { const d = KIT.toLine(RIVER, x, z)[0]; return Math.abs(x) < 4 ? 0 : d < 60 && z < 0 ? .3 : 0; }, // the meadows west of the river were wet
      trees(x, z) { const d = KIT.toLine(RIVER, x, z)[0]; if (d < 70) return d < 24 ? .035 : .003; if (x > -20 && x < 200 && z < -190 && z > -420) return .002; const v = KIT.vnoise(x / 60 + 11, z / 60); return v > .64 ? .4 : .014; }, pine: .2,
      orchards: [{ x: 60, z: 70, nx: 5, nz: 4, gap: 11, r: .2 }, { x: -130, z: -240, nx: 5, nz: 4, gap: 11, r: .5 }],
      buildings(T) {
        const R = KIT.mulberry(1909), B = [], P = (x, z, w, d, h, r, k) => KIT.put(B, { x, z, w, d, h, r, k, c: R() }, 1);
        P(-66, 62, 15, 11, 6.2, 2.6, 'frame'); P(-92, 66, 9, 8, 3.4, 2.6, 'barn'); // the parson's house, later called the Old Manse
        P(-150, 176, 12, 9, 5.6, PI, 'frame'); P(-172, 182, 10, 7, 3.2, PI, 'shop'); // Elisha Jones, blacksmith
        P(78, -196, 13, 9, 5.8, -.4, 'frame'); P(102, -212, 12, 9, 4, -.4, 'barn'); P(136, -220, 11, 8, 5.6, -.3, 'frame'); P(-46, -214, 12, 9, 5.6, .8, 'frame'); P(-66, -234, 11, 9, 4, .8, 'barn'); // the Buttricks' and Captain Brown's
        P(-300, 222, 12, 9, 5.8, PI, 'frame'); P(-352, 176, 11, 9, 5.6, .2, 'frame'); P(-392, 244, 12, 9, 5.8, PI, 'frame'); P(-430, 198, 13, 9, 5.8, .3, 'frame'); P(-338, 246, 11, 9, 4, PI, 'barn'); return B;
      }
    },
    env: Object.assign({}, A.SPRING, { sun: [-.55, .55, .62], paint: (x, z, T, n, m, mix) => { const d = KIT.toLine(RIVER, x, z)[0]; let c = A.paint(x, z, T, n, m, mix, { flat: (x, z) => d < 70 }); if (d < 60) c = mix(c, [118, 126, 70], .5); if (x < -400 && z > 150) c = mix(c, [120, 104, 82], .25); return c; } }),
    lines: [[[-40, -168], [20, -190], [60, -240]], [[210, -210], [220, -330], [120, -420]], [[-120, 60], [-150, 118]], [[-200, 176], [-260, 260]], [[-220, 118], [-330, 150]]],
    gen: { us: [52, -330], gb: [6, 60] }, generals: { us: ['James Barrett', 'American'], gb: ['Walter Laurie', 'British'] },
    kinds: A.kinds, fatigue: { us: 8, gb: 30 }, aim: { us: 1.7, gb: 1.5 }, mortal: { us: .33, gb: .25 }, even: { us: [-5, .94], gb: [7, 1.1] }, yield: { us: [0, 0], gb: [.02, .02] },
    units: [ // ten companies, about 400 men in all; how many stood in each is an estimate
      { id: 'act', side: 'us', name: "Davis's Acton minutemen", short: 'Davis, Acton', kind: 'militia', role: 'main', n: 38, x: 96, z: -300, q: 1.2, look: 'newe', src: 'wiki', note: 'Every man had a bayonet and a cartridge box. Davis was a gunsmith.' },
      { id: 'cm1', side: 'us', name: "Brown's Concord minutemen", short: 'Concord minute (1)', kind: 'militia', role: 'main', n: 44, x: 64, z: -300, q: 1.05, look: 'newe', src: 'nps' },
      { id: 'cm2', side: 'us', name: "Miles's Concord minutemen", short: 'Concord minute (2)', kind: 'militia', role: 'main', n: 44, x: 32, z: -300, q: 1.05, look: 'newe', src: 'nps' },
      { id: 'bed', side: 'us', name: 'Bedford companies', short: 'Bedford', kind: 'militia', role: 'main', n: 70, x: -8, z: -302, look: 'newe', src: 'wiki' },
      { id: 'lin', side: 'us', name: 'Lincoln companies', short: 'Lincoln', kind: 'militia', role: 'main', n: 72, x: 122, z: -318, look: 'newe', src: 'wiki' },
      { id: 'co1', side: 'us', name: 'Concord militia, first company', short: 'Concord militia (1)', kind: 'militia', role: 'reserve', n: 66, x: 66, z: -322, look: 'newe', src: 'nps' },
      { id: 'co2', side: 'us', name: 'Concord militia, second company', short: 'Concord militia (2)', kind: 'militia', role: 'reserve', n: 66, x: 18, z: -322, look: 'newe', src: 'nps' },
      { id: 'l43', side: 'gb', name: 'Light company, 43rd Foot', short: '43rd light', kind: 'regular', role: 'line', n: 32, x: 0, z: -34, look: 'li_red', src: 'nps', note: 'Laurie’s own company, at the bridge.' },
      { id: 'l4', side: 'gb', name: 'Light company, 4th Foot', short: '4th light', kind: 'regular', role: 'line', n: 32, x: 40, z: -186, look: 'li_4', src: 'nps', note: 'Watching from the rise beyond the causeway.' },
      { id: 'l10', side: 'gb', name: 'Light company, 10th Foot', short: '10th light', kind: 'regular', role: 'line', n: 32, x: -26, z: -178, look: 'li_10', src: 'nps' },
      { id: 'gr1', side: 'gb', name: 'Grenadier companies from the town', short: 'Grenadiers', kind: 'regular', role: 'help', n: 70, x: -440, z: 230, h: 1.4, form: 'column', q: 1.1, look: 'gren', src: 'nps', arrive: 1e9, note: 'Two companies that Smith led out himself. He was a heavy man, and one officer thought that slowed them.' },
      { id: 'pa1', side: 'gb', name: "Parsons's light companies", short: 'Parsons (1st)', kind: 'regular', role: 'back', n: 62, x: -270, z: -430, h: .6, form: 'column', look: 'li_yel', src: 'nps', arrive: 1e9, note: "Four companies that had been searching Barrett's farm, two miles off." },
      { id: 'pa2', side: 'gb', name: "Parsons's rear companies", short: 'Parsons (2nd)', kind: 'regular', role: 'back', n: 62, x: -286, z: -454, h: .6, form: 'column', look: 'li_grn', src: 'nps', arrive: 1e9 }
    ],
    flee: { us: { x: 90, z: -430, h: 0 }, gb: { x: -250, z: 176, h: -.4 } }, plans: { us: ['hist', 'cut'], gb: ['hist', 'far'] }, zone: { us: [-60, 230, -430, -270], gb: [-120, 120, -200, 130] }, box: [-430, 330, -470, 350], ky: 1.5,
    spent: { us: 'The militia hold the bridge.', gb: 'The bridge is still in British hands.' },
    setup(S) {
      const W = (a, b, k, c) => S.works.push({ a, b, k: k || 'stone', cover: c || .55, h: 1.1 }); W([-4, 150], [96, 132]); W([-130, 172], [-30, 158]); W([-28, 40], [-92, 40]); W([12, 46], [96, 52]); W([-20, -196], [-100, -262]); W([150, -190], [220, -196]); // the wall on the slope east of the road is where the militia took cover afterward
      A.hush(S); const c = A.before(S), u = S.by; if (S.opt.carry) { S.by.l4.trim(Math.round(A.lost(c.gb) * .5)); S.by.l10.trim(Math.round(A.lost(c.gb) * .5)); } // Lexington cost the light companies little, unless it went differently
      if (S.opt.where === 'far') { u.l43.place(0, 44, PI); u.l4.place(26, 58, PI); u.l10.place(-22, 60, PI); u.l43.home = [0, 44, PI]; S.gen.gb.z = 84; } if (S.opt.where === 'planks') S.flags.planks = 1;
      if (S.opt.plan === 'wait') S.flags.wait = 1; S.flags.back = 640 + S.R() * 40;
    },
    refuse: (S, u) => !S.flags.fired && !u.own,
    open(S, by) { const F = S.flags; if (F.fired) return; F.fired = S.t; F.by = by; A.loose(S, 'gb', 92); if (by === 'us') { A.loose(S, 'us', 92); S.say('warn', 'The militia fire first. Barrett had ordered them not to.'); return; } S.say(S.opt.player === 'us' ? 'warn' : 'info', 'Two or three shots splash in the river. Then a ragged volley comes from the regulars at the bridge.'); for (const u of S.units) if (u.side === 'gb' && u.active && u.gap < 120) u.fireNow = 2; if (S.opt.player === 'us') S.ev.push({ e: 'moment', id: 'fire' }); },
    tick(S) {
      const t = S.t, F = S.flags, U = S.by, pl = S.opt.player, us = S.units.filter(u => u.side === 'us' && u.active), R = [U.l43, U.l4, U.l10], gap = Math.min(999, ...R.filter(u => u.active).map(u => u.gap));
      if (!F.fired) { if (A.shots(S, 'us')) return this.open(S, 'us'); if (A.shots(S, 'gb')) return this.open(S, 'gb'); if (S.units.some(u => u.ord.type === 'charge' && u.gap < 30)) return this.open(S, pl || 'us');
        if (gap < 74 && (pl === 'gb' || R.every(u => !u.active || u.z > 12))) { F.tense = F.tense || t; const cool = pl === 'gb' && R.some(u => u.gap < 90 && Math.hypot(u.x - S.gen.gb.x, u.z - S.gen.gb.z) < 30); if (t - F.tense > 4 && S.R() < (gap < 58 ? .3 : .07) * (cool ? .3 : 1)) this.open(S, 'gb'); } }
      else { if (!F.reply && F.by !== 'us' && t - F.fired > 5 && pl !== 'us') { F.reply = t; S.say(pl ? 'bad' : 'info', 'Major Buttrick shouts to the militia to fire. It is the first time that day they are ordered to.'); A.loose(S, 'us', 95); for (const u of us) if (u.gap < 130) u.fireNow = 2; }
        // a militia column on a causeway: only its head can shoot, so the companies behind spread along the bank
      }
      if (F.fired && !F.help) { F.help = t; U.gr1.later = t + 45; if (U.pa1.later > 1e8) { U.pa1.later = t + 170; U.pa2.later = t + 178; } }
      if (!F.fired && t > F.back + 150 && U.pa1.later > 1e8) { U.pa1.later = t; U.pa2.later = t + 8; }
      if (!F.broke && F.fired && (F.shock && pl !== 'gb' || R.filter(u => !u.active || u.mor < 34).length >= 2)) { F.broke = t; S.say(pl === 'gb' ? 'bad' : 'good', 'The light infantry give way and run back toward the town.'); if (pl === 'us') S.ev.push({ e: 'moment', id: 'won' }); }
      if (F.fired && !F.shock && R.reduce((a, u) => a + u.killed + u.wounded, 0) >= 8) { F.shock = 1; for (const u of R) u.mor -= pl === 'gb' ? 56 : 46; } // half their officers and sergeants were down in the first minute
      if (F.planks) for (const u of S.units) if (u.side === 'us' || F.broke) { const on = Math.abs(u.x) < 5 && Math.abs(u.z) < 20; if (on && u.ord.type !== 'hold') { u.ord.cap = .4; if (!F.plk) { F.plk = 1; S.say('info', 'Half the planks are up. Men have to cross the bridge a few at a time on the beams.'); } } else if (u.ord.cap === .4) u.ord.cap = 99; } // picking their way over
      if (U.pa1.later === undefined && !F.pas) { F.pas = t; if (pl) S.ev.push({ e: 'moment', id: 'parsons' }); }
      if (F.broke && t - F.broke > 26 && !F.cutting) for (const u of S.units) if (u.inf && u.owner !== pl) u.hold = Math.min(u.hold, u.near && u.near.u.ord.type === 'charge' ? 60 : 1); // neither side wanted to start it again
      if (F.broke && !F.lull && t - F.broke > 26) { F.lull = t; if (!F.cutting) for (const u of S.units) if (u.inf && u.owner === pl) { u.hold = 1; u.fireNow = 0; } S.say('info', 'The firing dies away. Neither side seems to want to begin it again.'); }
      if (F.broke && !F.cutting && pl && S.units.some(u => u.owner === pl && u.own && u.near && u.near.d < 80 && (u.ord.type === 'charge' || u.ord.type === 'attack') && t - F.broke > 40)) { F.cutting = t; A.loose(S, 'us', 70); A.loose(S, 'gb', 70); }
    },
    people: S => S.flags.broke === undefined && !S.over ? [[-76, 74, -.2, 'civ_w1'], [-78, 75, -.2, 'civ_m0'], [-142, 166, 2.6, 'civ_m1']].map(([x, z, h, row], i) => ({ row, wait: 1, h, at: 1e9, v: 1, o: 0, path: [[x, z], [x - 20, z + 10]] })) : [], // the parson's family saw it from the house, and Elisha Jones from his
    judge(S) {
      const F = S.flags, U = S.by, t = S.t, P = [U.pa1, U.pa2], over = u => u.later === undefined && u.active && u.z > 40, done = u => u.later === undefined && (!u.active || over(u)); const hold = S.units.some(u => u.side === 'us' && u.active && Math.hypot(u.x, u.z) < 90), R = [U.l43, U.l4, U.l10, U.gr1].filter(u => u.active && u.later === undefined && Math.hypot(u.x, u.z) < 110 && u.mor > 30);
      if (P.every(done)) { const lost = P.reduce((a, u) => a + (u.active ? u.killed + u.wounded + u.capt : u.n0), 0); F.cut = lost > 50; if (F.cut) return S.finish('us', "Parsons's companies are cut off and broken up. Hardly a man gets back to the town."); if (F.broke || !F.fired && hold && !R.length) return S.finish('us', "Parsons's men cross the bridge without a shot being fired at them, past the dead, and get back to the town. Smith gathers in his companies."); return S.finish('gb', 'Laurie has kept the bridge open, and the companies from Barrett’s farm are safely back.'); }
      if (S.units.filter(u => u.side === 'us' && u.active).reduce((a, u) => a + u.n, 0) < 150) S.finish('gb', 'The militia companies have scattered over the hills.');
    },
    late: S => S.flags.broke ? 'us' : 'gb',
    end(S, w) { const g = S.tally('gb'); return w === 'us' ? S.flags.cut ? 'full' : 'win' : g.killed + g.wounded < 6 ? 'full' : 'win'; },
    brains: {
      gb(S, U, t) {
        const f = this.f, F = S.flags, us = S.units.filter(u => u.side === 'us' && u.active), front = us.length ? Math.max(...us.map(u => u.z)) : -999, g = S.gen.gb;
        if (!F.broke) { const L = [U.l43, U.l4, U.l10].filter(u => u.active); this.follow(L, 16); }
        if (!f.in && (front > -292 || t > 240)) { f.in = 1; S.say('info', 'The two companies on the hill come down to the bridge.'); this.o(U.l4, { type: 'move', x: 9, z: -44, h: PI, path: [[14, -148], [2, -118]], form: 'column', pace: 'quick' }); this.o(U.l10, { type: 'move', x: -9, z: -52, h: PI, path: [[-6, -140], [0, -118]], form: 'column', pace: 'quick' }); }
        if (f.in && !f.over && front > -215) { f.over = t; S.say('info', 'Laurie draws all three companies back over the bridge. Some of his men start pulling up the planks.'); [[U.l43, 0, 24, 0], [U.l4, 9, 40, 14], [U.l10, -9, 54, 26]].forEach(([u, x, z, w], i) => { u.wt = t + w * .6; u.goal = [x, z]; }); }
        if (f.over && !F.broke) for (const u of [U.l43, U.l4, U.l10]) if (u.goal && t > u.wt && !u.pend) { const [x, z] = u.goal; u.goal = null; this.o(u, { type: 'move', x, z, h: PI, path: [[0, -26], [0, 18]], form: 'column', pace: 'quick' }); }
        if (F.fired && !f.flank && t - F.fired > 1) f.flank = 1;
        if (F.broke && !f.away) { f.away = t; for (const u of [U.l43, U.l4, U.l10]) if (u.active) this.o(u, { type: 'fallback', x: -210, z: 172, pace: 'run', path: [[-10, 86], [-80, 126]] }); }
        if (F.broke) { g.x += clamp(-190 - g.x, -5, 5); g.z += clamp(170 - g.z, -4, 4); }
        const G1 = U.gr1; if (G1.active && !f.gr) { f.gr = 1; S.say('info', 'Smith comes up the road from the town with two companies of grenadiers.'); this.o(G1, { type: 'move', x: -196, z: 152, h: 1.15, path: [[-300, 196], [-240, 172]], pace: 'quick' }); }
        for (const [u, x, z, k] of [[U.pa1, -150, 146, 0], [U.pa2, -170, 150, 1]]) if (u.active) { if (!u.go) { u.go = 1; F.truce = 1; } if (u.ord.type === 'hold' && !u.pend && !(u.near && u.near.d < 55 && F.cutting)) this.o(u, { type: 'move', x, z, h: -1.4, path: [[-160, -286], [-60, -190], [-2, -130], [0, -26], [0, 30], [-12, 90], [-70, 126]].filter(p => p[1] > u.z + 4), form: 'column', pace: 'quick' }); }
      },
      us(S, U, t) {
        const f = this.f, F = S.flags, V = [U.act, U.cm1, U.cm2], B = [U.bed, U.lin, U.co1, U.co2], g = S.gen.us;
        if (!f.go && t > (F.wait ? 400 : 40)) { f.go = t; S.say(S.opt.player === 'gb' ? 'warn' : 'info', 'Smoke is rising over the town. Barrett orders the companies to march to the bridge, and not to fire unless they are fired on.'); }
        const road = [[62, -236], [58, -174], [14, -150], [0, -122]]; if (f.go) [[U.act, 0, -28, 0], [U.cm1, 0, -46, 9], [U.cm2, 0, -68, 18], [U.lin, 0, -104, 27], [U.bed, 2, -124, 38], [U.co1, 14, -150, 50], [U.co2, 48, -170, 62]].forEach(([u, x, z, w]) => { if (u.active && !u.sent && t - f.go > w) { u.sent = 1; this.o(u, { type: 'move', x, z, h: 0, path: road.filter(p => p[1] < z - 4), form: 'column', pace: 'common' }); } });
        if (f.go && !F.broke) { g.x += clamp((t - f.go > 90 ? 6 : 50) - g.x, -2, 2); g.z += clamp((t - f.go > 90 ? -112 : -260) - g.z, -2, 2); }
        if (F.reply && !f.wide) { f.wide = 1; [[U.act, 0, -28], [U.cm1, 32, -27], [U.cm2, -32, -27]].forEach(([u, x, z]) => { if (u.active && u !== U.act) this.o(u, { type: 'move', x, z, h: 0, pace: 'quick' }); }); }
        if (F.broke && !f.won) { f.won = t; S.say('info', 'Some of the militia cross and line a stone wall on the hill beyond. The rest go back up the slope with the wounded.'); [[U.act, 26, 150, 0], [U.cm1, 62, 146, 8], [U.cm2, -14, 160, 16]].forEach(([u, x, z, w]) => { u.wt = t + w; u.goal = [x, z]; }); B.forEach((u, i) => this.o(u, { type: 'move', x: 172 - i * 42, z: -286, h: 0, path: [[14, -150], [58, -174]].slice(i > 1 ? 1 : 0), form: 'column', pace: 'common' })); }
        if (f.won) for (const u of V) if (u.goal && t > u.wt && u.active) { const [x, z] = u.goal; u.goal = null; this.o(u, { type: 'move', x, z, h: -1.2, path: [[0, -26], [0, 26], [10, 96]], pace: 'quick' }); u.hold = 45; }
        if (F.fired && !F.broke && !f.quit && t - F.fired > 200) { f.quit = t; F.lull = t; S.say(S.opt.player === 'gb' ? 'good' : 'info', 'Laurie’s men are still holding. The militia give up the bridge and draw back to the hill, out of musket shot.'); [...V, ...B].forEach((u, i) => { if (u.active) { this.o(u, { type: 'fallback', x: 190 - i * 28, z: -290 - (i % 2) * 24, h: 0, path: [[14, -150], [58, -174]].filter(p => p[1] < u.z - 4), pace: 'quick' }); u.hold = 1; } }); }
        if (F.pas && this.plan === 'cut' && F.broke) { F.cutting = 1; for (const u of B) if (u.active && !u.pend && u.ord.type === 'hold') this.press(u, [-10, -150, -2.4], { stand: 45, push: 40, see: 260 }); }
      }
    },
    history: { minutes: 'About two hours, but the firing took two or three minutes', us: { killed: '2', wounded: '4', captured: 'None' }, gb: { killed: '3', wounded: '9', captured: 'None', guns: '' } },
    sources: Object.assign({}, A.SRC, { bridge: ['National Park Service, North Bridge questions', 'https://www.nps.gov/mima/north-bridge-questions.htm'], place: ["National Park Service, Concord's North Bridge", 'https://www.nps.gov/places/concord-s-north-bridge.htm'], road: ['National Park Service, The Groton Road (the causeway)', 'https://www.nps.gov/places/the-groton-road.htm'] })
  };
  G.BATTLES = G.BATTLES || {}; G.BATTLES.concord = C; if (typeof module !== 'undefined') module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
