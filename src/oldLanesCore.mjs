// The Old City's paving as it is, after some thirty street photos: streets with cars in dark basalt setts, pale limestone bands between
// the lane and the parked cars, raised limestone pavements with kerbs along the houses; the lanes in limestone slabs, in setts, or in
// setts with a walk of slabs down the middle. No three.js: scripts/test_old_lanes.mjs.
// Two things come of it: a map of a metre a cell that tells the ground's shader (streets.mjs, kind 4) which ways run by a spot and how far
// the next wall is, and the pavements themselves as geometry (drawn with oldStairs.mjs's stone).
// Guesses: which lane has which paving (by its width and a lot), where covers and grilles are, how wide a pavement in the open is.
import { rounded, KIND } from './oldStairsCore.mjs?v=2'

export const TYPE = { street: 1, setts: 2, slabs: 3, walk: 4 }
export const UP = 0.34 // m: a pavement's top over the bare ground (the lane lies at 0.21)
const FAR = 14, WALL = 4, KERB = 0.17, WIDE = 2.6, OPEN = 1.7, LEAST = 0.45, DS = 0.5
const lot = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + 7.3) * 43758.5453; return s - Math.floor(s) }
const within = (x, z, P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) s = !s } return s }
const off = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t) }

// roads, minor, paths: [{ p: [[x, z], …], hw, lane }] (hw: half a street to its kerb, lane: half of what is driven on), only the Old City's;
// ring: its outline; walls: rings of houses and monuments; taken(x, z): where something else is laid (the stairs). All in metres
// -> { map: { data (Int16, 4 a cell), w, h, rows, x0, z0, cx, cz }, ways, pos, nor, aux, idx, up(x, z) }
export function layLanes({ roads, minor, paths, ring, walls, ground, taken = () => false }) {
	const X = ring.map(p => p[0]), Z = ring.map(p => p[1]), x0 = Math.floor(Math.min(...X)) - 4, z0 = Math.floor(Math.min(...Z)) - 4, w = Math.ceil(Math.max(...X)) + 4 - x0, h = Math.ceil(Math.max(...Z)) + 4 - z0, cx = x0 + (w >> 1), cz = z0 + (h >> 1)
	const H = walls.filter(P => P.some(([x, z]) => x > x0 && z > z0 && x < x0 + w && z < z0 + h)), cm = v => Math.max(-32767, Math.min(32767, Math.round(v * 100)))
	// the walls' edges by squares of 8 m, for the looks across a lane
	const G = new Map(), E = H.flatMap(P => P.map((a, i) => [a, P[(i + 1) % P.length]])), gk = (i, j) => i * 4096 + j
	E.forEach(([a, b], e) => { for (let i = Math.floor((Math.min(a[0], b[0]) - x0) / 8); i <= Math.floor((Math.max(a[0], b[0]) - x0) / 8); i++) for (let j = Math.floor((Math.min(a[1], b[1]) - z0) / 8); j <= Math.floor((Math.max(a[1], b[1]) - z0) / 8); j++) { const k = gk(i, j), L = G.get(k); if (L) L.push(e); else G.set(k, [e]) } })
	const look = (x, z, nx, nz, far) => { // how far to a wall that way, or Infinity
		let t = Infinity; const S = new Set(), tx = x + nx * far, tz = z + nz * far
		for (let i = Math.floor((Math.min(x, tx) - x0) / 8); i <= Math.floor((Math.max(x, tx) - x0) / 8); i++) for (let j = Math.floor((Math.min(z, tz) - z0) / 8); j <= Math.floor((Math.max(z, tz) - z0) / 8); j++) for (const e of G.get(gk(i, j)) || []) S.add(e)
		for (const e of S) { const [[ax, az], [bx, bz]] = E[e], ex = bx - ax, ez = bz - az, D = nx * ez - nz * ex; if (Math.abs(D) < 1e-9) continue; const u = ((ax - x) * ez - (az - z) * ex) / D, v = ((ax - x) * nz - (az - z) * nx) / D; if (u > -0.05 && u <= far && v >= 0 && v <= 1) t = Math.min(t, u) }
		return t
	}
	// --- the ways and what each is paved with
	const ways = [], segs = []
	const add = (l, kind) => {
		const P = l.p, room = []; let u = 0
		for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue; const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L; for (let d = Math.min(1, L / 2); d < L; d += 3) { const x = a[0] + tx * d, z = a[1] + tz * d; room.push(Math.min(12, look(x, z, -tz, tx, 12)) + Math.min(12, look(x, z, tz, -tx, 12))) } }
		room.sort((a, b) => a - b); const wide = room[room.length >> 1] ?? 24, m = P[P.length >> 1], r = lot(Math.round(m[0] / 2), Math.round(m[1] / 2)), id = ways.length
		const type = kind === 'road' ? TYPE.street : kind === 'minor' ? TYPE.setts : wide < 5.5 ? (r < 0.55 ? TYPE.slabs : TYPE.walk) : r < 0.6 ? TYPE.setts : TYPE.slabs
		const way = { id, kind, type, wide, p: P, hw: l.hw || (kind === 'minor' ? 1.9 : 1.2), lane: l.lane || 1.6, seed: lot(id, 5) }; ways.push(way)
		for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue; segs.push({ a, b, L, u, way }); u += L }
	}
	for (const l of roads) add(l, 'road'); for (const l of minor) add(l, 'minor'); for (const l of paths) add(l, 'path')
	// --- the map: two nearest ways' stretches (1 + their number, 0: none), cm to the next wall (less than 0 under a roof); then the stretches, two cells each
	const per = Math.floor(w / 2), rows = Math.ceil(segs.length / per), data = new Int16Array(w * (h + rows) * 4), near = new Float32Array(w * h * 2).fill(1e3)
	for (let i = 0; i < w * h; i++) data[i * 4 + 2] = WALL * 100
	const cells = (a, b, r, f) => { for (let j = Math.max(0, Math.floor(Math.min(a[1], b[1]) - r - z0)); j <= Math.min(h - 1, Math.max(a[1], b[1]) + r - z0); j++) for (let i = Math.max(0, Math.floor(Math.min(a[0], b[0]) - r - x0)); i <= Math.min(w - 1, Math.max(a[0], b[0]) + r - x0); i++) f(j * w + i, x0 + i + 0.5, z0 + j + 0.5) }
	segs.forEach((s, n) => {
		const { a, b, way } = s, own = way.kind === 'road' ? way.hw : 0.9
		cells(a, b, FAR, (c, x, z) => { const d = off(x, z, ...a, ...b) - own; if (d > FAR - own) return; if (d < near[c * 2]) { near[c * 2 + 1] = near[c * 2]; data[c * 4 + 1] = data[c * 4]; near[c * 2] = d; data[c * 4] = n + 1 } else if (d < near[c * 2 + 1]) { near[c * 2 + 1] = d; data[c * 4 + 1] = n + 1 } })
		const k = (w * (h + Math.floor(n / per)) + n % per * 2) * 4
		data.set([cm(a[0] - cx), cm(a[1] - cz), cm(b[0] - cx), cm(b[1] - cz), way.type, cm(way.hw), cm(s.u / 10), Math.round(way.seed * 1000) * 10 + Math.min(9, Math.round((way.lane - 1) * 3))], k)
	})
	for (const [a, b] of E) cells(a, b, WALL, (c, x, z) => { const d = Math.round(off(x, z, ...a, ...b) * 100); if (d < data[c * 4 + 2]) data[c * 4 + 2] = d })
	// under a roof the distance is less than nothing, so that it runs on straight through the wall
	for (const P of H) { // a row at a time, between the walls it crosses
		const zs = P.map(p => p[1]); for (let j = Math.max(0, Math.floor(Math.min(...zs) - z0)); j <= Math.min(h - 1, Math.max(...zs) - z0); j++) {
			const z = z0 + j + 0.5, at = []; for (let i = 0, k = P.length - 1; i < P.length; k = i++) { const [a, b] = P[i], [c, d] = P[k]; if ((b > z) !== (d > z)) at.push((c - a) * (z - b) / (d - b) + a) } at.sort((a, b) => a - b)
			for (let q = 0; q + 1 < at.length; q += 2) for (let i = Math.max(0, Math.ceil(at[q] - x0 - 0.5)); i <= Math.min(w - 1, Math.floor(at[q + 1] - x0 - 0.5)); i++) { const c = (j * w + i) * 4 + 2; data[c] = -Math.abs(data[c]) }
		}
	}
	const roofed = (x, z) => { const i = Math.floor(x - x0), j = Math.floor(z - z0); return i >= 0 && j >= 0 && i < w && j < h && data[(j * w + i) * 4 + 2] < -40 }
	// --- the pavements along the streets
	const pos = [], nor = [], aux = [], idx = [], quads = new Map()
	const quad = (P, n, kind, seed, uv) => { const k = pos.length / 3, [a, b, , d] = P, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], turn = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2] < 0; P.forEach((p, i) => { pos.push(...p); nor.push(...n); aux.push(...uv[i], seed, kind) }); idx.push(...(turn ? [k, k + 2, k + 1, k, k + 3, k + 2] : [k, k + 1, k + 2, k, k + 2, k + 3])) }
	let length = 0
	const by = new Map(); segs.forEach(s => { const r = s.way.hw + 0.5; for (let i = Math.floor((Math.min(s.a[0], s.b[0]) - r) / 8); i <= Math.floor((Math.max(s.a[0], s.b[0]) + r) / 8); i++) for (let j = Math.floor((Math.min(s.a[1], s.b[1]) - r) / 8); j <= Math.floor((Math.max(s.a[1], s.b[1]) + r) / 8); j++) { const k = i * 65536 + j, L = by.get(k); if (L) L.push(s); else by.set(k, [s]) } })
	for (const way of ways) {
		if (way.kind !== 'road') continue
		const C = rounded(way.p, DS); let sAlong = 0; const F = C.map((p, i) => { const a = C[Math.max(0, i - 2)], b = C[Math.min(C.length - 1, i + 2)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (i) sAlong += Math.hypot(p[0] - C[i - 1][0], p[1] - C[i - 1][1]); return { x: p[0], z: p[1], t: [(b[0] - a[0]) / L, (b[1] - a[1]) / L], s: sAlong } })
		for (const k of [1, -1]) {
			let run = [], last = null
			const flush = () => { if (run.length > 4) lay(run, k, way); run = [] }
			for (const f of F) {
				const n = [-f.t[1] * k, f.t[0] * k], at = o => [f.x + n[0] * o, f.z + n[1] * o], d = look(f.x, f.z, n[0], n[1], way.hw + WIDE), out = d < Infinity ? d + 0.05 : way.hw + OPEN, q = at(way.hw + 0.3)
				const free = out - way.hw > LEAST && within(...q, ring) && ![0.1, 0.5, 0.9].some(m => taken(...at(way.hw + (out - way.hw) * m))) && !roofed(...q) &&
					!(by.get(Math.floor(q[0] / 8) * 65536 + Math.floor(q[1] / 8)) || []).some(s => s.way.kind === 'road' ? s.way !== way && off(...q, ...s.a, ...s.b) < s.way.hw + 0.4 : off(...q, ...s.a, ...s.b) < s.way.hw + 0.35 && Math.abs(((s.b[0] - s.a[0]) * f.t[0] + (s.b[1] - s.a[1]) * f.t[1]) / s.L) < 0.85)
				if (!free) { flush(); last = null; continue }
				const e = at(way.hw); if (last && (e[0] - last[0]) * f.t[0] + (e[1] - last[1]) * f.t[1] < 0.12) continue // the inner side of a bend
				last = e; run.push({ n, at, out, s: f.s, t: f.t })
			}
			flush()
		}
	}
	function lay(run, k, way) {
		const hw = way.hw, y = p => ground(...p) + UP, P = (r, o) => { const p = r.at(o); return [p[0], y(p), p[1]] }, seed = way.seed * 0.4 // under 0.45: no covers
		length += run.at(-1).s - run[0].s
		for (let i = 1; i < run.length; i++) {
			const A = run[i - 1], B = run[i], n = [-(A.n[0] + B.n[0]) / 2, 0, -(A.n[1] + B.n[1]) / 2], m = Math.max(1, Math.round((Math.max(A.out, B.out) - hw - KERB) / 0.8))
			const a = P(A, hw), b = P(B, hw), low = p => [p[0], p[1] - 0.45, p[2]]
			quad([a, b, low(b), low(a)], n, KIND.coping, seed, [[0, A.s], [0, B.s], [-0.45, B.s], [-0.45, A.s]])
			quad([a, b, P(B, hw + KERB), P(A, hw + KERB)], [0, 1, 0], KIND.coping, seed, [[0, A.s], [0, B.s], [KERB, B.s], [KERB, A.s]])
			for (let j = 0; j < m; j++) { const o = (r, q) => hw + KERB + Math.max(0.02, r.out - hw - KERB) * q / m; quad([P(A, o(A, j)), P(B, o(B, j)), P(B, o(B, j + 1)), P(A, o(A, j + 1))], [0, 1, 0], KIND.landing, seed, [[A.s, o(A, j) - hw - KERB], [B.s, o(B, j) - hw - KERB], [B.s, o(B, j + 1) - hw - KERB], [A.s, o(A, j + 1) - hw - KERB]]) }
			const Q = [A.at(hw), B.at(hw), B.at(B.out), A.at(A.out)], xs = Q.map(p => p[0]), zs = Q.map(p => p[1])
			for (let gi = Math.floor(Math.min(...xs) / 4); gi <= Math.floor(Math.max(...xs) / 4); gi++) for (let gj = Math.floor(Math.min(...zs) / 4); gj <= Math.floor(Math.max(...zs) / 4); gj++) { const g = gi + ',' + gj, L = quads.get(g); if (L) L.push(Q); else quads.set(g, [Q]) }
		}
		for (const [r, e] of [[run[0], -1], [run.at(-1), 1]]) { const a = P(r, hw), b = P(r, r.out); quad([a, b, [b[0], b[1] - 0.45, b[2]], [a[0], a[1] - 0.45, a[2]]], [r.t[0] * e, 0, r.t[1] * e], KIND.coping, seed, [[0, 0], [0, r.out - hw], [-0.45, r.out - hw], [-0.45, 0]]) }
	}
	// how much higher than the bare ground one stands there: a pavement's top, or 0
	const up = (x, z) => (quads.get(Math.floor(x / 4) + ',' + Math.floor(z / 4)) || []).some(Q => within(x, z, Q)) ? UP : 0
	return { map: { data, w, h, rows, x0, z0, cx, cz }, ways, segs, pos, nor, aux, idx, length, up }
}
// the Old City's ways out of data/roads.json. pt: to the scene's metres; inOld: streetsCore.mjs's oldCityTest(ring); hwOf, laneOf: half a street to its kerb, and half of what is driven on
export function oldWays(doc, pt, inOld, hwOf, laneOf) {
	const of = L => (L || []).filter(l => l.p.length > 1 && inOld(l)).map(l => ({ p: l.p.map(pt) }))
	return { roads: doc.roads.filter(l => l.p.length > 1 && inOld(l)).map(l => ({ p: l.p.map(pt), hw: hwOf(l) + 0.1, lane: laneOf(l) })), minor: of(doc.minor), paths: of((doc.paths || []).filter(p => !p.s)) }
}
