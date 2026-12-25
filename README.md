# RevWarCommander

Seven battles of the Revolution, each playable from either side: Lexington and Concord (1775, in three stages), Bunker Hill (1775), Trenton (1776), Brandywine (1777), Freeman's Farm and Bemis Heights (1777, the two battles of Saratoga) and Cowpens (1781).

**To play:** open `index.html` in Chrome or Edge. Nothing to install, and it runs offline (without a connection the lettering falls back to Georgia).

| File | What is in it |
| --- | --- |
| `js/data-bunker.js`, `js/data-trenton.js`, `js/data-brandywine.js`, `js/data-cowpens.js` | Every historical number for a battle: units, strengths, positions, paces, the shape of the ground, buildings, both generals' plans, and the sources. **Correct history here.** |
| `js/data-lexington.js`, `js/data-concord.js`, `js/data-battleroad.js`, with `js/april19.js` | The same for April 19, 1775. `april19.js` holds what the three stages share, including the real losses used when someone starts at a later stage |
| `js/data-freeman.js`, `js/data-bemis.js`, with `js/saratoga.js` | The same for Saratoga. `saratoga.js` holds what the two battles share |
| `js/briefs.js`, `js/briefs2.js` | The words: menus, choices before the battle, cards, map names, reports, and the list of estimates to check |
| `js/terrain.js` | Hills, water, fords, bridges, roads, houses and trees, built from the data, and finding the way round them |
| `js/sim.js` | The rules: movement, couriers, fire, cover, wet powder, morale, charges, surrender |
| `js/models.js` | Soldiers, horses, guns and uniform colors |
| `js/scenery.js` | Houses, fences, earthworks, ships, water, snow, and Boston across the river |
| `js/world.js` | The full-size field, smoke, fire and casualties |
| `js/table.js` | The miniature command table |
| `js/main.js` | Menus, controls, first person, cannon drill, end report |
| `js/general.js` | What the general does in the field: the direction strip, pointed orders, rallying, leading, scouting, prisoners, captured guns, and his own weapons. **Loading times, spread and ball speeds are at the top.** |
| `js/pad.js` | The gamepad: button names, sticks, vibration, moving through menus, and the button test |
| `js/audio.js` | Sounds, all made in code |
| `lib/three.min.js` | Three.js r160 |

Most battles run on a faster clock so a long day fits in a sitting: the North Bridge 3 times, the Battle Road 4.4, Bunker Hill 4, Trenton 3, Brandywine 8, Freeman's Farm 10 and Bemis Heights 8. At Brandywine one figure stands for ten men and the ground is drawn at one eighth of its size, so distances and marching times stay true to each other. The Battle Road is drawn at one fifth of its length. At Freeman's Farm a figure stands for two men on ground at full size. At Bemis Heights a figure stands for three men and the ground is drawn at half size.

**Lexington and Concord:** fight the three stages in a row and the losses go with you. The end report offers the next stage and keeps a running total against the record of the day. Any stage can also be played alone.

**Watching:** "Watch it as it happened" on the menu plays a battle with both generals on their real plans, with captions. Each battle uses one fixed run, chosen because its losses came closest to the record. The captions, and which run is used, are in `js/briefs.js` and `js/briefs2.js` under `watch`.

**Controls:** "How to" in the game lists the mouse and keys, and "Controls" lists the gamepad buttons (− opens it at any time). The first time a gamepad is used, a short test asks for each button once and remembers what that gamepad sends. With the gamepad selected, the mouse only works the menus and the command table.

"Sources and open questions" on the main menu lists, for each battle, what a historian should check first.
