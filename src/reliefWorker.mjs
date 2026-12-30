// Makes the fronts in relief as seen from near by, off the main thread, one at a time as somebody comes close to them
// (reliefKit.mjs' front()): up to 600 000 triangles each, 0.1-1 s of work.
// Message in: { name, args, y, O, ex, ez: the place of [0, 0] on the page and the metre east and north }. The answer: what
// nearParts() gives, or { error }.
import { near } from './reliefKit.mjs?v=2'
import { buildNizami50 } from './nizami50.mjs?v=2'
import { buildArcadeHouses } from './arcadeHouses.mjs?v=2'
import { buildTallArches } from './tallArches.mjs?v=1'
import { buildCutCorner } from './cutCorner.mjs?v=1'
import { buildXaqani } from './xaqani.mjs?v=1'
import { buildWingedHouse } from './wingedHouse.mjs?v=1'
import { buildWingedHall } from './wingedHall.mjs?v=1'
import { buildLaneHouses } from './laneHouses.mjs?v=1'
import { buildScrollHouse } from './scrollHouse.mjs?v=1'
import { buildScrollHall } from './scrollHall.mjs?v=1'
import { buildPassageHouse } from './passageHouse.mjs?v=1'
import { buildPassageHall } from './passageHall.mjs?v=1'
import { buildMadoHouse } from './madoHouse.mjs?v=1'
import { buildMadoHall } from './madoHall.mjs?v=1'
import { buildCornerCafe } from './cornerCafe.mjs?v=1'
import { buildSapphire, buildBrasserie } from './sapphireHouses.mjs?v=1'
import { buildPressKiosk } from './pressKiosk.mjs?v=1'

export const FRONTS = { // by the name front() was given
	'nizami-50': buildNizami50,
	'arcade-houses': buildArcadeHouses,
	'tall-arches': buildTallArches,
	'cut-corner': buildCutCorner,
	'xaqani': buildXaqani,
	'winged-house': buildWingedHouse,
	'winged-hall': buildWingedHall,
	'lane-houses': buildLaneHouses,
	'scroll-house': buildScrollHouse,
	'scroll-hall': buildScrollHall,
	'passage-house': buildPassageHouse,
	'passage-hall': buildPassageHall,
	'mado-house': buildMadoHouse,
	'mado-hall': buildMadoHall,
	'corner-cafe': buildCornerCafe,
	'sapphire': buildSapphire,
	'brasserie': buildBrasserie,
	'press-kiosk': buildPressKiosk,
}
export const make = ({ name, args, y, O, ex, ez }) => near(() => FRONTS[name]({ wing: {}, ...args, y, at: p => [O[0] + p[0] * ex, O[1] + p[1] * ez] }))
if (typeof self !== 'undefined' && typeof document === 'undefined') self.onmessage = ({ data }) => {
	try { const r = make(data); self.postMessage(r, [r.relief.data.buffer, ...[r.stone, r.iron].flatMap(o => Object.values(o).map(([a]) => a.buffer))]) } catch (e) { self.postMessage({ error: String(e && e.stack || e) }) }
}
