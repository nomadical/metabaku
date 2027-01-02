// Where the street lamps stand: every lamp of the road network on a post at the kerb, its lantern over the street. No three.js here:
// tested by scripts/test_furniture.mjs. Spaced by the street's rank; on one-way halves on the right, on two-way streets on both sides
// in turn, along the lanes of low houses always on one side: there the lamps hang on the poles that carry the wires (WIRES).
// A post keeps off every other carriageway, the houses, the trunks and the traffic lights: it moves along the street or over to the
// other side, and where there is no room at all there is no lamp. After 48 street photos of Baku, mostly of 2015; which street has
// which kind is a guess from its rank and its way to the centre.
import { hwOf, ROAD_Y } from './streetsCore.mjs?v=9'

// what a post is: GRAND a black cast column with gilt rings, BELLS a slimmer one with two bells, SCROLL a plain pole with two scrolled
// arms, LOOP a motorway's tall pole, TUBE a bent steel tube, POLE a wire pole with a lamp on a bracket
export const GRAND = 0, BELLS = 1, SCROLL = 2, LOOP = 3, TUBE = 4, POLE = 5
// of each: the lantern's height over the foot, its reach over the street from the post, the post's radius at the foot (m)
export const POSTS = [{ h: 6.5, out: 0.95, r: 0.24 }, { h: 5.6, out: 0.55, r: 0.15 }, { h: 7.3, out: 1.05, r: 0.12 }, { h: 9.7, out: 1.5, r: 0.16 }, { h: 7.2, out: 1.7, r: 0.1 }, { h: 5.7, out: 0.95, r: 0.14 }]
const SPACING = [26, 30, 34, 46], INNER = 2600, CELL = 24, MOVES = [0, 4, -4, 8, -8, 12, -12], SPAN = 62, MINOR_HW = 2.2, APART = 7 // m: the longest span of wire; a service lane's half width; no two posts closer
export const LANE_GAP = 34 // m between the wire poles of a lane

export function grid(size = CELL) {
	const G = new Map(), k = v => Math.floor(v / size), none = []
	return { put(x0, z0, x1, z1, o) { for (let i = k(x0); i <= k(x1); i++) for (let j = k(z0); j <= k(z1); j++) { const c = i * 65536 + j, L = G.get(c); if (L) L.push(o); else G.set(c, [o]) } }, at: (x, z) => G.get(k(x) * 65536 + k(z)) || none }
}
export const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v) }
// how far a point is from a house's outline (negative inside) and the nearest point of it
export function wallBy(P, x, z) {
	let d = Infinity, px = 0, pz = 0, inside = false
	for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
		const [ax, az] = P[j], [bx, bz] = P[i], ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))), qx = ax + ex * t, qz = az + ez * t, e = Math.hypot(x - qx, z - qz)
		if (e < d) { d = e; px = qx; pz = qz }
		if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside
	}
	return { d: inside ? -d : d, x: px, z: pz }
}

function ground(doc, proj, elev, areas) {
	const streets = grid(), corners = grid()
	const roads = doc.roads.map((r, id) => ({ r, id, hw: hwOf(r), E: elev?.of(r), P: r.p.map(([lon, lat]) => proj(lon, lat)) }))
	for (const { id, hw, E, P } of roads) {
		let u = 0
		for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], l = Math.hypot(bx - ax, bz - az); if (l > 0.01) streets.put(Math.min(ax, bx) - hw - 1, Math.min(az, bz) - hw - 1, Math.max(ax, bx) + hw + 1, Math.max(az, bz) + hw + 1, { id, hw, E, u, ax, az, ex: (bx - ax) / l, ez: (bz - az) / l, l }); u += l }
	}
	const at = ([lon, lat]) => proj(lon, lat)
	for (const m of doc.minor || []) { const P = m.p.map(at); for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], l = Math.hypot(bx - ax, bz - az); if (l > 0.01) streets.put(Math.min(ax, bx) - 3.2, Math.min(az, bz) - 3.2, Math.max(ax, bx) + 3.2, Math.max(az, bz) + 3.2, { id: -1, hw: MINOR_HW, E: null, u: 0, ax, az, ex: (bx - ax) / l, ez: (bz - az) / l, l }) } }
	for (const A of areas) { const X = A.map(p => p[0]), Z = A.map(p => p[1]); corners.put(Math.min(...X) - 0.5, Math.min(...Z) - 0.5, Math.max(...X) + 0.5, Math.max(...Z) + 0.5, A) }
	return { roads, streets, corners }
}

// The ground by the streets and what stands on it, for whatever is put up there (here the lamps, in signsCore.mjs signs and bus shelters).
// -> { roads, streets (a grid of their pieces), room(x, z, r, id of its own street, up), put(x, z, r) }
// shared: an empty object, the same for all who ask about the same streets: the ground is then sorted only once
export function bySide(doc, proj, { elev = null, houses = null, areas = [], off = [], shared = null } = {}) {
	const things = grid(8), { roads, streets, corners } = shared?.ground || ground(doc, proj, elev, areas)
	if (shared) shared.ground = { roads, streets, corners }
	for (const [x, z, r] of off) things.put(x - r - 0.3, z - r - 0.3, x + r + 0.3, z + r + 0.3, [x, z, r])
	// room for a post of radius r there, over a deck `up` high
	const room = (x, z, r, id, up) => {
		for (const s of streets.at(x, z)) { const dx = x - s.ax, dz = z - s.az, e = Math.max(0, Math.min(s.l, dx * s.ex + dz * s.ez)); if (Math.hypot(dx - s.ex * e, dz - s.ez * e) < s.hw + (s.id === id ? 0.1 : r + 0.15) && Math.abs((s.E ? s.E.h(s.u + e) : 0) - up) < 3) return false }
		for (const [tx, tz, tr] of things.at(x, z)) if ((up < 0.5 || tr === APART) && Math.hypot(tx - x, tz - z) < tr + r) return false // on a bridge only the other posts count
		if (up > 0.5) return true
		for (const A of corners.at(x, z)) if (wallBy(A, x, z).d < r + 0.1) return false
		if (houses) for (const P of houses(x - 1, z - 1, x + 1, z + 1)) if (wallBy(P, x, z).d < r + 0.05) return false
		return true
	}
	return { roads, streets, room, put: (x, z, r) => things.put(x - r, z - r, x + r, z + r, [x, z, r]) }
}

// doc: roads.json; elev: of(road) -> { h(u) } on bridges and ramps; skip(x, z): no lamps there, the place has its own; houses(x0, z0,
// x1, z1): outlines; areas: the asphalt of the junctions between the streets ([[x, z], ...] each); off: [[x, z, r], ...] what stands by the kerbs already.
// -> [{ x, z (the foot), hx, hz (the lantern), up (the deck's height), y (the foot's, over ground and deck), kind, k, dx, dz (towards the
// street), j (0.85..1.15, its brightness), next (the wire pole after it, or -1) }]
export function lampPosts(doc, proj, { elev = null, skip = null, houses = null, areas = [], off = [], centre = [0, 0], shared = null } = {}) {
	const { roads, room, put } = bySide(doc, proj, { elev, houses, areas, off, shared }), out = []
	let seed = 1
	const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
	for (const { r, id, hw, E, P } of roads) {
		const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
		const whole = L[L.length - 1], gap = r.n ? LANE_GAP : SPACING[r.k], own = hash(id, 3) < 0.5 ? 1 : -1; let d = rnd() * gap, n = 0, was = -1
		const at = d => { let i = 1; while (i < P.length - 1 && L[i] < d) i++; const l = L[i] - L[i - 1] || 1, t = (d - L[i - 1]) / l; return { x: P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, z: P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t, tx: (P[i][0] - P[i - 1][0]) / l, tz: (P[i][1] - P[i - 1][1]) / l } }
		for (; d < whole; d += gap, n++) {
			const j = 0.85 + rnd() * 0.3, side = r.n ? own : r.o ? 1 : n % 2 ? 1 : -1, c = at(d)
			if (skip?.(c.x, c.z)) { was = -1; continue }
			const inner = Math.hypot(c.x - centre[0], c.z - centre[1]) < INNER, kind = r.n ? POLE : r.k === 0 ? LOOP : r.k < 3 ? inner ? GRAND : SCROLL : inner ? BELLS : TUBE, K = POSTS[kind]
			let got = null
			for (const s of [side, -side]) { if (got || r.n && s !== side) break; for (const m of MOVES) {
				if (d + m < 0 || d + m > whole) continue
				const q = at(d + m), up = E ? Math.max(0, E.h(d + m)) : 0, dx = q.tz * s, dz = -q.tx * s // towards the street; the right of travel is (-tz, tx)
				for (const o of r.n ? [0.35, 0.16] : up > 0.5 ? [K.r + 0.15] : [K.r + 0.4, K.r + 0.2]) { const x = q.x - dx * (hw + o), z = q.z - dz * (hw + o); if (room(x, z, K.r, id, up)) { got = { x, z, hx: x + dx * K.out, hz: z + dz * K.out, up, y: r.n ? 0.24 : up > 0.5 ? ROAD_Y[r.k] : ROAD_Y[r.k] + 0.1, kind, k: r.k, dx, dz, j, next: -1 }; break } }
				if (got) break
			} }
			if (!got) { was = -1; continue }
			put(got.x, got.z, APART)
			if (kind === POLE) { if (was >= 0 && Math.hypot(out[was].x - got.x, out[was].z - got.z) < SPAN) out[was].next = out.length; was = out.length }
			out.push(got)
		}
	}
	return out
}
