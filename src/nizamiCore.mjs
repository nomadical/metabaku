// The crossing of Nizami and Rəsul Rza streets, shop by shop: which place has which stretch of the ground floor, and
// the arcade of the two-storey house on the north-east corner with a bakery one can walk into.
// The places and their order are OpenStreetMap's (scripts/nizami_places.csv); how the fronts look is from photos
// (Wikimedia Commons: "Nezami Street", "Yaşayış binası, Nizami küçəsi, 50 (2)", "Baku Targov"; and one public 360° photo
// of the crossing, 2017), reference only. Rooms behind the glass, and the bakery's inside, are made up from the kind of
// shop; places mapped without a name get the word for what they are. No three.js: nizami.mjs draws it,
// scripts/test_nizami.mjs checks it. Metres east and north of Fountains Square's ORIGIN.
import { toLonLat, toLocal, inside, edgeDist } from './fountainsSquareCore.mjs?v=1'

export const GH = 4.4 // the ground storey's height
export const KINDS = ['clothes', 'shoes', 'jewelry', 'pharmacy', 'optician', 'books', 'food', 'houseware', 'flowers']
const shop = (kind, name = '', door = 0, look = 'dark') => ({ t: 'shop', kind, name, door, look })
const P = { t: 'portal' }, B = { t: 'blank' }, V = { t: 'void' }
// at: a point inside; h: metres, where photos show another height than the map's; rows/hang: the storeys above, as in
// scripts/city_facades.json; walls: from a to b as seen from the street left to right, bays likewise
export const HOUSES = [
	{ // the south-west corner: the jeweller's behind iron railings
		at: [180, 172], h: 17, col: '#d2c3a2', win: [1.3, 2.2],
		faces: [
			{ at: [186, 164.5], rows: ['..........', 'rrfrrrfrrr', 'rrfrrrfrrr', 'rrrrrrrrrr'], hang: [['balcony', 1, 2, 3], ['balcony', 1, 6, 7], ['balcony', 2, 2, 3], ['balcony', 2, 6, 7]] },
			{ at: [172.4, 182.3], alone: 1, rows: ['.', 'f', 'f', 'r'], hang: [['balcony', 1, 0, 1], ['balcony', 2, 0, 1]] },
			{ at: [164.3, 179.8], alone: 1, rows: ['...', 'rfr', 'rfr', 'rrr'], hang: [['balcony', 1, 1, 2]] }],
		walls: [
			{ a: [196.8, 147.3], b: [175.2, 181.7], bays: [shop('houseware', 'Madame Coco', 1, 'white'), shop('houseware', 'Madame Coco', 0, 'white'), P, B, shop('clothes', 'Mango'), shop('clothes', 'Mango', 1), shop('clothes', 'Mango'), shop('pharmacy', 'Avis Aptek', 1, 'green'), shop('pharmacy', 'Avis Aptek', 0, 'green'), B] },
			{ a: [175.2, 181.7], b: [169.7, 182.8], bays: [{ ...shop('jewelry', 'Captain Silver'), rail: 1 }] },
			{ a: [169.7, 182.8], b: [159, 176.9], bays: [shop('jewelry', 'Captain Silver', 1), P, B] }],
	},
	{ // south-east, down Rəsul Rza
		at: [208, 165], col: '#d8caab', win: [1.2, 2],
		faces: [{ at: [200, 162], rows: ['....', 'rffr', 'rffr', 'rrrr'], hang: [['balcony', 1, 1, 3], ['balcony', 2, 1, 2]] }],
		walls: [{ a: [195.7, 169.8], b: [204.6, 153.8], bays: [shop('clothes', 'Romantic', 1, 'white'), shop('flowers', 'Gül', 0, 'green'), shop('books', 'Kitab', 1), shop('books', 'libraff', 0, 'red')] }],
	},
	{ // Nizami 50, the round corner of the photos
		at: [215, 194], col: '#d6c8a8', win: [1.3, 2.1],
		faces: [
			{ at: [216, 198.5], alone: 1, rows: ['.............', 'rrrfrrfrrrrfr', 'rrrfrrfrrrrfr', 'rrrrrrrrrrrrr'], hang: [['balcony', 1, 3, 4], ['balcony', 1, 6, 7], ['balcony', 1, 11, 12], ['balcony', 2, 3, 4], ['balcony', 2, 6, 7], ['balcony', 2, 11, 12]] },
			{ at: [188.6, 189.2], alone: 1, rows: ['.', 'p', 'p', 'p'], hang: [['balcony', 1, 0, 1]] },
			{ at: [187.1, 186.5], alone: 1, rows: ['.', 'p', 'p', 'p'] },
			{ at: [191.4, 177.2], alone: 1, rows: ['....', 'rfrr', 'rfrr', 'rrrr'], hang: [['balcony', 1, 1, 2], ['balcony', 2, 1, 2]] }],
		walls: [
			{ a: [246.4, 208.4], b: [190.1, 190.1], bays: [B, shop('clothes', '', 0), P, B, { ...shop('clothes', '', 0), rail: 1 }, shop('clothes', '', 1), P, shop('clothes', "Colin's", 1, 'grey'), shop('clothes', "Colin's", 0, 'grey'), shop('clothes', "Levi's", 1, 'grey'), shop('clothes', "Levi's", 0, 'grey'), shop('optician', 'Falez Optik'), B] },
			{ a: [190.1, 190.1], b: [187.1, 188.3], bays: [shop('optician', 'Falez Optik', 1)] },
			{ a: [187.1, 188.3], b: [187.1, 184.6], bays: [B] },
			{ a: [187.1, 184.6], b: [195.7, 169.8], bays: [B, P, { ...B }, B] }],
	},
	{ // north-east: two storeys over an arcade
		at: [186, 215], col: '#d9c7a0', win: [1.3, 2.3], arcade: true,
		faces: [
			{ at: [194, 203.6], alone: 1, rows: ['.......', 'rffrrfr'], hang: [['balcony', 1, 1, 3], ['balcony', 1, 5, 6]] },
			{ at: [177.8, 198.9], alone: 1, rows: ['.', 'f'], hang: [['balcony', 1, 0, 1]] },
			{ at: [167.7, 213.7], alone: 1, rows: ['........', 'rrfrrfrr'], hang: [['balcony', 1, 2, 3], ['balcony', 1, 5, 6]] }],
		walls: [
			{ a: [159.5, 228.1], b: [176, 199.3], bays: [shop('clothes', 'Park Istanbul', 1), shop('shoes', 'Alto Gradimento', 1), shop('shoes', 'Moro', 1), shop('clothes', 'Euphoria', 1, 'white'), P, shop('food', 'Üç ayı', 1, 'wood'), V, B] }],
	},
	{ // north-west
		at: [153, 197], col: '#d3c5a6', win: [1.3, 2.1],
		faces: [
			{ at: [155.2, 193.2], alone: 1, rows: ['......', 'rfrrfr', 'rrrrrr'], hang: [['balcony', 1, 1, 2], ['balcony', 1, 4, 5]] },
			{ at: [164.6, 204.8], alone: 1, rows: ['...', 'rfr', 'rrr'], hang: [['balcony', 1, 1, 2]] }],
		walls: [
			{ a: [143.1, 186.8], b: [167.4, 199.7], bays: [shop('pharmacy', 'Aptek', 0, 'green'), shop('pharmacy', 'Aptek', 1, 'green'), P, B, shop('food', 'Restoran', 1, 'wood'), shop('food', 'Restoran', 0, 'wood')] },
			{ a: [167.4, 199.7], b: [161.9, 210], bays: [B, P, B] }],
	},
]
// the arcade house's own frame: u along its Nizami front from the west corner, v into the house
export const ARC = { o: [179.5, 198.5], to: [208.4, 208.7], len: 30.65, end: 29.8, depth: 4, arches: 7, wall: 0.5, room: [7.7, 11.4], door: [1.4, 2.7], window: [3.5, 7] }
const R = [(208.4 - 179.5) / 30.65, (208.7 - 198.5) / 30.65]
export const uv = (u, v) => [ARC.o[0] + R[0] * u - R[1] * v, ARC.o[1] + R[1] * u + R[0] * v]
export const west = v => -3.03 - 0.1828 * (v - 1.92) // u of the wall on Rəsul Rza street
// the bakery's furniture, [u0, v0, u1, v1, height]
export const COUNTER = [3.6, 9.3, 7.2, 10], TABLES = [[-1.6, 5.7], [-1.9, 8], [0.7, 9.6], [5.2, 6.1], [2.2, 7.4]]
const quad = (u0, v0, u1, v1) => [uv(u0, v0), uv(u1, v0), uv(u1, v1), uv(u0, v1)]
// everything solid in the arcade and the bakery: { P (local), bottom, top } from the ground
export function solids() {
	const out = [], W = ARC.end / ARC.arches, add = (q, top, bottom = -0.5) => out.push({ P: q, bottom, top }), d = ARC.wall
	for (let i = 0; i <= ARC.arches; i++) add(quad(Math.max(0, i * W - 0.78), 0, Math.min(ARC.end, i * W + 0.78), d), GH)
	add([[176, 199.3], uv(west(ARC.room[1]), ARC.room[1]), uv(west(ARC.room[1]) + 0.4, ARC.room[1]), uv(west(2) + 0.4, 2.2)], GH) // the wall on Rəsul Rza
	const p = ARC.depth
	add([uv(west(p), p), uv(ARC.door[0], p), uv(ARC.door[0], p + 0.2), uv(west(p), p + 0.2)], GH); add(quad(ARC.door[1], p, ARC.room[0], p + 0.2), GH)
	add(quad(...COUNTER), 1.1)
	for (const [u, v] of TABLES) add(quad(u - 0.35, v - 0.35, u + 0.35, v + 0.35), 0.75)
	for (const s of street()) add([[-s.r, -s.r], [s.r, -s.r], [s.r, s.r], [-s.r, s.r]].map(([x, y]) => [s.p[0] + x, s.p[1] + y]), s.h)
	return out
}
// what stands in the street: lamps in planter boxes, back-to-back benches, the poster column, the fingerpost
export function street() {
	const on = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], out = [], E = [[186, 195.2], [240, 213.8]], S = [[181.5, 180.8], [199, 153.2]], W = [[164, 190.5], [146, 181.6]], N = [[166.5, 206.5], [156.5, 223]]
	for (const [[a, b], n] of [[E, 4], [S, 2], [W, 2], [N, 1]]) for (let i = 0; i < n; i++) {
		const yaw = Math.atan2(b[1] - a[1], b[0] - a[0])
		out.push({ k: 'lamp', p: on(a, b, (i + 0.25) / n), yaw, r: 0.32, h: 4.4 }); if (n > 1) out.push({ k: 'bench', p: on(a, b, (i + 0.7) / n), yaw, r: 0.7, h: 0.8 })
	}
	return [...out, { k: 'column', p: [170, 194.5], yaw: 0, r: 0.75, h: 3.4 }, { k: 'post', p: [181.2, 187.2], yaw: 0, r: 0.12, h: 3.6 }]
}
// the street's own paving, wall to wall round the crossing: scales like the square's
export const PAVED = [[143.1, 186.8], [167.4, 199.7], [161.9, 210], [158.8, 208.4], [150.2, 224.4], [161.6, 224.4], [176, 199.3], [179.5, 198.5], [208.4, 208.7], [238, 219], [243, 207.3], [190.1, 190.1], [187.1, 188.3], [187.1, 184.6], [195.7, 169.8], [204.6, 153.8], [196.8, 147.3], [175.2, 181.7], [169.7, 182.8], [159, 176.9], [143.6, 168.4]]

// Changes the city's documents before anything is built from them: the five houses' upper storeys are laid out like the
// other houses copied from photos (b.ph, fronts), and the arcade house is cut in two, its ground floor without the
// arcade and the bakery. -> how many of the five were found
export function prepare(buildings, fronts) {
	let n = 0
	for (const H of HOUSES) {
		const b = buildings.find(b => !b.mh && Math.abs(b.r[0][0] - 49.8388) < 0.002 && Math.abs(b.r[0][1] - 40.3726) < 0.002 && inside(H.at, b.r.slice(0, -1).map(toLocal)))
		if (!b) continue
		n++
		if (H.h) b.h = H.h
		b.ph = 1
		fronts.push({ name: 'Nizami', at: toLonLat(H.at), kind: 'ashlar', col: H.col, frame: 'white', even: 1, bay: 4, win: H.win, arched: false, faces: H.faces.map(f => ({ ...f, at: toLonLat(f.at) })) })
		if (!H.arcade) continue
		const ring = b.r.slice(0, -1).map(toLocal), near = q => ring.findIndex(p => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.6)
		const i = near(ARC.to), j = near([159.5, 228.1]), rest = []
		for (let k = j; ; k = (k + (j === (i + 3) % ring.length ? 1 : -1) + ring.length) % ring.length) { rest.push(ring[k]); if (k === i) break }
		const low = [...rest, uv(ARC.end, 0), uv(ARC.end, ARC.depth), uv(ARC.room[0], ARC.depth), uv(ARC.room[0], ARC.room[1]), uv(west(ARC.room[1]), ARC.room[1])]
		buildings.push({ h: GH, k: 8, r: [...low, low[0]].map(toLonLat) })
		b.mh = GH
	}
	return n
}
export { toLonLat, toLocal, inside, edgeDist }
