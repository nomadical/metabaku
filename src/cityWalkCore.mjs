// Where people can walk in the city outside the Seaside Boulevard, with no three.js so it can be tested in Node
// (scripts/test_city_walk.mjs); pedestrians.mjs moves and draws them.
// Every street has a line along the middle of each of its pavements (as streetsCore.mjs draws them). Where streets
// meet, each corner is one point, shared by the pavements of the two streets beside it: so people go round the
// block, into the side street and back. Over a carriageway only at the mapped zebras (edges with a `zebra`, joined to
// the pavements on both sides; an avenue's two halves one after the other, with a wait between them), where the cars
// stop: whoever walks there has to ask first (trafficSim.mjs, crossings). Footpaths,
// yard lanes and living streets, where no cars drive in this model, are walked down the middle; one that meets a
// street leads to the corner or the pavement on its own side.
export const SIDEWALK_W = [4, 4.5, 3.5, 2.5] // as in streetsCore.mjs
const CELL = 64
// people per 100 m at the busiest hour, in the centre: pavements by the street's rank, footpaths, yard lanes, living streets
const ON = [0.6, 3, 2.6, 1.8], ON_PATH = 2.6, ON_LANE = 0.8, ON_LIVING = 3.5
const ON_ZEBRA = 8 // how much a zebra draws people, against the pavement it leaves from: about two in five cross
const ROAD_Y = [0.3, 0.28, 0.26, 0.24] // the asphalt's height, as in streetsCore.mjs
const KERB_R = [12, 12, 9, 6], R_LIVING = 4 // the kerbs' radius at a corner, as in gores.mjs (cornerFillets)
const FALL = 2600, LEAST = 0.12 // fewer with the distance from the centre (m, e-fold), down to this share
// A metro door: of those who go in on a day about a tenth do in the busiest hour, as many come out, and each is some
// two minutes on the pavements within DRAW_R of it: about six people round the door for every thousand a day.
// So v / DRAW_PER more per 100 m at the door (v: entries a day), none at DRAW_R, on a street of the second rank
// (DRAW_PER set so that over all the stations it comes to those six); DRAW_MOST at most, however busy the station.
// They thin out fast with the distance, as the cube of what is left of DRAW_R: half of them are within 40 m of the
// door, where a fall in a straight line had left its pavement no busier than the street's.
const DRAW_R = 150, DRAW_PER = 870, DRAW_MOST = 30
const keyOf = p => p[0] + ',' + p[1]
const cellOf = (x, z) => Math.floor(x / CELL) * 100003 + Math.floor(z / CELL)

function segDist(x, z, ax, az, bx, bz) {
	const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = l2 ? Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / l2, 0), 1) : 0
	return Math.hypot(x - ax - dx * t, z - az - dz * t)
}
function inRing(x, z, P) {
	let c = false
	for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c
	return c
}
const put = (m, k, v) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]) }
function cellsAlong(ax, az, bx, bz, pad, f) {
	for (let i = Math.floor((Math.min(ax, bx) - pad) / CELL); i <= Math.floor((Math.max(ax, bx) + pad) / CELL); i++)
		for (let j = Math.floor((Math.min(az, bz) - pad) / CELL); j <= Math.floor((Math.max(az, bz) + pad) / CELL); j++) f(i * 100003 + j)
}

// The corner between two streets leaving a node: a and b are { u: unit direction, o: pavement offset }, b the next
// one round from a. Relative to the node.
export function corner(a, b) {
	const p = [-a.u[1] * a.o, a.u[0] * a.o], q = [b.u[1] * b.o, -b.u[0] * b.o] // a point on each pavement line
	const cr = a.u[0] * b.u[1] - a.u[1] * b.u[0], lim = 2.5 * Math.max(a.o, b.o)
	if (Math.abs(cr) > 0.05) {
		const t = ((q[0] - p[0]) * b.u[1] - (q[1] - p[1]) * b.u[0]) / cr, c = [p[0] + a.u[0] * t, p[1] + a.u[1] * t]
		if (Math.hypot(...c) <= lim) return c
		const k = lim / Math.hypot(...c)
		return [c[0] * k, c[1] * k] // a needle-sharp corner is not drawn out
	}
	return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] // straight on
}

// The same corner where the kerb is rounded off (gores.mjs's rule: streets 35-150 degrees apart): three points along
// the pavement round the arc, or null where it stays sharp. Arms also have hw (to the kerb), l (length), R.
export function roundCorner(a, b) {
	const c = a.u[0] * b.u[0] + a.u[1] * b.u[1], s = a.u[0] * b.u[1] - a.u[1] * b.u[0]
	if (s <= 0 || c < Math.cos(150 * Math.PI / 180) || c > Math.cos(35 * Math.PI / 180)) return null
	const th = Math.acos(c), tA = (b.hw + a.hw * c) / s, tB = (a.hw + b.hw * c) / s
	const T = Math.min(Math.max(a.R, b.R) / Math.tan(th / 2), a.l - tA, b.l - tB, 18), R = T * Math.tan(th / 2)
	if (T < 1.5 || R < 1) return null
	const K = [-a.u[1] * a.hw + a.u[0] * tA, a.u[0] * a.hw + a.u[1] * tA] // where the two kerbs would meet
	const bx = a.u[0] + b.u[0], bz = a.u[1] + b.u[1], bl = Math.hypot(bx, bz), d = R / Math.sin(th / 2) - R + (a.o - a.hw + b.o - b.hw) / 2
	return [
		[-a.u[1] * a.o + a.u[0] * (tA + T), a.u[0] * a.o + a.u[1] * (tA + T)],
		[K[0] + bx / bl * d, K[1] + bz / bl * d],
		[b.u[1] * b.o + b.u[0] * (tB + T), -b.u[0] * b.o + b.u[1] * (tB + T)],
	]
}

// doc: data/roads.json; hwOf: a street's half width to the kerb; skip(r): streets with no pavement to walk on (bridges,
// ramps); keep(x, z): false where others walk already (the boulevard); walls: [{ P, holes }] projected; centre: [x, z].
// zebras: the keys (lon,lat) of the crossings where cars give way, or null for none.
// A generator: it yields now and then, so the page can build it a few milliseconds a frame; returns the network.
export function* cityPaths(doc, proj, { hwOf, skip = () => false, skipPath = p => !!p.b, keep = () => true, walls = [], centre = [0, 0], zebras = null }) {
	const nodes = [], adj = [], edges = [], cells = new Map(), kerbs = new Map(), houses = new Map()
	// the carriageways, for onRoad: five numbers a piece (ax, az, bx, bz, half width) in one flat list and its street
	// in another, `kerbs` holding their numbers by cell.
	const kerbAt = [], kerbOf = []
	const onKerb = (x, z, i) => segDist(x, z, kerbAt[i], kerbAt[i + 1], kerbAt[i + 2], kerbAt[i + 3]) < kerbAt[i + 4] - 0.1
	let work = 0
	const node = (x, z) => { nodes.push([x, z]); adj.push([]); return nodes.length - 1 }
	const edge = (a, b, on, y) => {
		const [ax, az] = nodes[a], [bx, bz] = nodes[b], L = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2
		if (a === b || L < 0.05 || !keep(mx, mz)) return
		const e = edges.length
		edges.push({ a, b, L, dx: (bx - ax) / L, dz: (bz - az) / L, y, base: on, on: on * Math.max(LEAST, Math.exp(-Math.hypot(mx - centre[0], mz - centre[1]) / FALL)), ok: 0 })
		adj[a].push(e); adj[b].push(e)
		cellsAlong(ax, az, bx, bz, 0, k => put(cells, k, e))
	}
	const old = doc.oldCity?.map(p => proj(...p)), mostly = p => !!old && p.filter(q => inRing(...proj(...q), old)).length * 2 >= p.length // as streetsCore.oldCityTest
	// every line of the street plan, its nodes' arms gathered by point: kind 0 street with pavements, 1 street with
	// none (only its corners count), 2 walked down the middle
	const lines = [], arms = new Map()
	// points a street only runs straight through (a crossing by a junction, say) are left out: corners need the room
	const uses = new Map(), use = l => { for (const q of l.p) { const k = keyOf(q); uses.set(k, (uses.get(k) || 0) + 1) } }
	for (const L of [doc.roads, doc.minor || [], doc.paths || []]) for (const l of L) { if (++work % 400 === 0) yield; use(l) }
	const straight = p => {
		const out = [p[0]]
		for (let i = 1; i < p.length - 1; i++) {
			const a = proj(...out[out.length - 1]), b = proj(...p[i]), c = proj(...p[i + 1])
			if (uses.get(keyOf(p[i])) > 1 || segDist(b[0], b[1], a[0], a[1], c[0], c[1]) > 0.3) out.push(p[i])
		}
		out.push(p[p.length - 1])
		return out
	}
	const line = (p, kind, o, on, y, r = null) => {
		if (r) p = straight(p)
		if (p.length < 2) return
		const P = p.map(q => proj(...q)), id = lines.length
		lines.push({ p, P, kind, on, y, at: [] })
		for (let i = 0; i < P.length; i++) for (const d of [1, -1]) {
			const q = P[i + d]
			if (!q) continue
			const dx = q[0] - P[i][0], dz = q[1] - P[i][1], l = Math.hypot(dx, dz)
			if (l > 1e-3) put(arms, keyOf(p[i]), { id, i, d, u: [dx / l, dz / l], a: Math.atan2(dz, dx), o, kind, at: P[i], l, on, y, hw: r ? hwOf(r) : 0, R: r ? KERB_R[r.k] : R_LIVING })
		}
		if (r) for (let i = 1; i < P.length; i++) { const hw = hwOf(r), s = kerbAt.length; kerbAt.push(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], hw); kerbOf.push(r); cellsAlong(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], hw, k => put(kerbs, k, s)) }
	}
	for (const r of doc.roads) {
		if (++work % 100 === 0) yield
		if (r.p.length < 2) continue
		if (r.n || mostly(r.p)) line(r.p, 2, 0, ON_LIVING, 0.26)
		else if (!r.b) line(r.p, r.m || skip(r) ? 1 : 0, hwOf(r) + SIDEWALK_W[r.k] / 2, ON[r.k], 0.2, r)
	}
	for (const m of doc.minor || []) { if (++work % 200 === 0) yield; line(m.p, 2, 0, mostly(m.p) ? ON_LIVING : ON_LANE, 0.23) }
	for (const p of doc.paths || []) { if (++work % 200 === 0) yield; if (!skipPath(p)) line(p.p, 2, 0, ON_PATH, 0.18) }
	// each arm's ends: `plus` the pavement on the side of rising angle, `minus` the other, `mid` a middle line's
	for (const A of arms.values()) {
		if (++work % 200 === 0) yield
		const [x, z] = A[0].at, S = A.filter(a => a.kind < 2).sort((p, q) => p.a - q.a), put = c => node(x + c[0], z + c[1])
		if (!S.length) { const n = put([0, 0]); for (const a of A) a.mid = n; continue }
		if (S.length === 1) { const { u, o } = S[0]; S[0].plus = put([-u[1] * o, u[0] * o]); S[0].minus = put([u[1] * o, -u[0] * o]) }
		else S.forEach((a, i) => {
			const b = S[(i + 1) % S.length], r = a.id !== b.id && roundCorner(a, b) // a bend in one street is not a corner
			if (!r) { a.plus = b.minus = a.gap = put(corner(a, b)); return }
			a.plus = put(r[0]); a.gap = put(r[1]); b.minus = put(r[2])
			if (a.kind === 0) edge(a.plus, a.gap, a.on, a.y)
			if (b.kind === 0) edge(a.gap, b.minus, b.on, b.y)
		})
		for (const m of A) if (m.kind === 2) {
			if (S.length === 1) { const s = S[0], c = s.u[0] * m.u[1] - s.u[1] * m.u[0]; m.mid = c >= 0 ? s.plus : s.minus; continue }
			let g = S.length - 1 // the gap it leaves through: after the last street of a smaller angle
			for (let i = 0; i < S.length; i++) if (S[i].a <= m.a) g = i
			m.mid = S[g].gap
		}
	}
	for (const A of arms.values()) { if (++work % 100 === 0) yield; for (const a of A) (lines[a.id].at[a.i] ||= {})[a.d] = a }
	for (const l of lines) {
		if (++work % 200 === 0) yield
		if (l.kind === 1) continue
		for (let i = 1; i < l.P.length; i++) {
			const f = l.at[i - 1]?.[1], t = l.at[i]?.[-1]
			if (!f || !t) continue
			if (l.kind === 2) { edge(f.mid, t.mid, l.on, l.y); continue }
			edge(f.plus, t.minus, l.on, l.y); edge(f.minus, t.plus, l.on, l.y)
		}
	}
	const wall = (P, holes) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) } const w = { P, holes, x0, x1, z0, z1 }; cellsAlong(x0, z0, x1, z1, 0, k => put(houses, k, w)) }
	for (const w of walls) { if (++work % 300 === 0) yield; if ((w.bottom || 0) < 2.2) wall(w.P, w.holes || []) }

	const inside = (x, z) => (houses.get(cellOf(x, z)) || []).some(w => x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1 && inRing(x, z, w.P) && !w.holes.some(h => inRing(x, z, h)))
	const onRoad = (x, z) => { const K = kerbs.get(cellOf(x, z)); if (K) for (let i = 0; i < K.length; i++) if (onKerb(x, z, K[i])) return true; return false }
	// can edge e be walked: nowhere on a carriageway or through a wall. Looked at when first asked, then remembered.
	const open = e => {
		const E = edges[e]
		if (!E.ok) {
			const [ax, az] = nodes[E.a], n = Math.max(1, Math.ceil(E.L / 2))
			E.ok = 1
			for (let i = 0; i <= n; i++) { const x = ax + E.dx * E.L * i / n, z = az + E.dz * E.L * i / n; if (onRoad(x, z) || inside(x, z)) { E.ok = 2; break } }
		}
		return E.ok === 1
	}
	// the plan it was built from is done with: without this it would stay for good, since the functions handed back
	// (inside, onRoad, open) share this scope, and it is several times the size of the network itself
	lines.length = 0; arms.clear(); uses.clear()
	if (zebras) yield* cross()
	// the zebras: where each one's line meets the pavements, those are split and joined over it
	function* cross() {
		const found = new Map()
		for (const r of doc.roads) {
			if (r.n || r.b || r.p.length < 2 || skip(r)) continue
			if (++work % 100 === 0) yield
			r.p.forEach((q, i) => {
				const k = keyOf(q)
				if (!zebras.has(k)) return
				const end = i === 0 || i === r.p.length - 1, was = found.get(k)
				if (was) { was.arms += end ? 1 : 2; was.roads.add(r); return }
				const a = proj(...r.p[Math.max(i - 1, 0)]), b = proj(...r.p[Math.min(i + 1, r.p.length - 1)]), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
				found.set(k, { k, c: proj(...q), u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], hw: hwOf(r), r, arms: end ? 1 : 2, roads: new Set([r]), side: [null, null] })
			})
		}
		const Z = [...found.values()].filter(z => z.arms === 2), at = new Map() // in the middle of a junction it is unclear which street it crosses
		for (const z of Z) put(at, cellOf(...z.c), z)
		const out = (z, s) => [-z.u[1] * (s ? 1 : -1), z.u[0] * (s ? 1 : -1)] // the unit vector across, to that side
		// the other half of the avenue, if that is what lies on this side
		const other = (z, s) => {
			if (!z.r.o) return null
			const [nx, nz] = out(z, s)
			let best = null, bd = Infinity
			cellsAlong(...z.c, ...z.c, 45, k => { for (const o of at.get(k) || []) {
				if (o === z || !o.r.o || z.roads.has(o.r)) continue
				const x = o.c[0] - z.c[0], y = o.c[1] - z.c[1], d = x * nx + y * nz
				if (d > 3 && d < z.hw + o.hw + 25 && d < bd && Math.abs(x * z.u[0] + y * z.u[1]) < 6 && Math.abs(z.u[0] * o.u[0] + z.u[1] * o.u[1]) > 0.85) { best = o; bd = d }
			} })
			return best
		}
		const facing = (z, o) => ((o.c[0] - z.c[0]) * -z.u[1] + (o.c[1] - z.c[1]) * z.u[0]) > 0 ? 1 : 0
		// the open pavement by the zebra's end: { e, t: metres along it, p; to: the point right opposite the zebra }
		const pavement = (z, s) => {
			const [nx, nz] = out(z, s), o = z.hw + SIDEWALK_W[z.r.k] / 2, x = z.c[0] + nx * o, y = z.c[1] + nz * o
			let best = null, bd = 7
			const seen = new Set()
			cellsAlong(x, y, x, y, 7, k => { for (const e of cells.get(k) || []) {
				if (seen.has(e)) continue
				seen.add(e)
				const E = edges[e], a = nodes[E.a]
				if (E.y !== 0.2 || E.zebra) continue
				const t = Math.min(Math.max((x - a[0]) * E.dx + (y - a[1]) * E.dz, 0), E.L), p = [a[0] + E.dx * t, a[1] + E.dz * t], d = Math.hypot(p[0] - x, p[1] - y)
				if (d < bd && open(e)) { bd = d; best = { e, t, p, to: d < 0.8 ? p : [x, y] } }
			} })
			return best
		}
		// from the pavement to the point opposite the zebra, where they are not the same: clear of streets and walls?
		const reach = ({ p, to }) => {
			for (let i = 1, n = Math.ceil(Math.hypot(to[0] - p[0], to[1] - p[1])); i <= n; i++) { const a = p[0] + (to[0] - p[0]) * i / n, b = p[1] + (to[1] - p[1]) * i / n; if (onRoad(a, b) || inside(a, b)) return false }
			return true
		}
		const stop = s => { // a node there
			const n = split(s)
			if (s.to === s.p) return n
			const m = node(...s.to)
			edge(n, m, 1, 0.2)
			edges[edges.length - 1].on = edges[s.e].on * ON_ZEBRA
			return m
		}
		const split = ({ e, t, p }) => {
			const E = edges[e]
			if (t < 0.4) return E.a
			if (E.L - t < 0.4) return E.b
			const n = node(...p), f = edges.length, b = E.b
			edges.push({ ...E, a: n, b, L: E.L - t })
			E.b = n; E.L = t
			adj[b][adj[b].indexOf(e)] = f
			adj[n].push(e, f)
			cellsAlong(...p, ...nodes[b], 0, k => put(cells, k, f))
			return n
		}
		// may z be walked over from p to q: straight over it, and over no other street
		const fair = (z, p, q, mine) => {
			const x = q[0] - p[0], y = q[1] - p[1], l = Math.hypot(x, y)
			if (l < 3 || Math.abs(x * z.u[0] + y * z.u[1]) > 0.45 * l) return false
			for (let i = 0, n = Math.ceil(l); i <= n; i++) {
				const a = p[0] + x * i / n, b = p[1] + y * i / n
				if (inside(a, b) || (kerbs.get(cellOf(a, b)) || []).some(s => !mine.has(kerbOf[s / 5]) && onKerb(a, b, s))) return false
			}
			return true
		}
		const done = new Set()
		for (const z of Z) {
			if (++work % 20 === 0) yield
			if (done.has(z)) continue
			// all the halves in a row, from the first pavement to the last
			let row = [z]
			for (const s of [0, 1]) for (let at = z, side = s; row.length < 4;) {
				const o = other(at, side)
				if (!o || row.includes(o) || done.has(o) || other(o, facing(o, at)) !== at) break
				if (s) row.push(o); else row.unshift(o)
				side = 1 - facing(o, at); at = o
			}
			for (const o of row) done.add(o)
			const first = row[0], last = row[row.length - 1]
			const s0 = row.length > 1 ? 1 - facing(first, row[1]) : 0, s1 = row.length > 1 ? 1 - facing(last, row[row.length - 2]) : 1
			const A = pavement(first, s0), B = pavement(last, s1)
			if (!A || !B || A.e === B.e || !reach(A) || !reach(B)) continue
			const stops = [A.to]
			for (let i = 1; i < row.length; i++) { // between two halves: midway between their kerbs
				const a = row[i - 1], b = row[i], m = out(a, facing(a, b)), n = out(b, facing(b, a))
				stops.push([(a.c[0] + m[0] * a.hw + b.c[0] + n[0] * b.hw) / 2, (a.c[1] + m[1] * a.hw + b.c[1] + n[1] * b.hw) / 2])
			}
			stops.push(B.to)
			const mine = new Set(row.flatMap(o => [...o.roads]))
			if (!row.every((o, i) => fair(o, stops[i], stops[i + 1], mine))) continue
			const on = Math.max(edges[A.e].on, edges[B.e].on) * ON_ZEBRA, N = [stop(A), ...stops.slice(1, -1).map(p => node(...p)), stop(B)]
			row.forEach((o, i) => {
				const e = edges.length
				edge(N[i], N[i + 1], 1, ROAD_Y[o.r.k])
				if (edges.length === e) return
				const E = edges[e], a = nodes[E.a], [nx, nz] = [-o.u[1], o.u[0]], d = (o.c[0] - a[0]) * nx + (o.c[1] - a[1]) * nz, v = E.dx * nx + E.dz * nz
				const mid = d / v, half = o.hw / Math.abs(v)
				Object.assign(E, { on, ok: 1, zebra: o.k, k0: Math.max(0, mid - half), k1: Math.min(E.L, mid + half) }) // k0-k1: on the carriageway
			})
		}
	}
	// lists that grew one by one hold room for 17 or more, most of them for one to three: cut to what they hold
	for (let i = 0; i < adj.length; i++) { if (++work % 20000 === 0) yield; adj[i] = adj[i].slice() }
	for (const M of [cells, kerbs, houses]) for (const [k, v] of M) { if (++work % 20000 === 0) yield; M.set(k, v.slice()) }
	return {
		nodes, adj, edges, inside, onRoad, open,
		// more people where they are drawn to: points [{ x, z, v }], v the people who go in there on a day (a metro
		// door). Wherever in the city: the fall with the distance from the centre is not taken off it. A yard lane
		// gets less of it than an avenue's pavement, as it has fewer people anyway; a zebra is taken as often as before.
		// Returns the people added, at the busiest hour.
		draw(points) {
			const add = new Map()
			for (const { x, z, v } of points) cellsAlong(x, z, x, z, DRAW_R, k => {
				for (const e of cells.get(k) || []) {
					const E = edges[e], a = nodes[E.a], b = nodes[E.b], d = segDist(x, z, a[0], a[1], b[0], b[1])
					if (d < DRAW_R) { let m = add.get(e); if (!m) add.set(e, m = new Map()); m.set(x + ',' + z, Math.max(m.get(x + ',' + z) || 0, v / DRAW_PER * (1 - d / DRAW_R) ** 3)) }
				}
			})
			let people = 0
			for (const [e, m] of add) {
				const E = edges[e], more = Math.min(DRAW_MOST, [...m.values()].reduce((a, b) => a + b, 0))
				if (E.zebra) { E.on *= 1 + more / ON[1]; continue }
				const got = more * E.base / ON[1]
				E.on += got; people += got * E.L / 100
			}
			return people
		},
		// a walking street: S { P: its ring, along: [x, z] a unit vector, on: people per 100 m at the busiest hour, lanes:
		// [those going along, those coming back], each a list of [from, to] in m to the right of the line, seen along }.
		// The edges on it, running its way, get the people and the lanes (E.wide); returns how many metres that is.
		busy(S) {
			let len = 0
			for (const E of edges) {
				const a = nodes[E.a], b = nodes[E.b], c = E.dx * S.along[0] + E.dz * S.along[1]
				if (E.zebra || Math.abs(c) < 0.8 || !inRing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, S.P)) continue
				E.on = Math.max(E.on, S.on); E.wide = { way: Math.sign(c), lanes: S.lanes }; len += E.L
			}
			return len
		},
		// the edges with some part within r of (x, z)
		near(x, z, r) {
			const out = new Set()
			cellsAlong(x, z, x, z, r, k => { for (const e of cells.get(k) || []) if (!out.has(e)) { const E = edges[e], a = nodes[E.a], b = nodes[E.b]; if (segDist(x, z, a[0], a[1], b[0], b[1]) < r) out.add(e) } })
			return [...out]
		},
		// closes what the satellite houses stand on (they load later): h is decodeGba's flat { n, start, xz }. They
		// are not kept: there are 184,000. A generator as well.
		* closeUnder({ n, start, xz }) {
			for (let b = 0; b < n; b++) {
				if (b % 300 === 299) yield
				let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, P = null
				for (let v = start[b]; v < start[b + 1]; v++) { const x = xz[v * 2], z = xz[v * 2 + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z }
				cellsAlong(x0, z0, x1, z1, 0, k => {
					for (const e of cells.get(k) || []) {
						const E = edges[e], [ax, az] = nodes[E.a], [bx, bz] = nodes[E.b]
						if (E.ok === 2 || Math.max(ax, bx) < x0 || Math.min(ax, bx) > x1 || Math.max(az, bz) < z0 || Math.min(az, bz) > z1) continue
						if (!P) { P = []; for (let v = start[b]; v < start[b + 1]; v++) P.push([xz[v * 2], xz[v * 2 + 1]]) }
						for (let i = 0, m = Math.max(1, Math.ceil(E.L / 2)); i <= m; i++) if (inRing(ax + E.dx * E.L * i / m, az + E.dz * E.L * i / m, P)) { E.ok = 2; break }
					}
				})
			}
		},
	}
}

// How a group moves on along a network: returns advance(w, dt), which takes w (net, e, dir, s: metres along the edge) past
// the end of its edge and holds it at a zebra. w.next is set while it waits there. crossings: trafficSim.mjs's.
export function walking(rnd, crossings) {
	// where a group goes on at the end of its edge: [edge, direction]
	const turn = (w, zebras = true) => {
		const { edges, adj, open } = w.net, E = edges[w.e], at = w.dir === 0 ? E.b : E.a
		const hx = w.dir === 0 ? E.dx : -E.dx, hz = w.dir === 0 ? E.dz : -E.dz
		const opts = [], wts = []
		let sum = 0
		for (const o of adj[at]) {
			if (o === w.e || !open(o) || (!zebras && edges[o].zebra)) continue
			const F = edges[o], d = F.a === at ? 0 : 1, fx = d === 0 ? F.dx : -F.dx, fz = d === 0 ? F.dz : -F.dz
			const wt = (0.25 + Math.max(0, hx * fx + hz * fz) ** 2 * 3) * (F.on ?? 1) * (w.special && F.prom ? 40 : 1) // mostly straight on
			sum += wt; opts.push([o, d]); wts.push(sum)
		}
		if (!opts.length) return [w.e, w.dir ^ 1] // a dead end: back the way they came
		const t = rnd() * sum
		return opts[wts.findIndex(x => x >= t)]
	}
	// a zebra is only stepped onto when the cars have stopped, or their light is red (trafficSim.mjs)
	const GIVE_UP = 60 // s
	return (w, dt) => {
		const { edges, nodes } = w.net, on = edges[w.e]
		if (on.zebra && w.last < on.L) { // in the road, with a bus coming: stand
			const s = w.dir ? on.L - w.last : w.last, a = nodes[on.a], f = w.dir ? -1 : 1
			if (crossings.bus(a[0] + on.dx * s, a[1] + on.dz * s, on.dx * f, on.dz * f)) { w.s = w.last; w.v = 0 }
		}
		let guard = 0
		while (w.s >= edges[w.e].L && guard++ < 8) {
			w.next ??= turn(w)
			const F = edges[w.next[0]]
			if (F.zebra && !crossings.ask(F.q ??= crossings.get(F.zebra))) {
				w.s = edges[w.e].L; w.v = 0; w.waited = (w.waited || 0) + dt
				if (w.waited > GIVE_UP) { w.next = turn(w, false); w.waited = 0 }
				if (edges[w.next[0]].zebra) { w.last = w.s; return }
				continue
			}
			w.s -= edges[w.e].L; [w.e, w.dir] = w.next; w.next = null; w.waited = 0
			if (F.zebra) w.wait = 0
		}
		const E = edges[w.e]
		w.last = w.s
		if (E.zebra && w.s < (w.dir ? E.L - E.k0 : E.k1) + 0.3) crossings.hold(E.q ??= crossings.get(E.zebra))
	}
}
