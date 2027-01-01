// Makes the fronts in relief as seen from near by, off the main thread, one at a time as somebody comes close to them
// (reliefKit.mjs' front()): up to 600 000 triangles each, 0.1-1 s of work.
// Message in: { name, args, y, O, ex, ez: the place of [0, 0] on the page and the metre east and north }. The answer: what
// nearParts() gives, or { error }.
import { near } from './reliefKit.mjs?v=4'
import { buildNizami50 } from './nizami50.mjs?v=4'
import { buildArcadeHouses } from './arcadeHouses.mjs?v=4'
import { buildTallArches } from './tallArches.mjs?v=3'
import { buildCutCorner } from './cutCorner.mjs?v=3'
import { buildXaqani } from './xaqani.mjs?v=3'
import { buildWingedHouse } from './wingedHouse.mjs?v=3'
import { buildWingedHall } from './wingedHall.mjs?v=3'
import { buildLaneHouses } from './laneHouses.mjs?v=3'
import { buildScrollHouse } from './scrollHouse.mjs?v=3'
import { buildScrollHall } from './scrollHall.mjs?v=3'
import { buildPassageHouse } from './passageHouse.mjs?v=3'
import { buildPassageHall } from './passageHall.mjs?v=3'
import { buildMadoHouse } from './madoHouse.mjs?v=3'
import { buildMadoHall } from './madoHall.mjs?v=3'
import { buildCornerCafe } from './cornerCafe.mjs?v=3'
import { buildSapphire, buildAbrau, buildOzsut } from './sapphireHouses.mjs?v=2'
import { buildPressKiosk } from './pressKiosk.mjs?v=3'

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
	'abrau': buildAbrau,
	'ozsut': buildOzsut,
	'press-kiosk': buildPressKiosk,
}
export const make = ({ name, args, y, O, ex, ez }) => near(() => FRONTS[name]({ wing: {}, ...args, y, at: p => [O[0] + p[0] * ex, O[1] + p[1] * ez] }))
if (typeof self !== 'undefined' && typeof document === 'undefined') self.onmessage = ({ data }) => {
	try { const r = make(data); self.postMessage(r, [r.relief.data.buffer, ...[r.stone, r.iron].flatMap(o => Object.values(o).map(([a]) => a.buffer))]) } catch (e) { self.postMessage({ error: String(e && e.stack || e) }) }
}
