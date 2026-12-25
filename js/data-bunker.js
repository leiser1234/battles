/* BUNKER HILL — June 17, 1775. Distances are in yards. The hill, shore and town are drawn by hand from period plans and written
   accounts, because the ground there has since been cut down and built over. guess: true marks working estimates.
   Axes: +z runs from the redoubt toward Moulton's (Morton's) Point, where the British landed; +x is the Mystic River; -x is Charlestown and Boston. */
(function (G) {
  const KIT = G.TerrainKit || (typeof require !== 'undefined' ? require('./terrain.js') : null), PI = Math.PI, { clamp, smooth } = KIT;
  const COAST = [[45, -1260], [55, -1150], [140, -1040], [290, -930], [400, -760], [455, -560], [472, -350], [484, -190], [500, 0], [520, 180], [500, 360], [430, 520], [330, 640], [200, 722], [60, 700], [-60, 600], [-170, 480], [-280, 380], [-400, 300], [-500, 190], [-560, 40], [-555, -140], [-480, -300], [-370, -400], [-310, -560], [-250, -760], [-150, -940], [-60, -1090], [-32, -1260]];
  const hill = (x, z, X, Z, h, sx, sz) => h * Math.exp(-(((x - X) / sx) ** 2) - ((z - Z) / sz) ** 2);
  const FENCES = [235, 128, 24, -78]; // rail fences across the hay fields; the British had to take them down or climb them
  const BUNKER = {
    id: 'bunker', order: 1, name: 'Bunker Hill', date: 'June 17, 1775', year: 1775, place: 'Charlestown, Massachusetts, in the afternoon', startClock: 15 * 60, rate: 4, limit: 2700, stale: 0, los: 0, sight: 1500,
    ground: {
      bounds: [-660, 620, -1240, 860], sea: -.15, coast: COAST, treeMax: 520,
      height(x, z) {
        const d = KIT.shore(COAST, x, z); if (d < 0) return Math.max(-5, d * .09) - .2; const north = x > 60 && z > -700 && z < 560;
        let y = north ? (d < 11 ? .25 + d * .05 : .8 + smooth(11, 19, d) * 3 + Math.min(3, (d - 19 > 0 ? d - 19 : 0) * .02)) : Math.min(4.5, d * .05); // a bluff eight or nine feet above a narrow beach on the Mystic side [enc]
        const k = smooth(8, 90, d); y += k * (hill(x, z, 0, 0, 16.5, 185, 200) + hill(x, z, 60, -640, 31.5, 200, 215) + hill(x, z, 170, 560, 9, 95, 85)); // Breed's Hill 62 feet, Bunker Hill 110 feet [wiki]; Moulton's Hill is an estimate
        return y + (KIT.fbm(x / 40, z / 40) - .5) * 1.1 * k;
      },
      roads: [{ name: 'Main Street', w: 4, line: [[-545, 60], [-440, 10], [-360, -120], [-270, -330], [-190, -560], [-90, -860], [-10, -1080], [6, -1240]] }, { name: 'Road to the hill', w: 2.6, line: [[-300, -40], [-180, -90], [-60, -150], [20, -340], [30, -560]] }, { w: 2.4, line: [[-300, 90], [-170, 180], [-20, 330], [110, 560]] }],
      rough(x, z) { let r = 0; if (x > 40 && x < 470 && z > -150 && z < 330) r = .1; for (const f of FENCES) if (x > 130 && x < 462 && Math.abs(z - f) < 2.6) r = .55; const b = Math.hypot((x - 120) / 75, (z - 330) / 34); return Math.max(r, b < 1 ? .45 * (1 - b) + .15 : 0); },
      trees(x, z, k) { const v = KIT.vnoise(x / 45 + 3, z / 45); if (x < -240 && x > -560 && Math.abs(z) < 250) return .045; if (z < -300 && z > -1000) return v > .64 ? .2 : .012; if (x > 40 && z > -260 && z < 640) return Math.abs(z - 235) < 5 || Math.abs(z + 270) < 6 ? .12 : .004; return v > .72 ? .05 : .006; },
      orchards: [{ x: -170, z: -190, nx: 6, nz: 5, gap: 13, r: .3 }, { x: -210, z: 230, nx: 4, nz: 4, gap: 13, r: .2 }],
      buildings(T) {
        const R = KIT.mulberry(1775), B = [], P = (x, z, w, d, h, r, k) => KIT.put(B, { x, z, w, d, h, r, k, c: R() }, 1); P(-425, -48, 11, 17, 7, .3, 'church'); P(-350, 62, 14, 10, 6, 0, 'stone'); P(-452, 60, 16, 11, 6.5, .2, 'brick');
        const S = (L, o) => KIT.street(B, L, Object.assign({ kinds: ['frame', 'frame', 'frame', 'shop', 'brick'], tall: .62 }, o), R);
        S([[-545, 60], [-440, 10], [-360, -120], [-290, -285]], { gap: [1, 4], back: 6 }); S([[-520, 150], [-400, 140], [-315, 120]], { gap: [1, 5], back: 5 }); S([[-545, -10], [-470, -50], [-400, -130], [-330, -230]], { gap: [1, 5], back: 5 }); S([[-540, -90], [-460, -130], [-400, -215]], { gap: [1, 5], back: 5 }); S([[-430, 215], [-420, 90], [-400, -40]], { gap: [1, 6], back: 5 }); S([[-345, 190], [-335, 40], [-300, -80]], { gap: [2, 8], back: 5 }); S([[-500, 120], [-490, 0], [-480, -120], [-440, -230]], { gap: [1, 5], back: 5 });
        S([[-270, -330], [-190, -560], [-90, -860]], { gap: [24, 90], back: 9, p: .6 }); S([[-552, 30], [-552, -130]], { sides: [-1], gap: [4, 14], back: 2, w: [14, 24], d: [8, 11], kinds: ['ware'], tall: .8 });
        P(-140, 60, 11, 8, 3.6, .4, 'barn'); P(-215, 130, 9, 7, 3.4, .1, 'frame'); for (const q of [[112, 372], [140, 356], [94, 350]]) P(q[0], q[1], 8, 6, 2.6, .3, 'kiln'); P(-120, -330, 10, 8, 3.4, .5, 'frame'); P(90, -470, 9, 7, 3.4, -.3, 'frame'); return B.filter(b => T.height(b.x, b.z) > .5);
      }
    },
    /* what the drawing code needs: June weather, water, ships, Boston */
    env: { // the late-afternoon sun stands behind the Americans and in British eyes
      season: 'summer', sun: [-.36, .74, -.62], fog: ['#c9d8e4', .00042], sunCol: ['#fff1d8', 3.1], hemi: ['#cfe2f5', '#7f8757', 2.3], sky: [[.2, .42, .72], [.93, .95, .97], .35], grass: { cols: ['#8f9a4a', '#a7ab58', '#7d8c3f', '#b9b468', '#97a04e'], h: .95, n: 1, lift: 1.12, tall: (x, z) => x > 40 && x < 455 && z > -190 && z < 330 }, water: '#46697d', water2: '#7fa0ae',
      paint(x, z, T, n, m, mix) { const y = T.height(x, z); let c = [118, 131, 66]; c = mix(c, [150, 148, 84], n * .8); c = mix(c, [96, 112, 54], m * .4); if (x > 40 && x < 455 && z > -190 && z < 330) c = mix(c, [168, 160, 92], .55); if (x < -285 && z > -260 && z < 250) c = mix(c, [142, 124, 92], .6); if (y < 1.2) c = mix(c, [176, 160, 124], smooth(1.3, .4, y)); if (y < 0) c = [96, 96, 80]; const f = Math.hypot(x - T.def.fx, z - T.def.fz); if (f < 44) c = mix(c, [132, 104, 72], smooth(44, 26, f) * .85); return c; }
    },
    lines: FENCES.map(z => [[134, z], [462, z]]).concat([[[-250, 160], [-130, 150], [-60, 230]], [[-240, -20], [-120, -30], [-70, -90]], [[40, 330], [130, 240]], [[-130, 330], [-40, 420], [40, 420]], [[60, -300], [260, -330], [440, -310]]]), // field fences, for the eye and as small obstacles
    ships: [{ n: 'Lively', x: -690, z: 330, h: 1.9, k: 20, at: 'fort' }, { n: 'Falcon', x: 60, z: 880, h: 1.7, k: 16, at: 'none' }, { n: 'Glasgow', x: -330, z: -900, h: .35, k: 24, at: 'neck' }, { n: 'Symmetry', x: -420, z: -740, h: .3, k: 18, at: 'neck' }, { n: 'Somerset', x: -760, z: 60, h: .1, k: 68, at: 'fort' }, { n: 'Cerberus', x: 420, z: 960, h: 1.2, k: 36, at: 'none' }],
    boats: [[150, 742], [170, 748], [120, 738], [96, 734], [190, 752], [210, 744], [70, 726], [232, 734]], copps: [-1010, 150],
    gen: { us: [-3, -4], gb: [150, 470] }, generals: { us: ['William Prescott', 'American'], gb: ['William Howe', 'British'] }, gunName: 'A field gun', ownGun: { gb: '6-pounder', us: 'field gun' }, gunLb: 6, onFoot: { us: 1 },
    kinds: {
      regular: { common: .833, quick: 1.333, run: 2.6, reload: 21, weapon: 'musket', bay: 1, ranks: 2, sp: .62, base: 86, brk: 14, dis: .88, form: 25, hold: 60 },
      militia: { common: .833, quick: 1.333, run: 2.9, reload: 25, weapon: 'musket', bay: .15, ranks: 2, sp: .65, base: 73, brk: 15, dis: .55, form: 45, hold: 45 },
      rifle: { common: .9, quick: 1.5, run: 3, reload: 26, weapon: 'musket', bay: 0, ranks: 1, sp: 2.4, base: 60, brk: 20, dis: .6, form: 12, hold: 130 },
      gun: { common: .5, quick: .73, run: .73, reload: 27, weapon: 'gun', bay: 0, ranks: 1, sp: 1, base: 86, brk: 12, dis: .95, form: 60, hold: 460 }
    },
    fatigue: { us: 22, gb: 14 }, aim: { us: 2.1, gb: .5 }, mortal: { us: .32, gb: .21 }, even: { us: [5, 1.08], gb: [-3, .97] }, yield: { us: [.012, .02], gb: [0, 0] }, yieldAny: 1,
    /* strengths are drawn from accounts that give totals near 2,400 Americans (perhaps half engaged at once) and 2,400 to 3,000 British; the split between units is an estimate */
    units: [
      { id: 'pre', side: 'us', name: "Prescott's regiment", short: 'Prescott', kind: 'militia', role: 'fort', n: 150, x: 0, z: 17.5, ammo: 15, q: 1.12, look: 'newe', src: 'wiki', note: 'In the redoubt since midnight, digging.' },
      { id: 'bri', side: 'us', name: "Bridge's regiment", short: 'Bridge', kind: 'militia', role: 'fort', n: 110, x: -17.5, z: 0, h: -PI / 2, ammo: 15, look: 'newe', src: 'wiki' },
      { id: 'fry', side: 'us', name: "Frye's regiment", short: 'Frye', kind: 'militia', role: 'fort', n: 230, x: 74, z: 3, ammo: 15, look: 'newe', src: 'wiki', note: 'Behind the breastwork, which ran about 100 yards down the slope.' },
      { id: 'bre', side: 'us', name: "Brewer's and Nixon's men", short: 'Brewer', kind: 'militia', role: 'fence', n: 150, x: 176, z: -112, h: .12, ammo: 15, look: 'newe', src: 'wiki', note: 'In three small V-shaped works that filled the gap.' },
      { id: 'kno', side: 'us', name: "Knowlton's Connecticut men", short: 'Knowlton', kind: 'militia', role: 'fence', n: 200, x: 250, z: -191, ammo: 16, q: 1.1, look: 'newe', src: 'enc' },
      { id: 'ree', side: 'us', name: "Reed's New Hampshire regiment", short: 'Reed', kind: 'militia', role: 'fence', n: 250, x: 326, z: -192, ammo: 16, q: 1.08, look: 'newe', src: 'enc' },
      { id: 'sta', side: 'us', name: "Stark's New Hampshire regiment", short: 'Stark', kind: 'militia', role: 'fence', n: 260, x: 411, z: -193, ammo: 16, q: 1.2, look: 'newe', src: 'enc' },
      { id: 'bea', side: 'us', name: "Stark's men on the beach", short: 'Beach wall', kind: 'militia', role: 'fence', n: 70, x: 470, z: -197, ammo: 16, q: 1.2, look: 'newe', src: 'war', note: 'Behind a stone wall thrown up across the narrow beach.' },
      { id: 'mar', side: 'us', name: 'Marksmen in Charlestown', short: 'Marksmen', kind: 'rifle', role: 'town', n: 80, x: -262, z: 62, h: .7, ammo: 15, look: 'newe', src: 'nps', form: 'open' },
      { id: 'ggu', side: 'us', name: 'Field pieces at the fence', short: 'Two guns', kind: 'gun', role: 'gun', n: 10, x: 206, z: -160, q: .7, look: 'newegun', src: 'wiki' },
      { id: 'che', side: 'us', name: "Chester's and Coit's Connecticut men", short: 'Chester', kind: 'militia', role: 'reserve', n: 120, x: -10, z: -500, ammo: 16, balky: .2, look: 'newe', src: 'enc' },
      { id: 'gar', side: 'us', name: "Gardner's regiment", short: 'Gardner', kind: 'militia', role: 'reserve', n: 200, x: 118, z: -585, ammo: 16, balky: .55, look: 'newe', src: 'enc' },
      { id: 'ger', side: 'us', name: "Gerrish's regiment", short: 'Gerrish', kind: 'militia', role: 'reserve', n: 250, x: 20, z: -700, ammo: 16, balky: .92, q: .75, look: 'newe', src: 'enc', note: 'Stayed on the far slope of Bunker Hill all afternoon.' },
      { id: 'li', side: 'gb', name: 'Light infantry companies', short: 'Light infantry', kind: 'regular', role: 'right', n: 330, x: 424, z: 330, form: 'column', q: 1.05, look: 'line_l', src: 'wiki' },
      { id: 'gre', side: 'gb', name: 'Grenadier companies', short: 'Grenadiers', kind: 'regular', role: 'right', n: 330, x: 318, z: 320, q: 1.12, look: 'gren', src: 'wiki' },
      { id: 'f5', side: 'gb', name: '5th Foot', short: '5th Foot', kind: 'regular', role: 'right', n: 270, x: 338, z: 392, look: 'f5', src: 'wiki', flag: 4 },
      { id: 'f52', side: 'gb', name: '52nd Foot', short: '52nd Foot', kind: 'regular', role: 'right', n: 270, x: 232, z: 392, look: 'f52', src: 'wiki', flag: 5 },
      { id: 'f38', side: 'gb', name: '38th Foot', short: '38th Foot', kind: 'regular', role: 'left', n: 260, x: 26, z: 300, look: 'f38', src: 'wiki', flag: 6 },
      { id: 'f43', side: 'gb', name: '43rd Foot', short: '43rd Foot', kind: 'regular', role: 'left', n: 260, x: -64, z: 292, look: 'f43', src: 'wiki', flag: 7 },
      { id: 'f47', side: 'gb', name: '47th Foot', short: '47th Foot', kind: 'regular', role: 'left', n: 250, x: 66, z: 430, look: 'f47', src: 'wiki', flag: 8, arrive: 150, boat: 1 },
      { id: 'rm1', side: 'gb', name: '1st Marines', short: '1st Marines', kind: 'regular', role: 'left', n: 300, x: -30, z: 440, look: 'marine', src: 'wiki', flag: 9, arrive: 150, boat: 1 },
      { id: 'f63', side: 'gb', name: '63rd Foot and 2nd Marines', short: '63rd, 2nd Marines', kind: 'regular', role: 'last', n: 400, x: 40, z: 560, look: 'marine', src: 'wiki', arrive: 1e9, boat: 1, note: 'About 400 men sent over for the last assault.' },
      { id: 'g1', side: 'gb', name: 'First pair of 6-pounders', short: '6-pounders', kind: 'gun', role: 'gun', n: 12, x: 200, z: 470, look: 'ra', src: 'enc' },
      { id: 'g2', side: 'gb', name: 'Second pair of 6-pounders', short: '6-pounders', kind: 'gun', role: 'gun', n: 12, x: 150, z: 480, look: 'ra', src: 'enc' },
      { id: 'g3', side: 'gb', name: 'Third pair of 6-pounders', short: '6-pounders', kind: 'gun', role: 'gun', n: 12, x: 104, z: 470, look: 'ra', src: 'enc' }
    ],
    flee: { us: { x: 4, z: -1210, exit: 1, h: 0 }, gb: { x: 150, z: 590, h: PI } },
    plans: { gb: ['hist', 'column', 'neck'], us: ['hist'] }, zone: { us: [-300, 484, -760, 60], gb: [-100, 470, 280, 640] }, box: [-600, 560, -1240, 800], ky: 1.35,
    spent: { us: 'The British cannot carry the hill before evening.', gb: 'The Americans give up the hill.' },
    setup(S) {
      const B = S.opt.hill === 'bunker', fx = B ? 60 : 0, fz = B ? -640 : 0, dz = B ? -398 : 0, W = (ax, az, bx, bz, k, cover, h) => S.works.push({ a: [ax, az], b: [bx, bz], k, cover, h }); S.fort = { x: fx, z: fz }; S.T.def.fx = fx; S.T.def.fz = fz; S.dz = dz; const wx = B ? -20 : 0;
      const r = 22.5; W(fx - r, fz + r, fx + r, fz + r, 'earth', .8, 2); W(fx - r, fz - r, fx - r, fz + r, 'earth', .8, 2); W(fx + r, fz - r, fx + r, fz + r, 'earth', .8, 2); W(fx - r, fz - r, fx - 5, fz - r, 'earth', .8, 2); W(fx + 5, fz - r, fx + r, fz - r, 'earth', .8, 2); // about 45 yards square, walls 6 feet [enc, wiki]
      W(fx + 25, fz + 8, fx + 122, fz + 7, 'earth', .62, 1.4); // breastwork, about 100 yards [enc]
      if (!B) for (const [x, z] of [[156, -76], [178, -106], [200, -136]]) { W(x - 10, z - 6, x, z + 5, 'fleche', .5, 1.2); W(x, z + 5, x + 10, z - 6, 'fleche', .5, 1.2); }
      W(212 + wx, -186 + dz, 454 + wx, -187 + dz, 'rail', .46, 1.35); if (S.opt.wall !== false) W(455 + wx, -190 + dz, 486 + wx, -189 + dz, 'stone', .6, 1.2);
      if (B) for (const u of S.units) if (u.side === 'us') { if (u.role === 'fort') u.place(u.x + fx, u.z + fz); else if (u.role === 'fence' || u.role === 'gun') u.place(u.x + wx, u.z + dz); else if (u.role === 'reserve') u.place(u.x * .4, u.z - 270); } if (B) { S.gen.us.x = fx; S.gen.us.z = fz - 6; S.by.bre.place(196, -590); }
      const hr = S.opt.player === 'us' ? S.opt.fire || 45 : 42; for (const u of S.units) if (u.side === 'us' && u.inf) { if (u.kind !== 'rifle') u.hold = hr; u.home = [u.x, u.z, u.h]; }
      if (S.opt.when === 'now') { S.by.f47.later = 420; S.by.rm1.later = 420; for (const w of S.works) if (w.k !== 'earth') w.cover *= .6; S.by.sta.later = S.by.bea.later = 260; S.by.sta.state = S.by.bea.state = 'gone'; }
      if (S.opt.shot !== true) for (const g of ['g1', 'g2', 'g3']) { S.by[g].k = Object.assign({}, S.by[g].k, { hold: 190 }); S.by[g].badShot = 1; }
      if (S.opt.land === 'neck') this.neckLand(S); S.burnT = 200 + S.R() * 60;
    },
    neckLand(S) { const late = S.R() < .4; for (const [id, x, z] of [['li', 300, -852], ['gre', 208, -905]]) { const u = S.by[id]; u.form = 'line'; u.layout(true); u.place(x, z, -2.35); u.home = [x, z, -2.35]; if (late) { u.later = 380; u.state = 'gone'; u.boat = 1; } } S.flags.aground = late ? 1 : 0; S.flags.neck = 1; },
    onArrive(S, u) { if (u.id === 'f63' && S.opt.player === 'gb') S.say('info', 'Clinton has crossed to lead the wounded and the new companies back to the fight.'); },
    drill: null,
    refuse: () => false,
    tick(S) {
      const t = S.t, F = S.flags; if (F.aground && !F.agSaid) { F.agSaid = 1; S.say(S.opt.player === 'gb' ? 'bad' : 'good', 'The boats have grounded on the Mystic mud flats. The landing near the Neck will be late.'); }
      if (!F.burn && t > S.burnT && S.by.mar.active) { if (S.opt.player === 'gb') { if (!F.burnAsk) { F.burnAsk = 1; S.ev.push({ e: 'moment', id: 'burn' }); } } else this.burn(S); }
      // the ships and Copp's Hill
      if (!(F.shipT > t)) { F.shipT = t + 7 + S.R() * 9; const near = S.units.some(u => u.side === 'gb' && u.active && Math.hypot(u.x - S.fort.x, u.z - S.fort.z) < 170), L = this.ships.filter(q => q.at === 'neck' || (q.at === 'fort' && !near)); const q = S.R() < .25 && !near ? { x: this.copps[0], z: this.copps[1], at: 'fort' } : L[S.R() * L.length | 0]; if (q) { const n = q.at === 'neck', tx = n ? 6 + (S.R() - .5) * 70 : S.fort.x + (S.R() - .5) * 170, tz = n ? -1160 + (S.R() - .5) * 170 : S.fort.z + (S.R() - .5) * 190, h = Math.atan2(tx - q.x, tz - q.z), d = Math.hypot(tx - q.x, tz - q.z); S.balls.push({ x: q.x, z: q.z, h, d: 0, graze: d, v: 330, e: .5, max: d + 70, y: 1, hits: 0, ship: 1 }); S.ev.push({ e: 'ship', x: q.x, z: q.z, h }); } }
      if (!F.said1 && S.units.some(u => u.side === 'us' && u.role !== 'town' && u.inf && u.ammo < 5)) { F.said1 = 1; S.say(S.opt.player === 'us' ? 'warn' : 'info', S.opt.player === 'us' ? 'Powder is running low. Some men have only a few rounds left.' : 'The American fire is getting thinner.'); }
      if (S.opt.player === 'gb') { const lost = S.units.filter(u => u.side === 'gb' && u.inf && u.later === undefined).reduce((a, u) => a + u.killed + u.wounded, 0); if (S.by.f63.later > 1e8 && (lost > 420 || t > 1100)) { S.by.f63.later = t + 170; S.say('info', 'General Clinton is bringing over the 63rd and the 2nd Marines.'); } }
    },
    burns: b => b.x < -262 && Math.abs(b.z) < 330, // the houses that burn
    people: S => S.flags.burn === undefined && S.t < 420 ? [[-300, -90, 'civ_m0'], [-296, -92, 'civ_w1'], [-318, -70, 'civ_w0'], [-316, -72, 'civ_m1']].map(([x, z, row], i) => ({ row, at: 2 + (i >> 1) * 5, v: 2.1, o: (i % 2 ? 1 : -1) * .8, path: [[x, z], [-270, -330], [-190, -560], [-90, -860], [-10, -1080]] })) : [], // the last townspeople hurrying off toward the Neck
    burn(S) { S.flags.burn = S.t; S.ev.push({ e: 'burn' }); S.say('info', "Red-hot shot and a landing party set Charlestown on fire. The marksmen are driven out."); const u = S.by.mar; if (u.active) S.apply(u, { type: 'fallback', x: -96, z: -70, pace: 'quick' }); },
    judge(S, us, gb) {
      const f = S.fort, inside = (s, r) => S.units.filter(u => u.side === s && u.inf && u.state === 'ok' && !u.giveUp && u.n > 14 && Math.hypot(u.x - f.x, u.z - f.z) < r), G_ = inside('gb', 38), A = inside('us', 36), F = S.flags;
      if (G_.length && !A.length) { if (!F.taken) { F.taken = S.t; S.say(S.opt.player === 'us' ? 'bad' : 'good', 'The redoubt has fallen.'); S.ev.push({ e: 'moment', id: 'fallen' }); } } else if (A.length && F.taken && !G_.length) F.taken = 0;
      if (F.taken && S.t - F.taken > (S.opt.player === 'us' ? 100 : 50)) return S.finish('gb', 'The redoubt has fallen and the Americans are making for the Neck.'); if (us < .16) return S.finish('gb', 'The American lines have come apart.');
      if (gb < .2 && S.by.f63.later === undefined) S.finish('us', 'The British regiments will not go up the hill again.');
    },
    late: (S, us, gb) => S.flags.taken ? 'gb' : 'us',
    end(S, w) { const g = S.tally('gb'), u = S.tally('us'), l = g.killed + g.wounded; if (w === 'us') return u.killed + u.wounded < 450 && S.opt.hill !== 'bunker' ? 'full' : 'win'; return l < 700 ? 'full' : l < 1054 ? 'win' : 'part'; },
    brains: {
      gb(S, U, t) {
        const f = this.f, fx = S.fort.x, fz = S.fort.z, dz = S.dz, R = [U.li, U.gre, U.f5, U.f52], L = [U.f38, U.f43, U.f47, U.rm1], all = R.concat(L, U.f63), neck = S.flags.neck; if (f.w === undefined) f.w = this.plan === 'column' ? 3 : 0; this.follow([U.gre, U.f52, U.f38, U.f5], 45); if (this.plan === 'neck' && !f.nk) { f.nk = 1; }
        const bad = A => A.filter(u => u.state === 'rout' || (u.later === undefined && u.state === 'gone') || (u.broke && u.mor < 58) || u.mor < 34).length, back = () => { f.re = t; for (const u of all) if (u.active && !u.pend) this.o(u, { type: 'fallback', x: u.role === 'left' || u.role === 'last' ? u.home[0] * .8 + 10 : u.home[0], z: Math.min(u.home[1], 330) + dz * .6, pace: 'quick' }); };
        if (f.w === 0 && t > 60) { f.w = 1; S.say('info', 'Howe sends the light infantry up the beach and the grenadiers at the rail fence.'); }
        if (f.w === 1) { this.press(U.li, [474, -140 + dz, PI], { form: 'column', path: neck ? undefined : [[470, 250], [497, 120], [489, -10]], stand: 36, push: 8, pace: 'quick', see: 95 }); this.press(U.gre, [330, -120 + dz, PI], { stand: 44, push: 50, pace: 'quick', see: 110 }); this.press(U.f5, [345, -20 + dz, PI], { stand: 60, pace: 'quick', see: 70 }); this.press(U.f52, [240, -10 + dz, PI], { stand: 52, push: 90, pace: 'quick', see: 110 }); this.keep(U.f38, [fx + 40, fz + 150, PI], 'common'); this.keep(U.f43, [fx - 45, fz + 150, PI], 'common'); if (bad([U.li, U.gre]) >= 2 || (bad([U.li, U.gre]) && t > 700) || t > 900) { f.w = 1.5; S.say('info', 'The first attack is thrown back. The British officers re-form their men at the foot of the hill.'); back(); } }
        else if (f.w === 1.5 && t - f.re > 170 && (t - f.re > 300 || all.filter(u => u.active && u.mor > 50).length >= 5)) { f.w = 2; f.w2 = t; S.say('info', 'The British come on again, this time all along the line.'); }
        else if (f.w === 2) { this.press(U.li, [280, -130 + dz, PI], { stand: 46, push: 70, pace: 'quick', see: 120 }); this.press(U.gre, [215, -110 + dz, PI], { stand: 44, push: 50, pace: 'quick', see: 120 }); this.press(U.f52, [150, -20 + dz, PI], { stand: 44, push: 60, pace: 'quick', see: 120 }); this.press(U.f5, [350, -100 + dz, PI], { stand: 50, push: 90, pace: 'quick', see: 120 }); [U.f38, U.f43, U.f47, U.rm1].forEach((u, i) => this.press(u, [fx + [70, -30, 20, -70][i], fz + 62, PI], { stand: 46, push: 75, pace: 'quick', see: 120 })); if (bad(all) >= 4 || t - f.w2 > 620) { f.w = 2.5; S.say('info', 'The second attack fails. Clinton crosses from Boston with the 63rd and the 2nd Marines.'); S.by.f63.later = Math.min(S.by.f63.later === undefined ? 1e9 : S.by.f63.later, t + 100); if (U.f63.state !== 'gone') delete U.f63.later; back(); } }
        else if (f.w === 2.5 && t - f.re > 190) { f.w = 3; f.w3 = t; S.say('info', 'Howe orders packs off. The columns go for the redoubt with the bayonet alone.'); }
        else if (f.w === 3) { if (!f.w3) f.w3 = t; if (this.plan === 'column' && t < 70) return; if (U.f63.later > 1e8 && t - f.w3 > 260) U.f63.later = t + 60; [[U.f47, 0, 40], [U.rm1, -45, 24], [U.f38, 46, 32], [U.f43, -30, 44], [U.gre, 88, 30], [U.f52, 70, 34], [U.f5, 110, 20], [U.f63, -20, 40]].forEach(([u, x, z]) => this.press(u, [fx + x, fz + z, PI], { form: 'column', stand: 26, push: 4, nerve: 30, pace: 'quick', see: 46 })); this.press(U.li, [390, -90 + dz, PI], { stand: 82, push: 900, pace: 'common', see: 130 }); }
        for (const [g, x, z] of [[U.g1, 206, 96], [U.g2, 166, 120], [U.g3, 60, 175]]) { const go = f.w >= 3 ? [x - 40, z + 10] : [x, z + 70]; if (g.active && !g.pend && g.ord.type === 'hold' && t > 90 && Math.hypot(go[0] + fx - g.x, go[1] + dz - g.z) > 30 && !g.unl) this.o(g, { type: 'move', x: go[0] + fx, z: go[1] + fz * .9, h: PI, pace: 'quick' }); }
        if (S.flags.taken) for (const u of all) if (u.active && !u.pend && u.ord.type === 'hold' && u.near && u.near.d < 160 && u.mor > 45) this.o(u, { type: 'charge', tgt: u.near.u });
      },
      us(S, U, t) {
        const f = this.f, line = [U.pre, U.bri, U.fry, U.bre, U.kno, U.ree, U.sta, U.bea]; const g = S.gen.us; g.x += clamp(S.fort.x - g.x, -4, 4); g.z += clamp(S.fort.z - 6 - g.z, -4, 4);
        if (S.flags.neck && !f.nk) { f.nk = 1; S.say('info', 'Putnam turns the reserves about to face the landing near the Neck.'); for (const u of [U.che, U.gar, U.ger, U.bre]) if (u.active) S.issue([u], { type: 'move', x: u.x * .5 + 110, z: -800, h: 2.2 - PI * .5, pace: 'quick' }, null); }
        if (!f.up && t > 330) { f.up = 1; S.say('info', 'Putnam rides back to bring the reserves forward.'); for (const [u, x, z] of [[U.che, 118, -58], [U.gar, 70, -60]]) if (!S.flags.neck) this.o(u, { type: 'move', x: S.fort.x + x, z: S.fort.z + z, h: 0, pace: 'quick' }); }
        for (const u of line) { if (!u.active || u.pend) continue; if (u.ammo <= 0 && u.near && u.near.d < 60 && !u.last) { u.last = t; } if (S.flags.taken && u.ord.type === 'hold' && t - S.flags.taken > 12 && u.role !== 'fence') S.issue([u], { type: 'fallback', x: 60, z: -560, pace: 'quick' }, null); }
        if (S.flags.taken && !f.cover) { f.cover = 1; S.say('info', 'The men at the rail fence hold on and cover the retreat.'); }
        if (U.mar.active && !S.flags.burn && U.mar.near && U.mar.near.d < 40 && !U.mar.pend && U.mar.ord.type === 'hold') S.issue([U.mar], { type: 'fallback', x: -150, z: -80, pace: 'quick' }, null);
      }
    },
    history: { minutes: 'About two hours', us: { killed: '138 to 140', wounded: '271 to 305', captured: '30' }, gb: { killed: '226', wounded: '828', captured: 'None', guns: '' }, usGuns: 'Five of six' },
    sources: {
      nps: ['National Park Service, The Battle of Bunker Hill', 'https://www.nps.gov/articles/000/the-battle-of-bunker-hill.htm'], burn: ['National Park Service, The Burning of Charlestown', 'https://www.nps.gov/articles/000/the-burning-of-charlestown.htm'],
      wiki: ['Wikipedia, Battle of Bunker Hill', 'https://en.wikipedia.org/wiki/Battle_of_Bunker_Hill'], enc: ['Encyclopedia.com, Bunker Hill (works, ships, reserves)', 'https://encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/bunker-hill-massachusetts'],
      war: ['Warfare History Network, Lick Them Once More, Boys', 'https://warfarehistorynetwork.com/article/lick-them-once-more-boys/'], shot: ['Boston 1775, on the wrong-size shot', 'https://boston1775.blogspot.com/2012/07/wretched-blunder-of-over-sized-balls.html?m=1'],
      map: ["Page's 1775 plan, Library of Congress copy", 'https://collections.leventhalmap.org/search/commonwealth:z603vj283'], bos: ["Newberry Library, Boston's shoreline then and now", 'https://publications.newberry.org/k12maps/module_13/curator_a.html'], see: ['Massachusetts Historical Society, the watchers', 'https://masshist.org/revolution/bunkerhill.php']
    }
  };
  G.BATTLES = G.BATTLES || {}; G.BATTLES.bunker = BUNKER; if (typeof module !== 'undefined') module.exports = BUNKER;
})(typeof window !== 'undefined' ? window : globalThis);
