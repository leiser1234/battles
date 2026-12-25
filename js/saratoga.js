/* SARATOGA, 1777. What the two battles share: the light and color of a New York autumn, the men, and the sources. */
(function (G) {
  const KIT = G.TerrainKit || (typeof require !== 'undefined' ? require('./terrain.js') : null), { smooth } = KIT;
  const sky = (season, o) => Object.assign({ season, sun: [.5, .6, -.5], fog: ['#ccd2d2', .0012], sunCol: ['#ffeccb', 2.8], hemi: ['#d3dfe8', '#7d7a4c', 1.8], sky: [[.3, .46, .7], [.93, .91, .84], .5], grass: { cols: ['#9a9550', '#b0a45e', '#878a42', '#bfae6e', '#a09a54'], h: .9, n: .8, lift: 1.1 }, water: '#4f5b4c', water2: '#8b978b' }, o);
  /* open(x, z) runs from 1 in a clearing to 0 in the woods */
  const paint = open => (x, z, T, n, m, mix) => { const k = open(x, z); let c = mix([88, 80, 48], [152, 144, 80], smooth(.2, .8, k)); c = mix(c, k > .5 ? [176, 156, 96] : [110, 84, 48], n * .5); c = mix(c, [96, 100, 52], m * .3); const r = T.onRoad(x, z); if (r < 4.4) c = mix(c, [142, 118, 84], smooth(4.4, 2.6, r) * .85); if (T.creeks.length) { const d = T.bank(x, z); if (d < 8) c = mix(c, [88, 82, 52], smooth(8, 1, d) * .7); } if (T.bh && T.gap(x, z) < 6) c = mix(c, [142, 118, 84], .6); return c; };
  const kinds = {
    regular: { common: .833, quick: 1.333, run: 2.6, reload: 21, weapon: 'musket', bay: 1, ranks: 2, sp: 1, base: 84, brk: 14, dis: .86, form: 25, hold: 74 }, // two ranks with open files, as both armies fought in this country
    cont: { common: .833, quick: 1.333, run: 2.7, reload: 22, weapon: 'musket', bay: .6, ranks: 2, sp: 1, base: 80, brk: 15, dis: .78, form: 25, hold: 74 },
    militia: { common: .833, quick: 1.333, run: 2.9, reload: 27, weapon: 'musket', bay: .15, ranks: 2, sp: 1, base: 64, brk: 18, dis: .5, form: 45, hold: 66 },
    rifle: { common: .9, quick: 1.5, run: 3, reload: 36, weapon: 'rifle', bay: 0, ranks: 1, sp: 2.1, base: 72, brk: 18, dis: .75, form: 12, hold: 140 },
    gun: { common: .5, quick: .73, run: .73, lim: 16, unl: 18, reload: 30, weapon: 'gun', bay: 0, ranks: 1, sp: 1, base: 88, brk: 10, dis: .95, form: 60, hold: 300 }
  };
  const SRC = {
    nps1: ["National Park Service, The Battle of Freeman's Farm", 'https://www.nps.gov/sara/learn/historyculture/battle-of-freemans-farm.htm'], nps2: ['National Park Service, The Battle of Bemus Heights', 'https://www.nps.gov/sara/learn/historyculture/battle-of-bemus-heights.htm'],
    enc1: ['Encyclopedia.com (Boatner), Saratoga, First Battle of', 'https://www.encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/saratoga-first-battle'], enc2: ['Encyclopedia.com (Boatner), Saratoga, Second Battle of', 'https://www.encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/saratoga-second-battle'],
    farm: ['National Park Service, John Freeman Farm and the Balcarres Redoubt', 'https://www.nps.gov/places/tour-stop-6-freeman-s-farm.htm'], brey: ['National Park Service, Breymann Redoubt', 'https://www.nps.gov/places/the-decisive-moment-7-breymann-redoubt-continued.htm'], barb: ['National Park Service, Barber Wheatfield', 'https://www.nps.gov/places/tour-stop-5-the-tide-turns.htm'],
    bal: ['Saratoga campaign blog, the works on the Freeman farm', 'https://revwarsaratogacampaign.blogspot.com/'], abt: ['American Battlefield Trust, Saratoga', 'https://www.battlefields.org/learn/articles/battle-bemis-heights']
  };
  const S = { sky, paint, kinds, SRC }; G.Saratoga = S; if (typeof module !== 'undefined') module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
