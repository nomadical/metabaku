// The cars' driving, with no three.js so it can be tested in Node (scripts/test_traffic.mjs); traffic.mjs draws.
// Roads are split where they meet, so every junction is an end of its ways. Each car knows the ways it will take
// next, so it follows the car ahead past the end of its own way, brakes for lights and corners there, and turns
// along a curve. Where ways meet a car first claims its path across: it waits at the stop line while someone
// whose path would touch its own has the junction, or while there is no room beyond. The bigger road goes first,
// but whoever has waited PATIENCE goes before all. Two junctions too close together to stop between are claimed
// (and their lights read) as one. Buses keep to their timetable and never give way: cars queue behind them, keep
// out of a junction one is crossing, and where there is a free lane move over for one coming up behind.
// Tunnels are part of the network: a car in one is `under`, not drawn, and comes out at the other mouth.
// At a zebra cars stop for people who are on it or waiting to cross (`crossings`, further down); at one with lights
// people wait for the cars' red. Nobody steps out in front of a bus or a car too close to stop.

const SPEED = [20, 14, 11, 7.5] // m/s cruising, by rank (motorway/trunk, primary, secondary/tertiary, residential)
const DENSITY = [2.6, 1.9, 0.85, 0.1] // cars per lane per 100 m at the busiest hour, by rank
const TURN_W = [8, 6, 3, 0.7] // weight of turning onto a road of this rank
export const HALF = 2.3, BUS_HALF = 6
const BESIDE = 2 // a bus this near the middle of another street's lane is in the way there too (m)
const ROOM = 2.9, ACC = 2.2, DEC = 4.5 // ROOM: bumper to bumper in a queue (m)
const TOUCH = 2.2 // paths closer than this (m, centre to centre) can't be driven at once
const PATIENCE = 6, STUCK = 60 // s
const LINE = 3 // the stop line before a zebra: this far from its middle (m), as drawn (streets.mjs)
const FLOW = 12, REST = 8 // a zebra without lights: people keep stepping out for FLOW s, then the cars have REST s
const CELL = 300, SEG = 40
const UNDER = -8 // the height given to a car in a tunnel (m): out of the way of whatever is above
// share of the busiest hour's traffic, by hour of the day (Baku time)
const DAY = [0.12, 0.08, 0.05, 0.04, 0.05, 0.12, 0.35, 0.75, 1.0, 0.9, 0.75, 0.72, 0.75, 0.75, 0.72, 0.78, 0.88, 1.0, 1.0, 0.9, 0.72, 0.55, 0.38, 0.22]
const mod = (a, n) => ((a % n) + n) % n
const keyOf = p => p[0] + ',' + p[1]
const cellKey = (i, j) => (i + 4096) * 8192 + j + 4096

export function createTraffic(roads, proj, { lanesOf, travelHwOf, medianLimits, cycle, elev = null, signalNodes = null, zebraNodes = [], tunnels = [], capacity = 1600, radius = 1400, seed = 7 }) {
	const { CYCLE, GREEN, AMBER } = cycle
	let state = seed
	const rnd = () => (state = (state * 16807) % 2147483647) / 2147483647

	let clock = 0, time = 0 // frames, seconds

	// ---- the network ----
	const ways = [], nodes = new Map(), uses = new Map()
	const innerLimit = medianLimits(roads, proj)
	// tunnels are ways like the others, unseen (traffic.mjs draws no car that is `under`): a car that drives into one
	// comes out at its other end. They meet the streets only at their mouths
	const drivable = [...roads.filter(r => !r.n && r.p.length > 1), ...tunnels.filter(t => t.p.length > 1).map(t => ({ ...t, under: true }))]
	for (const r of drivable) for (const p of r.p) uses.set(keyOf(p), (uses.get(keyOf(p)) || 0) + 1)
	const nodeAt = (k) => { let n = nodes.get(k); if (!n) nodes.set(k, n = { ends: [], r: 0, junction: false, holds: [], waits: [] }); return n }
	// a zebra: want: cars are to stop for it; go: people may step out; held, asked: the last frame someone was on it, or
	// waiting; late: the last frame a car could no longer stop; lights: the phases of the lights it has
	const zebras = new Map(), zebraKeys = new Set(zebraNodes.map(keyOf)), busy = new Set()
	function zebraAt(k, x, z, dx, dz, one, hw) {
		let q = zebras.get(k)
		if (!q) zebras.set(k, q = { x, z, dx, dz, one, hw, want: false, go: false, held: -9, asked: -9, late: -9, since: Infinity, rest: 0, lights: [] })
		return q
	}
	function addWay(r, p, u0) {
		const P = p.map(([lon, lat]) => proj(lon, lat)), cum = [0]
		for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
		const L = cum.at(-1)
		if (L < 0.5) return L
		const hw = travelHwOf(r), id = ways.length
		// the halves of an avenue are often mapped closer than they are wide: drawn, they are cut at the median
		// (streetsCore.medianLimits), so here too, with fewer lanes if they no longer fit
		let lanes = lanesOf(r), left = hw
		if (r.o && !r.under) for (let i = 1; i < P.length; i++) {
			const l = cum[i] - cum[i - 1], n = Math.ceil(l / 12)
			for (let j = 0; j <= n; j++) {
				const u = cum[i - 1] + l * j / n
				if (l < 0.01 || u < Math.min(25, L * 0.35) || u > L - Math.min(25, L * 0.35)) continue // where they join, the junction sees to it
				const dx = (P[i][0] - P[i - 1][0]) / l, dz = (P[i][1] - P[i - 1][1]) / l
				left = Math.min(left, innerLimit(r, P[i - 1][0] + dx * l * j / n, P[i - 1][1] + dz * l * j / n, dx, dz))
			}
		}
		left = Math.max(left, 3 - hw)
		if (left < hw) lanes = Math.max(1, Math.min(lanes, Math.floor((hw + left) / 2.8)))
		const w = { id, P, cum, L, u0, k: r.k, one: !!r.o, under: !!r.under, E: (!r.under && elev?.of(r)) || null, lw: (hw + left) / lanes, hw, left, busAt: -Infinity, busLane: [-1, -1], zebras: [[], []], clear: [[], []], open: [[], []], per: r.o ? lanes : Math.max(1, Math.floor(lanes / 2)), stops: [[], []], ends: [nodeAt(keyOf(p[0])), nodeAt(keyOf(p.at(-1)))] }
		// zebras for each direction of travel; one between two ways belongs to the way that arrives at it
		if (!w.E && !w.under) p.forEach((q, i) => {
			const k = keyOf(q)
			if (!zebraKeys.has(k)) return
			const a = P[Math.max(i - 1, 0)], b = P[Math.min(i + 1, P.length - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
			const z = zebraAt(k, ...P[i], (b[0] - a[0]) / l, (b[1] - a[1]) / l, w.one, hw)
			if (i > 0) w.zebras[0].push({ s: cum[i], z })
			if (i < P.length - 1 && !w.one) w.zebras[1].unshift({ s: L - cum[i], z })
		})
		// the stop line for each direction of travel that has lights here; behind the start of a short way, s < 0
		if (signalNodes) p.forEach((q, i) => {
			const app = signalNodes.get(keyOf(q))
			if (!app) return
			for (const dir of w.one ? [0] : [0, 1]) {
				const from = P[dir ? i + 1 : i - 1]
				if (!from) continue
				const dx = P[i][0] - from[0], dz = P[i][1] - from[1], l = Math.hypot(dx, dz) || 1
				let best = null, bd = 0.7
				for (const a of app) { const d = (a.d[0] * dx + a.d[1] * dz) / l; if (d > bd) { bd = d; best = a } }
				if (best) w.stops[dir].push({ s: (dir ? L - cum[i] : cum[i]) - best.back, phase: best.phase })
			}
		})
		for (const st of w.stops) st.sort((a, b) => a.s - b.s)
		ways.push(w)
		w.ends[0].ends.push({ id, end: 0 }); w.ends[1].ends.push({ id, end: 1 })
		return L
	}
	for (const r of drivable) {
		let from = 0, u = 0
		for (let i = 1; i < r.p.length; i++) if (i === r.p.length - 1 || uses.get(keyOf(r.p[i])) > 1) { u += addWay(r, r.p.slice(from, i + 1), u); from = i }
	}
	for (const n of nodes.values()) {
		const W = n.ends.map(e => ways[e.id])
		n.junction = W.length > 2 || W.some(w => w.per !== W[0].per)
		n.r = W.length > 2 ? Math.min(Math.max(4, ...W.map(w => w.hw + 2)), 14) : 5
	}
	if (signalNodes) for (const app of signalNodes.values()) for (const a of app) zebras.get(a.zebra)?.lights.push(a.phase)
	// ways in 300 m cells, to spawn near the camera; their segments in 40 m cells, to find the lane a bus is in
	const cells = new Map(), segs = new Map()
	const put = (m, k, v) => { const a = m.get(k); if (!a) m.set(k, [v]); else if (a.at(-1) !== v) a.push(v) }
	for (const w of ways) for (let i = 0; i < w.P.length; i++) {
		const [x, z] = w.P[i]
		put(cells, cellKey(Math.floor(x / CELL), Math.floor(z / CELL)), w.id)
		if (!i) continue
		const [px, pz] = w.P[i - 1], n = Math.ceil((w.cum[i] - w.cum[i - 1]) / (SEG / 2)) || 1, e = { w, i }
		for (let j = 0; j <= n; j++) for (const ox of [-15, 15]) for (const oz of [-15, 15]) // whatever drives on it, up to 15 m off
			put(segs, cellKey(Math.floor((px + (x - px) * j / n + ox) / SEG), Math.floor((pz + (z - pz) * j / n + oz) / SEG)), e)
	}

	// ---- where things are ----
	// offset right of the centre line of the middle of a lane; the last lane is the kerb's
	const laneOff = (w, lane) => w.one ? -w.left + (lane + 0.5) * w.lw : (lane + 0.5) * w.lw
	// a point s metres along way w travelled in direction dir (0 along the OSM line, 1 against it), off metres to the
	// right. The direction eases from one segment to the next over the 4 m either side of a bend
	function along(w, dir, s, off, out) {
		const u = dir ? w.L - s : s, C = w.cum, P = w.P
		let i = 1
		while (i < C.length - 1 && C[i] < u) i++
		const a = P[i - 1], b = P[i], l = C[i] - C[i - 1] || 1, e = Math.min(Math.max(u - C[i - 1], 0), l)
		let dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l
		const j = e < l / 2 ? i - 1 : i + 1, near = Math.min(e, l - e), r = Math.min(4, l / 2)
		if (near < r && j > 0 && j < P.length) {
			const m = C[j] - C[j - 1] || 1, t = 0.5 * (1 - near / r)
			const ex = dx + ((P[j][0] - P[j - 1][0]) / m - dx) * t, ez = dz + ((P[j][1] - P[j - 1][1]) / m - dz) * t, n = Math.hypot(ex, ez)
			if (n > 0.1) { dx = ex / n; dz = ez / n }
		}
		if (dir) { dx = -dx; dz = -dz }
		out.x = a[0] + (b[0] - a[0]) * e / l - dz * off; out.z = a[1] + (b[1] - a[1]) * e / l + dx * off
		out.dx = dx; out.dz = dz; out.h = w.E ? w.E.h(w.u0 + u) : 0
		return out
	}
	// ways mapped side by side closer than they are wide (slip roads, frontage roads): a lane that would run along
	// inside a bigger road's lane is closed, though every way keeps its best one
	{
		const taken = new Map(), o = {}, C = 6
		for (const w of [...ways].sort((a, b) => a.k - b.k || b.L - a.L || a.id - b.id)) for (const dir of w.one ? [0] : [0, 1]) {
			const m = Math.min(20, w.L * 0.35), hits = [], mine = []
			for (let lane = 0; lane < w.per; lane++) {
				const pts = []
				let n = 0
				for (let s = m; s <= w.L - m; s += 3) {
					along(w, dir, s, laneOff(w, lane), o)
					const p = { w, x: o.x, z: o.z, dx: o.dx, dz: o.dz, h: o.h }, i = Math.floor(o.x / C), j = Math.floor(o.z / C)
					let hit = false
					for (let a = -1; a < 2 && !hit; a++) for (let b = -1; b < 2 && !hit; b++) hit = !!taken.get(cellKey(i + a, j + b))?.some(q => q.w !== w && Math.abs(q.h - p.h) < 3
						&& Math.abs(q.dx * p.dx + q.dz * p.dz) > 0.85 && (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < TOUCH * TOUCH + 1)
					if (hit) n++
					pts.push(p)
				}
				hits.push(n); mine.push(pts)
			}
			const least = hits.indexOf(Math.min(...hits))
			hits.forEach((n, lane) => {
				if (n > 1 && lane !== least) return
				w.open[dir].push(lane)
				for (const p of mine[lane]) { const k = cellKey(Math.floor(p.x / C), Math.floor(p.z / C)), a = taken.get(k); if (a) a.push(p); else taken.set(k, [p]) }
			})
		}
	}
	// how far from its end (0 the start of the OSM line, 1 the end) a lane still runs over a lane of another way that
	// ends there, as where two carriageways merge at a narrow angle
	const line = (w, end, lane) => { // points every 1.5 m from that end, up to 30 m
		const cached = (w.lines ||= [[], []])[end][lane]
		if (cached) return cached
		const dir = end ? 0 : 1, off = laneOff(w, lane < w.per ? lane : lane - w.per) * (lane < w.per ? 1 : -1), pts = [], o = {}
		for (let s = 0; s <= Math.min(30, w.L); s += 1.5) { along(w, dir, w.L - s, w.one && !end ? -off : off, o); pts.push(o.x, o.z) }
		return w.lines[end][lane] = pts
	}
	function clearOf(w, end, lane) {
		let c = w.clear[end][lane]
		if (c !== undefined) return c
		const a = line(w, end, lane)
		c = 0
		for (const o of w.ends[end].ends) {
			if (o.id === w.id) continue
			const b = ways[o.id]
			for (let l = 0; l < (b.one ? b.per : 2 * b.per); l++) {
				const q = line(b, o.end, l)
				for (let i = a.length - 2; i > c / 0.75; i -= 2) {
					let hit = false
					for (let j = 0; j < q.length && !hit; j += 2) hit = (a[i] - q[j]) ** 2 + (a[i + 1] - q[j + 1]) ** 2 < TOUCH * TOUCH
					if (hit) { c = i * 0.75; break }
				}
			}
		}
		return w.clear[end][lane] = Math.min(c + 1.5, w.L * 0.45)
	}
	// the curve from one way's lane into the next one's: from rA before the end of the first to rB into the second
	const joins = new Map()
	function join(a, dirA, laneA, b, dirB, laneB) {
		const from = (a.id * 2 + dirA) * 8 + laneA, to = (b.id * 2 + dirB) * 8 + laneB, key = from * 1048576 + to
		let J = joins.get(key)
		if (J) return J
		const node = a.ends[dirA ? 0 : 1], rA = Math.min(node.r, a.L * 0.45), rB = Math.min(node.r, b.L * 0.45)
		// zA, zB: the whole stretch that others may touch, for claiming
		const side = (w, end, dir, lane) => w.one || dir === (end ? 0 : 1) ? lane : lane + w.per // against the arrival's direction: the far side's lanes
		const zA = Math.max(rA, clearOf(a, dirA ? 0 : 1, laneA)), zB = Math.max(rB, clearOf(b, dirB ? 1 : 0, side(b, dirB ? 1 : 0, dirB, laneB)))
		const p = along(a, dirA, a.L - rA, laneOff(a, laneA), {}), q = along(b, dirB, rB, laneOff(b, laneB), {})
		const cos = Math.min(1, Math.max(-1, p.dx * q.dx + p.dz * q.dz)), turn = Math.acos(cos)
		const h = Math.hypot(q.x - p.x, q.z - p.z) * (0.34 + 0.12 * turn / Math.PI)
		J = { node, from, to, rA, rB, zA, zB, h: p.h, len: rA + rB, X: [p.x, p.x + p.dx * h, q.x - q.dx * h, q.x], Z: [p.z, p.z + p.dz * h, q.z - q.dz * h, q.z], pts: [], v: Infinity, no: new Map() }
		if (turn > 0.3) J.v = Math.max(3, Math.sqrt(2.5 * (rA + rB) / turn)) // comfortable on a bend of this radius
		const o = {}
		const n = Math.ceil(J.len / 1.2)
		for (let s = zA; s > rA + 0.5; s -= 1.5) { along(a, dirA, a.L - s, laneOff(a, laneA), o); J.pts.push(o.x, o.z) }
		for (let i = 0; i <= n; i++) { bend(J, i / n, o); J.pts.push(o.x, o.z) }
		for (let s = rB + 1.5; s < zB + 1; s += 1.5) { along(b, dirB, s, laneOff(b, laneB), o); J.pts.push(o.x, o.z) }
		joins.set(key, J)
		return J
	}
	function bend(J, t, out) {
		const { X, Z } = J, m = 1 - t, a = m * m * m, b = 3 * m * m * t, c = 3 * m * t * t, d = t * t * t
		out.x = a * X[0] + b * X[1] + c * X[2] + d * X[3]; out.z = a * Z[0] + b * Z[1] + c * Z[2] + d * Z[3]
		const e = m * m, f = 2 * m * t, g = t * t
		const dx = e * (X[1] - X[0]) + f * (X[2] - X[1]) + g * (X[3] - X[2]), dz = e * (Z[1] - Z[0]) + f * (Z[2] - Z[1]) + g * (Z[3] - Z[2]), l = Math.hypot(dx, dz)
		if (l > 1e-6) { out.dx = dx / l; out.dz = dz / l }
	}
	// can't both be driven at once. Out of the same lane they can: there one follows the other
	function clash(a, b) {
		if (a === b || a.from === b.from) return false
		let hit = a.no.get(b)
		if (hit !== undefined) return hit
		hit = a.to === b.to
		for (let i = 0; i < a.pts.length && !hit; i += 2) for (let j = 0; j < b.pts.length; j += 2)
			if ((a.pts[i] - b.pts[j]) ** 2 + (a.pts[i + 1] - b.pts[j + 1]) ** 2 < TOUCH * TOUCH) { hit = true; break }
		a.no.set(b, hit); b.no.set(a, hit)
		return hit
	}
	function pose(c, out) {
		const w = ways[c.w], off = laneOff(w, c.lane), next = c.plan[0]?.join
		along(w, c.dir, c.s, off, out)
		if (next && c.s > w.L - next.rA) bend(next, (c.s - w.L + next.rA) / next.len, out)
		else if (c.in && c.s < c.in.rB) bend(c.in, (c.in.rA + c.s) / c.in.len, out)
		if (c.shift) { out.x -= out.dz * c.shift; out.z += out.dx * c.shift }
		out.under = w.under
		if (w.under) out.h = UNDER
		return out
	}

	// ---- the cars ----
	const cars = []
	for (let i = 0; i < capacity; i++) cars.push({ i, on: false, w: 0, dir: 0, s: 0, lane: 0, v: 0, vmax: 0, cruise: 0, half: HALF, plan: [], in: null, claims: [], since: Infinity, still: 0, shift: 0 })
	const laneKey = (w, dir, lane) => (w * 2 + dir) * 8 + lane
	const lanes = new Map()
	const enlist = c => { const k = laneKey(c.w, c.dir, c.lane), a = lanes.get(k); if (a) a.push(c); else lanes.set(k, [c]) }

	let pool = [], poolAt = null
	function refreshPool(cx, cz) {
		const out = new Set(), r = Math.ceil(radius / CELL), gx = Math.floor(cx / CELL), gz = Math.floor(cz / CELL)
		// only ways that come within reach (the cells' corners lie beyond it): else, out over the bay with roads only
		// in the corners, every spawn misses and is tried again for every idle car, every frame
		for (let i = gx - r; i <= gx + r; i++) for (let j = gz - r; j <= gz + r; j++) for (const id of cells.get(cellKey(i, j)) || [])
			if (!out.has(id) && ways[id].P.some(([x, z]) => (x - cx) ** 2 + (z - cz) ** 2 < radius * radius)) out.add(id)
		let sum = 0 // weight: expected cars on it
		pool = [...out].map(id => { const w = ways[id]; sum += w.L * (w.one ? w.per : 2 * w.per) * DENSITY[w.k] / 100; return { id, cum: sum } })
		pool.total = sum
		poolAt = [cx, cz]
	}
	// where there is another, cars leave buses the lane they were last seen in
	const lanesFor = (w, dir) => { const a = w.open[dir]; return a.length > 1 && time - w.busAt < 900 ? a.filter(l => l !== w.busLane[dir]) : a }
	const P = {}
	function remove(c) {
		for (const h of c.claims) h.node.holds.splice(h.node.holds.indexOf(h), 1)
		c.claims.length = 0; c.plan.length = 0; c.in = null; c.on = false; c.since = Infinity; c.still = c.shift = 0
	}
	function spawn(c, cx, cz, ahead = null) {
		if (!pool.length) return false // no roads within reach (out over the sea, or far off the map)
		for (let tries = 0; tries < 12; tries++) {
			const t = rnd() * pool.total
			let lo = 0, hi = pool.length - 1
			while (lo < hi) { const m = (lo + hi) >> 1; if (pool[m].cum < t) lo = m + 1; else hi = m }
			const w = ways[pool[lo].id], dir = w.one ? 0 : rnd() < 0.5 ? 0 : 1, open = lanesFor(w, dir), lane = open[Math.floor(rnd() * open.length)]
			const s0 = w.ends[dir].r + HALF + 1, s1 = w.L - w.ends[1 - dir].r - HALF - 2 // clear of the junctions
			if (s1 < s0) continue
			const s = s0 + rnd() * (s1 - s0), p = along(w, dir, s, 0, P)
			if (Math.hypot(p.x - cx, p.z - cz) > radius) continue
			if (ahead && (p.x - cx) * ahead[0] + (p.z - cz) * ahead[1] < 0 && rnd() < 0.7) continue // rather in front of the camera
			if (lanes.get(laneKey(w.id, dir, lane))?.some(o => Math.abs(o.s - s) < HALF + o.half + ROOM + 2)) continue
			if (w.zebras[dir].some(q => q.z.want && q.s - s > -8 && q.s - s < 45)) continue // not in front of people crossing
			c.on = true; c.w = w.id; c.dir = dir; c.s = s; c.lane = lane; c.cruise = 0.85 + 0.3 * rnd()
			c.vmax = SPEED[w.k] * c.cruise; c.v = Math.min(c.vmax * 0.8, Math.sqrt(2 * DEC * (s1 - s)))
			enlist(c)
			return true
		}
		return false
	}
	// one more way onto the end of a car's plan: rather straight on, rather a big road, never straight back
	function extend(c) {
		const last = c.plan.at(-1), w = last ? last.w : ways[c.w], dir = last ? last.dir : c.dir, lane = last ? last.lane : c.lane
		if (last && !last.w) return false
		const node = w.ends[dir ? 0 : 1], a = along(w, dir, w.L, 0, {}), b = {}
		let sum = 0
		const opts = []
		for (const o of node.ends) {
			if (o.id === w.id) continue
			const nw = ways[o.id], nd = o.end
			if (nd === 1 && nw.one) continue // would drive against a one-way street
			along(nw, nd, 0, 0, b)
			const cos = a.dx * b.dx + a.dz * b.dz
			sum += TURN_W[nw.k] * (nw.k <= w.k + 1 ? 1 : 0.3) * (cos > 0.8 ? 3 : cos < -0.8 ? 0.02 : 1)
			opts.push({ w: nw, dir: nd, cum: sum, cos, right: a.dx * b.dz - a.dz * b.dx })
		}
		if (!opts.length) return false
		const t = rnd() * sum, o = opts.find(x => x.cum >= t) || opts.at(-1)
		// into the nearest lane when turning, else keeping to the kerb or to the middle as before
		const open = lanesFor(o.w, o.dir)
		const to = o.cos > 0.5 ? open.reduce((a, l) => Math.abs(l - lane) < Math.abs(a - lane) ? l : a) : o.right > 0 ? open.at(-1) : open[0]
		c.plan.push({ w: o.w, dir: o.dir, lane: to, join: join(w, dir, lane, o.w, o.dir, to) })
		return true
	}

	// ---- the buses, as obstacles ----
	let buses = []
	const track = new WeakMap()
	function placeBuses(list, dt) {
		buses = []
		for (const b of list) {
			let t = track.get(b)
			if (!t) track.set(b, t = { bus: true, half: BUS_HALF, x: b.x, z: b.z, v: 0, age: 0 })
			t.age += dt
			const d = Math.hypot(b.x - t.x, b.z - t.z)
			if (d > 0.01 || t.age > 0.5) { t.v = d > 60 || !t.age ? 0 : d / t.age; t.x = b.x; t.z = b.z; t.age = 0 } // buses may move only every few frames
			t.dx = b.dx; t.dz = b.dz; t.h = b.h || 0; t.w = -1
			let best = 2.4 // how far off the middle of a lane it may be
			const beside = new Map() // where mapped streets run into one another it is in a lane of each: way -> { off, dir, lane, s }
			for (const { w, i } of segs.get(cellKey(Math.floor(b.x / SEG), Math.floor(b.z / SEG))) || []) {
				const [ax, az] = w.P[i - 1], l = w.cum[i] - w.cum[i - 1] || 1, ex = (w.P[i][0] - ax) / l, ez = (w.P[i][1] - az) / l
				const cos = ex * b.dx + ez * b.dz, e = (b.x - ax) * ex + (b.z - az) * ez
				if (w.under || Math.abs(cos) < 0.8 || (cos < 0 && w.one) || e < -1 || e > l + 1) continue // (the buses here are those in the streets)
				if (Math.abs((w.E ? w.E.h(w.u0 + w.cum[i - 1] + e) : 0) - t.h) > 3) continue // over or under a bridge
				const dir = cos < 0 ? 1 : 0, right = ((b.z - az) * ex - (b.x - ax) * ez) * (dir ? -1 : 1)
				for (let lane = 0; lane < w.per; lane++) {
					const off = Math.abs(right - laneOff(w, lane))
					const s = dir ? w.L - w.cum[i - 1] - e : w.cum[i - 1] + e
					if (off < best) { best = off; t.w = w.id; t.dir = dir; t.lane = lane; t.s = s }
					if (off < (beside.get(w.id)?.off ?? BESIDE)) beside.set(w.id, { off, dir, lane, s })
				}
			}
			if (t.w >= 0) { enlist(t); ways[t.w].busAt = time; ways[t.w].busLane[t.dir] = t.lane }
			for (const [w, o] of beside) if (w !== t.w) enlist({ bus: true, half: BUS_HALF, v: t.v, w, dir: o.dir, lane: o.lane, s: o.s })
			buses.push(t)
		}
	}
	// a bus on (or, within 2 s, about to be on) this path across a junction
	function busOn(J, c) {
		for (const b of buses) {
			const x = J.X[0] - b.x, z = J.Z[0] - b.z
			if (x * x + z * z > 3600 || Math.abs(b.h - J.h) > 3) continue
			if (b.w === c.w && b.dir === c.dir && b.lane === c.lane) continue // in its own lane: followed, or behind
			const front = BUS_HALF + 1.5 + b.v * 2
			for (let i = 0; i < J.pts.length; i += 2) {
				const px = J.pts[i] - b.x, pz = J.pts[i + 1] - b.z, f = px * b.dx + pz * b.dz
				if (f > -BUS_HALF - 1.5 && f < front && Math.abs(px * b.dz - pz * b.dx) < 2.5) return true
			}
		}
		return false
	}

	// ---- people crossing ----
	// a bus that would be at the zebra before someone stepping out now is across
	function busNear(q, need) {
		for (const b of buses) {
			const x = q.x - b.x, z = q.z - b.z, along = b.dx * q.dx + b.dz * q.dz
			if (Math.abs(b.h) > 3 || (q.one ? along < 0.5 : Math.abs(along) < 0.5)) continue
			const f = x * b.dx + z * b.dz
			// it may speed up on the way, or leave its stop; lights hold it as well, unless it is past them already
			const reach = BUS_HALF + 4 + (q.lights.length ? 1.5 * b.v : Math.max(b.v, b.v > 0.3 ? 8 : 5) * need)
			if (f > -BUS_HALF - 2.5 && f < reach && Math.abs(x * b.dz - z * b.dx) < q.hw + 1) return true
		}
		return false
	}
	const needOf = q => (2 * q.hw + 4) / 1.2 // s to get across
	const redLeft = (q, sig) => Math.min(...q.lights.map(p => { const ph = mod(sig + p, CYCLE); return ph >= GREEN + AMBER ? CYCLE - ph : 0 }))
	function zebrasBefore(sig) { // whom the cars are to stop for in this frame
		for (const q of busy) {
			const held = q.held >= clock - 1, asked = q.asked >= clock - 1, need = needOf(q)
			if (held) { if (q.since === Infinity) q.since = time }
			else if (q.since < Infinity) { q.since = Infinity; q.rest = time + REST }
			q.may = asked && (q.lights.length ? redLeft(q, sig) > need : time >= q.rest && !(time - q.since > FLOW)) && !busNear(q, need)
			q.want = held || q.may
			if (!held && !asked) { q.want = q.go = false; busy.delete(q) }
		}
	}
	function zebrasAfter() { // is it clear, now that the cars have moved
		for (const q of busy) q.go = q.may && q.late !== clock && !cars.some(c => {
			if (!c.on || c.h > 3) return false
			const x = q.x - c.x, z = q.z - c.z
			if (x * x + z * z > 400) return false
			const f = x * c.dx + z * c.dz
			return f > -HALF - 2.3 && f < HALF + LINE - 0.4 + (c.v > 1 ? 0.8 : 0) && Math.abs(x * c.dz - z * c.dx) < q.hw + 1 && Math.abs(c.dx * q.dx + c.dz * q.dz) > 0.5
		})
	}
	// For the people (pedestrians.mjs): ask every frame while waiting at the kerb, true: go; hold every frame while on it
	const crossings = {
		get: k => zebras.get(k),
		keys: () => zebras.keys(),
		ask(q) { q.asked = clock; busy.add(q); if (q.go) q.held = clock; return q.go },
		hold(q) { q.held = clock; busy.add(q) },
		// someone on a zebra at (x, z) walking along (dx, dz): should they stand and let a bus by (one that has come round
		// a corner since they stepped out)? Not once they are in its way: then on, and out of it
		bus(x, z, dx, dz, v = 1.25) {
			for (const b of buses) {
				const px = x - b.x, pz = z - b.z
				if (b.v < 0.3 || px * px + pz * pz > 2500 || Math.abs(b.h) > 3) continue
				const f = px * b.dx + pz * b.dz, side = px * b.dz - pz * b.dx, to = -Math.sign(side) * (dx * b.dz - dz * b.dx) * v, l = Math.abs(side)
				if (to < 0.3 || l < 1.8 || f < -BUS_HALF - 1) continue
				if ((l - 1.8) / to < (f + BUS_HALF + 1) / b.v && (l + 1.8) / to > (f - BUS_HALF - 1) / b.v) return true
			}
			return false
		},
	}

	// ---- junctions ----
	const before = (a, b) => { // does a go before b
		// by when each began to wait: a time still running would differ between the two askings, and each defer to the other
		const pa = time - a.since > PATIENCE, pb = time - b.since > PATIENCE
		if (pa !== pb) return pa
		if (pa) return a.since < b.since || (a.since === b.since && a.i < b.i)
		return a.k !== b.k ? a.k < b.k : a.i < b.i
	}
	const lastOf = p => lanes.get(laneKey(p.w.id, p.dir, p.lane))?.at(-1)
	// is there no place to wait on this way, between the junction before it and the one after?
	const tooShort = (p, next) => p.w.L - next.join.zA - 1 - HALF < p.join.zB + HALF
	// claim plan[i]'s junction, with those right after it too close to stop before; all or none
	function claim(c, i, near) {
		let end = i
		while (end - i < 5) {
			if (end + 1 >= c.plan.length && !extend(c)) break
			if (!tooShort(c.plan[end], c.plan[end + 1])) break
			end++
		}
		let taken = false
		for (let j = i; j <= end; j++) {
			const { join: J } = c.plan[j]
			for (const h of J.node.holds) if (h.c !== c && clash(h.join, J)) { taken = true; break }
			for (const w of J.node.waits) if (w.c !== c && w.t >= clock - 1 && w.c.on && clash(w.join, J) && before(w.c, c)) { taken = true; break }
			if (taken) break
		}
		if (taken) {
			if (near) for (let j = i; j <= end; j++) {
				const N = c.plan[j].join.node
				N.waits = N.waits.filter(w => w.t >= clock - 1 && w.c !== c)
				N.waits.push({ c, join: c.plan[j].join, t: clock })
			}
			return false
		}
		for (let j = i; j <= end; j++) if (busOn(c.plan[j].join, c)) return false
		// nor to stop in the junction for someone on a zebra just beyond it
		for (let j = i; j <= end; j++) if (c.plan[j].w.zebras[c.plan[j].dir].some(q => q.z.want && q.s - LINE < c.plan[j].join.zB + 2 * HALF)) return false
		// room to clear it: the last car beyond is far enough on, or moving off
		if (end > i || c.plan[i].join.node.junction) for (let j = i; j <= end; j++) {
			const q = lastOf(c.plan[j])
			if (q && q !== c && q.v < 3 && q.s - q.half - ROOM < c.plan[j].join.zB + 2 * HALF) return false
		}
		for (let j = i; j <= end; j++) {
			const J = c.plan[j].join
			if (c.claims.some(h => h.join === J && !h.passed)) continue
			const h = { c, node: J.node, join: J, passed: false, gone: 0 }
			c.claims.push(h); J.node.holds.push(h)
		}
		return true
	}

	// how far a car may go, and how fast for what is ahead
	function look(c, lead, sig) {
		const w = ways[c.w], sight = c.v * c.v / (2 * DEC) + 22
		let limit = lead ? lead.s - c.s - c.half - lead.half - ROOM : Infinity, cap = c.vmax
		const red = (way, dir, from) => { // from: metres to the start of the way
			for (const st of way.stops[dir]) {
				const d = from + st.s - HALF
				if (d < -HALF) continue
				if (d > sight) break
				const ph = mod(sig + st.phase, CYCLE)
				if (ph >= GREEN + AMBER || (ph >= GREEN && d > c.v * c.v / (2 * DEC))) return d
			}
			return Infinity
		}
		const zebra = (way, dir, from) => {
			let to = Infinity
			for (const { s, z } of way.zebras[dir]) {
				const d = from + s - LINE - HALF
				if (d < -0.6) continue
				if (d > sight) break
				// people on it or about to be; or no room beyond, so it would come to stand on the stripes
				const full = way === w && lead && lead.v < 2 && lead.s > s && lead.s - lead.half - ROOM - 2 * HALF < s + 2
				if (!z.want && !full) continue
				if (d < c.v * c.v / (3 * DEC) - 0.1) { if (z.want) z.late = clock; continue } // too close to stop
				to = Math.min(to, Math.max(d, 0))
			}
			return to
		}
		if (c.in && c.s < c.in.rB) cap = Math.min(cap, c.in.v)
		let stop = red(w, c.dir, -c.s), from = w.L - c.s
		limit = Math.min(limit, stop, zebra(w, c.dir, -c.s))
		for (let i = 0; i < 8 && from < sight && limit > from - 30; i++) {
			if (i >= c.plan.length && !extend(c)) break
			const p = c.plan[i], J = p.join, line = from - J.zA
			cap = Math.min(cap, Math.sqrt(J.v * J.v + 2 * DEC * 0.6 * Math.max(from - J.rA, 0)))
			const held = c.claims.some(h => h.join === J && !h.passed)
			if (!held) {
				// its lights: behind the line, or on this way's far end (a stop line can lie before its start)
				const s2 = red(p.w, p.dir, from), d = line - 1 - HALF
				if (s2 < line) limit = Math.min(limit, s2)
				if (limit < d || !claim(c, i, d < 12 + c.v)) { limit = Math.min(limit, Math.max(d, 0)); if (d < 3) c.blocked = true; break }
			}
			for (const h of J.node.holds) if (h.c !== c && h.passed && h.join.from === J.from && h.c.on) limit = Math.min(limit, from + h.gone - 2 * HALF - ROOM)
			// lights further on, unless this way is just the middle of a junction already claimed
			const next = c.plan[i + 1]
			if (!next || !c.claims.some(h => h.join === next.join && !h.passed)) limit = Math.min(limit, red(p.w, p.dir, from))
			limit = Math.min(limit, zebra(p.w, p.dir, from))
			const q = lastOf(p)
			if (q && q !== c) { limit = Math.min(limit, from + q.s - c.half - q.half - ROOM); break }
			from += p.w.L
		}
		c.limit = limit; c.cap = cap
	}

	// move over for a bus coming up behind, into the lane beside if there is room
	function yieldTo(c, behind) {
		const w = ways[c.w]
		if (!behind?.bus || w.per < 2 || c.shift || c.claims.length || c.s - behind.s > 60) return
		if (c.s < (c.in?.zB ?? 0) + 3 || c.s > w.L - 40) return
		for (const lane of [c.lane - 1, c.lane + 1]) {
			if (!w.open[c.dir].includes(lane)) continue
			if (lanes.get(laneKey(c.w, c.dir, lane))?.some(o => o.s - c.s < HALF + o.half + 4 && c.s - o.s < HALF + o.half + 4 + o.v)) continue
			c.shift = laneOff(w, c.lane) - laneOff(w, lane)
			c.lane = lane; c.plan.length = 0
			enlist(c) // now in both lists, till the next frame
			lanes.get(laneKey(c.w, c.dir, lane)).sort((x, y) => y.s - x.s)
			return
		}
	}

	let lastFwd = [0, 1], removed = 0
	// buses: [{ x, z, h, dx, dz }], h the height above the ground, dx, dz the unit heading; the same object for the same bus every time
	function update(dt, { cam, sig, hour, fwd, player = null, buses: busList = [] }) {
		dt = Math.min(Math.max(dt, 0), 0.25)
		clock++; time += dt
		const cx = cam.x, cz = cam.z
		if (!poolAt || Math.hypot(cx - poolAt[0], cz - poolAt[1]) > CELL) refreshPool(cx, cz)
		if (fwd) lastFwd = fwd
		lanes.clear()
		let active = 0
		for (const c of cars) if (c.on) { active++; enlist(c) }
		placeBuses(busList, dt)
		zebrasBefore(sig)
		// how many cars the hour and the network around the camera call for
		const h0 = Math.floor(mod(hour, 24)), f = mod(hour, 1)
		const share = DAY[h0] + (DAY[(h0 + 1) % 24] - DAY[h0]) * f
		const want = Math.min(capacity, Math.round(pool.total * share * (cam.y > 600 ? 0.5 : 1)))
		let misses = 0
		for (const c of cars) {
			// a few misses and the rest wait for the next frame (a long way only partly within reach misses often)
			if (active < want && !c.on) { if (misses < 24) { if (spawn(c, cx, cz)) active++; else misses++ } }
			else if (active > want && c.on && rnd() < 0.02) { remove(c); active-- }
		}
		for (const a of lanes.values()) if (a.length > 1) a.sort((x, y) => y.s - x.s) // front first
		for (const a of [...lanes.values()]) for (let i = 0; i < a.length; i++) {
			const c = a[i]
			if (c.bus || !c.on || c.seen === clock) continue
			c.seen = clock; c.blocked = false; c.k = ways[c.w].k
			look(c, a[i - 1], sig)
			// the player's car, whichever way it stands: nobody drives into it
			if (player && Math.abs(player.x - c.x) < 24 && Math.abs(player.z - c.z) < 24) { const dx = player.x - c.x, dz = player.z - c.z, on = dx * c.dx + dz * c.dz, turned = Math.abs(player.dx * c.dz - player.dz * c.dx); if (on > 0 && Math.abs(dz * c.dx - dx * c.dz) < 1.75 + 1.25 * turned) { const gap = on - HALF - 2.9 + 1.2 * turned; if (gap < c.limit) { c.limit = Math.max(0, gap); c.blocked = true } } }
			// speed for the free distance (stopping distance), easing up and down
			const target = Math.min(c.cap, Math.sqrt(2 * DEC * Math.max(c.limit, 0)))
			c.v = target > c.v ? Math.min(target, c.v + ACC * dt) : Math.max(target, c.v - DEC * 2 * dt)
			const go = Math.min(c.v * dt, Math.max(c.limit, 0))
			if (go < c.v * dt) c.v = Math.min(c.v, go / (dt || 1))
			c.s += go
			c.since = !c.blocked ? Infinity : c.v < 1 ? Math.min(c.since, time) : c.since
			c.still = c.blocked && go < 0.01 ? c.still + dt : 0
			if (c.shift) { const d = Math.min(Math.abs(c.shift), 1.2 * dt); c.shift -= Math.sign(c.shift) * d }
			for (let j = c.claims.length - 1; j >= 0; j--) {
				const h = c.claims[j]
				if (h.passed && (h.gone += go) > h.join.zB + HALF + 0.5) { h.node.holds.splice(h.node.holds.indexOf(h), 1); c.claims.splice(j, 1) }
			}
			if (!c.shift && a[i + 1]?.bus) yieldTo(c, a[i + 1])
		}
		// ends of ways, and cars left far behind
		for (const c of cars) {
			if (!c.on) continue
			while (c.s >= ways[c.w].L) {
				if (!c.plan.length && !extend(c)) { remove(c); break }
				const p = c.plan.shift(), h = c.claims.find(x => x.join === p.join && !x.passed)
				c.s -= ways[c.w].L; c.w = p.w.id; c.dir = p.dir; c.lane = p.lane; c.in = p.join
				if (h) { h.passed = true; h.gone = c.s }
				c.vmax = SPEED[p.w.k] * c.cruise
			}
			if (c.on) {
				pose(c, c)
				const d = Math.hypot(c.x - cx, c.z - cz)
				if (c.still > STUCK && d > 150) { removed++; remove(c) } else if (d > radius * 1.15) remove(c)
			}
			if (!c.on && spawn(c, cx, cz, lastFwd)) pose(c, c)
		}
		zebrasAfter()
	}
	return { take: c => { if (c.on) remove(c) }, ways, nodes, cars, update, clash, crossings, get buses() { return buses }, get removed() { return removed } }
}
