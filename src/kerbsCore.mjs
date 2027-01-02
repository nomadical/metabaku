// The pavements near the eye as they are built: kerbs of separate granite stones standing over the carriageway, slabs behind them,
// dropped at the zebras, earth round the trees, hatches, and gullies in the gutter. No three.js: kerbsWorker.mjs makes them, kerbs.mjs shows them.
// It works from how far a point is from the edge of everything asphalted (streets as streetsCore.mjs draws them, service lanes,
// rounded corners, gores): kerbs run where that is 0, whatever meets there. Made a square of the city (CELL) at a time.
// Guesses: which street has which paving (by its rank and a lot), where hatches and gullies are, which trees have a grille.
import { lanesOf, hwOf, kerbLaneOf, medianLimits, oldCityTest, SIDEWALK_W, ROAD_Y, MINOR_Y } from './streetsCore.mjs?v=9'
import { junctionAsphalt } from './gores.mjs?v=4'
import { Stretches, Rings, NumberSquares } from './stretches.mjs?v=1'
import { yards } from './yardsCore.mjs?v=2' // (each needs the other: nothing of either is used before both are read)

export const CELL = 48, TOP = 0.38, DROPPED = 0.02 // m: a square's side; the pavement over the bare ground; a dropped kerb over the road
export const KIND = { granite: 0, slab: 1, sett: 2, kerb: 3, iron: 4, earth: 5, hole: 6, worn: 7, soil: 8, apron: 9, concrete: 10, paver: 11, stair: 12, weed: 13, gas: 14 }
const Q = 0.25, KERB = 0.15, STONE = 1, GAP = 0.007, MEDIAN = 0.6, PIT = 0.5, RIM = 0.08, FIX = 200
const MINOR_HW = 2.2, IN = 0.3, FILL = [6.5, 6.5, 6.5, 3.2] // how far pavement runs in under a house's wall; a strip narrower than this (by the street's rank) between the two is paved as well
const LEAST = 0.6 // a house that stands in the drawn street itself (which is wider than the real one there) keeps this much pavement before it
export const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v) }
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v
export const step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }

// how far a point is outside a ring (negative: inside)
export function ring(x, z, P) {
	let c = false, d = Infinity
	for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
		const a = P[i], b = P[j], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), ex = x - a[0] - dx * t, ez = z - a[1] - dz * t
		d = Math.min(d, ex * ex + ez * ez); if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c
	}
	return c ? -Math.sqrt(d) : Math.sqrt(d)
}
export const boxOf = P => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, z] of P) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z) } return [a, b, c, d] }
export class Squares {
	constructor() { this.m = new Map() }
	put([x0, z0, x1, z1], pad, v) { for (let i = Math.floor((x0 - pad) / CELL); i <= Math.floor((x1 + pad) / CELL); i++) for (let j = Math.floor((z0 - pad) / CELL); j <= Math.floor((z1 + pad) / CELL); j++) { const k = i * 65536 + j, L = this.m.get(k); if (L) L.push(v); else this.m.set(k, [v]) } }
	at(i, j) { return this.m.get(i * 65536 + j) || [] }
}

// a stretch of street between two of its points. Seen from it: t along, s to the right of travel
export const along = (g, x, z) => (x - g.ax) * g.ux + (z - g.az) * g.uz
export const across = (g, x, z) => -(x - g.ax) * g.uz + (z - g.az) * g.ux
// how far outside its strip that reaches r to the right and l to the left; inner points of a street are rounded, its ends are cut off square
export function strip(g, x, z, r, l0, l1, round0, round1) {
	const t = along(g, x, z), s = across(g, x, z), k = clamp(t / g.l, 0, 1), w = s > 0 ? r : l0 + (l1 - l0) * k
	if (t < 0) return round0 ? Math.hypot(t, s) - w : Math.max(-t, Math.abs(s) - w)
	if (t > g.l) return round1 ? Math.hypot(t - g.l, s) - w : Math.max(t - g.l, Math.abs(s) - w)
	return Math.abs(s) - w
}

// doc: data/roads.json after clearPaving, with oldCity; elev: elevationProfiles; zones: rings paved by other modules; low: lines laid
// on the pavement at road height (bicycle lanes); green: { parks, plazas, avoid } for the yards and footpaths (yardsCore.mjs), none without it.
// -> { cell(i, j, { houses, trees, relief }) }, relief(x, z): the ground's height, for stairs
export function kerbs(doc, proj, elev, more) { return squares(layOut(doc, proj, elev, more)) }

// where everything is. Apart from squares(), whose cell() stays for good and would keep the whole street map with it
function layOut(doc, proj, elev, { zones = [], low = [], green = null } = {}) {
	const at = ([a, b]) => proj(a, b), inOld = oldCityTest(doc.oldCity), roads = doc.roads.filter(r => r.p.length > 1 && !inOld(r)), ends = new Map()
	const inner = medianLimits(roads, proj), middle = medianLimits(roads, proj, { middle: 2 * Math.max(...SIDEWALK_W) })
	const all = new Stretches(), asphalt = new NumberSquares(all, CELL), corners = new Rings(), areas = new NumberSquares(corners, CELL), zebras = new Squares(), flat = new Squares(), closed = new Squares()
	for (const r of roads) for (const c of [r.p[0], r.p[r.p.length - 1]]) { const k = c[0] + ',' + c[1]; ends.set(k, (ends.get(k) || 0) + 1) }
	for (const r of roads) for (const c of r.p.slice(1, -1)) { const k = c[0] + ',' + c[1]; if (ends.has(k)) ends.set(k, ends.get(k) + 2) }
	const lanes = [], marks = new Set((doc.crossings || []).map(c => c[0] + ',' + c[1])); let ways = 0
	for (const r of roads) {
		const P = r.p.map(at), hw = hwOf(r), up = !!elev?.of(r), walked = !r.n && !r.m && !up, sw = walked ? SIDEWALK_W[r.k] : 0, id = ways++, n = P.length
		// by rank: the avenues in granite, side streets in slabs or small setts, a street all alike
		const key = hash(Math.round(P[0][0] / 400), Math.round(P[0][1] / 400)), kind = r.k <= 1 ? KIND.granite : r.k === 2 ? (key < 0.6 ? KIND.granite : KIND.slab) : key < 0.45 ? KIND.slab : key < 0.8 ? KIND.sett : KIND.granite
		const way = { r: hw, sw, y: ROAD_Y[r.k], k: r.k, kind, id, lanes: lanesOf(r), n: !!r.n, up }
		const bend = i => i > 0 && i < n - 1, meets = i => ends.get(r.p[i][0] + ',' + r.p[i][1]) === 2; let u = 0
		for (let i = 1; i < n; i++) {
			const [ax, az] = P[i - 1], [bx, bz] = P[i], L = Math.hypot(bx - ax, bz - az); if (L < 0.01) continue
			const ux = (bx - ax) / L, uz = (bz - az) / L, parts = r.o && !r.n ? Math.max(1, Math.ceil(L / 10)) : 1
			const lefts = Array.from({ length: parts + 1 }, (_, k) => { const x = ax + (bx - ax) * k / parts, z = az + (bz - az) * k / parts, lw = Math.max(Math.min(hw, inner(r, x, z, ux, uz)), Math.min(hw, 1.5)); return [lw, clamp(middle(r, x, z, ux, uz) - lw, 0, sw)] })
			for (let k = 0; k < parts; k++) {
				const l = L / parts, g = { ax: ax + ux * l * k, az: az + uz * l * k, ux, uz, l, u: u + l * k, first: k > 0 || bend(i - 1), last: k < parts - 1 || bend(i) }
				g.pfirst = g.first || meets(i - 1); g.plast = g.last || meets(i)
				if (r.o && !r.n) { g.l0 = lefts[k][0]; g.l1 = lefts[k + 1][0]; g.p0 = lefts[k][1]; g.p1 = lefts[k + 1][1] } // elsewhere the left is as the right
				g.narrow = sw > 0 && r.o && Math.max(g.p0, g.p1) < 0.75 // the strip between two halves: laid as kerbs alone
				asphalt.put(boxOf([[g.ax, g.az], [g.ax + ux * l, g.az + uz * l]]), hw + sw + 2, all.add(way, g)); if (r.n && !up) lanes.push(all.length - 1)
			}
			if (walked) for (const e of i === 1 ? [0, 1] : [1]) { const c = r.p[i - 1 + e]; if (marks.has(c[0] + ',' + c[1])) { const q = P[i - 1 + e]; zebras.put([q[0], q[1], q[0], q[1]], hw + 8, { x: q[0], z: q[1], ux, uz, reach: hw + sw + 2, y: ROAD_Y[r.k] + DROPPED }) } }
			u += L
		}
	}
	const level = roads.filter(r => !elev?.of(r)), minor = (doc.minor || []).filter(m => m.p.length > 1 && !inOld(m))
	for (const m of minor) { const P = m.p.map(at), way = { r: MINOR_HW, sw: 0, y: MINOR_Y, k: 4, id: ways++, n: true }; let u = 0; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], l = Math.hypot(bx - ax, bz - az); if (l < 0.01) continue; const g = { ax, az, ux: (bx - ax) / l, uz: (bz - az) / l, l, u, first: i > 1, last: i < P.length - 1 }; asphalt.put(boxOf([P[i - 1], P[i]]), MINOR_HW + 2, all.add(way, g)); lanes.push(all.length - 1); u += l } }
	for (const P of junctionAsphalt(level, proj, hwOf, doc.minor || [], kerbLaneOf)) if (P.length > 2) areas.put(boxOf(P), 2, corners.add(P))
	for (const P of zones) closed.put(boxOf(P), 2, P)
	if (doc.oldCity) { const P = doc.oldCity.slice(0, -1).map(at); closed.put(boxOf(P), 2, P) }
	for (const P of low) for (let i = 1; i < P.length; i++) flat.put(boxOf([P[i - 1], P[i]]), 3, [P[i - 1], P[i]])

	const Y = green && yards(doc, at, elev, inOld, all, lanes, green)
	for (const q of [all, asphalt, corners, areas]) q.fit()
	return { all, corners, asphalt, areas, zebras, flat, closed, Y }
}

function squares({ all, corners, asphalt, areas, zebras, flat, closed, Y }) {
	function cell(ci, cj, { houses = [], trees = [], relief = null } = {}) {
		all.forget(); corners.forget(); const X0 = ci * CELL, Z0 = cj * CELL, S = asphalt.at(ci, cj), W = S.filter(g => g.sw > 0); if (!W.length && !Y?.any(ci, cj)) return null
		for (const P of houses) P.box = boxOf(P)
		const A = areas.at(ci, cj), B = [...closed.at(ci, cj).map(P => [P, 0, boxOf(P)]), ...houses.map(P => [P, IN, boxOf(P)])], Zb = zebras.at(ci, cj), F = flat.at(ci, cj)
		const road = (x, z) => { const d = black(x, z); return d < LEAST && houses.length ? Math.max(d, bare(x, z) < 0 ? LEAST - wall(x, z) : -1e3) : d }
		const black = (x, z) => { let d = 1e3; for (const g of S) d = Math.min(d, strip(g, x, z, g.r, g.l0, g.l1, g.first, g.last)); for (const P of A) d = Math.min(d, ring(x, z, P) - 0.04); return d }
		const own = (g, x, z) => { const s = across(g, x, z); return Math.abs(s) - (s > 0 ? g.r : g.l0 + (g.l1 - g.l0) * clamp(along(g, x, z) / g.l, 0, 1)) }
		const wall = (x, z) => { let d = 9; for (const P of houses) { const b = P.box; if (x > b[0] - 4 && z > b[1] - 4 && x < b[2] + 4 && z < b[3] + 4) d = Math.min(d, Math.max(0, ring(x, z, P))) } return d }
		// the pavements' own reach (and on to a wall close behind), and which street's a place is
		const paved = (x, z) => { const d = bare(x, z); if (d <= 0 || d > 6.5 || !houses.length) return d; const f = FILL[whose(x, z).k]; return d > f ? d : Math.min(d, (d + wall(x, z) - f) / 2) }
		const bare = (x, z) => { let d = 1e3; for (const g of W) d = Math.min(d, strip(g, x, z, g.r + g.sw, g.narrow ? g.l0 - 1 : g.l0 + g.p0, g.narrow ? g.l1 - 1 : g.l1 + g.p1, g.pfirst, g.plast)); return d }
		const whose = (x, z) => { let b = null, m = 1e3; for (const g of W) { const t = along(g, x, z), d = Math.max(0, own(g, x, z)) + Math.max(0, -t, t - g.l) * 1.5; if (d < m) { m = d; b = g } } return b }
		const shut = (x, z) => { let d = -1e3; for (const [P, by, b] of B) { if (x < b[0] - 2 || z < b[1] - 2 || x > b[2] + 2 || z > b[3] + 2) { d = Math.max(d, -2); continue } d = Math.max(d, -ring(x, z, P) - by) } return d }
		const pits = []
		for (const [x, z] of trees) { const f = road(x, z); if (f < 0.2 || paved(x, z) > -0.35 || shut(x, z) > -PIT - 0.1) continue; const g = whose(x, z), side = across(g, x, z) > 0 ? 1 : -1, by = Math.max(0, KERB + PIT + 0.06 - f), px = x - g.uz * side * by, pz = z + g.ux * side * by; if (by < PIT - 0.15 && !pits.some(p => Math.hypot(p.x - px, p.z - pz) < 1.3)) pits.push({ x: px, z: pz, ux: g.ux, uz: g.uz, k: g.k }) }
		const pit = (x, z) => { let d = 1e3; for (const p of pits) { const a = x - p.x, b = z - p.z; if (Math.abs(a) > 2 || Math.abs(b) > 2) continue; d = Math.min(d, Math.max(Math.abs(a * p.ux + b * p.uz), Math.abs(b * p.ux - a * p.uz)) - PIT) } return d }
		// < 0: slabs here. why: 0 the kerb's back, 1 the far edge, 2 a house, another module's paving, a tree
		let why = 0
		const slabs = (x, z) => { const a = KERB - road(x, z), b = paved(x, z), c = Math.max(shut(x, z), -pit(x, z)); why = a >= b && a >= c ? 0 : b >= c ? 1 : 2; return Math.max(a, b, c) }
		const sunk = (x, z, f) => { // how much of the way down to the road, and that road's height
			let k = 0, y = 0; for (const c of Zb) { const a = x - c.x, b = z - c.z; if (Math.abs(-a * c.uz + b * c.ux) > c.reach) continue; const v = (1 - step(1.7, 2.8, Math.abs(a * c.ux + b * c.uz))) * (1 - step(0.2, 1.6, f)); if (v > k) { k = v; y = c.y } }
			for (const [a, b] of F) { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), v = 1 - step(1, 1.8, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); if (v > k) { k = v; y = 0.31 } }
			return k ? TOP - (TOP - y) * k : TOP
		}
		const near = Zb.length || F.length, height = (x, z) => near ? sunk(x, z, Math.max(0, road(x, z))) : TOP

		const out = { pos: [], nor: [], aK: [], aT: [], idx: [] }, N8 = v => Math.round(clamp(v, -1, 1) * 127)
		const vert = (x, y, z, nx, ny, nz, u, a, kind, shade, tx = 1, tz = 0) => { out.pos.push(x - X0, y, z - Z0); out.nor.push(N8(nx), N8(ny), N8(nz), 127); out.aK.push(u, a, kind, shade); out.aT.push(N8(tx), N8(tz), 0, 0); return out.pos.length / 3 - 1 }
		const quad = (a, b, c, d) => out.idx.push(a, b, c, a, c, d)
		// a flat-faced quad by its corners, counterclockwise from outside
		const face = (P, kind, shade, t) => { const [a, b, c] = P, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1; quad(...P.map(p => vert(...p, n[0] / l, n[1] / l, n[2] / l, p[0], p[2], kind, shade, ...(t || [])))) }
		// a block lying along (ux, uz): half its length and width, from y0 to y1, open below
		const block = (x, z, ux, uz, hl, hw, y0, y1, kind, shade) => { const p = (a, b, y) => [x + ux * a - uz * b, y, z + uz * a + ux * b], C = [[-hl, -hw], [-hl, hw], [hl, hw], [hl, -hw]], T = [ux, uz]; face(C.map(([a, b]) => p(a, b, y1)), kind, shade, T); for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4]; face([p(...a, y0), p(...b, y0), p(...b, y1), p(...a, y1)], kind, shade * 0.85, T) } }

		// what lies where field < 0: whole square metres, quarter-metre pieces cut along its edges; lay(P) puts one down. Gives the
		// edges joined into lines, what is laid to the left of each as the map is read, parted where why() changes. level: may this metre stay whole
		const M = CELL, heights = new Uint8Array((2 * M + 1) ** 2), K = p => Math.round((p[0] - X0) * 2000) * 200003 + Math.round((p[1] - Z0) * 2000)
		function march(field, lay, { level = () => true, why = () => 0, steep = 0.75 } = {}) {
			const links = new Map()
			for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) {
				const x = X0 + i, z = Z0 + j, c = field(x + 0.5, z + 0.5); if (c > steep) continue
				const plain = level(x, z)
				if (c < -steep && plain) { lay([[x, z], [x, z + 1], [x + 1, z + 1], [x + 1, z]]); continue }
				const n = 1 / Q, V = new Float64Array((n + 1) ** 2); for (let a = 0; a <= n; a++) for (let b = 0; b <= n; b++) V[a * (n + 1) + b] = field(x + a * Q, z + b * Q)
				if (plain && V.every(v => v < 0)) { lay([[x, z], [x, z + 1], [x + 1, z + 1], [x + 1, z]]); continue }
				for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
					const C = [[a, b], [a, b + 1], [a + 1, b + 1], [a + 1, b]], v = C.map(([p, q]) => V[p * (n + 1) + q]); if (v.every(w => w >= 0)) continue
					const P = [], cut = []
					for (let q = 0; q < 4; q++) { const r = (q + 1) % 4, p0 = C[q], p1 = C[r], at = p => [x + p[0] * Q, z + p[1] * Q]; if (v[q] < 0) P.push(at(p0)); if ((v[q] < 0) !== (v[r] < 0)) { // from the same end whichever side it is seen from
						const flip = p0[0] > p1[0] || p0[1] > p1[1], [e, f, ve, vf] = flip ? [p1, p0, v[r], v[q]] : [p0, p1, v[q], v[r]], k = ve / (ve - vf), h = [x + (e[0] + (f[0] - e[0]) * k) * Q, z + (e[1] + (f[1] - e[1]) * k) * Q]; P.push(h); cut.push([h, v[q] < 0]) } }
					if (P.length > 2) lay(P)
					if (cut.length === 2) { const from = cut.find(c => c[1])[0], to = cut.find(c => !c[1])[0]; field((from[0] + to[0]) / 2, (from[1] + to[1]) / 2); links.set(K(from), { from, to, why: why() }) }
				}
			}
			const starts = new Set(links.keys()); for (const l of links.values()) starts.delete(K(l.to))
			const lines = [], follow = k => { let l = links.get(k); if (!l) return; let L = { P: [l.from], why: l.why }; while (l) { links.delete(k); if (l.why !== L.why) { if (L.P.length > 1) lines.push(L); L = { P: [l.from], why: l.why } } L.P.push(l.to); k = K(l.to); l = links.get(k) } if (L.P.length > 1) lines.push(L) }
			for (const k of starts) follow(k); while (links.size) follow(links.keys().next().value)
			return lines
		}
		// the slabs
		const lay = P => { let x = 0, z = 0; for (const p of P) { x += p[0] / P.length; z += p[1] / P.length } const g = whose(x, z), s = across(g, x, z) > 0 ? 1 : -1, v = P.map(([px, pz]) => vert(px, height(px, pz), pz, 0, 1, 0, g.u + along(g, px, pz), own(g, px, pz), g.kind, 1, g.ux, g.uz)); for (let i = 2; i < v.length; i++) out.idx.push(v[0], v[i - 1], v[i]) }
		const lines = march(slabs, lay, { level: (x, z) => !near || sunk(x + 0.5, z + 0.5, 0) === TOP && [0, 1, 2, 3].every(q => sunk(x + q % 2, z + (q >> 1), 0) === TOP), why: () => why })
		// points that say nothing go
		const thin = (P, tol) => { const keep = [0], go = (a, b) => { let m = tol, at = -1; const dx = P[b][0] - P[a][0], dz = P[b][1] - P[a][1], l = Math.hypot(dx, dz); for (let i = a + 1; i < b; i++) { const ex = P[i][0] - P[a][0], ez = P[i][1] - P[a][1], d = l > 1e-6 ? Math.abs(ex * dz - ez * dx) / l : Math.hypot(ex, ez); if (d > m) { m = d; at = i } } if (at > 0) { go(a, at); go(at, b) } else keep.push(b) }; go(0, P.length - 1); return keep.map(i => P[i]) }
		const gutter = { pos: [], a: [], idx: [] }; let kerbM = 0
		const roadY = (x, z) => { let y = 0, d = 0.6; for (const g of S) { if (g.up) continue; const e = strip(g, x, z, g.r, g.l0, g.l1, g.first, g.last); if (e < 0.02) { y = Math.max(y, g.y); d = -1 } else if (e < d && d > 0) { d = e; y = g.y } } return y || MINOR_Y }
		// stones along a line of their backs, their faces `deep` to the right of it
		function stones(P, deep, { dirt = true, gully = true, kind = KIND.kerb, y: topOf = height, raise = 0, tone = null, floor = null } = {}) {
			P = thin(P, 0.012); { const L = [P[0]]; for (const p of P.slice(1)) { const q = L[L.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 0.08) L.push(p); else if (p === P[P.length - 1]) L.length > 1 ? L[L.length - 1] = p : L.push(p) } P = L } // no slivers
			let prev = null
			for (let i = 1; i < P.length; i++) {
				const [ax, az] = P[i - 1], [bx, bz] = P[i], L = Math.hypot(bx - ax, bz - az); if (L < 0.03) continue
				const ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux, n = Math.max(1, Math.round(L / STONE)); kerbM += L // n: to the road
				const open = (q, e) => { if (!q) return 0; const c = q[0] * ux + q[1] * uz, s = (q[0] * uz - q[1] * ux) * e; return c < -0.5 ? 0 : s / (1 + c) * deep } // mitred into the next
				const next = P[i + 1] && Math.hypot(P[i + 1][0] - bx, P[i + 1][1] - bz) > 0.02 ? [(P[i + 1][0] - bx), (P[i + 1][1] - bz)] : null; if (next) { const l = Math.hypot(...next); next[0] /= l; next[1] /= l }
				const most = Math.max(-0.15, -0.8 * (L / n / 2 - GAP)), m0 = clamp(open(prev, -1), most, 0.15), m1 = clamp(open(next, 1), most, 0.15)
				for (let k = 0; k < n; k++) {
					const t0 = L * k / n, t1 = L * (k + 1) / n, e0 = k ? 0 : m0, e1 = k < n - 1 ? 0 : m1, cx = ax + ux * (t0 + t1) / 2, cz = az + uz * (t0 + t1) / 2, r = hash(Math.round(cx * 10), Math.round(cz * 10)), shade = (0.84 + 0.3 * r) * (tone ? tone(Math.round((Math.abs(ux) > Math.abs(uz) ? cx : cz) / STONE)) : 1), off = (hash(r * 91) - 0.5) * 0.007, out2 = (hash(r * 57) - 0.5) * 0.008
					const ya = topOf(ax + ux * t0 + nx * deep * 0.5, az + uz * t0 + nz * deep * 0.5) + 0.004 + off, yb = topOf(ax + ux * t1 + nx * deep * 0.5, az + uz * t1 + nz * deep * 0.5) + 0.004 + off, F = deep + out2
					// across: its back, the top's two edges, the worn corner, the face down to the gutter
					const R = [...(raise ? [[0, -raise - 0.01, -1, 0.1], [0, -0.004, -0.8, 0.5]] : []), [0, 0, 0, 1], [F - 0.03, 0, 0, 1], [F - 0.009, -0.008, 0.55, 0.83], [F, -0.03, 0.97, 0.24], [F + 0.006, -9, 0.99, 0.1]], row = (t, e, y, g) => R.map(([o, d, no, nu]) => vert(ax + ux * (t + e * o / deep + g) + nx * o, d < -1 ? 0.15 : y + d, az + uz * (t + e * o / deep + g) + nz * o, nx * no, nu, nz * no, t, o, kind, d < -1 ? shade * 0.5 : shade, ux, uz))
					const a = row(t0, -e0, ya, GAP / 2), b = row(t1, e1, yb, -GAP / 2); for (let q = 0; q < R.length - 1; q++) quad(a[q], a[q + 1], b[q + 1], b[q])
					// what is seen down the joint
					{ const J = [[0, -0.012], [deep - 0.012, -0.012], [deep - 0.008, -9]], jr = (g, y) => J.map(([o, d]) => vert(ax + ux * (t1 + g) + nx * o, d < -1 ? 0.15 : y + d, az + uz * (t1 + g) + nz * o, 0, 1, 0, 0, 0, KIND.hole, 0.35)), p = jr(-GAP, yb), q = jr(GAP, yb); for (let w = 0; w < 2; w++) quad(p[w], p[w + 1], q[w + 1], q[w]) }
					if (dirt) {
						const y = (floor ?? roadY(cx + nx * (deep + 0.3), cz + nz * (deep + 0.3))) + 0.012, c = gutter.pos.length / 3
						for (const [t, e] of [[t0, -e0], [t1, e1]]) for (const [o, a] of [[deep - 0.01, 1], [deep + 0.14, 0.75], [deep + 0.6, 0]]) { gutter.pos.push(ax + ux * (t + e * o / deep) + nx * o - X0, y, az + uz * (t + e * o / deep) + nz * o - Z0); gutter.a.push(a) }
						gutter.idx.push(c, c + 1, c + 4, c, c + 4, c + 3, c + 1, c + 2, c + 5, c + 1, c + 5, c + 4)
						if (gully && n > 4 && k > 0 && k < n - 1 && Math.floor((t0 + hash(Math.round(ax), Math.round(az)) * 30) / 34) !== Math.floor((t1 + hash(Math.round(ax), Math.round(az)) * 30) / 34) && ya > y + 0.06) grate(cx + nx * (deep + 0.2), cz + nz * (deep + 0.2), ux, uz, y)
					}
				}
				prev = [ux, uz]
			}
		}
		// a gully's cast-iron grate, in the gutter
		function grate(x, z, ux, uz, y) {
			const p = (a, b) => [x + ux * a - uz * b, z + uz * a + ux * b]; face([[-0.27, -0.17], [-0.27, 0.17], [0.27, 0.17], [0.27, -0.17]].map(([a, b]) => { const [X, Z] = p(a, b); return [X, y + 0.002, Z] }), KIND.hole, 0.12)
			for (const s of [-1, 1]) { block(...p(0, s * 0.175), ux, uz, 0.3, 0.025, y - 0.03, y + 0.014, KIND.iron, 0.9); block(...p(s * 0.28, 0), ux, uz, 0.025, 0.15, y - 0.03, y + 0.014, KIND.iron, 0.9) }
			for (let i = -4; i <= 4; i++) block(...p(i * 0.055, 0), ux, uz, 0.013, 0.15, y - 0.01, y + 0.01, KIND.iron, 1)
		}
		// a round manhole cover: its ring, and raised squares on the lid
		function manhole(x, z, y, turn) {
			const n = 20, c = Math.cos(turn), s = Math.sin(turn), p = (r, i) => [x + Math.cos(i / n * Math.PI * 2) * r, z + Math.sin(i / n * Math.PI * 2) * r], ringOf = (r0, y0, r1, y1, kind, shade) => { for (let i = 0; i < n; i++) { const a = p(r0, i), b = p(r0, i + 1), d = p(r1, i), e = p(r1, i + 1); face([[d[0], y1, d[1]], [a[0], y0, a[1]], [b[0], y0, b[1]], [e[0], y1, e[1]]].reverse(), kind, shade) } }
			ringOf(0.41, y + 0.001, 0.395, y + 0.012, KIND.iron, 0.8); ringOf(0.395, y + 0.012, 0.325, y + 0.012, KIND.iron, 0.95); ringOf(0.325, y + 0.002, 0.312, y + 0.002, KIND.hole, 0.2)
			const m = vert(x, y + 0.006, z, 0, 1, 0, x, z, KIND.iron, 0.72), w = Array.from({ length: n }, (_, i) => { const q = p(0.312, i); return vert(q[0], y + 0.006, q[1], 0, 1, 0, q[0], q[1], KIND.iron, 0.72) }); w.forEach((v, i) => out.idx.push(m, w[(i + 1) % n], v))
			for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (Math.hypot(i, j) < 3.5) block(x + (i * c - j * s) * 0.082, z + (i * s + j * c) * 0.082, c, s, 0.028, 0.028, y + 0.004, y + 0.013, KIND.iron, 1)
		}
		const skirt = (P, { y: topOf = height, low = 0.02, kind = KIND.kerb, shade = 0.7 } = {}) => { P = thin(P, 0.03); for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], ya = topOf(...a), yb = topOf(...b), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 0.02) face([[a[0], low, a[1]], [a[0], ya, a[1]], [b[0], yb, b[1]], [b[0], low, b[1]]].reverse(), kind, shade, [(b[0] - a[0]) / l, (b[1] - a[1]) / l]) } }
		for (const L of lines) if (L.why === 0) stones(L.P, KERB); else if (L.why === 1) skirt(L.P)
		const mine = (x, z) => x >= X0 && x < X0 + CELL && z >= Z0 && z < Z0 + CELL, clear = (x, z, self) => { for (const g of S) if (g.id !== self && strip(g, x, z, g.r, g.l0, g.l1, g.first, g.last) < 0.25) return false; for (const P of A) if (ring(x, z, P) < 0.1) return false; return shut(x, z) < -0.3 }
		for (const g of W) {
			// between the halves of an avenue: a kerb each, back to back
			if (g.narrow && Math.min(g.p0, g.p1) > 0.1) { const n = Math.max(1, Math.round(g.l)); for (let i = 0; i < n; i++) { const q = k => { const t = g.l * k / n, o = -(g.l0 + (g.l1 - g.l0) * k / n), p = g.p0 + (g.p1 - g.p0) * k / n; return [g.ax + g.ux * t - g.uz * (o - p), g.az + g.uz * t + g.ux * (o - p), p] }, a = q(i), b = q(i + 1), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if (mine(x, z) && clear(x, z, g.id) && !(near && sunk(x, z, 0) < TOP - 0.02)) stones([a, b], Math.min(a[2], b[2]), { gully: false }) } }
			// manholes in the carriageway, hatches in the pavement
			for (let u = Math.ceil(g.u / 43); u * 43 < g.u + g.l; u++) { const r = hash(g.id, u), t = u * 43 - g.u, o = (r < 0.5 ? -1 : 1) * Math.min(g.l0, g.r) * 0.45, x = g.ax + g.ux * t - g.uz * o, z = g.az + g.uz * t + g.ux * o; if (r < 0.8 && mine(x, z) && shut(x, z) < -0.3) manhole(x, z, roadY(x, z) + 0.004, r * 9) }
			for (let u = Math.ceil(g.u / 61); u * 61 < g.u + g.l; u++) { const r = hash(g.id * 3, u), t = u * 61 - g.u, o = (r < 0.5 ? -1 : 1), d = o > 0 ? g.r : g.l0, w = o > 0 ? g.sw : g.p0, x = g.ax + g.ux * t - g.uz * o * (d + w * 0.55), z = g.az + g.uz * t + g.ux * o * (d + w * 0.55); if (w > 2 && mine(x, z) && slabs(x, z) < -0.6 && height(x, z) === TOP) { const y = TOP; block(x, z, g.ux, g.uz, 0.36, 0.3, y - 0.01, y + 0.003, KIND.hole, 0.3); block(x, z, g.ux, g.uz, 0.345, 0.285, y - 0.01, y + 0.007, KIND.iron, 0.75); for (let i = -4; i <= 4; i++) block(x + g.ux * i * 0.072, z + g.uz * i * 0.072, g.ux, g.uz, 0.012, 0.24, y, y + 0.012, KIND.iron, 1) } }
		}
		for (const p of pits) {
			if (!mine(p.x, p.z)) continue
			const y = height(p.x, p.z), at = (a, b) => [p.x + p.ux * a - p.uz * b, p.z + p.uz * a + p.ux * b], r = hash(Math.round(p.x * 5), Math.round(p.z * 5)), e = PIT + 0.012, f = e - RIM / 2
			for (const s of [-1, 1]) { block(...at(0, s * f), p.ux, p.uz, e, RIM / 2, y - 0.12, y + 0.012, KIND.kerb, 0.9 + 0.1 * r); block(...at(s * f, 0), p.ux, p.uz, RIM / 2, e - RIM, y - 0.12, y + 0.012, KIND.kerb, 0.86 + 0.1 * r) }
			const i = e - RIM, n = 4, V = []; for (let a = 0; a <= n; a++) for (let b = 0; b <= n; b++) { const [x, z] = at((a / n * 2 - 1) * i, (b / n * 2 - 1) * i), edge = a % n && b % n; V.push(vert(x, y - 0.05 + (edge ? 0.035 * hash(a + r * 7, b) : -0.01), z, 0, 1, 0, x, z, KIND.earth, 0.9 + 0.2 * hash(a, b + r), p.ux, p.uz)) }
			for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const q = a * (n + 1) + b; quad(V[q], V[q + 1], V[q + n + 2], V[q + n + 1]) }
			if (p.k <= 2 && r < 0.45) for (let q = -5; q <= 5; q++) for (const s of [-1, 1]) { const from = Math.abs(q * 0.074) < 0.2 ? 0.2 : 0; block(...at(q * 0.074, s * (from + i) / 2), p.ux, p.uz, 0.016, (i - from) / 2, y - 0.02, y + 0.008, KIND.iron, 0.9) } // a cast-iron grille round the trunk
		}
		for (let i = 0; i <= 2 * M; i++) for (let j = 0; j <= 2 * M; j++) { const x = X0 + i / 2, z = Z0 + j / 2, f = road(x, z); if (f > 0 && paved(x, z) < 0) heights[i * (2 * M + 1) + j] = Math.round((near ? sunk(x, z, f) : TOP) * FIX) }
		if (Y?.any(ci, cj)) for (const [k, y] of Y.make(ci, cj, { X0, Z0, out, vert, quad, face, block, march, thin, stones, skirt, manhole, gutter, shut, mine, S, A, paved, houses, relief })) { const i = Math.floor(k / 1000), j = k % 1000, n = i * (2 * M + 1) + j; heights[n] = Math.max(heights[n], Math.round(Math.min(1.25, y) * FIX)) }
		if (!out.idx.length) return null
		return { i: ci, j: cj, pos: new Float32Array(out.pos), nor: new Int8Array(out.nor), aK: new Float32Array(out.aK), aT: new Int8Array(out.aT), idx: new Uint32Array(out.idx), gutter: { pos: new Float32Array(gutter.pos), a: new Float32Array(gutter.a), idx: new Uint32Array(gutter.idx) }, heights, pits: pits.length, kerb: kerbM }
	}
	return { cell }
}
// the pavement's height over the bare ground at a point of a square, 0 where there is none
export const heightAt = (c, x, z) => { const n = 2 * CELL + 1, i = Math.round((x - c.i * CELL) * 2), j = Math.round((z - c.j * CELL) * 2); return i < 0 || j < 0 || i >= n || j >= n ? 0 : c.heights[i * n + j] / FIX }
