// Three houses side by side on Nizami Street across from the lion fountain, each with its one front in relief: a four-storey one
// of seven axes over the restaurant Abrau-Durso, its twin the Sapphire City Hotel, and the narrow three-storey one with the
// glazed bay that joins them to the corner house, over the café Özsüt. From public photos (reference only): a 360° photo of
// February 2018 taken in front of the hotel, measured to some 0.3 m, two more of 2019, and guests' photos of the restaurant
// (2023) and the café (2026) as they are now. Guesses: the glass of the hotel's roof terrace (a steel frame in 2019), what
// fills the first house's outer openings, how far its tables reach, where the café's third arch is. No three.js: sapphireHouses.mjs draws them, scripts/test_sapphire_houses.mjs checks this.
import { strip } from './reliefKitCore.mjs?v=2'

const house = (a, b) => {
	const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], STRIP = strip([[a, b]])
	return { WALL: [a, b], LEN: [L], STRIP, END: STRIP.END, on: STRIP.on, place: (u, z) => [a[0] + t[0] * u + t[1] * z, a[1] + t[1] * u - t[0] * z] } // u: metres from the left end, z: out of the wall
}
const hole = (x, w, y0, y1, more) => ({ x, w, x0: x - w / 2, x1: x + w / 2, y0, y1, ...more })

// ---- the hotel
export const HOTEL = house([143.6, 168.4], [129.1, 160.4])
{
	const Y = HOTEL.Y = { door: 3.12, beam: 3.75, f2: 4.45, f3: 8.45, f4: 12.65, cornice: 15.85, top: 17.25, roof: 19.9 }, AXES = HOTEL.AXES = [2.6, 6.95, 11.1, 14.85]
	HOTEL.ground = [hole(3.25, 3, -0.6, Y.door, { leaves: 2 }), hole(9, 4.1, -0.6, Y.door, { leaves: 4 }), hole(13.95, 2.9, -0.6, Y.door, { leaves: 2 })]
	HOTEL.balconies = [{ f: 2, x0: 5.25, x1: 12.75, out: 1.15 }, ...[[0, 3], [2, 3], [2, 4]].map(([i, f]) => ({ f, i, x0: AXES[i] - 1.3, x1: AXES[i] + 1.3, out: 0.95 }))]
	HOTEL.windows = [2, 3, 4].flatMap(f => AXES.map((x, i) => {
		const door = f === 2 ? i === 2 : HOTEL.balconies.some(b => b.f === f && b.i === i), y = Y['f' + f]
		return hole(x, 1.22, y + (door ? 0.08 : f === 2 ? 0.75 : 0.85), y + [2.72, 2.8, 2.65][f - 2], { f, i, door, kind: 'wood', hood: f === 3 && i !== 2 })
	}))
	HOTEL.CANOPY = { x: 9, w: 6.9, out: 1.5, y0: 3.5, y1: 4 }
	HOTEL.PIPES = [0.22]
	HOTEL.POTS = [[5.75, 1.15], [12.15, 1.15], [1.35, 0.95], [15.75, 0.95]] // laurels by the doors, [u, z]
}
// ---- its twin: the same storeys, the axes closer together, the same on both sides of the middle
export const TWIN = house([159, 176.9], [143.6, 168.4])
{
	const Y = TWIN.Y = { ...HOTEL.Y, door: 3.2 }, M = TWIN.END / 2, AXES = TWIN.AXES = [-7.7, -5.05, -2.55, 0, 2.55, 5.05, 7.7].map(d => M + d)
	TWIN.ground = ['glass', 'glass', 'iron', 'glass', 'glass', 'glass', 'steps'].map((kind, i) => hole(AXES[i], 1.3, -0.6, Y.door, { i, kind }))
	TWIN.balconies = [[1, 2, 4, 1.2], [5, 2, 4, 1.2], [1, 3, 2.9, 0.95], [3, 3, 2.9, 0.95], [5, 3, 2.9, 0.95], [1, 4, 3, 0.95], [5, 4, 3, 0.95]].map(([i, f, w, out]) => ({ f, i, x0: AXES[i] - w / 2, x1: AXES[i] + w / 2, out }))
	TWIN.windows = [2, 3, 4].flatMap(f => AXES.map((x, i) => {
		const door = TWIN.balconies.some(b => b.f === f && b.i === i), y = Y['f' + f]
		return hole(x, 1.15, y + (door ? 0.08 : f === 2 ? 0.75 : 0.85), y + [2.72, 2.8, 2.65][f - 2], { f, i, door, kind: f === 3 ? 'wood' : 'pvc', hood: f === 3 && !TWIN.balconies.some(b => b.f === 4 && b.i === i), ...(f === 3 && { arch: 1, rise: 0.42 }) })
	}))
	TWIN.PIPES = [0.2]; TWIN.close = { band: 0.6, hood: 0.24 }
	TWIN.AWNINGS = [[5.35, 10.3], [10.45, 15.5]]; TWIN.AWN = { y0: 2.72, y1: 3.12, out: 3.75 }
	TWIN.POTS = []
}
// ---- the narrow house
export const LINK = house([129.1, 160.4], [122.3, 156.8])
{
	const Y = LINK.Y = { door: 3, beam: 3.3, f2: 3.6, f3: 7.2, cornice: 10.45, top: 11.2, crest: 12.25 }, AXES = LINK.AXES = [1.4, 3.55, 5.05, 6.8], arch = { arch: 1, rise: 0.2, kind: 'wood' }
	LINK.BAY = { x: 4.3, x0: 2.45, x1: 6.15, out: 1, y0: Y.f2 - 0.15, head: Y.f2 + 2.75, y1: Y.f3 - 0.2 } // the glazed bay; the open balcony lies on it
	LINK.ground = [1.45, 3.95, 6.45].map((x, i) => hole(x, 1.3, i === 1 ? -0.6 : 0.5, 2.8, { arch: 1, rise: 0.24, door: i === 1 }))
	LINK.windows = [hole(AXES[0], 1.02, Y.f2 + 0.42, Y.f2 + 2.5, { f: 2, i: 0, ...arch }), hole(AXES[3], 0.95, Y.f2 + 0.42, Y.f2 + 2.5, { f: 2, i: 3, ...arch }), ...AXES.map((x, i) => { const door = i === 1 || i === 2; return hole(x, 0.95, Y.f3 + (door ? 0.08 : 0.5), Y.f3 + 2.5, { f: 3, i, door, ...arch }) })]
	LINK.CREST = [2.2, 6.4] // the raised piece of the parapet
	// the café's terrace: a flat roof on posts, yellow rails, the way in between its boxes of green
	LINK.CAFE = { x0: 0.3, x1: 7.2, out: 3.85, top: 2.95, rail: 0.9, door: [3.2, 4.7] }
}
// its rails, [u, z] to [u, z]
export const rails = () => { const { x0, x1, out, door } = LINK.CAFE; return [[[x0, 0.9], [x0, out]], [[x0, out], [door[0], out]], [[door[1], out], [x1, out]], [[x1, out], [x1, 0.9]]] }
export const solids = () => rails().map(([p, q]) => {
	const [u0, u1, z0, z1] = [Math.min(p[0], q[0]) - 0.05, Math.max(p[0], q[0]) + 0.05, Math.min(p[1], q[1]) - 0.05, Math.max(p[1], q[1]) + 0.05]
	return [[[u0, z0], [u1, z0], [u1, z1], [u0, z1]].map(q => LINK.place(...q)), LINK.CAFE.rail]
})
