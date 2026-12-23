// Where people can walk in the city outside the Seaside Boulevard, with no three.js so it can be tested in Node
// (scripts/test_city_walk.mjs); pedestrians.mjs moves and draws them.
// Every street has a line along the middle of each of its pavements (as streetsCore.mjs draws them). Where streets
// meet, each corner is one point, shared by the pavements of the two streets beside it: so people go round the
// block, into the side street and back, and never over a carriageway (the cars don't give way to anyone). Footpaths,
// yard lanes and living streets, where no cars drive in this model, are walked down the middle; one that meets a
// street leads to the corner or the pavement on its own side.
export const SIDEWALK_W = [4, 4.5, 3.5, 2.5] // as in streetsCore.mjs
const CELL = 64
// people per 100 m at the busiest hour, in the centre: pavements by the street's rank, footpaths, yard lanes, living streets
const ON = [0.6, 3, 2.6, 1.8], ON_PATH = 2.6, ON_LANE = 0.8, ON_LIVING = 3.5
const KERB_R = [12, 12, 9, 6], R_LIVING = 4 // the kerbs' radius at a corner, as in gores.mjs (cornerFillets)
const FALL = 2600, LEAST = 0.12 // fewer with the distance from the centre (m, e-fold), down to this share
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
// A generator: it yields now and then, so the page can build it a few milliseconds a frame; returns the network.
export function* cityPaths(doc, proj, { hwOf, skip = () => false, skipPath = p => !!p.b, keep = () => true, walls = [], centre = [0, 0] }) {
	const nodes = [], adj = [], edges = [], cells = new Map(), kerbs = new Map(), houses = new Map()
	let work = 0
	const node = (x, z) => { nodes.push([x, z]); adj.push([]); return nodes.length - 1 }
	const edge = (a, b, on, y) => {
		const [ax, az] = nodes[a], [bx, bz] = nodes[b], L = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2
		if (a === b || L < 0.05 || !keep(mx, mz)) return
		const e = edges.length
		edges.push({ a, b, L, dx: (bx - ax) / L, dz: (bz - az) / L, y, on: on * Math.max(LEAST, Math.exp(-Math.hypot(mx - centre[0], mz - centre[1]) / FALL)), ok: 0 })
		adj[a].push(e); adj[b].push(e)
		cellsAlong(ax, az, bx, bz, 0, k => put(cells, k, e))
	}
	const old = doc.oldCity?.map(p => proj(...p))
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
		if (r) for (let i = 1; i < P.length; i++) { const hw = hwOf(r), s = [...P[i - 1], ...P[i], hw]; cellsAlong(...s.slice(0, 4), hw, k => put(kerbs, k, s)) }
	}
	for (const r of doc.roads) {
		if (++work % 100 === 0) yield
		if (r.p.length < 2) continue
		if (r.n || (old && r.p.every(q => inRing(...proj(...q), old)))) line(r.p, 2, 0, ON_LIVING, 0.26)
		else if (!r.b) line(r.p, r.m || skip(r) ? 1 : 0, hwOf(r) + SIDEWALK_W[r.k] / 2, ON[r.k], 0.2, r)
	}
	for (const m of doc.minor || []) { if (++work % 200 === 0) yield; line(m.p, 2, 0, old && m.p.every(q => inRing(...proj(...q), old)) ? ON_LIVING : ON_LANE, 0.23) }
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
	const onRoad = (x, z) => (kerbs.get(cellOf(x, z)) || []).some(s => segDist(x, z, s[0], s[1], s[2], s[3]) < s[4] - 0.1)
	return {
		nodes, adj, edges, inside, onRoad,
		// can edge e be walked: nowhere on a carriageway or through a wall. Looked at when first asked, then remembered.
		open(e) {
			const E = edges[e]
			if (!E.ok) {
				const [ax, az] = nodes[E.a], n = Math.max(1, Math.ceil(E.L / 2))
				E.ok = 1
				for (let i = 0; i <= n; i++) { const x = ax + E.dx * E.L * i / n, z = az + E.dz * E.L * i / n; if (onRoad(x, z) || inside(x, z)) { E.ok = 2; break } }
			}
			return E.ok === 1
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
