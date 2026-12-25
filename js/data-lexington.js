/* LEXINGTON GREEN — April 19, 1775, about sunrise. The first stage of three. Distances are in yards.
   Axes: +z runs down the road toward Boston (southeast), from where the British came; +x is the Bedford Road and Buckman Tavern; -x is the road to Concord. */
(function (G) {
  const KIT = G.TerrainKit || (typeof require !== 'undefined' ? require('./terrain.js') : null), A = G.April19 || require('./april19.js'), PI = Math.PI, { clamp, smooth } = KIT;
  const hill = (x, z, X, Z, h, a, b) => h * Math.exp(-(((x - X) / a) ** 2) - ((z - Z) / b) ** 2);
  const L = {
    id: 'lexington', order: 0, group: A.GROUP, stage: 0, name: 'Lexington Green', date: 'April 19, 1775', year: 1775, place: 'Lexington, Massachusetts, at sunrise', startClock: 4 * 60 + 58, rate: 1, limit: 900, stale: 0, fresh: 1, sight: 900, los: 1,
    ground: {
      bounds: [-320, 320, -400, 480], treeMax: 420,
      height(x, z) { return 5 + hill(x, z, -150, 40, 9, 60, 80) + hill(x, z, 230, -240, 8, 130, 140) + hill(x, z, -40, -380, 5, 200, 90) - smooth(60, 460, z) * 3 + (KIT.fbm(x / 60, z / 60) - .5) * 1.6 * smooth(50, 130, Math.hypot(x, z - 10)); }, // Belfry Hill stands west of the common
      roads: [{ name: 'Road from Boston', w: 5, line: [[36, 480], [16, 330], [-6, 210], [0, 104]] }, { name: 'Concord Road', w: 4.6, line: [[0, 104], [-24, 60], [-66, -44], [-112, -170], [-176, -300], [-226, -400]] }, { name: 'Bedford Road', w: 4, line: [[0, 104], [24, 60], [66, -44], [108, -170], [136, -400]] }, { w: 2.6, line: [[-66, -44], [0, -50], [66, -44]] }],
      rough: () => 0,
      trees(x, z) { if (z > -46 && z < 104 && Math.abs(x) < 66 * (104 - z) / 150 + 4) return 0; const v = KIT.vnoise(x / 60 + 4, z / 60); return Math.hypot(x, z) > 190 ? v > .55 ? .5 : .02 : v > .7 ? .1 : .012; }, pine: .22,
      orchards: [{ x: 156, z: 70, nx: 5, nz: 5, gap: 11, r: .3 }, { x: -160, z: -130, nx: 5, nz: 4, gap: 11, r: .4 }],
      buildings(T) {
        const R = KIT.mulberry(419), B = [], P = (x, z, w, d, h, r, k) => KIT.put(B, { x, z, w, d, h, r, k, c: R() }, 1);
        P(0, 72, 17, 13, 9, 0, 'mhouse'); P(-13.5, 62, 4.2, 4.2, 5, .1, 'belfry'); // the meetinghouse blocked the view up the common; its bell hung in a separate little tower beside it
        P(76, 28, 17, 11, 6, -2.0, 'frame'); P(98, -20, 22, 8, 3.6, -1.97, 'barn'); P(108, 8, 9, 7, 3, -1.97, 'barn'); P(94, 62, 9, 7, 3.4, -2.0, 'shop'); // Buckman Tavern with its stables and sheds along the Bedford Road
        P(-74, 6, 12, 9, 5.8, 1.97, 'frame'); P(-96, 14, 9, 8, 3.6, 1.97, 'barn'); // Marrett Munroe's
        P(-24, -66, 12, 9, 5.8, 0, 'frame'); P(-46, -86, 11, 9, 4, .2, 'barn'); P(32, -66, 10, 8, 3.6, 0, 'frame'); P(56, -74, 8, 7, 3, .1, 'shop'); // Jonathan Harrington's and its neighbor
        P(148, -190, 12, 9, 5.6, -1.7, 'frame'); P(-132, -118, 11, 9, 5.6, 2, 'frame'); P(30, 180, 11, 8, 5.6, -1.6, 'frame'); P(-36, 236, 11, 8, 3.6, 1.6, 'frame'); P(-54, 250, 11, 9, 4, 1.5, 'barn'); P(56, 330, 12, 9, 5.8, -1.7, 'frame'); P(78, 340, 11, 9, 4, -1.7, 'barn'); return B;
      }
    },
    env: Object.assign({}, A.SPRING, { sun: [.75, .1, .5], sunCol: ['#ffd6a0', 2.5], hemi: ['#cbd6e6', '#87805e', 1.9], fog: ['#d6d3cc', .0012], sky: [[.4, .52, .72], [.98, .87, .72], .6], glow: 1, paint: (x, z, T, n, m, mix) => A.paint(x, z, T, n, m, mix, { flat: (x, z) => z > -48 && z < 106 && Math.abs(x) < 70 * (106 - z) / 152 }) }),
    lines: [[[120, -60], [150, 10], [190, 60]], [[60, 130], [130, 200], [150, 330]], [[-60, 150], [-130, 210], [-160, 320]], [[-190, -40], [-250, -120]]],
    gen: { us: [-6, -38], gb: [10, 330] }, generals: { us: ['John Parker', 'American'], gb: ['John Pitcairn', 'British'] }, onFoot: { us: 1 },
    kinds: A.kinds, fatigue: { us: 4, gb: 26 }, aim: { us: .5, gb: 8.5 }, mortal: { us: .42, gb: .1 }, even: { us: [6, 1.1], gb: [-6, .9] }, yield: { us: [0, 0], gb: [0, 0] },
    units: [
      { id: 'p1', side: 'us', name: "Parker's company, right half", short: 'Parker, right', kind: 'militia', role: 'main', n: 39, x: -15, z: -26, look: 'newe', src: 'wiki', note: 'Dairymen and farmers, mostly related to one another. Under orders not to fire first.' },
      { id: 'p2', side: 'us', name: "Parker's company, left half", short: 'Parker, left', kind: 'militia', role: 'main', n: 38, x: 15, z: -26, look: 'newe', src: 'wiki' },
      { id: 'l4', side: 'gb', name: 'Light company, 4th Foot', short: '4th light', kind: 'regular', role: 'line', n: 38, x: 8, z: 300, h: -2.95, form: 'column', q: .92, look: 'li_4', src: 'wiki' },
      { id: 'l10', side: 'gb', name: 'Light company, 10th Foot', short: '10th light', kind: 'regular', role: 'line', n: 38, x: 14, z: 318, h: -2.95, form: 'column', q: .92, look: 'li_10', src: 'wiki' },
      { id: 'l5', side: 'gb', name: 'Third light company', short: 'Light (3rd)', kind: 'regular', role: 'line', n: 38, x: 18, z: 342, h: -2.95, form: 'column', look: 'li_grn', src: 'wiki' },
      { id: 'l6', side: 'gb', name: 'Fourth light company', short: 'Light (4th)', kind: 'regular', role: 'line', n: 38, x: 22, z: 360, h: -2.95, form: 'column', look: 'li_yel', src: 'wiki' },
      { id: 'l7', side: 'gb', name: 'Fifth light company', short: 'Light (5th)', kind: 'regular', role: 'reserve', n: 38, x: 26, z: 380, h: -2.95, form: 'column', look: 'li_red', src: 'wiki' },
      { id: 'l8', side: 'gb', name: 'Sixth light company', short: 'Light (6th)', kind: 'regular', role: 'reserve', n: 38, x: 30, z: 400, h: -2.95, form: 'column', look: 'li_yel', src: 'wiki' }
    ],
    flee: { us: { z: -360, pull: 1.6, exit: 1 }, gb: { x: 20, z: 430, h: PI } }, plans: { us: ['hist', 'fight'], gb: ['hist'] }, zone: { us: [-140, 150, -120, 40], gb: [-60, 90, 170, 440] }, box: [-230, 230, -290, 430], ky: 1.5,
    spent: { us: 'The British have not cleared the common.', gb: 'The common is empty.' },
    setup(S) {
      const W = (a, b, k, c, h) => S.works.push({ a, b, k: k || 'stone', cover: c || .5, h: h || 1.1 }); W([66, -56], [104, -166]); W([82, 74], [128, 60]); W([128, 60], [150, 10]); W([-70, -58], [-112, -158]); W([-84, 34], [-60, 88]); W([-10, -84], [22, -86]); W([-20, 120], [-26, 200]); W([24, 116], [16, 168]);
      A.hush(S); if (S.opt.stand === 'walls') { S.by.p1.place(-90, -104, .35); S.by.p2.place(6, -89, 0); for (const u of [S.by.p1, S.by.p2]) u.home = [u.x, u.z, u.h]; } if (S.opt.stand === 'gone') for (const u of [S.by.p1, S.by.p2]) u.place(u.x * 3, -150, 0);
    },
    refuse: (S, u) => !S.flags.fired && !u.own, // nobody charges before the first shot unless told to
    /* someone fired, and no one has ever proved who */
    spark(S, by) { const F = S.flags; if (F.fired) return; F.fired = S.t; F.by = by || 'none'; if (!by) { const p = S.R() < .5 ? [84, 60, -2.4] : [-86, 30, 1.2]; S.ev.push({ e: 'ship', x: p[0], z: p[1], h: p[2] }); S.say('warn', 'A shot. No one has ever proved who fired it.'); } else S.say('warn', by === 'us' ? 'The militia have fired on the King’s troops.' : 'The light infantry have fired on the militia.'); A.loose(S, 'gb', 95); A.loose(S, 'us', 95); S.ev.push({ e: 'moment', id: 'fired' }); },
    tick(S) {
      const t = S.t, F = S.flags, U = S.by, P = [U.p1, U.p2], R = S.units.filter(u => u.side === 'gb' && u.active), near = Math.min(999, ...P.filter(u => u.active).map(u => u.gap)), pl = S.opt.player;
      if (!F.fired) { const a = A.shots(S, 'us'), b = A.shots(S, 'gb'); if (a) return this.spark(S, 'us'); if (b) return this.spark(S, 'gb'); if (S.units.some(u => u.melee || u.ord.type === 'charge' && u.gap < 25)) return this.spark(S, pl); }
      if (!F.near && near < 100) { F.near = t; if (pl) S.ev.push({ e: 'moment', id: 'face' }); }
      if (!F.fired && F.near && near < 110) { // tired, angry men and loaded muskets at sixty yards: the longer it lasts, the likelier a shot. An officer close by steadies the regulars
        const set = R.filter(u => u.gap < 90 && u.formT <= 0 && u.ord.type === 'hold' && u.v < .05).length, g = S.gen.gb, close = pl === 'gb' && R.some(u => u.gap < 110 && Math.hypot(u.x - g.x, u.z - g.z) < 34), still = pl === 'gb' && F.keep; if (set > 1 && !F.set) F.set = t; if (F.set && S.R() < (F.going ? .2 : t - F.set < 8 ? 0 : .03) * (near < 62 ? 1.3 : .8) * (close ? .3 : 1) * (still ? .35 : 1) * (pl === 'us' ? .5 : 1)) this.spark(S);
      }
      if (F.fired && !F.went) { F.went = 1; for (const u of R) if (u.gap < 120 && u.ord.type !== 'charge') { u.fireNow = 2; u.steady = t + 26; } }
      if (F.fired && pl !== 'us' && t - F.fired > 3 && t - F.fired < 22) { const u = P[S.R() * 2 | 0]; if (u.active && u.tgt && u.gap < 120) { const m = u.alive[S.R() * u.n | 0]; m.h = Math.atan2(u.tgt.x - m.x, u.tgt.z - m.z); S.shoot(u, m); } } // a few of them fired back, from the common or from behind a wall
      if (F.fired && !F.stop && t - F.fired > 9 && (pl !== 'gb' || !F.beat)) for (const u of R) if (!u.pend && u.gap < 130 && u.near && u.near.u.active && u.near.u.inf && u.ord.type === 'hold' && u.volleys >= 1) S.apply(u, { type: 'charge', tgt: u.near.u }); // no one could stop them
      if (F.fired && !F.stop && t - F.fired > (F.beat ? 14 : 62)) { F.stop = t; S.say('info', 'A drummer beats to arms. The officers get the light companies back into their ranks.'); for (const u of R) { S.apply(u, { type: 'hold' }); u.hold = 1; u.fireNow = 0; } }
    },
    people: S => { const at = S.flags.fired || S.flags.near + 20 || 1e9, W = [[88, 50, -2.2, 'civ_m0'], [89.6, 51, -2.2, 'civ_w1'], [92, 44, -1.9, 'civ_w0'], [70, -38, -1.9, 'civ_m1'], [71.5, -40, -1.9, 'civ_w2'], [73, -44, -1.6, 'civ_m2'], [-78, 20, 1.7, 'civ_w3'], [-80, 21.5, 1.7, 'civ_m0'], [-72, -30, 1.2, 'civ_m2'], [-73.4, -31, 1.2, 'civ_w1'], [-18, -58.5, .2, 'civ_w0'], [-20, -58.7, .2, 'civ_m1'], [30, -60, 0, 'civ_w2'], [-76, -34, 1.2, 'civ_w0'], [90, 40, -1.8, 'civ_m2'], [74, -48, -1.6, 'civ_w3']]; return W.map(([x, z, h, row], i) => ({ row, wait: 1, h, at: at + 1 + (i * .7) % 3, gone: at + 60, v: 2.6, o: 0, path: [[x, z], x > 0 ? [x > 80 ? 126 : 100, z - 60] : x < -40 ? [-118, -60 + z * .3] : [x < 0 ? -36 : 44, -110], x > 0 ? [170, -330] : [-210, -330]] })); }, // some of the forty to a hundred people who stood watching
    judge(S) {
      const F = S.flags, t = S.t, P = S.units.filter(u => u.side === 'us'), on = P.filter(u => u.active && u.n > 6 && Math.hypot(u.x, u.z + 10) < 95), R = S.units.filter(u => u.side === 'gb' && u.active); const n = on.reduce((a, u) => a + u.n, 0);
      if (R.reduce((a, u) => a + u.n, 0) < 110) return S.finish('us', 'The light companies fall back down the Boston road.'); if (!F.fired && t > (F.near || 150) + 190) return S.finish('gb', n ? 'Neither side fires. After a long stare the regulars march off toward Concord, and Parker’s men watch them go.' : 'The militia keep to their walls, and no one fires. The column marches on for Concord.'); if (F.near === undefined && !(S.opt.stand && S.opt.stand !== 'common')) return;
      if (F.fired) { if (n < 8 && t - F.fired > 50 || F.stop && t - F.stop > 14 && n < 20 || t - F.fired > 240 && n < 30) return S.finish('gb', 'The common is empty. Smith comes up with the grenadiers, the men give three cheers, and the column marches on for Concord.'); }
      else if (!n && t - (F.near || 150) > 25 && t > 170) S.finish('gb', 'The company has gone home over the fields. The column marches on for Concord.');
    },
    late: () => 'gb',
    end(S, w) { const u = S.tally('us'), l = u.killed + u.wounded; if (w === 'us') return 'win'; return !S.flags.fired ? 'full' : l < 9 ? 'win' : 'part'; },
    brains: {
      gb(S, U, t) {
        const f = this.f, F = S.flags; this.follow([U.l4, U.l10], -8); if (F.stop) return;
        const go = [[U.l4, [[10, 230], [2, 130], [30, 96]], 17, 14, 8], [U.l10, [[10, 230], [2, 134], [31, 98], [40, 62]], -14, 17, 12], [U.l5, [[8, 230], [-4, 134], [-34, 92]], -44, 18, 34], [U.l6, [[8, 230], [-4, 134], [-34, 98]], 40, 70, 40], [U.l7, [[8, 230]], -3, 140, 40], [U.l8, [[10, 260]], 4, 170, 40]]; // the lead companies bore right of the meetinghouse at a run while the rest came on by the road
        for (const [u, path, x, z, w] of go) if (u.active && !u.pend && !u.sent && t > w * .3) { u.sent = 1; this.o(u, { type: 'move', x, z, h: PI, path, form: u.id === 'l7' || u.id === 'l8' ? 'column' : undefined, pace: 'quick' }); }
        for (const u of [U.l4, U.l10]) if (u.active && !u.ran && u.z < 128) { u.ran = 1; if (!f.huz) { f.huz = 1; S.say(S.opt.player === 'us' ? 'warn' : 'info', 'The leading companies come round the meetinghouse at a run, shouting.'); } u.ord.pace = 'run'; }
      },
      us(S, U, t) {
        const f = this.f, F = S.flags, P = [U.p1, U.p2]; this.follow(P, 7);
        if (F.near && !f.go && (F.set && t - F.set > 3 || t - F.near > 75) && this.plan === 'hist') { f.go = 1; F.going = 1; S.say('info', 'Parker tells his men to disperse and not to fire. Some turn away. Few put down their muskets.'); P.forEach((u, i) => this.o(u, { type: 'fallback', x: i ? 70 : -58, z: -150, pace: 'common' })); }
        if (F.near && !f.go && this.plan === 'fight' && F.set && t - F.set > 2) { f.go = 1; for (const u of P) { u.hold = 80; u.fireNow = 2; } }
        if (F.fired && !f.run) { f.run = 1; for (const u of P) { if (u.active && u.ord.type !== 'fallback') this.o(u, { type: 'fallback', x: u.x * 4, z: -170, pace: 'quick' }); u.ord.pace = 'quick'; } }
      }
    },
    history: { minutes: 'A few minutes', us: { killed: '8', wounded: '10', captured: 'None' }, gb: { killed: 'None', wounded: '1', captured: 'None', guns: '' } },
    sources: Object.assign({}, A.SRC, { trust: ['American Revolution Institute and Battlefield Trust accounts', 'https://www.battlefields.org/learn/revolutionary-war/battles/lexington-and-concord'], common: ['National Park Service, Lexington Green historic site', 'https://www.nps.gov/parkhistory/online_books/colonials-patriots/sitec14.htm'], museum: ['Museum of the American Revolution, on the common as Pitcairn saw it', 'https://www.amrevmuseum.org/read-the-revolution/lexington-and-concord'] })
  };
  G.BATTLES = G.BATTLES || {}; G.BATTLES.lexington = L; if (typeof module !== 'undefined') module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
