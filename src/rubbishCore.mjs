// Where the rubbish containers stand (no three.js; rubbish.mjs draws them). OSM has some fifty places; the rest are worked out, as the city
// does it: a place for a few containers in every court, by the lane the lorry comes along. By the city's own figures Binəqədi got 656 places
// with 2,218 containers, 1,655 of them green (mixed waste) and 563 orange (paper, plastic, glass, metal): some three and a half to a place.
// The old ones of bare zinc, as in photos of 2015, are left in the lanes between low houses, without a pad. Guesses: which spot in a court,
// how many stand there, where the old ones still are, which are open, where bags lie beside them.
import { bySide, hash, grid, wallBy } from './lampPostsCore.mjs?v=3'
import { ROAD_Y, SIDEWALK_W } from './streetsCore.mjs?v=9'

export const GREEN = 0, GREEN_OPEN = 1, ORANGE = 2, ZINC = 3, ZINC_OPEN = 4
export const PITCH = 1.5, DEEP = 0.85 // m: from one container to the next; half the depth of a pad
const APART = 105, TRY = 19, FAR = 9000, LOTS = { court: 1, lane: 0.55, street: 0.3 }, KERBED = 3, BEHIND = 1.4, GRAND = 28 // m: between two places; between two tries; how far from the centre; the least street; free behind, before a house; none this near a building with a model of its own
const YARD = 0.25, PAD = 0.38 // the height of a lane's surface and of a pad's over the bare ground

// every house near enough: osm: buildings.json's, gba: the satellite's ({ n, start, xz }: gbaCore.mjs); each drawn up only when it is asked about
function* allHouses({ osm = [], gba = null }, proj, centre, far) {
	const G = grid(), rings = new Map(); let n = 0
	const box = (x0, z0, x1, z1, i) => { if (Math.abs(x0 - centre[0]) < far && Math.abs(z0 - centre[1]) < far) G.put(x0, z0, x1, z1, i) }
	for (let i = 0; i < osm.length; i++) { if (++n % 1000 === 0) yield; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const c of osm[i].r) { const [x, z] = proj(...c); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) } box(x0, z0, x1, z1, i) }
	for (let b = 0; gba && b < gba.n; b++) { if (++n % 3000 === 0) yield; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let v = gba.start[b] * 2; v < gba.start[b + 1] * 2; v += 2) { const x = gba.xz[v], z = gba.xz[v + 1]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) } box(x0, z0, x1, z1, -1 - b) }
	const ring = i => { let P = rings.get(i); if (!P) { if (i >= 0) P = osm[i].r.slice(0, -1).map(c => proj(...c)); else { P = []; for (let v = gba.start[-1 - i]; v < gba.start[-i]; v++) P.push([gba.xz[v * 2], gba.xz[v * 2 + 1]]) } rings.set(i, P) } return P }
	return (x0, z0, x1, z1) => { const S = new Set([...G.at(x0, z0), ...G.at(x1, z0), ...G.at(x0, z1), ...G.at(x1, z1)]), L = []; for (const i of S) L.push(ring(i)); return L } // for boxes smaller than a square
}

// far: how far from the centre; city: { osm, gba }: all the houses, in place of houses(x0, z0, x1, z1)
// shut: rings in metres where none may stand (parks, squares, pitches); grand: outlines of the buildings with a model of their own; mapped: [[x, z], ...]
// -> [{ x, z, nx, nz (to the lane), y, pad, tiles, boxes: [{ x, z, turn, kind }], bags: [{ x, z, turn, size, tone }], card: [x, z, turn] or null }]
export function rubbishSites(...a) { const job = rubbishSteps(...a); for (;;) { const r = job.next(); if (r.done) return r.value } }
// the same a little at a time: the page does it between its frames
export function* rubbishSteps(doc, proj, { elev = null, skip = null, houses = null, city = null, far = FAR, areas = [], off = [], shut = [], grand = [], mapped = [], centre = [0, 0], shared = null } = {}) {
	if (city) houses = yield* allHouses(city, proj, centre, far + 60)
	const { roads, streets, room, put } = bySide(doc, proj, { elev, houses, areas, off, shared }), closed = grid(), ways = grid(), sites = [], near = grid(APART)
	const box = (G, P, m, o) => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) } G.put(x0 - m, z0 - m, x1 + m, z1 + m, o) }
	yield; for (const P of shut) if (P.length > 2) box(closed, P, 1, P)
	yield; const fine = grid(48); for (const P of grand) if (P.length > 2) box(fine, P, GRAND, P)
	let work = 0
	for (const p of doc.paths || []) { if (++work % 300 === 0) yield; const P = p.p.map(c => proj(...c)); for (let i = 1; i < P.length; i++) box(ways, [P[i - 1], P[i]], 2.2, [P[i - 1], P[i]]) }
	const open = (x, z) => {
		for (const P of closed.at(x, z)) if (wallBy(P, x, z).d < 0.8) return false
		for (const [[ax, az], [bx, bz]] of ways.at(x, z)) { const ex = bx - ax, ez = bz - az, l = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / l)); if (Math.hypot(x - ax - ex * t, z - az - ez * t) < 1.5) return false }
		return true
	}
	const lived = (x, z) => !houses || [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]].some(([a, b]) => { for (const P of houses(x + a - 6, z + b - 6, x + a + 6, z + b + 6)) if (wallBy(P, x + a, z + b).d < 9) return true; return false })

	yield; const told = grid(48); for (const [x, z] of mapped) told.put(x - 48, z - 48, x + 48, z + 48, 1)

	// every spot by a lane, in an order of its own
	const tries = Array.from({ length: 128 }, () => []), close = [], along = (P, hw, id, sort, r) => {
		for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], l = Math.hypot(P[i][0] - ax, P[i][1] - az); if (l < 4) continue; const ex = (P[i][0] - ax) / l, ez = (P[i][1] - az) / l
			for (let d = Math.min(l / 2, TRY / 2); d < l; d += told.at(ax + ex * d, az + ez * d).length ? 6 : TRY) for (const s of [1, -1]) { const x = ax + ex * d, z = az + ez * d; if (Math.hypot(x - centre[0], z - centre[1]) > far) continue; const lot = hash(x * 0.37 + s, z * 0.53); const by = told.at(x, z).length, t = lot < LOTS[sort] || by ? { x, z, tx: ex * s, tz: ez * s, hw, id, sort, r, rank: lot / LOTS[sort] } : null; if (by) close.push(t); if (lot < LOTS[sort]) tries[Math.floor(t.rank * 128)].push(t) } }
	}
	for (const m of doc.minor || []) { if (++work % 300 === 0) yield; along(m.p.map(c => proj(...c)), 2.2, -1, 'court') }
	for (const R of roads) if (!R.E && !R.r.m) { if (++work % 600 === 0) yield; if (R.r.n) along(R.P, R.hw, R.id, 'lane', R.r); else if (R.r.k >= KERBED) along(R.P, R.hw, R.id, 'street', R.r) }

	const place = (t, n, late) => {
		// behind the pavement of a street, at the edge of a lane
		const c = t.hw + 0.4 + DEEP + (t.sort === 'street' ? SIDEWALK_W[t.r.k] : 0), nx = t.tz, nz = -t.tx, x = t.x - nx * c, z = t.z - nz * c // the lane is on the side of n
		if (skip?.(x, z)) return null
		if (!late) for (const s of near.at(x, z)) if (Math.hypot(s.x - x, s.z - z) < APART) return null
		for (const P of fine.at(x, z)) if (wallBy(P, x, z).d < GRAND) return null
		if (!room(x, z, 0.12, t.id, 0) || !open(x, z) || !lived(x, z)) return null
		// how far it is free to both sides, and behind for a way to the house's door
		const inHouse = (px, pz) => { if (houses) for (const P of houses(px - 1, pz - 1, px + 1, pz + 1)) if (wallBy(P, px, pz).d < 0) return true; return false }
		const clear = u => { for (const b of [1, -1, 0]) { const px = x + t.tx * u + nx * b * DEEP, pz = z + t.tz * u + nz * b * DEEP; if (!room(px, pz, 0.12, t.id, 0) || !open(px, pz)) return false } return !inHouse(x + t.tx * u - nx * (DEEP + BEHIND), z + t.tz * u - nz * (DEEP + BEHIND)) }
		let wide = -1; while (wide <= n && clear((wide + 1) * PITCH / 2) && (wide < 0 || clear(-(wide + 1) * PITCH / 2))) wide++
		for (let k = Math.min(n, wide); k >= 2; k--) {
			const own = hash(x, z), bags = hash(z, k) < 0.55, tiles = k + (bags ? 1 : 0), H = tiles * PITCH / 2; if (tiles > wide) continue
			const old = t.sort === 'lane' ? hash(x, 7) < 0.7 : t.sort === 'court' && hash(x, 7) < 0.12, pad = !old, across = old && hash(z, 3) < 0.6, boxes = [], sacks = [], face = Math.atan2(nx, nz)
			const at = (u, v) => [x + t.tx * u + nx * v, z + t.tz * u + nz * v], first = bags && own < 0.5 ? 1 : 0, sort = Math.max(1, Math.round(k * 0.25 + hash(x, 9) - 0.5))
			for (let i = 0; i < k; i++) {
				const h = q => hash(x + i * 3.1, z + q), loose = old ? 0.3 : 0.08, [bx, bz] = at((i + first + 0.5) * PITCH - H + (h(1) - 0.5) * 0.12, (h(2) - 0.5) * (old ? 0.3 : 0.12))
				boxes.push({ x: bx, z: bz, turn: face + (across ? Math.PI / 2 : 0) + (h(3) - 0.5) * loose, kind: old ? (h(4) < 0.55 ? ZINC_OPEN : ZINC) : i >= k - sort ? ORANGE : h(4) < 0.3 ? GREEN_OPEN : GREEN })
			}
			if (bags) for (let i = 0, m = 1 + Math.floor(hash(x, 11) * 5); i < m; i++) { const h = q => hash(x + i * 5.3, z - q), [bx, bz] = at((first ? 0.5 : tiles - 0.5) * PITCH - H + (h(1) - 0.5) * 0.95, (h(2) - 0.5) * 1.1); sacks.push({ x: bx, z: bz, turn: h(3) * 6.28, size: 0.7 + 0.5 * h(4), tone: h(5) }) }
			const site = { x, z, nx, nz, tx: t.tx, tz: t.tz, y: pad ? PAD : t.sort === 'street' ? ROAD_Y[t.r.k] + 0.1 : YARD, pad, tiles, boxes, bags: sacks, card: bags && hash(x, 13) < 0.4 ? [...at((first ? 0.5 : tiles - 0.5) * PITCH - H, -0.45), face + 0.2 * (own - 0.5)] : null, mapped: late }
			sites.push(site); near.put(x - APART, z - APART, x + APART, z + APART, site); for (let i = 0; i < tiles; i++) put(...at((i + 0.5) * PITCH - H, 0), 1.1)
			return site
		}
		return null
	}
	const many = t => 2 + Math.floor(hash(t.x, t.z + 1) * 4) // 2 to 5
	// the mapped ones at the nearest lane's edge with room for them
	for (const [x, z] of mapped) {
		yield; if (sites.some(s => Math.hypot(s.x - x, s.z - z) < 18)) continue // one place mapped container by container
		for (const t of close.filter(t => Math.abs(t.x - x) < 50 && Math.abs(t.z - z) < 50).map(t => [Math.hypot(t.x - t.tz * (t.hw + 1.2) - x, t.z + t.tx * (t.hw + 1.2) - z), t]).filter(a => a[0] < 40).sort((a, b) => a[0] - b[0])) if (place(t[1], many(t[1]), true)) break
	}
	for (const L of tries) { L.sort((a, b) => a.rank - b.rank); yield; for (const t of L) { if (++work % 250 === 0) yield; place(t, many(t), false) } }
	return sites
}
