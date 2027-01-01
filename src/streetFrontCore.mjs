// How an ordinary house of the city looks from near by: every wall that can be seen laid out with its openings, doors, shops,
// balconies and mouldings, for streetFront.mjs to draw with the parts of Nizami's fronts (reliefKit.mjs). Nobody drew these
// houses one by one: the storeys and bays are those painted on the wall from afar (dressCore.mjs' grid), so that house and
// painting agree; what is mapped or was seen (the style, the colour, the shops) is kept; the rest is drawn by lot from what is
// usual for the style, by the house's own seed, the same every time. No three.js here. scripts/test_street_fronts.mjs checks it.
// Metres; on the page x is east and z south.
import { gridOf, openingOf, styleOf, wallsOf, PLAIN, HIST } from './dressCore.mjs?v=1'
import { STALIN, NEW_STONE } from './stoneStyle.mjs?v=6'
import { SKIN } from './reliefKitCore.mjs?v=2'

export const GAP = 3 // m between two walls on the strip, so that neither's shadow falls on the other
export const LOW = 2, STYLES = [HIST, STALIN, NEW_STONE, PLAIN, LOW], MIN_WALL = 2.2
// LOW: the small old houses, under 8 m (under 6 m in the oil-boom centre), which dress.mjs leaves alone
export const styleFor = (cls, h) => styleOf(cls, h) || (h >= 2.2 && h < 8 && (cls === 8 || cls >= 0 && cls < 3) ? LOW : 0)
const soviet = style => style >= 10 && style < 13 // five-storey blocks, nine-storey slabs, towers (buildingGeo.mjs' sovietType)
export const canFront = (cls, h) => soviet(styleFor(cls, h)) ? h <= 60 : STYLES.includes(styleFor(cls, h)) && h <= 48
const gridFor = (style, h) => style === LOW ? { n: Math.max(1, Math.floor(h / 2.8)), fh: h / Math.max(1, Math.floor(h / 2.8)), ww: 3.4 } : gridOf(style, h)
const openFor = (style, G, f) => style === LOW ? { x: 0.085, hw: 0.935, y0: 0.3 * G.fh, y1: 0.82 * G.fh, arch: false } : openingOf(style, G, f)
const roll = (a, b, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v) }

// Which stretches of an outline's walls can be seen, and from where. solid(x, z): is a house there, not counting the one at
// hand; road(x, z): is that on a street. -> for each wall { a, b: from and to along u, out of sight left out; street: looks on
// one; m0, m1: it meets the next wall round an outer corner on its left, its right } or null
export function seenWalls(P, solid, road) {
	const W = wallsOf(P), n = W.length, hidden = (w, u, d = 0.9) => solid(w.tx * u + w.nx * (w.out + d), w.tz * u + w.nz * (w.out + d))
	const S = W.map(w => {
		if (w.L < MIN_WALL) return null
		const k = Math.max(2, Math.ceil(w.L)), step = (w.u1 - w.u0) / k; let best = null, from = null
		for (let i = 0; i <= k; i++) { const shut = i === k || hidden(w, w.u0 + (i + 0.5) * step); if (!shut && from === null) from = i; if (shut && from !== null) { if (!best || i - from > best[1] - best[0]) best = [from, i]; from = null } }
		if (!best || (best[1] - best[0]) * step < MIN_WALL) return null
		const a = w.u0 + best[0] * step, b = w.u0 + best[1] * step; let street = false
		for (const t of [0.5, 0.2, 0.8]) for (let d = 1; d < 27 && !street; d += 1.5) { const u = a + (b - a) * t, x = w.tx * u + w.nx * (w.out + d), z = w.tz * u + w.nz * (w.out + d); if (solid(x, z)) break; street = road(x, z) }
		return { w, a, b, street, m0: false, m1: false }
	})
	// an outer corner, both walls seen up to it: they meet on a mitre. Going left to right as the street sees it is going down u
	S.forEach((s, i) => {
		for (const j of [(i + 1) % n, (i + n - 1) % n]) {
			const t = S[j]; if (!s || !t || i === j) continue
			const p = P[j === (i + 1) % n ? j : i], u = q => p[0] * q.w.tx + p[1] * q.w.tz, near = q => Math.min(Math.abs(u(q) - q.a), Math.abs(u(q) - q.b)) < 0.05, other = q => Math.abs(u(q) - q.a) < 0.05 ? q.b : q.a
			if (!near(s) || !near(t)) continue
			const o = t.w.tx * other(t) + t.w.nx * t.w.out, oz = t.w.tz * other(t) + t.w.nz * t.w.out, turn = s.w.nx * t.w.nx + s.w.nz * t.w.nz
			if ((o - p[0]) * s.w.nx + (oz - p[1]) * s.w.nz > -0.01 || turn < -0.3) continue // an inner corner, a straight joint or a sharp point
			const ease = Math.tan(Math.acos(Math.min(1, turn)) / 2) // how much longer a wall grows for each metre it stands out
			s[Math.abs(u(s) - s.b) < 0.05 ? 'm0' : 'm1'] = ease
		}
	})
	return S
}

// the walls one after another on one strip, as reliefKitCore.mjs' strip() gives it
export function stripOf(S) {
	const Q = []; let x = 1
	S.forEach((s, i) => { if (!s) return; const L = s.b - s.a; Q.push({ i, s, x0: x, x1: x + L, L }); x += L + GAP })
	const END = x - GAP + 1, bend = u => { const q = Q.find(q => u <= q.x1 + GAP / 2) || Q.at(-1), { w, b } = q.s, v = b - (u - q.x0); return { p: [w.tx * v + w.nx * w.out, -(w.tz * v + w.nz * w.out)], t: [-w.tx, w.tz], n: [w.nx, -w.nz] } }
	return { END, ARCS: [], bend, walls: Q }
}

const GOODS = { clothes: 0, shoes: 1, jewelry: 2, pharmacy: 3, optician: 4, books: 5, food: 6, houseware: 7, flowers: 8 }
export const LOOKS = { dark: ['#1c1c1f', '#f4f1e8'], grey: ['#4b4d52', '#ffffff'], white: ['#f3f0e8', '#22201d'], green: ['#1f6b43', '#ffffff'], red: ['#a5231f', '#ffffff'], wood: ['#4a2d1a', '#f0d9a6'], blue: ['#1f3f8a', '#ffffff'] }
const lookOf = (kind, r) => kind === 'pharmacy' ? 'green' : kind === 'food' ? ['wood', 'dark', 'red', 'green'][Math.floor(r * 4)] : ['dark', 'grey', 'white', 'blue', 'dark', 'red'][Math.floor(r * 6)]

// house: { h, cls, pitch: under a tin roof, seed, seen: seenWalls(), each with rise: the ground over the house's floor at even steps from a to b, shops: [{ x, z, kind, name }],
// flats: balconies that hang on it already (balconies.mjs), [[x, z, y over its floor]] }
// -> { strip, style, G, h, lots: what the house is like, walls: [{ x0, x1, street, m0, m1, bays }], openings, balconies, signs, ... }
export function layout(house) {
	if (house.photo) return copied(house)
	const { h, cls, seed = 0, seen, shops = [], pitch = false, flats = [] } = house
	const style = styleFor(cls, h); if (soviet(style)) return block(house, style)
	const G = gridFor(style, h), strip = stripOf(seen), R = (a, b = 0) => roll(seed * 97 + 1, a, b), stone = style !== PLAIN && style !== LOW, hist = style === HIST
	const wealth = hist ? 0.25 + 0.75 * R(1) : style === STALIN ? 0.75 : style === NEW_STONE ? 0.45 : 0.1
	const lots = {
		wealth, head: hist ? (R(2) < 0.4 ? 'arch' : R(2) < 0.65 ? 'flatarch' : 'flat') : 'flat', hood: wealth < 0.35 ? 'none' : ['pediment', 'shelf', 'key', 'shelf', 'pediment'][Math.floor(R(3) * 5)], hood2: wealth < 0.5 ? 'none' : ['shelf', 'key', 'none'][Math.floor(R(4) * 3)],
		cornice: wealth > 0.6 ? 'brackets' : wealth > 0.35 ? 'teeth' : 'plain', parapet: hist ? ['solid', 'panels', 'balusters', 'panels'][Math.floor(R(5) * 4)] : 'solid', piers: wealth > 0.55 ? (R(6) < 0.5 ? 'pilasters' : 'strips') : wealth > 0.3 ? 'strips' : 'none', foot: stone ? (R(7) < 0.6 ? 'banded' : 'blocks') : 'plain',
		wood: hist ? 0.55 * R(8) : style === STALIN ? 0.35 : 0.05, coolers: 0.1 + 0.3 * R(9), balcony: hist ? 0.35 + 0.65 * R(10) : style === STALIN ? 0.5 : 0, corners: wealth > 0.4 && R(11) < 0.6, gas: R(12) < 0.55, door: Math.floor(R(13) * 4),
	}
	const top = pitch ? h - 0.58 : h - (h < 5 ? 0 : h >= 40 ? 1.2 : 0.8) - (hist ? 0.6 : stone ? 0.3 : 0), openings = [], balconies = [], signs = [], walls = [], free = shops.map(s => ({ ...s }))
	for (const q of strip.walls) {
		const { s } = q, { w } = s, B = [], up = x => { const r = s.rise; return r ? Math.max(0, r[Math.max(0, Math.min(r.length - 1, Math.round((q.x1 - x) / q.L * (r.length - 1))))]) : 0 }
		for (let b = Math.floor(s.a / G.ww); b * G.ww < s.b; b++) { const c = openFor(style, G, 1), u = (b + 0.5) * G.ww + c.x; const g = openFor(style, G, 0); const hw = Math.max(c.hw, stone ? g.hw : 0); if (u - hw - 0.3 > s.a && u + hw + 0.3 < s.b) B.push({ b, x: q.x0 + s.b - u }) }
		B.sort((a, b) => a.x - b.x); const n = B.length, W = { ...q, street: s.street, m0: s.m0, m1: s.m1, n, portal: -1 }; walls.push(W)
		// the street door: by the middle or at one end
		if (n && s.street) W.portal = n < 3 ? (R(20, q.i) < 0.5 || n === 1 && R(20, q.i) < 0.7 ? 0 : -1) : lots.door === 0 ? 0 : lots.door === 1 ? n - 1 : Math.floor(n / 2)
		// the bays with balconies: an even pattern round the middle
		const mid = (n - 1) / 2, every = n > 8 ? 3 : n > 4 ? 2 : 1, cols = new Set(); if (s.street && !flats.length && R(21, q.i) < lots.balcony) for (let k = 0; k < n; k++) { const d = Math.abs(k - mid); if (n < 4 ? d < 0.6 : R(22) < 0.5 ? d < 1 : Math.round(d) % every === every - 1) cols.add(k) }
		// balconies.mjs' own, where the house has them: a door behind each
		const hung = new Set(); for (const [x, z, y] of flats) if (Math.abs(x * w.nx + z * w.nz - w.out) < 0.4) { const at = q.x0 + s.b - (x * w.tx + z * w.tz), k = B.findIndex(c => Math.abs(c.x - at) < G.ww * 0.4); if (k >= 0) hung.add(k + ',' + Math.round(y / G.fh)) }
		B.forEach((c, k) => {
			for (let f = 0; f < G.n; f++) {
				const O = openFor(style, G, f), y = f * G.fh, g = f === 0, id = k + f * 31 + q.i * 997
				if (g) continue
				const lim = (stone ? top : h) - (stone ? 0.38 : 0.5); if (lim - y - O.y0 < 1) continue
				const theirs = hung.has(k + ',' + f), own = cols.has(k) && f <= (lots.wealth > 0.6 ? 3 : 2), door = theirs || own, y1 = Math.min(y + O.y1, lim), y0 = door ? y + 0.12 : y + O.y0
				openings.push({ wall: W, k, f, x: c.x, x0: c.x - O.hw, x1: c.x + O.hw, y0, y1, door, head: stone && (hist ? lots.head : O.arch ? 'arch' : 'flat'), kind: R(30, id) < lots.wood ? 'wood' : 'pvc', cooler: R(31, id) < lots.coolers && !door, id, street: s.street })
				if (own) balconies.push({ x: c.x, y, w: Math.min(G.ww - 0.5, O.hw * 2 + 1.25), d: f === 1 ? 1.25 : 1.05, seed: Math.floor(R(32, id) * 9), f, wall: W })
			}
			// the ground floor
			const O = openFor(style, G, 0), lift = up(c.x), x = c.x, id = k + q.i * 997, hi = Math.min(G.fh - (style === LOW ? 0.42 : 0.55), 3.95), p = s.b - (x - q.x0), at = [w.tx * p + w.nx * w.out, w.tz * p + w.nz * w.out]
			if (lift > 1.4) { if (G.fh - 0.9 - lift > 0.9) openings.push({ wall: W, k, f: 0, x, x0: x - O.hw * 0.7, x1: x + O.hw * 0.7, y0: lift + 0.5, y1: G.fh - 0.75, head: 'flat', kind: 'pvc', bars: true, id, street: s.street, low: true }); return } // the street climbs past its foot
			let t = 'window', shop = null
			if (k === W.portal) t = 'portal'
			else if (s.street) {
				let j = -1, best = G.ww * 1.6; free.forEach((f, i) => { const d = Math.hypot(f.x - at[0], f.z - at[1]), off = (f.x - at[0]) * w.nx + (f.z - at[1]) * w.nz; if (!f.used && off < 4 && Math.abs((f.x - at[0]) * w.tx + (f.z - at[1]) * w.tz) < best && off > -14) { best = Math.abs((f.x - at[0]) * w.tx + (f.z - at[1]) * w.tz); j = i } })
				if (j >= 0) { free[j].used = true; shop = free[j]; t = 'shop' } else if (!hist && !stone ? R(23, id) < 0.25 : R(23, id) < 0.3) { t = 'shop'; shop = { kind: 'houseware', name: '', shut: R(24, id) < 0.4 } }
			}
			const hw = Math.min(x - q.x0 - 0.22, q.x1 - x - 0.22, t === 'shop' ? Math.min(1.5, G.ww / 2 - 0.36) : t === 'portal' ? 0.85 : stone ? Math.min(O.hw, 0.72) : Math.min(O.hw * 0.8, 0.75)), y0 = t === 'window' ? Math.max(style === LOW ? 0.9 : 1.15, lift + (style === LOW ? 0.8 : 1)) : lift < 0.15 ? -0.6 : lift, round = stone && t !== 'window' && (hist ? lots.head !== 'flat' : O.arch), y1 = t === 'window' ? Math.min(hi - 0.25, y0 + 2.1) : t === 'shop' ? hi : Math.min(hi, lift + 3.3)
			if (y1 - y0 < 1) return
			const look = shop && lookOf(shop.kind, R(25, id)); openings.push({ wall: W, k, f: 0, t, x, x0: x - hw, x1: x + hw, y0, y1, lift, head: round ? 'flatarch' : 'flat', kind: 'pvc', bars: t === 'window' && R(26, q.i) < 0.7, shop, goods: shop && (GOODS[shop.kind] ?? 7), look, id, street: s.street, low: true })
			if (shop?.name) signs.push({ x0: x - hw + 0.08, x1: x + hw - 0.08, name: shop.name, look, o: openings.at(-1) })
		})
		W.bays = B
	}
	return { strip, style, stone, pitch, G, h, top, lots, walls, openings, balconies, signs, seed }
}
// A Soviet block: a panel (or sawn stone) a bay, one window in each; on the entrance side a stairwell every sixth bay, its landing
// windows half a storey up over the door; blind gable ends. edges: which side each wall is: its class, + 0.25 entrances, + 0.5 blind
function block({ h, seed = 0, seen, shops = [], flats = [], edges = [] }, style) {
	const G = gridOf(style, h), { fh, ww } = G, strip = stripOf(seen), R = (a, b = 0) => roll(seed * 97 + 1, a, b), sawn = style === 10 && seed < 0.55, openings = [], signs = [], walls = [], free = shops.map(s => ({ ...s }))
	const lots = { wealth: 0.1, head: 'flat', hood: 'none', hood2: 'none', cornice: 'plain', parapet: 'solid', piers: 'none', foot: 'plain', gas: R(12) < 0.7 }, rows = style > 10 && (seed * 7.13) % 1 < 0.4 // shops all along its foot
	for (const q of strip.walls) {
		const { s } = q, { w } = s, side = (edges[q.i] ?? style) - style, blind = side > 0.4, doors = side > 0.15 && !blind, B = []
		const W = { ...q, street: s.street, m0: s.m0, m1: s.m1, portal: -1, blind, seams: [], bays: B }; walls.push(W)
		for (let b = Math.ceil((s.a + 0.3) / ww); b * ww < s.b - 0.3; b++) W.seams.push(q.x0 + s.b - b * ww)
		if (blind) continue
		const up = x => { const r = s.rise; return r ? Math.max(0, r[Math.max(0, Math.min(r.length - 1, Math.round((q.x1 - x) / q.L * (r.length - 1))))]) : 0 }
		const hung = new Set(); for (const [x, z, y] of flats) if (Math.abs(x * w.nx + z * w.nz - w.out) < 0.4) hung.add(Math.floor((x * w.tx + z * w.tz) / ww) + ',' + Math.round(y / fh))
		for (let b = Math.floor(s.a / ww); b * ww < s.b; b++) {
			const u = (b + 0.5) * ww, x = q.x0 + s.b - u, stair = doors && ((b % 6) + 6) % 6 === 2, hw = stair ? 0.55 : 0.75, edge = stair ? 1.3 : hw + 0.3; if (u - edge < s.a || u + edge > s.b) continue
			B.push({ b, x }); const k = B.length - 1, old = R(30, b + q.i * 97) < 0.18 ? 'wood' : 'pvc' // one flat over another keeps to its frames
			for (let f = 1; f < G.n; f++) {
				const id = k + f * 31 + q.i * 997, door = hung.has(b + ',' + f), y0 = stair ? (f + 0.5) * fh + 0.9 : f * fh + (door ? 0.12 : 0.85), y1 = stair ? y0 + 1.1 : (f + 1) * fh - 0.8
				if (y1 < h - 0.5) openings.push({ wall: W, k, f, x, x0: x - hw, x1: x + hw, y0, y1, door, head: 'flat', landing: stair, kind: stair ? 'pvc' : R(33, id) < 0.2 ? 'pvc' : old, cooler: !stair && !door && R(31, id) < 0.2, dish: !stair && !door && R(34, id) < 0.05, id, street: s.street })
			}
			const lift = up(x), id = k + q.i * 997, e = { wall: W, k, f: 0, x, lift, head: 'flat', kind: old, id, street: s.street, low: true }
			if (stair) { if (lift + 2.7 > 1.5 * fh + 0.9) continue // the door goes up with the street, as far as the first landing's window
				 openings.push({ ...e, t: 'entry', x0: x - 0.65, x1: x + 0.65, y0: lift < 0.15 ? -0.6 : lift, y1: lift + 2.2 }); continue }
			const at = [w.tx * u + w.nx * w.out, w.tz * u + w.nz * w.out]; let j = -1, best = ww * 1.6; if (s.street && lift < 0.7) free.forEach((g, i) => { const dx = g.x - at[0], dz = g.z - at[1], off = dx * w.nx + dz * w.nz, d = Math.abs(dx * w.tx + dz * w.tz); if (!g.used && off < 4 && off > -14 && d < best) { best = d; j = i } })
			if (j >= 0) free[j].used = true
			const shop = j >= 0 ? free[j] : rows && !doors && s.street && lift < 0.7 ? { kind: ['food', 'houseware', 'clothes', 'food', 'shoes', 'flowers'][Math.floor(R(27, id) * 6)], name: '', shut: R(24, id) < 0.3 } : null, half = Math.min(1.5, u - s.a - 0.22, s.b - u - 0.22)
			if (shop) { const look = lookOf(shop.kind, R(25, id)); openings.push({ ...e, t: 'shop', x0: x - half, x1: x + half, y0: lift < 0.15 ? -0.6 : lift, y1: fh - 0.1, shop, goods: GOODS[shop.kind] ?? 7, look }); if (shop.name) signs.push({ x0: x - half + 0.08, x1: x + half - 0.08, name: shop.name, look, o: openings.at(-1) }) }
			else { const y0 = Math.max(0.95, lift + 0.4), y1 = fh - 0.8; if (y1 - y0 > 0.5) openings.push({ ...e, t: 'window', x0: x - hw, x1: x + hw, y0, y1, bars: R(26, id) < 0.6 }) }
		}
		W.n = B.length
	}
	return { strip, style, soviet: true, stone: false, plaster: !sawn, sawn, pitch: false, G, h, top: h - 0.3, lots, walls, openings, balconies: [], signs, seed }
}
// A house whose openings were counted on photos (scripts/city_facades.json, laid out by oldHousesCore.mjs): they stay where they
// were seen, with their balconies; what the surrounds and the cornice look like is drawn by lot as for the others.
// photo: { n: storeys, fh, from: where somebody else has drawn the street's storey, its height, wood: its frames are,
// walls: [for each wall of the outline [{ u: along it, w, y0, y1: over the floor, type, arch }]], balconies: [{ i: the wall, u, y, w }] }
const DOOR = 2, SHOP = 3, FRENCH = 4
function copied({ h, seed = 0, seen, shops = [], photo }) {
	const strip = stripOf(seen), R = (a, b = 0) => roll(seed * 97 + 1, a, b), { fh, n, from = 0 } = photo, wealth = 0.4 + 0.5 * R(1), openings = [], balconies = [], signs = [], walls = [], free = shops.map(s => ({ ...s }))
	const lots = { wealth, head: 'flat', hood: ['shelf', 'key', 'none', 'shelf', 'pediment'][Math.floor(R(3) * 5)], hood2: ['shelf', 'none', 'none'][Math.floor(R(4) * 3)], cornice: wealth > 0.65 ? 'brackets' : 'teeth', parapet: R(5) < 0.4 ? 'panels' : 'solid', piers: R(6) < 0.6 ? 'strips' : 'none', foot: R(7) < 0.6 ? 'banded' : 'blocks', corners: R(11) < 0.4, gas: false }
	const hi = Math.max(0, ...photo.walls.flat().map(o => o.y1)), top = Math.min(h - 0.64, Math.max(h - 1.3, hi + 0.34))
	for (const q of strip.walls) {
		const { s } = q, W = { ...q, street: s.street, m0: s.m0, m1: s.m1, bays: [], portal: -1 }, O = photo.walls[q.i] || []; walls.push(W)
		O.forEach((o, k) => {
			const x = q.x0 + s.b - o.u, x0 = x - o.w / 2, x1 = x + o.w / 2, f = Math.max(0, Math.min(n - 1, Math.floor((o.y0 + 0.4) / fh))), id = k + q.i * 997; if (x0 < q.x0 + 0.12 || x1 > q.x1 - 0.12 || o.y0 < from) return
			const low = !f || o.type === DOOR || o.type === SHOP, t = o.type === SHOP ? 'shop' : o.type === DOOR ? 'portal' : low ? 'window' : null, e = { wall: W, k, f, x, x0, x1, y0: o.y0, y1: o.y1, head: o.arch ? (low ? 'flatarch' : 'arch') : 'flat', kind: photo.wood ? 'wood' : 'pvc', door: o.type === FRENCH, cooler: !low && o.type !== FRENCH && R(31, id) < 0.12, id, street: s.street }
			if (low) { Object.assign(e, { low: true, t, bars: o.type === 1, lift: t === 'window' ? 0 : o.y0 }); if (t !== 'window') e.y0 = Math.min(o.y0, 0) - 0.6 }
			if (t === 'shop') { const { w } = s, at = [w.tx * o.u + w.nx * w.out, w.tz * o.u + w.nz * w.out]; let j = -1, best = 6; free.forEach((g, i) => { const d = Math.hypot(g.x - at[0], g.z - at[1]); if (!g.used && d < best) { best = d; j = i } }); if (j >= 0) free[j].used = true; e.shop = j >= 0 ? free[j] : { kind: 'houseware', name: '' }; e.goods = GOODS[e.shop.kind] ?? 7; e.look = lookOf(e.shop.kind, R(25, id)); if (e.shop.name) signs.push({ x0: x0 + 0.08, x1: x1 - 0.08, name: e.shop.name, look: e.look, o: e }) }
			openings.push(e)
		})
		W.bays = [...new Set(openings.filter(o => o.wall === W && o.f === Math.min(1, n - 1)).map(o => o.x))].sort((a, b) => a - b).map(x => ({ x }))
		for (const b of photo.balconies) if (b.i === q.i) { const x = q.x0 + s.b - b.u; balconies.push({ x, y: b.y - 0.1, w: Math.max(1.5, b.w), d: b.y < 1.6 * fh ? 1.25 : 1.05, seed: Math.floor(R(32, Math.round(x)) * 9), f: Math.round(b.y / fh), wall: W }) }
		W.n = W.bays.length
	}
	return { strip, style: HIST, stone: true, plaster: photo.plaster, pitch: false, from, G: { n, fh, ww: photo.ww || 3.4 }, h, top, lots, walls, openings, balconies, signs, seed }
}
// oldHousesCore.mjs' layout of a house as `photo` above; null where richer parts stand on its walls than these fronts have
export function photoOf(lay, P, base, from = 0) {
	if (lay.kit.length || lay.walls.some(w => w.openings.some(o => o.type > FRENCH))) return null
	const W = wallsOf(P), S = lay.style, walls = P.map(() => []), balconies = []
	for (const w of lay.walls) if (!w.ring) for (const o of w.openings) { const q = W[w.i], x = w.p[0] + w.t[0] * o.u, z = w.p[1] + w.t[1] * o.u; walls[w.i].push({ u: x * q.tx + z * q.tz, w: o.w, y0: o.y0 - base, y1: o.y1 - base, type: o.type, arch: !!o.arch }) }
	if (walls.flat().length < 3) return null
	for (const f of lay.fits) if (f.part === 'balcony' && f.y - base > from) { let best = -1, d = 0.3; W.forEach((w, i) => { const e = Math.abs(f.x * w.nx + f.z * w.nz - w.out) + (1 - f.nx * w.nx - f.nz * w.nz) * 9, u = f.x * w.tx + f.z * w.tz; if (e < d && u > w.u0 && u < w.u1) { d = e; best = i } }); if (best >= 0) balconies.push({ i: best, u: f.x * W[best].tx + f.z * W[best].tz, y: f.y - base, w: f.w || 1.8 }) }
	return { n: S.floors, fh: S.fh, from, wood: !!S.frame && S.frame !== 'white', plaster: S.kind === 1, ww: S.bay, walls, balconies }
}
// how far over its springing an opening's head rises
export const riseOf = o => o.head === 'arch' ? (o.x1 - o.x0) / 2 : o.head === 'flatarch' ? Math.min(0.32, (o.x1 - o.x0) / 4) : 0
