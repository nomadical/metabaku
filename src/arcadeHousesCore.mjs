// The two houses over the arcade across from Nizami 50, as one front with real relief: down Rəsul Rza, over the cut
// corner, along Nizami and round to the open corner by Gogol Street. From photos on Wikimedia Commons, reference only:
// "Nezami Street" (2019: the corner), "متین کامیاب" (2017: along Nizami), "Gallery on Nizami Küçəsi" (inside the arcade).
// They show the corner and the western part of the Nizami front from the side; which windows have a balcony is nizamiCore.mjs'
// earlier reading, how the bands, pediments and discs repeat further east is a guess, as are sizes. No three.js:
// arcadeHouses.mjs draws it, scripts/test_arcade_houses.mjs checks it.
import { strip } from './reliefKitCore.mjs?v=2'

export const WEST = [[159.5, 228.1], [176, 199.3]], CUT = [[176, 199.3], [179.5, 198.5]], NIZAMI = [[179.5, 198.5], [273.2, 231.8]], EAST = [[273.2, 231.8], [271.1, 237.7]], PARTY = [208.4, 208.7] // PARTY: where the two houses meet
const len = ([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1])
export const STRIP = strip([WEST, CUT, NIZAMI, EAST], 0.4), { END, ARCS, bend, on } = STRIP
export const JOIN = on(2, len([NIZAMI[0], PARTY])), CORNER = on(2, len(NIZAMI))
export const FLOOR = 4.4, LIP = 0.26 // m: the upper storey's floor; how far in the front itself goes at the arches
// the two houses: from x0 to x1, where the cornice begins, the parapet's top
export const HOUSES = [{ x0: 0, x1: JOIN, cornice: 8.75, top: 10.35 }, { x0: JOIN, x1: END, cornice: 9.15, top: 11.2 }]
export const houseAt = x => x < JOIN ? HOUSES[0] : HOUSES[1]

// the arches onto the street, as nizamiCore.mjs' ARC and LONG have them: { x, w, y1, rise }
export function arches() {
	const out = [], row = (x0, L, n) => { const W = L / n; for (let i = 0; i < n; i++) out.push({ x: x0 + (i + 0.5) * W, w: W - 1.56, y1: 3.6, rise: 0.85, bay: W }) }
	out.push({ x: on(1, len(CUT) / 2), w: 2.1, y1: 3.5, rise: 0.85, bay: len(CUT) })
	row(on(2, 0), JOIN - on(2, 0), 7); row(JOIN, CORNER - JOIN, 16)
	out.push({ x: on(3, 1.75), w: 3, y1: 3.6, rise: 0.85, bay: 3.5 })
	return out
}
// the storey above: r a window, f a door onto a balcony; a house's row from left to right
const ROWS = [[0, 'rrfrrfrr', 0, len(WEST)], [1, 'f', 0, len(CUT)], [2, 'rffrrfr', 0, len([NIZAMI[0], PARTY])], [2, 'rrrffrrrrfffrrrrrffrrrrffr', len([NIZAMI[0], PARTY]), len(NIZAMI)], [3, 'rr', 0.3, len(EAST)]]
export function windows() {
	const out = []
	for (const [wall, row, d0, d1] of ROWS) { const W = (d1 - d0) / row.length; [...row].forEach((c, i) => out.push({ x: on(wall, d0 + (i + 0.5) * W), w: Math.min(1.25, W - 1), door: c === 'f', bay: W, wall, i, last: i === row.length - 1 })) }
	return out
}
// timber balconies over each run of doors; the one on the cut corner reaches round to both sides (photo)
export function balconies() {
	const out = [], W = windows()
	for (let i = 0; i < W.length; i++) { if (!W[i].door || W[i].wall === 1) continue; let j = i; while (W[j + 1]?.door && W[j + 1].wall === W[i].wall) j++; out.push({ x0: W[i].x - Math.min(1.35, W[i].bay * 0.44), x1: W[j].x + Math.min(1.35, W[j].bay * 0.44), vine: out.length % 3 !== 1 }); i = j }
	const c = W.find(w => w.wall === 1); out.push({ x0: c.x - 1.62, x1: c.x + 1.62, vine: false })
	return out
}
