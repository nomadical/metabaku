// The yards and footpaths near the eye, made with the pavements, a square at a time (kerbsCore.mjs gives the tools; no three.js).
// After 40 street photos of Baku, mostly of 2015 (reference only):
//   the lanes between low houses (OSM living_street): one worn surface from wall to wall, no kerb; repairs, covers, dust and weeds at
//   the walls' feet; gas pipes on posts along the walls;
//   the courts of the blocks (OSM service): concrete kerbs, some painted, trodden earth with dry grass behind them, a concrete apron
//   along the houses;
//   paths: in parks small grey setts between granite edgings a little proud of them, elsewhere concrete slabs; stairs with real steps.
// Guesses: which lane has kerbs and which are painted, on which side the pipe runs, where covers and weeds are, how many steps a stair has.
import { across, along, boxOf, clamp, hash, ring, Squares, step, strip, CELL, KIND, TOP } from './kerbsCore.mjs?v=3'
import { NumberSquares } from './stretches.mjs?v=1'

export const YARD = 0.25, PATH = 0.2, PATH_HW = 1.2, RISE = 0.15 // m over the bare ground: a yard's surface, a path's; half a path; a stair's riser
// FRONT: how far a house's relief front stands out of its outline
const MINOR_K = 4, STAIR_HW = 1.65, FAR = 6.5, EDGE = 0.12, KERB = 0.15, APRON = 0.9, OWN = 8, WALL_IN = 0.3, FRONT = 0.3, OFF = 1e3
// a smooth random value, 0..1
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v }

// all: the stretches of the city (stretches.mjs), to which the paths are added; lanes: the numbers of those of living streets and service lanes; parks, plazas, avoid (pitches, playgrounds, ponds): rings in metres; models:
// outlines of the buildings with a model of their own, which often has its own forecourt: nothing but the lanes as they are within OWN metres
export function yards(doc, at, elev, inOld, all, lanes, { parks = [], plazas = [], avoid = [], models = [] } = {}) {
	const near = new NumberSquares(all, CELL), ways = new NumberSquares(all, CELL), green = new Squares(), shutIn = new Squares()
	for (const i of lanes) { const g = all.make(i); near.put(boxOf([[g.ax, g.az], [g.ax + g.ux * g.l, g.az + g.uz * g.l]]), FAR + 3, i) }
	for (const P of parks) if (P.length > 2) green.put(boxOf(P), 1, { P, b: boxOf(P) })
	for (const P of [...plazas, ...avoid]) if (P.length > 2) shutIn.put(boxOf(P), 1, { P, b: boxOf(P) })
	const owned = new Squares(); for (const P of models) if (P.length > 2) owned.put(boxOf(P), OWN + 1, { P, b: boxOf(P) })
	const inPark = (i, j, x, z) => { let d = OFF; for (const { P, b } of green.at(i, j)) if (x > b[0] - 1 && z > b[1] - 1 && x < b[2] + 1 && z < b[3] + 1) d = Math.min(d, ring(x, z, P)); return d }
	let id = 0
	for (const p of doc.paths || []) {
		id++; if (p.p.length < 2 || p.b || elev?.ofPath(p) || inOld(p)) continue
		const P = p.p.map(at), m = P[P.length >> 1], a = P[(P.length >> 1) - 1], x = (m[0] + a[0]) / 2, z = (m[1] + a[1]) / 2, park = inPark(Math.floor(x / CELL), Math.floor(z / CELL), x, z) < 0, way = { r: PATH_HW, id, park, stair: !!p.s, kind: park ? KIND.paver : KIND.slab }; let u = 0
		for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], l = Math.hypot(bx - ax, bz - az); if (l < 0.01) continue; ways.put(boxOf([P[i - 1], P[i]]), 3, all.add(way, { ax, az, ux: (bx - ax) / l, uz: (bz - az) / l, l, u, first: i > 1, last: i < P.length - 1 })); u += l }
	}
	near.fit(); ways.fit()

	// T: what kerbsCore.mjs has for the square: its builder and how far the streets, their pavements and the houses are
	return { any: (i, j) => near.has(i, j) || ways.has(i, j), make }
	function make(ci, cj, T) {
		const { X0, Z0, out, vert, quad, face, block, march, thin, stones, skirt, manhole, gutter, shut, mine, S, A, paved, houses, relief } = T
		const L = near.at(ci, cj), lanesHere = L.filter(g => g.k !== MINOR_K), courts = L.filter(g => g.k === MINOR_K), W = ways.at(ci, cj), big = S.filter(g => !L.includes(g) && !g.n), slips = S.filter(g => g.n && !L.includes(g)), Gr = green.at(ci, cj), Sh = shutIn.at(ci, cj), Ow = owned.at(ci, cj)
		const to = (G, x, z) => { let d = OFF; for (const g of G) d = Math.min(d, strip(g, x, z, g.r, g.l0, g.l1, g.first, g.last)); return d }
		const rings = (R, x, z, m = 1) => { let d = OFF; for (const { P, b } of R) if (x > b[0] - m && z > b[1] - m && x < b[2] + m && z < b[3] + m) d = Math.min(d, ring(x, z, P)); return d }
		const wall = (x, z) => { let d = 9; for (const P of houses) { const b = P.box; if (x > b[0] - 7 && z > b[1] - 7 && x < b[2] + 7 && z < b[3] + 7) d = Math.min(d, Math.max(0, ring(x, z, P))) } return d }
		// the rounded corners at junctions are the bigger street's, those between lanes their own
		const corners = A.map(P => ({ P, b: boxOf(P) })), theirs = corners.filter(({ P }) => P.some(p => Math.min(to(big, ...p), to(slips, ...p)) < 1)), ours = corners.filter(c => !theirs.includes(c))
		const streets = (x, z) => Math.min(to(big, x, z), to(slips, x, z), rings(theirs, x, z))
		const pathAt = (x, z) => to(W, x, z), whose = (G, x, z) => { let b = null, m = OFF; for (const g of G) { const d = strip(g, x, z, g.r, g.l0, g.l1, g.first, g.last); if (d < m) { m = d; b = g } } return b }
		const built = houses.length > 0, bareLane = g => hash(g.id, 5) < 0.3, high = new Map()
		const mark = (x, z, y) => high.set(Math.round((x - X0) * 2) * 1000 + Math.round((z - Z0) * 2), y)

		// --- the surface: lanes as they are drawn, widened to the walls where those are close, with a broken edge where they are not
		let why = 0 // of its edge: 0 its own, 1 a wall, 2 another street or paving
		const surface = (x, z) => {
			const n = to(lanesHere, x, z), c = to(courts, x, z), lane = Math.min(n, c, ours.length ? rings(ours, x, z) - 0.1 : OFF); if (lane > FAR) return lane
			const pv = paved(x, z), s = -streets(x, z); let f = lane, held = shut(x, z)
			if (built && lane > -0.3 && pv > 0) { const w = wall(x, z); let g = Math.min(n - 0.25 - 0.7 * noise(x / 1.3, z / 1.3), (n + w - 5.2) / 2, (c + w - 2.2) / 2); g = Math.max(g, -pv, -rings(Gr, x, z), -rings(Sh, x, z), OWN - rings(Ow, x, z, OWN)); f = Math.min(f, g) }
			const m = Math.max(f, s, held); why = m === f ? 0 : m === held ? 1 : 2; return m
		}
		// --- behind its edge: earth with dry grass, as far as 6 m from a court's lane
		let why2 = 0
		const outer = (x, z) => Math.min(to(lanesHere, x, z) + 1.5, to(courts, x, z))
		const plot = (x, z) => {
			const o = outer(x, z); if (o > FAR) return o - 5.5
			const a = (kerbed(x, z) ? KERB : -0.15) - surface(x, z), b = Math.max(o - 5.5, -paved(x, z), shut(x, z), -rings(Sh, x, z), OWN - rings(Ow, x, z, OWN), -0.05 - streets(x, z), W.length ? -pathAt(x, z) : -OFF); why2 = a >= b ? 0 : 1; return Math.max(a, b)
		}
		const kerbed = (x, z) => { const c = whose(courts, x, z); return c && !bareLane(c) && to(courts, x, z) < to(lanesHere, x, z) - 1 ? c : null }
		const plotY = (x, z) => { const o = Math.max(0, outer(x, z)), k = courts.length ? step(-0.5, 1.5, to(lanesHere, x, z) - to(courts, x, z)) * (kerbed(x, z) ? 1 : 0) : 0; return 0.05 + (0.17 + 0.1 * k) * (1 - step(0.2, 5.5, o)) + 0.03 * noise(x / 0.9, z / 0.9) }
		if (L.length && (built || Gr.length)) {
			const lay = P => { let x = 0, z = 0; for (const p of P) { x += p[0] / P.length; z += p[1] / P.length } const g = whose(L, x, z), v = P.map(([px, pz]) => vert(px, YARD, pz, 0, 1, 0, g.u + along(g, px, pz), to(L, px, pz), KIND.worn, g.k === MINOR_K ? 0 : 1, g.ux, g.uz)); for (let i = 2; i < v.length; i++) out.idx.push(v[0], v[i - 1], v[i]) }
			const edges = march(surface, lay, { why: () => why })
			if (built) {
				const grass = (x, z) => rings(Gr, x, z) < 0 // a park keeps its lawn
				const soil = P => { let x = 0, z = 0; for (const p of P) { x += p[0] / P.length; z += p[1] / P.length } if (grass(x, z)) return; const v = P.map(([px, pz]) => vert(px, plotY(px, pz), pz, 0, 1, 0, px, 5.5 - outer(px, pz), KIND.soil, 1)); for (let i = 2; i < v.length; i++) out.idx.push(v[0], v[i - 1], v[i]) }
				for (const E of march(plot, soil, { why: () => why2 })) if (E.why === 0) {
					// the court's kerb: concrete, now and then painted black and white. Parted where a lane without one takes over
					let run = []; const end = g => { if (run.length > 1 && g) { const painted = hash(g.id, 9) < 0.22; stones(run, KERB, { kind: KIND.concrete, y: (x, z) => YARD + 0.1, gully: false, tone: painted ? k => k % 2 ? 0.16 : 1.75 : null, floor: YARD }) } run = [] }
					let was = null; for (const p of E.P) { const g = kerbed(...p); if (!g) { end(was); was = null; continue } run.push(p); was = was || g } end(was)
				}
				// the apron along the houses
				const apron = (x, z) => { const w = wall(x, z); return w > 1.5 ? w - APRON : Math.max(w - APRON, plot(x, z) + 0.02) }, apronY = (x, z) => plotY(x, z) + 0.05
				for (const E of march(apron, P => { const v = P.map(([px, pz]) => vert(px, apronY(px, pz), pz, 0, 1, 0, px + pz, wall(px, pz), KIND.apron, 1)); for (let i = 2; i < v.length; i++) out.idx.push(v[0], v[i - 1], v[i]) })) skirt(E.P, { y: apronY, low: 0.1, kind: KIND.apron, shade: 0.75 })
			}
			for (const E of edges) if (E.why === 1) foot(E.P)
			for (const g of L) for (let u = Math.ceil(g.u / 37); u * 37 < g.u + g.l; u++) { const t = u * 37 - g.u, r = hash(g.id * 7, u), o = (r - 0.5) * g.r, x = g.ax + g.ux * t - g.uz * o, z = g.az + g.uz * t + g.ux * o; if (r < 0.75 && mine(x, z) && surface(x, z) < -0.5) manhole(x, z, YARD + 0.003, r * 9) }
			for (let i = 0; i <= CELL * 2; i++) for (let j = 0; j <= CELL * 2; j++) { const x = X0 + i / 2, z = Z0 + j / 2; if (outer(x, z) > 5.5) continue; if (surface(x, z) < 0) mark(x, z, YARD); else if (built && plot(x, z) < 0 && rings(Gr, x, z) > 0) mark(x, z, plotY(x, z) + (wall(x, z) < APRON ? 0.05 : 0)) }
		}

		// --- where the surface meets a wall: dirt, weeds, and along a lane's low houses the gas pipe. P lies WALL_IN inside the wall, which is to its right
		function foot(P) {
			P = thin(P, 0.05); const Q = []
			for (let i = 0; i < P.length; i++) { // out of the wall, mitred
				const a = P[i - 1], p = P[i], b = P[i + 1], d = (q, r) => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [(r[1] - q[1]) / l, -(r[0] - q[0]) / l] }, m = a ? d(a, p) : d(p, b), n = b ? d(p, b) : m, x = m[0] + n[0], z = m[1] + n[1], k = Math.max(0.5, (x * x + z * z) / 2); Q.push([p, [x / k, z / k]])
			}
			const off = (q, o) => [q[0][0] + q[1][0] * (WALL_IN + o), q[0][1] + q[1][1] * (WALL_IN + o)]
			for (let i = 1; i < Q.length; i++) {
				const a = off(Q[i - 1], 0), b = off(Q[i], 0), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.15 || (b[0] - a[0]) * (Q[i][0][0] - Q[i - 1][0][0]) + (b[1] - a[1]) * (Q[i][0][1] - Q[i - 1][0][1]) < 0) continue
				const c = gutter.pos.length / 3; for (const q of [Q[i - 1], Q[i]]) for (const [o, k] of [[-0.02, 1], [FRONT + 0.1, 0.85], [1, 0]]) { const [x, z] = off(q, o); gutter.pos.push(x - X0, YARD + 0.012, z - Z0); gutter.a.push(k) }
				gutter.idx.push(c, c + 3, c + 4, c, c + 4, c + 1, c + 1, c + 4, c + 5, c + 1, c + 5, c + 2)
				for (let t = 0; t < l; t += 0.45) { const x = a[0] + (b[0] - a[0]) * t / l, z = a[1] + (b[1] - a[1]) * t / l; if (hash(Math.round(x * 7), Math.round(z * 7)) < 0.42 * noise(x / 3, z / 3 + 50)) weed(x + Q[i][1][0] * (FRONT - 0.04), z + Q[i][1][1] * (FRONT - 0.04), YARD - 0.01) }
			}
			// the pipe: along those of the walls that are of low houses by a living street, on one of its sides
			let run = []; const end = () => { if (run.length > 1) pipe(run, off); run = [] }
			for (let i = 1; i < Q.length; i++) { const a = off(Q[i - 1], 0), b = off(Q[i], 0), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], g = whose(lanesHere, ...m); if (g && strip(g, ...m, g.r, g.l0, g.l1, true, true) < 4.6 && hash(g.id * 2 + (across(g, ...m) > 0 ? 1 : 0), 77) < 0.6 && low(...m)) { if (!run.length) run.push(Q[i - 1]); run.push(Q[i]) } else end() }
			end()
		}
		// before a low house? a height nobody gave is taken as low
		function low(x, z) { let d = 0.6, h = 0; for (const H of houses) { const b = H.box; if (x < b[0] - 1 || z < b[1] - 1 || x > b[2] + 1 || z > b[3] + 1) continue; const e = Math.abs(ring(x, z, H)); if (e < d) { d = e; h = H.h || 4 } } return h > 2.9 && h < 8.5 }
		function weed(x, z, y) {
			const r = hash(Math.round(x * 31), Math.round(z * 31)), n = 4 + Math.floor(r * 4)
			for (let i = 0; i < n; i++) { const a = hash(r, i) * 6.283, h = 0.07 + 0.17 * hash(r, i + 9) * (0.5 + r), c = Math.cos(a), s = Math.sin(a), w = 0.012 + 0.01 * r, q = [x + c * 0.03, z + s * 0.03], lean = h * 0.55, A = [q[0] - s * w, y, q[1] + c * w], B = [q[0] + s * w, y, q[1] - c * w], C = [q[0] + c * lean, y + h, q[1] + s * lean], tone = 0.7 + 0.6 * hash(i, r); for (const [p, e, k] of [[A, B, 1], [B, A, -1]]) { const v = [p, e, C].map(d => vert(...d, c * k * 0.5, 0.8, s * k * 0.5, r, 0, KIND.weed, tone)); out.idx.push(...v) } }
		}
		function pipe(Q, off) {
			const g = whose(lanesHere, ...Q[Q.length >> 1][0]); if (!g) return
			const P = [off(Q[0], FRONT + 0.12)]; for (const q of Q.slice(1)) { const p = off(q, FRONT + 0.12), o = P[P.length - 1]; if (Math.hypot(p[0] - o[0], p[1] - o[1]) > 0.25) P.push(p) }
			let len = 0; for (let i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (len < 4) return
			const y = 2.55, tone = hash(g.id, 31) < 0.6 ? KIND.gas : KIND.iron, border = p => Math.min(p[0] - X0, p[1] - Z0, X0 + CELL - p[0], Z0 + CELL - p[1]) < 0.6
			for (let i = 1; i < P.length; i++) { // straight lengths; posts where the walk along the ground's own grid says, so that squares agree
				const [a, b] = [P[i - 1], P[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); tube([a[0], y, a[1]], [b[0], y, b[1]], 0.036, tone)
				for (let t = 0.3; t < l; t += 0.3) { const x = a[0] + (b[0] - a[0]) * t / l, z = a[1] + (b[1] - a[1]) * t / l, c = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? x : z, s = Math.abs(Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? b[0] - a[0] : b[1] - a[1]) / l * 0.3; if (Math.floor(c / 4.8) !== Math.floor((c + s) / 4.8)) block(x, z, (b[0] - a[0]) / l, (b[1] - a[1]) / l, 0.025, 0.025, YARD - 0.02, y - 0.03, tone, 0.9) }
			}
			for (const p of [P[0], P[P.length - 1]]) if (!border(p)) tube([p[0], YARD - 0.02, p[1]], [p[0], y + 0.03, p[1]], 0.036, tone)
		}
		// a round bar from a to b, six-sided
		function tube(a, b, r, kind, shade = 1) {
			const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); if (l < 0.02) return; for (let i = 0; i < 3; i++) d[i] /= l
			const e = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], k = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], kl = Math.hypot(...k); for (let i = 0; i < 3; i++) k[i] /= kl
			const q = [d[1] * k[2] - d[2] * k[1], d[2] * k[0] - d[0] * k[2], d[0] * k[1] - d[1] * k[0]], N = 6, row = p => Array.from({ length: N + 1 }, (_, i) => { const c = Math.cos(i / N * 2 * Math.PI), s = Math.sin(i / N * 2 * Math.PI), n = [0, 1, 2].map(j => k[j] * c + q[j] * s); return vert(p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r, ...n, p[0], p[2], kind, shade) }), A = row(a), B = row(b)
			for (let i = 0; i < N; i++) quad(A[i], A[i + 1], B[i + 1], B[i])
		}

		// --- footpaths: paving between edgings in a park, slabs elsewhere, running up on the street's pavement
		const flat = W.filter(g => !g.stair), stairs = W.filter(g => g.stair)
		if (flat.length) {
			let why3 = 0
			const cut = (x, z) => Math.max(0.02 - streets(x, z), 0.05 - to(L, x, z), -paved(x, z), shut(x, z), -rings(Sh, x, z), stairs.length ? -to(stairs, x, z) : -OFF)
			const path = (x, z) => { const a = to(flat, x, z) + EDGE; if (a > 1) return a; const b = cut(x, z); why3 = a >= b ? 0 : 1; return Math.max(a, b) }
			const pathY = (x, z) => PATH + (TOP - 0.02 - PATH) * (1 - step(0, 1.6, Math.max(0, paved(x, z))))
			const lay = P => { let x = 0, z = 0; for (const p of P) { x += p[0] / P.length; z += p[1] / P.length } const g = whose(flat, x, z), v = P.map(([px, pz]) => vert(px, pathY(px, pz), pz, 0, 1, 0, g.u + along(g, px, pz), across(g, px, pz) + PATH_HW, g.kind, 1, g.ux, g.uz)); for (let i = 2; i < v.length; i++) out.idx.push(v[0], v[i - 1], v[i]) }
			for (const E of march(path, lay, { why: () => why3 })) { const m = E.P[E.P.length >> 1], g = whose(flat, ...m); if (E.why === 0 && g) stones(E.P, EDGE, { y: (x, z) => pathY(x, z) + (g.park ? 0.06 : 0), raise: g.park ? 0.06 : 0, kind: g.park ? KIND.kerb : KIND.concrete, dirt: false, gully: false }); else skirt(E.P, { y: pathY, low: 0.05, kind: KIND.concrete, shade: 0.7 }) }
			for (let i = 0; i <= CELL * 2; i++) for (let j = 0; j <= CELL * 2; j++) { const x = X0 + i / 2, z = Z0 + j / 2; if (path(x, z) < 0) mark(x, z, pathY(x, z)) }
		}

		// --- stairs: a tread for every RISE the ground goes up, level across; relief(x, z): the ground's own height
		if (relief) for (const g of stairs) {
			const w = STAIR_HW, nx = -g.uz, nz = g.ux, N = 0.08, p = (s, o) => [g.ax + g.ux * s + nx * o, g.az + g.uz * s + nz * o]
			const level = s => Math.ceil(Math.max(relief(...p(s, 0)), relief(...p(s, w)), relief(...p(s, -w))) / RISE - 1e-4) * RISE
			let from = 0, y = level(0)
			for (let s = N; s < g.l + N; s += N) {
				const e = Math.min(s, g.l), h = e < g.l ? level(e) : NaN; if (h === y) continue
				const c = p((from + e) / 2, 0)
				if (mine(...c) && shut(...c) < 0 && streets(...c) > 0) {
					// on the draped ground a level tread stands by as much higher as the ground is lower
					const up = (q, d) => [q[0], y + 0.19 + d - relief(...q), q[1]], n = Math.max(1, Math.ceil((e - from) / 1)), shade = 0.86 + 0.24 * hash(Math.round(c[0] * 9), Math.round(c[1] * 9)), t = [g.ux, g.uz]
					for (let k = 0; k < n; k++) {
						const s0 = from + (e - from) * k / n, s1 = from + (e - from) * (k + 1) / n; for (const [o0, o1] of [[-w, 0], [0, w]]) face([up(p(s0, o0), 0), up(p(s0, o1), 0), up(p(s1, o1), 0), up(p(s1, o0), 0)], KIND.stair, shade, t)
						face([up(p(s0, w), -0.6), up(p(s1, w), -0.6), up(p(s1, w), 0), up(p(s0, w), 0)], KIND.stair, shade * 0.7, t); face([up(p(s1, -w), -0.6), up(p(s0, -w), -0.6), up(p(s0, -w), 0), up(p(s1, -w), 0)], KIND.stair, shade * 0.7, t)
					}
					for (const [o0, o1] of [[-w, 0], [0, w]]) { face([up(p(e, o1), -0.3), up(p(e, o0), -0.3), up(p(e, o0), 0), up(p(e, o1), 0)], KIND.stair, shade * 0.62, [nx, nz]); face([up(p(from, o0), -0.3), up(p(from, o1), -0.3), up(p(from, o1), 0), up(p(from, o0), 0)], KIND.stair, shade * 0.62, [nx, nz]) }
					for (let a = from; a <= e; a += 0.25) for (let b = -1.5; b <= 1.5; b += 0.5) { const q = p(a, b); if (mine(...q)) mark(...q, Math.max(0, up(q, 0)[1])) }
				}
				from = e; y = h
			}
			// a handrail on one side of a flight that climbs
			const climb = Math.abs(relief(...p(g.l, 0)) - relief(...p(0, 0))); if (climb > 0.7 && g.l > 2) { const n = Math.ceil(g.l / 1.6), R = Array.from({ length: n + 1 }, (_, i) => p(g.l * i / n, w - 0.1)); R.forEach((q, i) => { if (!mine(...q) || shut(...q) > -0.1) return; tube([q[0], 0, q[1]], [q[0], 1.05, q[1]], 0.02, KIND.iron); const b = R[i + 1]; if (b) for (const h of [1.05, 0.6]) tube([q[0], h, q[1]], [b[0], h, b[1]], h > 1 ? 0.024 : 0.014, KIND.iron) }) }
		}
		return high
	}
}
