// Two stone styles the map data does not tell apart: Stalin-era blocks (facade class 13) and the new houses clad in
// stone, often historicist (class 14). Drawn by surfaceDetail.mjs (FACADE_DAY) and lit at night by index.html, on the
// grid below. No three.js here.
import { isGlass } from './palette.mjs?v=11'

export const STALIN = 13, NEW_STONE = 14
// storeys and bays, the same in both shaders
export const stoneGrid = (cls, h) => { const n = Math.max(2, Math.floor(h / (cls === STALIN ? 3.9 : 3.4) + 0.5)); return { n, fh: h / n, ww: cls === STALIN ? 3.5 : 3.6 } }

// Seen in street panoramas (scripts/style_seen.json), by the outline's first corner and the height (neighbours share corners): these keep what was seen: the style, + 0.5
// where the stone was grey-beige or off-white and not sand; 0 is neither, though the rule below would say so.
const SEEN = {
	'49.830119,40.366006,25.6': 13, '49.847381,40.374102,18.9': 13.5, '49.846345,40.375163,19': 13.5, '49.834042,40.362159,20.7': 13,
	'49.829441,40.360994,28.8': 14, '49.854935,40.375496,25.6': 14, '49.838315,40.37778,28.8': 14, '49.830973,40.352885,38.4': 14, '49.854995,40.401841,16': 14, '49.851424,40.374868,9.6': 14, '49.834225,40.358947,13.5': 14.5,
	'49.857927,40.381022,34.1': 0, '49.843935,40.381709,38.4': 0, '49.819917,40.363652,28.8': 0, '49.848613,40.372102,19.2': 0,
}
const area = P => Math.abs(P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1] }, 0)) / 2
const look = b => SEEN[b.r[0].join() + ',' + b.h]
export const stoneSeen = b => { const v = look(b); return v === undefined ? v : Math.floor(v) } // 13, 14, 0 or undefined: not seen
export const stonePale = b => { const v = look(b); return v ? v % 1 > 0 : undefined } // its colour, if seen (palette.mjs)

// The rest by rule, within 2.15 km of Fountains Square, for buildings that are no Soviet blocks (buildingGeo.sovietType):
//   Stalin era: 15-30 m on a large outline of many corners (1500 m2, 12 corners); or marked as an oil-boom house but
//               18.5 m and more, taller than those were
//   new stone:  other housing, offices and untyped buildings of 24-45 m
// Made to fit the few seen, not tested on others: of those seen it gets 4 of 5 right for the first, 4 of 7 for the second.
// P: the outline in metres (open: the first corner not repeated), dist: metres from Fountains Square
export function stoneStyle(b, P, dist) {
	if (b.oc || b.ph || b.wc || b.k === 9 || isGlass(b)) return 0
	const seen = stoneSeen(b)
	if (seen !== undefined) return seen
	if (dist > 2150) return 0
	if (b.k === 8) return b.h >= 18.5 && b.h < 32 ? STALIN : 0
	if ((b.k <= 2 || b.k === 4) && b.h >= 15 && b.h < 30 && P.length >= 12 && area(P) >= 1500) return STALIN
	return b.k <= 2 && b.h >= 24 && b.h < 45 ? NEW_STONE : 0
}
