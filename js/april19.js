/* APRIL 19, 1775. What the three stages share: the look of an early spring in Massachusetts, how the men of that day move and shoot,
   and how the losses of one stage are carried into the next. Distances are in yards. */
(function (G) {
  const KIT = G.TerrainKit || (typeof require !== 'undefined' ? require('./terrain.js') : null), { smooth } = KIT;
  const SPRING = { // the season was early that year, with grass already up and the trees just opening
    season: 'spring', fog: ['#d5dde2', .0009], sunCol: ['#ffe9c6', 2.8], hemi: ['#d3e0ee', '#85835a', 2.0], sky: [[.34, .5, .74], [.95, .9, .82], .5], grass: { cols: ['#8d9850', '#a6a864', '#7c8a45', '#b7ab76', '#97985a'], h: .55, n: .85, lift: 1.1 }, water: '#53666a', water2: '#8fa3a6'
  };
  /* pasture, meadow and plowed strips between the stone walls, with bare worn roads */
  function paint(x, z, T, n, m, mix, o) {
    const i = Math.floor((x + (KIT.vnoise(z / 70, 3) - .5) * 40) / 74), j = Math.floor((z + (KIT.vnoise(x / 70, 9) - .5) * 40) / 88), q = KIT.vnoise(i * 7.3 + .5, j * 5.1 + .5) * 9.7 % 1; let c = q < .3 ? [134, 140, 76] : q < .6 ? [118, 130, 66] : q < .74 ? [122, 98, 70] : [150, 146, 92];
    if (q >= .6 && q < .74) c = mix(c, [98, 78, 56], Math.sin(x * 2) > 0 ? .45 : 0); if (o && o.flat && o.flat(x, z)) c = [122, 128, 70]; c = mix(c, [140, 134, 88], n * .4); c = mix(c, [98, 108, 56], m * .35); const r = T.onRoad(x, z); if (r < 5) c = mix(c, [158, 136, 104], smooth(5, 2.6, r) * .9);
    if (T.creeks.length) { const d = T.bank(x, z); if (d < 26) c = mix(c, [112, 118, 62], smooth(26, 4, d) * .7); if (d < 2) c = mix(c, [92, 82, 60], .7); } if (T.bh && T.gap(x, z) < 5) c = mix(c, [140, 120, 90], .5); return c;
  }
  const kinds = {
    regular: { common: .833, quick: 1.333, run: 2.6, reload: 21, weapon: 'musket', bay: 1, ranks: 2, sp: .66, base: 84, brk: 14, dis: .82, form: 18, hold: 60 },
    militia: { common: .833, quick: 1.333, run: 2.9, reload: 27, weapon: 'musket', bay: .1, ranks: 2, sp: .72, base: 66, brk: 18, dis: .5, form: 30, hold: 60 },
    gun: { common: .6, quick: .85, run: .85, lim: 20, unl: 22, reload: 30, weapon: 'gun', bay: 0, ranks: 1, sp: 1, base: 88, brk: 12, dis: .95, form: 60, hold: 420 }
  };
  const GROUP = { id: 'april19', name: 'Lexington and Concord', year: 1775, stages: ['lexington', 'concord', 'battleroad'], names: ['Lexington Green', 'The North Bridge', 'The Battle Road'] };
  /* What was lost before a stage begins, when the player starts there directly: the record of the day. us and gb are [killed, wounded]. */
  const BEFORE = { lexington: { us: [0, 0], gb: [0, 0] }, concord: { us: [8, 10], gb: [0, 1] }, battleroad: { us: [10, 14], gb: [3, 10] } };
  const before = S => S.opt.carry || BEFORE[S.D.id];
  /* rounding helpers shared by the three setups */
  const lost = c => c[0] + c[1];
  /* nobody fires until something starts it: every man is told to hold */
  const hush = S => { for (const u of S.units) if (u.inf) { u.hold0 = u.hold; u.hold = 1; } }, loose = (S, side, r) => { for (const u of S.units) if (u.side === side && u.inf && u.hold < 5) u.hold = r || u.hold0 || 60; };
  const shots = (S, side) => S.units.reduce((a, u) => a + (u.side === side ? u.shots : 0), 0);
  const SRC = {
    wiki: ['Wikipedia, Battles of Lexington and Concord', 'https://en.wikipedia.org/wiki/Battles_of_Lexington_and_Concord'], nps: ['National Park Service, Minute Man: April 19, 1775', 'https://www.nps.gov/mima/learn/historyculture/april-19-1775.htm'],
    coburn: ['Frank Coburn, The Battle of April 19, 1775 (1912, with muster rolls)', 'https://www.gutenberg.org/ebooks/49742'], abt: ['American Battlefield Trust, Lexington and Concord', 'https://www.battlefields.org/learn/articles/battle-road-harried-british-retreat-boston']
  };
  const A = { SPRING, paint, kinds, GROUP, BEFORE, before, lost, hush, loose, shots, SRC }; G.April19 = A; if (typeof module !== 'undefined') module.exports = A;
})(typeof window !== 'undefined' ? window : globalThis);
