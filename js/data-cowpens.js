/* COWPENS — every number the game uses that comes from history lives in this file.
   Distances are in yards, times in seconds. Change a number here and the game follows.
   src:   where the number comes from (see SOURCES at the bottom)
   guess: true means no source was found and the value is a working estimate for the historian to correct. */
(function (G) {
  const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const COWPENS = {
    id: 'cowpens', name: 'Cowpens', date: 'January 17, 1781', startClock: 7 * 60, // minutes after midnight (guess: "at daybreak")
    /* Axes: +z runs down the slope toward the British (southeast); -x is the American right.
       Ground: a slope tree-dotted and clear of brush, rising about 500 yards to a military crest (z = 0), a true crest
       about 70 yards behind it at about 70 feet, then a grassy swale and a second crest about 500 yards further back. [enc] */
    ground: {
      profile: [[-660, 20.5], [-570, 21.5], [-430, 16], [-300, 11.5], [-180, 16.5], [-70, 23.3], [0, 21.8], [120, 16.6], [250, 10], [380, 4.6], [500, 1], [640, 0], [840, 0.4]],
      ravines: [{ x: -262, amp: 18, wl: 90, ph: 0, depth: 4.5, w: 17 }, { x: 262, amp: 16, wl: 82, ph: 1, depth: 4.5, w: 17 }], // "almost a plain with a ravine on both hands" [nature]; exact line is a guess
      cane: [ // cane slowed the British advance [nature]; marshy ground lay left and right of the road downslope [overlook]; exact patches are a guess
        { x: -168, z: 318, rx: 46, rz: 30 }, { x: 176, z: 300, rx: 40, rz: 34 }, { x: -205, z: 205, rx: 24, rz: 36 }, { x: 214, z: 190, rx: 22, rz: 30 }, { x: -110, z: 412, rx: 30, rz: 20 }, { x: 122, z: 424, rx: 34, rz: 18 }]
    },
    /* kind: regular | militia | rifle | dragoon | gun.  look: uniform rows in models.js */
    units: [
      // ---- American, front to rear
      { id: 'mcd', side: 'us', name: "McDowell's riflemen", short: 'McDowell', kind: 'rifle', role: 'skirmish', n: 60, x: -66, z: 300, look: 'militia', src: 'mv', note: 'About 150 (Mount Vernon) or 120 (Park Service) picked riflemen formed the first line.' },
      { id: 'cun', side: 'us', name: "Cunningham's Georgians", short: 'Cunningham', kind: 'rifle', role: 'skirmish', n: 60, x: 66, z: 300, look: 'militia', src: 'mv' },
      { id: 'tho', side: 'us', name: "Thomas's South Carolinians", short: 'Thomas', kind: 'militia', role: 'militia', n: 180, x: -130, z: 150, look: 'militia', src: 'wiki', note: "Pickens's brigade, about 730 men in all; the split between colonels is a working estimate." },
      { id: 'bra', side: 'us', name: "Brandon's South Carolinians", short: 'Brandon', kind: 'militia', role: 'militia', n: 180, x: -67, z: 150, look: 'militia', src: 'wiki' },
      { id: 'nc', side: 'us', name: "McDowell's North Carolinians", short: 'N. Carolina', kind: 'militia', role: 'militia', n: 200, x: 0, z: 150, look: 'militia', src: 'wiki', note: '260 to 285 North Carolinians, less those out on the skirmish line.' },
      { id: 'hay', side: 'us', name: "Hayes's South Carolinians", short: 'Hayes', kind: 'militia', role: 'militia', n: 180, x: 67, z: 150, look: 'militia', src: 'wiki' },
      { id: 'mcc', side: 'us', name: "McCall's and Roebuck's men", short: 'Roebuck', kind: 'militia', role: 'militia', n: 180, x: 130, z: 150, look: 'militia', src: 'wiki' },
      { id: 'var', side: 'us', name: "Wallace's and Lawson's Virginians", short: 'Virginia right', kind: 'regular', role: 'main', n: 135, x: -94, z: 0, look: 'virginia', src: 'wiki' },
      { id: 'md1', side: 'us', name: 'Delaware and Maryland Continentals', short: 'Delaware & Md.', kind: 'regular', role: 'main', n: 120, x: -44, z: 0, look: 'maryland', src: 'wiki', flag: 1, note: 'About 300 Continental infantry under Lt. Col. John Eager Howard.' },
      { id: 'md2', side: 'us', name: 'Maryland Continentals', short: 'Maryland', kind: 'regular', role: 'main', n: 120, x: 4, z: 0, look: 'maryland', src: 'wiki' },
      { id: 'tri', side: 'us', name: "Triplett's Virginia militia", short: 'Triplett', kind: 'regular', role: 'main', n: 160, x: 60, z: 0, look: 'virginia', src: 'wiki', q: 0.9, note: 'Many had already served as Continentals.' },
      { id: 'sta', side: 'us', name: 'Carolina state companies', short: 'State troops', kind: 'regular', role: 'main', n: 75, x: 108, z: 0, look: 'virginia', src: 'wiki', q: 0.85 },
      { id: 'was', side: 'us', name: "Washington's light dragoons", short: 'Washington', kind: 'dragoon', role: 'cavalry', n: 82, x: -22, z: -190, look: 'wash', src: 'wiki', q: 1.15, note: 'Hidden in the swale behind the crest.' },
      { id: 'msd', side: 'us', name: "McCall's mounted men", short: 'McCall', kind: 'dragoon', role: 'cavalry', n: 100, x: 42, z: -190, look: 'mounted', src: 'wiki', q: 0.9, note: '55 state dragoons and 45 mounted militia.' },
      // ---- British, their right (+x) to their left
      { id: 'ld17', side: 'gb', name: '17th Light Dragoons', short: '17th Dragoons', kind: 'dragoon', role: 'flankR', n: 50, x: 138, z: 610, look: 'ld17', src: 'wiki', q: 1.05 },
      { id: 'li', side: 'gb', name: 'Light infantry companies', short: 'Light infantry', kind: 'regular', role: 'line', n: 144, x: 82, z: 604, look: 'light', src: 'wiki', q: 1.05, open: 1.05, note: "Light companies of the 16th (42), the 71st (about 71) and the Prince of Wales' American Regiment (31)." },
      { id: 'leg', side: 'gb', name: 'British Legion infantry', short: 'Legion foot', kind: 'regular', role: 'line', n: 200, x: 8, z: 604, look: 'legion', src: 'wiki', open: 0.9 },
      { id: 'f7', side: 'gb', name: '7th Foot (Royal Fusiliers)', short: '7th Foot', kind: 'regular', role: 'line', n: 177, x: -78, z: 604, look: 'fus', src: 'wiki', q: 0.88, flag: 2, note: 'Many were recent recruits.' },
      { id: 'g1', side: 'gb', name: 'First 3-pounder', short: '3-pounder', kind: 'gun', role: 'gun', n: 12, x: 50, z: 596, look: 'ra', src: 'wiki', note: 'Two 3-pounder "grasshoppers" served by 24 men.' },
      { id: 'g2', side: 'gb', name: 'Second 3-pounder', short: '3-pounder', kind: 'gun', role: 'gun', n: 12, x: -36, z: 596, look: 'ra', src: 'wiki' },
      { id: 'lt', side: 'gb', name: 'Legion dragoon troop', short: 'Legion troop', kind: 'dragoon', role: 'flankL', n: 50, x: -142, z: 610, look: 'legdrag', src: 'nps', note: 'Fifty dragoons rode on each flank of the line.' },
      { id: 'h71', side: 'gb', name: '71st Highlanders', short: '71st', kind: 'regular', role: 'reserve', n: 263, x: -92, z: 735, look: 'highland', src: 'wiki', q: 1.12, flag: 3, note: 'Major Arthur MacArthur; 334 men less the light company.' },
      { id: 'lc', side: 'gb', name: 'British Legion cavalry', short: 'Legion cavalry', kind: 'dragoon', role: 'cavres', n: 200, x: 30, z: 750, look: 'legdrag', src: 'wiki', q: 0.82 }
    ],
    /* American strength is disputed: Morgan reported about 800; Babits, working from pension files, counts about 1,900. */
    strengths: {
      babits: { label: 'About 1,900', who: "Lawrence Babits's count", mil: 1, cav: 1 },
      morgan: { label: 'About 800', who: "Morgan's own report", mil: 0.27, cav: 0.6 }
    },
    /* Pace in yards per second. Infantry: two-foot steps, 75 a minute common, 120 quick [steuben]. The rest are estimates. */
    kinds: {
      regular: { common: 0.833, quick: 1.333, run: 2.7, reload: 21, weapon: 'musket', bay: 1, ranks: 2, sp: 0.72, base: 82, brk: 14, dis: 0.85, form: 25, hold: 70 },
      militia: { common: 0.833, quick: 1.333, run: 2.9, reload: 27, weapon: 'musket', bay: 0.25, ranks: 2, sp: 0.65, base: 56, brk: 20, dis: 0.45, form: 60, hold: 50 },
      rifle: { common: 0.9, quick: 1.5, run: 3.0, reload: 42, weapon: 'rifle', bay: 0, ranks: 1, sp: 2.1, base: 62, brk: 20, dis: 0.6, form: 12, hold: 150 },
      dragoon: { common: 1.96, quick: 3.9, run: 8.2, reload: 0, weapon: 'sabre', bay: 0, ranks: 2, sp: 1.5, base: 74, brk: 20, dis: 0.5, form: 12, hold: 0 },
      gun: { common: 0.5, quick: 0.73, run: 0.73, reload: 27, weapon: 'gun', bay: 0, ranks: 1, sp: 1, base: 88, brk: 10, dis: 0.95, form: 60, hold: 420 }
    },
    /* Tarleton's men: out of food, under four hours' sleep in 48 hours, on the march since the small hours [wiki, nps]. */
    fatigue: { us: 6, gb: 40, gbRested: 14 },
    history: {
      winner: 'us', minutes: 'Less than an hour',
      us: { killed: '12 to 25', wounded: '60 to 124', captured: 'Few' },
      gb: { killed: '110', wounded: 'Over 200', captured: '500 to 700', guns: 'Both' }
    },
    /* ---- how this battle is run ---- */
    order: 4, year: 1781, place: 'South Carolina, at daybreak', rate: 1, limit: 3300, gen: { us: [6, -28], gb: [-10, 668] },
    generals: { us: ['Daniel Morgan', 'American'], gb: ['Banastre Tarleton', 'British'] }, ownGun: { gb: '3-pounder' },
    even: { us: [-5, .95], gb: [9, 1.1] }, yield: { us: [0, .03], gb: [.6, .55] },
    flee: { us: { z: -330, r: u => u.z < -60 ? 1.5 : .5, h: 0 }, gb: { z: 900, exit: 1, horseOut: 1, out: 1200, pull: .7, h: PI } },
    plans: { gb: ['hist', 'flank', 'patient'], us: ['hist', 'stand', 'early'] },
    spent: { us: 'The British attack is spent.', gb: 'The Americans can do no more and give up the ground.' },
    zone: { us: [-245, 245, -330, 345], gb: [-245, 245, 540, 785] }, box: [-340, 340, -380, 800],
    setup(S) {
      S.aim = { us: 1, gb: S.opt.rest ? .88 : .64 }; if (S.opt.lines === 'regfirst') for (const u of S.units) if (u.side === 'us') { if (u.role === 'main') u.place(u.x, 150); else if (u.role === 'militia') u.place(u.x, 0); }
      if (S.opt.brief === false) S.flags.unbriefed = 1; if (S.opt.player === 'us' && !S.opt.initiative) return; const v = S.opt.volleys;
      for (const u of S.units) { if (u.role === 'skirmish') u.plan = { n: 2, to: [u.x * .9, 128 + (S.opt.lines === 'regfirst' ? -150 : 0)], pace: 'quick', near: 70 }; if (u.role === 'militia' && v < 9) u.plan = { n: v, to: [u.x * .8 + 40, S.opt.lines === 'regfirst' ? -190 : -118], pace: 'quick', near: 30 }; }
    },
    brief(S, b) { if (b.side === 'us' && b.plan === 'stand') S.units.forEach(u => { if (u.role === 'militia') u.plan = Object.assign({}, u.plan, { n: 5, near: 24 }); }); },
    shake: (S, u, f) => u.role === 'militia' && f.role === 'main' ? (S.flags.unbriefed ? 14 : 3) : 7,
    refuse(S, u) { // Tarleton's reserve refused the order
      if (u.role !== 'cavres' || u.owner !== 'gb' || u.refuse || !(S.lineBroken('gb') || S.units.filter(q => q.role === 'line' && (q.state !== 'ok' || q.giveUp)).length >= 2)) return false;
      S.say('bad', 'The Legion cavalry refuse the order to charge and ride for the rear.', u); if (S.opt.player === 'gb') S.note('Ordered the Legion cavalry to charge. They refused, as they did in 1781.'); S.flags.refused = 1; S.rout(u); u.refuse = 1; return true;
    },
    drill(S) { const g = S.by.g1, e = S.by.md1; S.units = [g, e]; g.place(-6, -22, 0); S.gen.gb = { x: -11, z: -30 }; S.gen.us = { x: 0, z: -600 }; e.place(-6, 368, PI); e.plan = null; e.hold = 0; e.base = 300; e.mor = e.morT = 100; e.k = Object.assign({}, e.k, { brk: -1 }); e.ord = { type: 'move', x: -6, z: 40, pace: 'common', h: PI }; S.brain = {}; g.manual = 1e9; g.ammo = 999; },
    tick(S) { if (S.opt.player === 'us' && S.opt.initiative && !S.flags.accident && !S.flags.noAcc && this.flankThreat(S)) { if (S.opt.mode === 'whatif' && S.R() < .5) S.flags.noAcc = 1; else this.accident(S); } },
    flankThreat(S) { const m = S.units.filter(u => u.role === 'main' && u.active); if (!m.length) return null; const R = m.reduce((a, b) => a.x < b.x ? a : b); if (R.gap > 95) return null; for (const e of S.units) { if (e.side === 'us' || !e.active || e.kind === 'gun') continue; const E = e.ends(), lo = Math.min(E[0], E[2]); if (lo < R.x - R.width * .75 && Math.hypot(e.x - R.x, e.z - R.z) < 125 + e.width * .3 && e.role !== 'line') return e; } return null; },
    accident(S) { // Howard's right company was told to face the flank; the whole line took it for a retreat
      S.flags.accident = S.t; const m = S.units.filter(u => u.role === 'main' && u.active && u.ord.type !== 'charge'); S.couriers = S.couriers.filter(c => m.indexOf(c.u) < 0); for (const u of m) { u.pend = null; S.apply(u, { type: 'fallback', d: 95, pace: 'common' }); }
      S.say(S.opt.player === 'us' ? 'warn' : 'info', 'The right company turns to face the flank. The whole American line takes it for a retreat and walks back in good order.'); S.ev.push({ e: 'moment', id: 'accident' });
    },
    judge(S, us, gb) { const main = S.units.filter(u => u.role === 'main'), held = main.filter(u => u.state === 'ok').length; if (gb < .17) S.finish('us', 'The British infantry have broken.'); else if (us < .2 || (held === 0 && us < .3)) S.finish('gb', 'The American line has broken.'); },
    end(S, w) {
      for (const u of S.units) if (u.side !== w && u.inf && u.n && (u.state === 'rout' || u.giveUp || u.mor < 30) && !S.flags.quit) { const e = S.nearest(u, 120, x => x.active); if (e && u.side === 'gb') S.surrender(u, u.n * (u.fat > 45 ? .85 : .5)); }
      if (w === 'us') for (const u of S.units) if (u.kind === 'gun' && !u.taken && u.n && u.state !== 'gone') { const us = S.nearest(u, 330, e => e.active && e.side === 'us'), cover = S.units.some(f => f.side === 'gb' && f.inf && f.active && !f.giveUp && f.mor > 35 && Math.hypot(f.x - u.x, f.z - u.z) < 110); if (us && !cover) S.surrender(u, 99); }
      const l = S.tally(w === 'us' ? 'gb' : 'us'), v = S.tally(w), guns = S.units.filter(u => u.kind === 'gun' && u.taken).length; return w === 'us' ? (l.captured >= 350 && guns === 2 ? 'full' : 'win') : (v.killed + v.wounded) / v.start < .3 ? 'full' : 'win';
    },
    brains: {
    gb(S, U, t) {
      const f = this.f, line = [U.li, U.leg, U.f7], seenInf = this.foe(e => e.inf && e.state === 'ok' && S.canSee('gb', e)), main = this.foe(e => e.role === 'main' && e.state === 'ok'), g = S.gen.gb, live = line.filter(u => u.active);
      const cz = live.length ? live.reduce((a, u) => a + u.z, 0) / live.length : 600; g.z += clamp(cz + 45 - g.z, -5, 5); g.x += clamp(-10 - g.x, -3, 3);
      if (!f.probe && t > 12) { f.probe = 1; if (this.plan !== 'patient') { S.say('info', 'Tarleton sends dragoons to drive in the riflemen.'); this.o(U.lt, { type: 'charge', tgt: U.mcd }); } }
      if (f.probe === 1 && (U.lt.n < U.lt.n0 * .8 || t > 95)) { f.probe = 2; this.o(U.lt, { type: 'fallback', x: -150, z: Math.max(480, cz + 20), pace: 'quick' }); }
      if (this.plan === 'flank' && !f.wide && t > 30) { f.wide = 1; this.o(U.h71, { type: 'move', x: -205, z: 330, h: PI, pace: 'quick' }); this.o(U.lc, { type: 'move', x: -195, z: 470, h: PI, pace: 'common' }); }
      const wait = this.plan === 'patient' ? 260 : 70; if (t < wait) return;
      const cool = this.plan === 'patient', retreating = !cool && main.length && main.filter(u => u.back && u.ord.type === 'fallback').length >= Math.min(2, main.length), about = main.some(u => u.abT !== undefined && t - u.abT < 60);
      for (const u of live) { if (u.pend || u.ord.type === 'charge') continue; const e = u.near && u.near.u, gap = u.near ? u.near.d : 1e9;
        if (retreating && !about && gap < 170) { this.o(u, { type: 'charge', tgt: e }); f.chase = 1; continue; }
        // ground still to cover: the whole line keeps the same front
        let zf = -400; for (const q of seenInf) if (!(q.back) && q.z < u.z && Math.abs(q.x - u.x) < 130) zf = Math.max(zf, q.z); const want = (zf > -400 ? zf + 44 : u.z - 60), lead = Math.min(...live.map(a => a.z)); 
        if (gap < 60 && e && e.active) { u.engT = u.engT || t; const push = cool ? 70 : 135; if (e.inf && ((e.kind === 'militia' && gap < 48 && t - u.engT > 6) || (t - u.engT > push && u.mor > 42 && (e.mor < 45 || t - u.engT > push * 2.2)))) { this.o(u, { type: 'charge', tgt: e }); u.engT = t; } }
        else { u.engT = 0; if (u.z > want + 5 && u.ord.type === 'hold') this.o(u, { type: 'move', x: u.x + clamp((u === U.f7 ? -72 : u === U.leg ? 2 : 74) - u.x, -20, 20), z: Math.max(want, u.z - 90, lead - 25), h: PI, pace: t > 420 || zf < 60 ? 'quick' : 'common' }); } }
      for (const [gun, off] of [[U.g1, 44], [U.g2, -34]]) if (gun.active && !gun.pend && gun.ord.type === 'hold' && !(gun.near && gun.near.d < 215) && gun.z > cz + 34 && t - (gun.fired || 0) > 6 && !gun.unl) this.o(gun, { type: 'move', x: off, z: Math.max(cz + 12, gun.z - 150), h: PI, pace: 'quick' });
      for (const u of [U.h71, U.lc]) if (!f.fl && !f.wide && u.active && !u.pend && u.ord.type === 'hold' && u.z > cz + 230) this.o(u, { type: 'move', x: u === U.h71 ? -95 : 35, z: cz + 165, h: PI, pace: 'common' });
      const mil = this.foe(e => e.role === 'militia' && (e.back || e.state === 'rout') && S.canSee('gb', e)); if (!f.rd && mil.length >= 2 && U.ld17.active) { f.rd = 1; const q = mil.sort((a, b) => b.x - a.x)[0]; S.say('info', 'British dragoons ride for the retiring militia.'); this.o(U.ld17, { type: 'charge', tgt: q }); }
      const eng = line.filter(u => u.near && u.near.u.role === 'main' && u.near.d < 75).length; if (!f.engT && (eng >= 2 || (eng === 1 && (f.e1 = f.e1 || t) < t - 45) || (cz < 330 && line.some(u => !u.active)))) f.engT = t;
      if (!f.fl && this.plan === 'hist' && f.engT && t - f.engT > 70) { f.fl = 1; S.say('info', 'The 71st Highlanders come forward, pipes playing, toward the American right.'); S.ev.push({ e: 'pipes' }); this.o(U.h71, { type: 'move', x: -158, z: 62, h: PI * .82, pace: 'quick' }); this.o(U.lt, { type: 'move', x: -192, z: 80, h: PI * .8, pace: 'quick' }); }
      if (!f.fl && cool && f.engT && t - f.engT > 45) { f.fl = 1; this.o(U.h71, { type: 'move', x: -150, z: 70, h: PI * .82, pace: 'quick' }); this.o(U.lc, { type: 'move', x: -205, z: 120, h: PI * .8, pace: 'quick' }); f.wide = 1; f.wt = t; }
      if (!f.fl && this.plan === 'flank' && f.engT) { f.fl = 1; this.o(U.h71, { type: 'move', x: -160, z: 55, h: PI * .8, pace: 'quick' }); this.o(U.lc, { type: 'move', x: -200, z: 90, h: PI * .8, pace: 'quick' }); }
      if (!f.fl && !live.length) { f.fl = 1; this.o(U.h71, { type: 'move', x: -20, z: 90, h: PI, pace: 'quick' }); }
      for (const u of [U.h71, U.lt, U.lc]) { if (!u.active || u.pend || u.ord.type === 'charge') continue; if (u === U.lc && !f.wide) continue; if (u.near && f.fl && u.near.d < 90 && u.near.u.active && u.ord.type === 'hold') { const e = u.near.u; if (u.inf && !(retreating && !about) && u.near.d > 45) this.o(u, { type: 'attack', tgt: e, pace: 'quick' }); else if (u.kind === 'dragoon' ? (e.back || e.coh < 60 || e.kind !== 'regular') : (retreating && !about || t - (u.engT || (u.engT = t)) > 90)) { this.o(u, { type: 'charge', tgt: e }); u.engT = t; } } else if (retreating && !about && u.near && u.near.d < 200 && u.near.u.active) this.o(u, { type: 'charge', tgt: u.near.u }); }
      if (!f.lc && (S.lineBroken('gb') || line.filter(u => !u.active || u.giveUp).length >= 2)) { f.lc = 1; const e = U.lc.near && U.lc.near.u.active ? U.lc.near.u : this.foe(q => q.active)[0]; if (e) { S.say('info', 'Tarleton rides back to bring up the Legion cavalry.'); this.o(U.lc, { type: 'charge', tgt: e }); } }
    },
    us(S, U, t) {
      const f = this.f, main = [U.var, U.md1, U.md2, U.tri, U.sta].filter(u => u.active), g = S.gen.us, foe = this.foe(e => e.state === 'ok'); if (main.length) { const cz = main.reduce((a, u) => a + u.z, 0) / main.length; g.z += clamp(cz - 22 - g.z, -5, 5); }
      const chasers = foe.filter(e => e.kind === 'dragoon' && e.z < 170 && (e.ord.type === 'charge' || e.melee)); for (const c of [U.was, U.msd]) { if (!c.active || c.pend || c.ord.type === 'charge') continue;
        if (chasers.length && c.mor > 45) { const q = chasers.sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0]; if (Math.hypot(q.x - c.x, q.z - c.z) < 380) { this.o(c, { type: 'charge', tgt: q }); if (!f.cv) { f.cv = 1; S.say('info', "Washington's dragoons come out of the swale."); } continue; } }
        if ((f.turn && t - f.turn > 4) || (this.plan === 'early' && f.eng && t - f.eng > 60)) { const q = foe.filter(e => e.inf).sort((a, b) => (b.x * .8 - Math.hypot(b.x - c.x, b.z - c.z) * .5) - (a.x * .8 - Math.hypot(a.x - c.x, a.z - c.z) * .5))[0]; if (q) { if (!c.swing) { c.swing = 1; this.o(c, { type: 'move', x: q.x + 95 - (c === U.msd ? 0 : 20), z: q.z - 10, h: 0, pace: 'quick' }); } else if (c.ord.type === 'hold' || Math.hypot(q.x - c.x, q.z - c.z) < 90) this.o(c, { type: 'charge', tgt: q }); } }
        else if (!chasers.length && c.ord.type === 'hold' && c.z > -40 && !f.turn) this.o(c, { type: 'move', x: c === U.was ? 40 : 90, z: -165, h: 0, pace: 'quick' }); }
      if (!f.eng && main.some(u => u.gap < 75)) f.eng = t;
      const threat = main.length && S.D.flankThreat(S); if (threat && !S.flags.accident && !f.turn) S.D.accident(S);
      if (S.flags.accident && !f.turn) { const near = Math.min(...main.map(u => u.near && u.near.u.inf ? u.near.d : 999)), gone = t - S.flags.accident; if ((near < 32 && gone > 12) || gone > 85 || main.every(u => u.ord.type === 'hold')) { f.turn = t; S.say('info', 'Morgan chooses the ground. The line faces about and fires.'); for (const u of main) S.apply(u, { type: 'about' }); } }
      if (f.turn && t - f.turn > 3.5) for (const u of main) if (u.ord.type === 'hold' && !u.pend && u.near && u.near.d < 90 && u.near.u.inf && u.mor > 35) S.issue([u], { type: 'charge', tgt: u.near.u }, null);
      if (!f.turn && f.eng && main.length) for (const u of main) if (u.near && u.near.u.active && u.near.u.inf && u.near.u.mor < 28 && u.near.d < 60 && u.ord.type === 'hold' && !u.pend) this.o(u, { type: 'charge', tgt: u.near.u });
      const mil = [U.tho, U.bra, U.nc, U.hay, U.mcc, U.mcd, U.cun].filter(u => u.active && u.z < 40 && u.ord.type === 'hold' && u.mor > 38 && !u.pend); const go = (f.eng && t - f.eng > 150) || f.turn || S.flags.accident; if (go) for (const u of mil) { const q = foe.filter(e => e.inf && e.z < 210 && S.canSee('us', e)).sort((a, b) => a.x - b.x)[0]; if (!q) break; if (!u.wrap) { u.wrap = 1; this.o(u, { type: 'move', x: q.x - 62 - (u.idx % 3) * 22, z: q.z - 45 - (u.idx % 2) * 26, h: .75, pace: 'quick' }); if (!f.wr) { f.wr = 1; S.say('info', "Pickens's militia come back into the fight around the American right."); } } else if (u.near && u.near.d > 52 && u.near.d < 220) this.o(u, { type: 'attack', tgt: u.near.u, range: 46, pace: 'quick' }); }
    }
    },
    sources: {
      nps: ['National Park Service, Battle of Cowpens', 'https://www.nps.gov/articles/000/battle-of-cowpens.htm'],
      wiki: ['Wikipedia, Battle of Cowpens (unit strengths after Babits, A Devil of a Whipping)', 'https://en.wikipedia.org/wiki/Battle_of_Cowpens'],
      mv: ['Mount Vernon, Battle of Cowpens', 'https://www.mountvernon.org/library/digitalhistory/digital-encyclopedia/article/battle-of-cowpens'],
      how: ['National Park Service, John Eager Howard', 'https://home.nps.gov/articles/000/john-eager-howard.htm'],
      jar: ['Journal of the American Revolution, on the sources that disagree', 'https://allthingsliberty.com/2025/01/morgans-victory-at-the-cowpens-brilliant-tactics-or-fortunate-volley/'],
      nature: ['National Park Service, the 1781 landscape', 'https://www.nps.gov/cowp/learn/nature/historical-influence.htm'],
      enc: ['Encyclopedia.com, Cowpens, South Carolina (the ground)', 'https://encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/cowpens-south-carolina'],
      overlook: ['National Park Service, battlefield overview', 'https://www.nps.gov/cowp/planyourvisit/upload/Battlefield-Overview-for-rail-overlooking-the-battlefield.docx'],
      steuben: ["Steuben's drill manual, marching steps", 'https://lewis-clark.org/a-military-corps/army-regulations/manual-of-arms/'],
      gun: ['Revolutionary War Journal, Firing Field Cannon', 'https://revolutionarywarjournal.com/firing-field-cannon/']
    }
  };
  G.BATTLES = G.BATTLES || {}; G.BATTLES.cowpens = COWPENS; G.COWPENS = COWPENS; if (typeof module !== 'undefined') module.exports = COWPENS;
})(typeof window !== 'undefined' ? window : globalThis);
