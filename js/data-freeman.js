/* FREEMAN'S FARM — September 19, 1777, the first battle of Saratoga. Distances are in yards, at full size. Each figure stands for two men.
   Axes: +z is north, where the British came from; +x is west; -x is east, toward the Hudson. */
(function (G) {
  const KIT = G.TerrainKit || (typeof require !== 'undefined' ? require('./terrain.js') : null), Q = G.Saratoga || require('./saratoga.js'), PI = Math.PI, { clamp, smooth } = KIT;
  const el = (x, z, X, Z, a, b) => Math.hypot((x - X) / a, (z - Z) / b), hill = (x, z, X, Z, h, a, b) => h * Math.exp(-(((x - X) / a) ** 2) - ((z - Z) / b) ** 2);
  const BRANCH = [[-90, 190], [-170, 150], [-250, 120], [-340, 60], [-450, 20], [-600, -40]]; // the North Branch and its ravine, falling away east to the river
  const open = (x, z) => { const w = (KIT.fbm(x / 34, z / 34) - .5) * .5, d = Math.min(el(x, z, 0, 0, 182, 112) + w, el(x, z, 520, 110, 120, 84) + w, el(x, z, -20, 250, 60, 40) + w); return smooth(1.12, .9, d); }; // about fifteen acres cleared round the cabin, with Marshall's rise to the west
  const F = {
    id: 'freeman', order: 3.4, name: 'Freeman’s Farm', date: 'September 19, 1777', year: 1777, place: 'Near Stillwater, New York, in the afternoon', startClock: 12 * 60 + 30, rate: 10, per: 2, limit: 2200, stale: 0, fresh: 1, sight: 330, los: 1, speeds: [0, 1, 2, 4],
    ground: {
      bounds: [-620, 720, -440, 560], treeMax: 4300,
      creeks: [{ name: 'North Branch', w: 3.2, drop: 1, bank: 5, line: BRANCH }], cross: [[-170, 150], [-250, 120], [-340, 60], [-300, 88], [-400, 38], [-120, 176], [-210, 135], [-450, 20], [-520, -8]].map(([x, z]) => ({ name: 'Ford', x, z, r: 20, h: 0, len: 9 })),
      height(x, z) { const d = KIT.toLine(BRANCH, x, z)[0]; return 14 + smooth(-600, 600, x) * 10 + hill(x, z, 0, 130, 4, 260, 70) + hill(x, z, 0, -120, 3.4, 260, 60) + hill(x, z, 540, 120, 9, 150, 110) - 7 * Math.exp(-((d / 34) ** 2)) * smooth(-60, -200, x) + (KIT.fbm(x / 70, z / 70) - .5) * 4; },
      roads: [{ name: 'Farm road', w: 2.6, line: [[-60, 560], [-30, 400], [-14, 250], [30, 130], [70, 40], [60, -70], [90, -230], [70, -440]] }, { name: 'Road to the river', w: 2.4, line: [[30, 130], [-60, 170], [-180, 190], [-330, 150], [-620, 180]] }, { w: 2.2, line: [[70, 40], [200, 70], [360, 110], [520, 120], [720, 160]] }],
      rough(x, z) { return .3 * (1 - open(x, z)); }, trees(x, z) { const k = open(x, z); return k > .75 ? .006 : k > .25 ? .3 : .95; }, pine: .3,
      orchards: [{ x: 128, z: -34, nx: 4, nz: 3, gap: 11, r: .2 }],
      buildings() { const R = KIT.mulberry(1777), B = [], P = (x, z, w, d, h, r, k) => KIT.put(B, { x, z, w, d, h, r, k, c: R() }, 1); P(96, 34, 8.5, 6.5, 3, .3, 'log'); P(126, 46, 11, 8, 3.6, .2, 'log'); P(536, 100, 9, 7, 3, .2, 'log'); return B; } // Freeman's cabin and barn, and Marshall's
    },
    env: Q.sky('autumn', { paint: Q.paint(open) }), lines: [[[-120, 96], [-30, 112], [60, 104]], [[150, 30], [168, -30], [140, -80]], [[-172, 20], [-150, -50]]],
    gen: { us: [-14, -190], gb: [10, 330] }, generals: { us: ['Benedict Arnold', 'American'], gb: ['John Burgoyne', 'British'] }, gunName: 'A pair of 6-pounders', ownGun: { us: 'field gun', gb: '6-pounder' }, gunLb: 6,
    kinds: Q.kinds, fatigue: { us: 10, gb: 14 }, wetCase: { us: .5, gb: .94 }, aim: { us: .95, gb: .3 }, mortal: { us: .24, gb: .3 }, even: { us: [-5, .94], gb: [5, 1.06] }, yield: { us: [.02, .03], gb: [.02, .02] },
    units: [ // n is figures: half the men. British regimental strengths are set to match about 1,100 with Hamilton; the split within Poor's brigade is an estimate
      { id: 'mo1', side: 'us', name: "Morgan's riflemen, right", short: 'Morgan (right)', kind: 'rifle', role: 'van', n: 82, x: -38, z: -118, look: 'rifle77', src: 'enc1', ammo: 30 },
      { id: 'mo2', side: 'us', name: "Morgan's riflemen, left", short: 'Morgan (left)', kind: 'rifle', role: 'van', n: 82, x: 84, z: -114, look: 'rifle77', src: 'enc1', ammo: 30 },
      { id: 'dea', side: 'us', name: "Dearborn's light infantry", short: 'Dearborn', kind: 'cont', role: 'van', n: 120, x: 190, z: -150, q: 1.08, look: 'nh77', src: 'enc1', note: 'Picked men with bayonets, paired with Morgan’s riflemen who had none.' },
      { id: 'nh1', side: 'us', name: "Cilley's 1st New Hampshire", short: '1st N.H.', kind: 'cont', role: 'poor', n: 150, x: -30, z: -390, q: 1.08, form: 'column', look: 'nh77', src: 'enc1', flag: 1, arrive: 250 },
      { id: 'nh3', side: 'us', name: "Scammell's 3rd New Hampshire", short: '3rd N.H.', kind: 'cont', role: 'poor', n: 140, x: 60, z: -396, q: 1.06, form: 'column', look: 'nh77', src: 'enc1', arrive: 270 },
      { id: 'nh2', side: 'us', name: "Hale's 2nd New Hampshire", short: '2nd N.H.', kind: 'cont', role: 'poor', n: 130, x: 10, z: -404, form: 'column', look: 'nh77', src: 'enc1', arrive: 520 },
      { id: 'ny2', side: 'us', name: "Cortlandt's 2nd New York", short: '2nd N.Y.', kind: 'cont', role: 'poor', n: 150, x: -80, z: -400, form: 'column', look: 'ny77', src: 'enc1', arrive: 760 },
      { id: 'ny4', side: 'us', name: "Livingston's 4th New York", short: '4th N.Y.', kind: 'cont', role: 'poor', n: 110, x: -140, z: -396, form: 'column', look: 'ny77', src: 'enc1', arrive: 800 },
      { id: 'ctc', side: 'us', name: "Cook's Connecticut militia", short: 'Cook', kind: 'militia', role: 'poor', n: 130, x: 120, z: -400, q: 1.1, form: 'column', look: 'newe', src: 'enc1', arrive: 600, note: 'Militia, but they lost as heavily as any Continental regiment that day.' },
      { id: 'ctl', side: 'us', name: "Latimer's Connecticut militia", short: 'Latimer', kind: 'militia', role: 'poor', n: 120, x: 180, z: -396, form: 'column', look: 'newe', src: 'enc1', arrive: 900 },
      { id: 'le1', side: 'us', name: "Learned: Brooks's 8th Massachusetts", short: '8th Mass.', kind: 'cont', role: 'west', n: 130, x: 330, z: -396, form: 'column', look: 'ma77', src: 'enc1', arrive: 1330 },
      { id: 'le2', side: 'us', name: "Learned's other Massachusetts men", short: 'Learned', kind: 'cont', role: 'west', n: 150, x: 390, z: -390, form: 'column', look: 'ma77', src: 'enc1', arrive: 1350, note: 'Sent late, and too far west to help in the clearing.' },
      { id: 'pik', side: 'gb', name: "Forbes's picket", short: 'Picket', kind: 'regular', role: 'picket', n: 50, x: 78, z: 6, form: 'open', look: 'f9', src: 'enc1', note: 'About 100 men posted round the cabin.' },
      { id: 'f21', side: 'gb', name: '21st Foot', short: '21st Foot', kind: 'regular', role: 'mid', n: 140, x: 118, z: 330, form: 'column', look: 'f21', src: 'enc1', flag: 15, note: 'The Royal North British Fusiliers.' },
      { id: 'f62', side: 'gb', name: '62nd Foot', short: '62nd Foot', kind: 'regular', role: 'mid', n: 155, x: 4, z: 336, form: 'column', q: 1.08, look: 'f62', src: 'enc1', flag: 16, note: 'Went in with about 300 and came out with fewer than 60 fit to fight, by one account. The returns are less drastic.' },
      { id: 'f20', side: 'gb', name: '20th Foot', short: '20th Foot', kind: 'regular', role: 'mid', n: 135, x: -110, z: 330, form: 'column', look: 'f20', src: 'enc1', flag: 17 },
      { id: 'f9', side: 'gb', name: '9th Foot', short: '9th Foot', kind: 'regular', role: 'reserve', n: 125, x: 20, z: 430, form: 'column', look: 'f9', src: 'enc1', flag: 18, note: 'Kept back in reserve.' },
      { id: 'g1', side: 'gb', name: "Jones's guns, first pair", short: 'Jones (1st)', kind: 'gun', role: 'gun', n: 12, x: 44, z: 316, look: 'ra', src: 'enc1' }, { id: 'g2', side: 'gb', name: "Jones's guns, second pair", short: 'Jones (2nd)', kind: 'gun', role: 'gun', n: 12, x: -46, z: 316, look: 'ra', src: 'enc1', note: 'Of 48 men with the four guns, 36 were killed or wounded.' },
      { id: 'f24', side: 'gb', name: 'Fraser: 24th Foot', short: '24th Foot', kind: 'regular', role: 'fraser', n: 150, x: 400, z: 170, q: 1.06, look: 'f24', src: 'enc1', flag: 19 }, { id: 'gre', side: 'gb', name: "Fraser: Acland's grenadiers", short: 'Acland', kind: 'regular', role: 'fraser', n: 150, x: 500, z: 150, q: 1.1, look: 'gren', src: 'enc1' },
      { id: 'lib', side: 'gb', name: "Fraser: Balcarres's light infantry", short: 'Balcarres', kind: 'regular', role: 'fraser', n: 180, x: 610, z: 140, q: 1.1, look: 'li77', src: 'enc1' }, { id: 'bry', side: 'gb', name: "Breymann's grenadiers and jägers", short: 'Breymann', kind: 'regular', role: 'fraser', n: 140, x: 500, z: 260, look: 'brgren', src: 'enc1' },
      { id: 'rie', side: 'gb', name: "Riedesel's regiment", short: 'Riedesel', kind: 'regular', role: 'east', n: 170, x: -560, z: 172, h: 1.6, form: 'column', q: 1.06, look: 'riedesel', src: 'enc1', flag: 20, arrive: 1e9, note: 'Marched up from the river road to the sound of the guns.' }, { id: 'rhe', side: 'gb', name: 'Two companies of Rhetz', short: 'Rhetz', kind: 'regular', role: 'east', n: 80, x: -520, z: 170, h: 1.6, form: 'column', look: 'rhetz', src: 'enc1', arrive: 1e9 }, { id: 'pau', side: 'gb', name: "Pausch's 6-pounders", short: 'Pausch', kind: 'gun', role: 'eastgun', n: 12, x: -480, z: 166, h: 1.6, look: 'hegun', src: 'enc1', arrive: 1e9, note: 'Hesse-Hanau artillery, dragged up the slope by hand.' }
    ],
    flee: { us: { x: 40, z: -360, h: 0 }, gb: { x: 0, z: 420, h: PI } }, plans: { us: ['hist', 'mass'], gb: ['hist', 'early'] }, zone: { us: [-200, 340, -360, -80], gb: [-200, 620, 90, 460] }, box: [-560, 660, -430, 530], ky: 1.6,
    spent: { us: 'Dark comes down on the clearing with the Americans in it.', gb: 'Dark comes down. The Americans go back to their lines, and the British sleep on the field among the dead.' },
    setup(S) {
      const T = (a, b, c) => S.works.push({ a, b, k: 'trees', cover: c || .32, h: 1 }), E = (a, b) => S.works.push({ a, b, k: 'fence', cover: .22, h: 1.4 });
      T([-140, -84], [-60, -110]); T([-60, -110], [40, -116]); T([40, -116], [130, -92]); T([130, -92], [178, -40]); T([-140, 92], [-50, 122], .25); T([-50, 122], [60, 120], .25); T([60, 120], [150, 84], .25); T([-184, 30], [-178, -40]); E([-60, 34], [30, 40]); E([40, 60], [80, 74]);
      if (S.opt.hold === 'works') S.flags.late = 1; if (S.opt.send === 'all') { for (const [i, t] of [['nh2', 300], ['ny2', 340], ['ny4', 380], ['ctc', 360], ['ctl', 420], ['le1', 560], ['le2', 580]]) S.by[i].later = t; S.by.le1.place(-200, -396); S.by.le2.place(-120, -410); S.flags.all = 1; }
      S.riedT = S.opt.send2 === 'early' ? 900 : S.opt.send2 === 'none' ? 1e9 : 1470; if (S.opt.nine) S.flags.nine = 1;
    },
    refuse: () => false,
    tick(S) {
      const t = S.t, X = S.flags, U = S.by, pl = S.opt.player; if (S.riedT < 1e8 && t > S.riedT && U.rie.later > 1e8) { for (const id of ['rhe', 'pau', 'rie']) U[id].later = t + 1; S.say(pl === 'us' ? 'warn' : 'good', 'Drums to the east. Riedesel is coming up from the river with Germans and two guns.'); if (pl) S.ev.push({ e: 'moment', id: 'riedesel' }); }
      if (!X.sig && t > 6) { X.sig = 1; S.say('info', 'The fog has burned off. Riflemen are in the woods south of the farm, watching the picket at the cabin.'); }
      if (!X.main && t > 880) { X.main = 1; S.say('info', 'Three o’clock. The fighting is general now, back and forth over the same fifteen acres.'); if (pl === 'us') S.ev.push({ e: 'moment', id: 'gates' }); }
      if (!X.dusk && t > 1960) { X.dusk = 1; S.say('info', 'The light is going under the trees.'); }
      if (!X.hot && ['f20', 'f62', 'f21'].some(i => U[i].n < U[i].n0 * .62)) { X.hot = 1; if (pl === 'gb') S.ev.push({ e: 'moment', id: 'center' }); }
    },
    judge(S, us, gb) { const C = ['f20', 'f62', 'f21', 'f9'].map(i => S.by[i]), a = C.filter(u => u.active && Math.hypot(u.x, u.z - 60) < 260), R = S.by.rie, near = S.units.filter(u => u.side === 'us' && u.active && u.inf && Math.hypot(u.x, u.z - 40) < 130).length; const left = S.units.reduce((q, u) => q + (u.side === 'us' && u.inf ? u.later !== undefined ? u.n : u.active ? u.n * clamp((u.mor - 10) / 40, .2, 1) : 0 : 0), 0) / S.units.reduce((q, u) => q + (u.side === 'us' && u.inf ? u.n0 : 0), 0); if (left < .2) return S.finish('gb', 'The American regiments have fallen back to Bemis Heights.'); if (a.length <= 1 && near >= 2 && !(R.active && R.x > -240)) { S.bk = S.bk || S.t; if (S.t - S.bk > 60) S.finish('us', 'Burgoyne’s center is gone, and the farm is in American hands.'); } else S.bk = 0; },
    late(S) { const a = S.units.filter(u => u.side === 'gb' && u.active && u.inf && Math.hypot(u.x, u.z - 40) < 170).reduce((q, u) => q + u.n, 0), b = S.units.filter(u => u.side === 'us' && u.active && u.inf && Math.hypot(u.x, u.z - 20) < 120).reduce((q, u) => q + u.n, 0); return b > a * 1.3 ? 'us' : 'gb'; },
    end(S, w) { const g = S.tally('gb'), l = (g.killed + g.wounded) * 2; return w === 'us' ? S.t < 1900 ? 'full' : 'win' : l < 330 ? 'full' : l < 480 ? 'win' : 'part'; },
    /* one regiment's share of a stand-up fight: go in, fire, and when shaken draw off to rest in the trees, then go in again */
    wave(b, u, spot, back, q) {
      const S = b.s, t = S.t; if (!u.active || u.pend) return; const rest = q.rest || 60; if (u.out) { if (u.mor > (q.again || 60) && t - u.out > rest) u.out = 0; else { b.keep(u, back, 'quick'); return; } }
      if (u.ord.type === 'fallback') return; if (u.mor < (q.quit || 38) && u.near && u.near.d < 130) { u.out = t; b.o(u, { type: 'fallback', x: back[0], z: back[1], h: back[2], pace: 'quick' }); return; }
      if (u.ord.type === 'charge' && (t - u.chargeT > 22 && u.ord.tgt && u.ord.tgt.state !== 'ok' || t - u.chargeT > 40)) { b.o(u, { type: 'hold' }); return; } b.press(u, spot, q);
    },
    brains: {
      gb(S, U, t) {
        const f = this.f, X = S.flags, M = [U.f21, U.f62, U.f20], W = S.D.wave; this.follow(M, 60);
        if (!f.pk && (U.pik.mor < 55 || U.pik.n < 38 || t > 140)) { f.pk = t; S.say('info', 'The picket is driven from the cabin with most of its officers down.'); this.o(U.pik, { type: 'fallback', x: 30, z: 250, pace: 'run' }); }
        const adv = this.plan === 'early' ? 60 : f.pk ? f.pk + 60 : 1e9; if (!f.go && t > adv) { f.go = t; S.say('info', 'Hamilton’s regiments come out of the woods and form across the north side of the clearing, the 62nd in the middle.'); }
        if (f.go) { [[U.f21, 112, 74], [U.f62, 0, 66], [U.f20, -112, 78]].forEach(([u, x, z]) => W(this, u, [x, z, PI], [x * .9, 170, PI], { stand: 62, push: 150 + (u.idx % 3) * 30, nerve: 66, see: 84, quit: 30, again: 50, rest: 45, pace: 'quick' })); for (const [g, x] of [[U.g1, 54], [U.g2, -56]]) if (g.active && !g.pend && g.ord.type === 'hold' && Math.hypot(g.x - x, g.z - 84) > 12) this.o(g, { type: 'move', x, z: 84, h: PI, pace: 'quick' });
          const weak = M.filter(u => !u.active || u.out || u.n < u.n0 * .55); if (weak.length && (t > 1250 || weak.length > 1)) { const w = weak[0]; W(this, U.f9, [w === U.f21 ? 112 : w === U.f20 ? -112 : 0, 78, PI], [20, 200, PI], { stand: 62, push: 120, nerve: 64, see: 90, quit: 34, pace: 'quick' }); } else this.keep(U.f9, [10, 210, PI]); }
        // after a bayonet charge, go back to the line
        for (const u of M) if (u.active && u.ord.type === 'charge' && t - u.chargeT > 26) this.o(u, { type: 'fallback', x: u === U.f21 ? 112 : u === U.f20 ? -112 : 0, z: 76, h: PI, pace: 'quick' });
        for (const [u, x, z] of [[U.f24, 330, 120], [U.gre, 440, 90], [U.lib, 580, 90], [U.bry, 500, 210]]) this.press(u, [x, z, PI], { stand: 70, push: 1e9, see: 100 });
        if (U.rie.active) { const E = [[U.rie, -128, -14], [U.rhe, -150, 48]]; for (const [u, x, z] of E) { if (!u.in) { if (u.ord.type === 'hold' && !u.pend) { if (u.x < -240) this.o(u, { type: 'move', x: -226, z: 128 - (u === U.rhe ? 14 : 0), h: 2.2, path: [[-400, 160], [-300, 158]], form: 'column', pace: 'quick' }); else { u.in = t; if (!f.r) { f.r = 1; S.say('info', 'The Germans climb out of the ravine on the American right, cheering and firing.'); } } } } else W(this, u, [x, z, 2.1], [-230, 120, 2.1], { stand: 60, push: 50, nerve: 60, see: 120, quit: 30, pace: 'quick' }); }
          const p = U.pau; if (p.active && p.ord.type === 'hold' && !p.pend && !p.unl && Math.hypot(p.x + 160, p.z - 96) > 16) this.o(p, { type: 'move', x: -160, z: 96, h: 2.7, path: [[-400, 160], [-240, 150]], pace: 'quick' }); }
      },
      us(S, U, t) {
        const f = this.f, X = S.flags, W = S.D.wave, V = [U.mo1, U.mo2], g = S.gen.us; g.x += clamp(-10 - g.x, -3, 3); g.z += clamp((t > 300 ? -150 : -190) - g.z, -3, 3); const go = X.late ? 260 : 22;
        if (!f.a && t > go) { f.a = t; S.say('info', 'Morgan’s riflemen fire on the picket. Nearly every officer in it falls.'); this.o(U.mo1, { type: 'attack', tgt: U.pik, range: 95, pace: 'quick' }); this.o(U.mo2, { type: 'attack', tgt: U.pik, range: 85, pace: 'quick' }); }
        if (f.a && !f.b && (U.pik.ord.type === 'fallback' || U.pik.state !== 'ok')) { f.b = t; S.say('info', 'The riflemen forget their orders and run after them.'); this.o(U.mo1, { type: 'move', x: -8, z: 118, h: 0, pace: 'run' }); this.o(U.mo2, { type: 'move', x: 70, z: 120, h: 0, pace: 'run' }); }
        if (f.b && !f.c && (t - f.b > 75 || V.some(u => u.z > 90))) { f.c = t; S.say('info', 'They run into formed British infantry and are scattered. Morgan calls them back out of the woods with a turkey call.'); for (const u of V) { u.mor = Math.min(u.mor, 46); u.coh = 30; } this.o(U.mo1, { type: 'fallback', x: -120, z: -126, h: .1, pace: 'run' }); this.o(U.mo2, { type: 'fallback', x: 150, z: -112, h: -.1, pace: 'run' }); }
        if (f.c && t - f.c > 60) { this.press(U.mo1, [-150, -78, .5], { stand: 105, push: 1e9, see: 190 }); this.press(U.mo2, [166, -52, -.5], { stand: 105, push: 1e9, see: 190 }); }
        W(this, U.dea, [t > 420 ? 196 : 200, t > 420 ? 10 : -120, -.5], [220, -130, -.3], { stand: 66, push: 160, nerve: 66, see: 100, pace: 'quick' });
        const n = X.dusk ? 0 : 1; [[U.nh1, -36, -40], [U.nh3, 66, -44], [U.nh2, 14, -52], [U.ny2, -96, -46], [U.ny4, -150, -44], [U.ctc, 126, -40], [U.ctl, 30, -80]].forEach(([u, x, z], i) => { if (!u.active) return; if (n) W(this, u, [x, z, 0], [x * 1.1, -170 - (i % 2) * 30, 0], { stand: 60, push: this.plan === 'mass' ? 60 : 190 + i * 12, nerve: 66, see: 92, quit: u.kind === 'militia' ? 40 : 38, again: 54, rest: 70 + i * 12, pace: 'quick' }); else if (!u.home2) { u.home2 = 1; this.o(u, { type: 'fallback', x: x * 1.2, z: -300, h: 0, pace: 'common' }); } });
        if (X.dusk && !f.d) { f.d = 1; S.say('info', 'The American regiments draw off into the woods toward Bemis Heights.'); for (const u of [U.dea, ...V]) if (u.active) this.o(u, { type: 'fallback', x: u.x, z: -300, h: 0, pace: 'common' }); }
        if (X.all) { this.press(U.le1, [-190, -20, .9], { stand: 60, push: 90, see: 110, pace: 'quick' }); this.press(U.le2, [-120, -60, .4], { stand: 60, push: 90, see: 110, pace: 'quick' }); } else if (!X.dusk) { this.press(U.le1, [410, -10, 0], { stand: 74, push: 1e9, see: 110, pace: 'quick' }); this.press(U.le2, [520, -30, 0], { stand: 74, push: 1e9, see: 110, pace: 'quick' }); }
      }
    },
    history: { minutes: 'About 12:45 to nightfall', us: { killed: '65', wounded: '218', captured: '36 missing' }, gb: { killed: 'About 160', wounded: '364', captured: '42 missing', guns: 'None' } }, sources: Q.SRC
  };
  G.BATTLES = G.BATTLES || {}; G.BATTLES.freeman = F; if (typeof module !== 'undefined') module.exports = F;
})(typeof window !== 'undefined' ? window : globalThis);
