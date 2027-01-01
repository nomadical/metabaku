// The streets' geometry as typed arrays, with no three.js, so a worker can build it (workers don't get the
// page's import map); streets.mjs has the materials and meshes. See streets.mjs for what is drawn.
import earcut from '../lib/earcut-2.2.4.mjs'
import { forkGores, sweptWidening, junctionAsphalt } from './gores.mjs?v=4'

// Widths by rank (motorway/trunk, primary, secondary/tertiary, residential), checked against Esri
// imagery of Baku: lane widths per the Soviet/Azerbaijani street norms (3.75 m on trunk roads down to
// 3.25 m on residential streets); untagged one-way avenue halves carry 3 lanes, untagged tertiary
// two-way streets 2. Kerbside: parked cars (2.2 m) on secondary/tertiary/residential streets unless OSM's
// parking:* tags say otherwise; a gutter or shoulder on the avenues.
const LANE_W = [3.75, 3.5, 3.5, 3.25]
const LANES_TWO_WAY = [6, 4, 4, 2], LANES_ONE_WAY = [3, 3, 2, 1], LANES_TERTIARY = 2
const PARK_W = 2.2, GUTTER_W = [0.75, 0.5, 0.5, 0.5], PARKED = [false, false, true, true]
const LIVING_HW = 2.6, MEDIAN = 0.6
export const SIDEWALK_W = [4, 4.5, 3.5, 2.5]
// carriageway heights by rank: wider streets lie on top where they cross (log depth keeps cm apart)
export const ROAD_Y = [0.3, 0.28, 0.26, 0.24], MINOR_Y = 0.21
const GORE_Y = 0.22, WALK_Y = 0.18, KERB_UP = 0.02, PATH_Y = 0.16, PLAZA_Y = 0.14, OLD_Y = 0.03
const JUNCTION_PAD = 1.5, CLR_MAX = 2, DC_MAX = 5

export const key = ([lon, lat]) => lon + ',' + lat
export const lanesOf = r => r.l || (r.o ? LANES_ONE_WAY[r.k] : r.t ? LANES_TERTIARY : LANES_TWO_WAY[r.k])
// half width of the travel lanes (m)
export const travelHwOf = r => r.n ? LIVING_HW : lanesOf(r) * LANE_W[r.k] / 2
// kerbside strip each side (m): parked cars or gutter; tagged parking on one side only is split evenly,
// since the OSM line runs down the middle of the carriageway
export const sideOf = r => r.n ? 0 : r.pk != null ? (r.pk * PARK_W + (2 - r.pk) * GUTTER_W[r.k]) / 2 : PARKED[r.k] ? PARK_W : GUTTER_W[r.k]
// half width of a carriageway, kerb to kerb (m)
export const hwOf = r => travelHwOf(r) + sideOf(r)
// offset of the kerb lane's middle right of the centre line (m): where a bus drives
export const kerbLaneOf = r => Math.max(0, travelHwOf(r) - (r.n ? LIVING_HW : LANE_W[r.k]) / 2)

// faces up (CCW seen from above) so the front face catches the sun; see groundLayers.faceUp
function faceUp(pos, idx) {
	for (let t = 0; t < idx.length; t += 3) {
		const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3
		const cy = (pos[c] - pos[a]) * (pos[b + 2] - pos[a + 2]) - (pos[b] - pos[a]) * (pos[c + 2] - pos[a + 2])
		if (cy < 0) { const tmp = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = tmp }
	}
	return idx
}

// points and unit tangents along a projected polyline at the given (sorted) distances;
// at original vertices the tangent is the mitred average of the two segments
function sampleLine(P, cum, us) {
	const out = []
	let i = 0
	for (const u of us) {
		while (i < P.length - 2 && cum[i + 1] <= u) i++
		const a = P[i], b = P[i + 1], L = cum[i + 1] - cum[i] || 1
		const t = Math.min(Math.max((u - cum[i]) / L, 0), 1)
		let dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, miter = 1
		const atVertex = Math.abs(u - cum[i]) < 1e-6 ? i : Math.abs(u - cum[i + 1]) < 1e-6 ? i + 1 : -1
		if (atVertex > 0 && atVertex < P.length - 1) {
			const p = P[atVertex - 1], q = P[atVertex], r = P[atVertex + 1]
			let ax = q[0] - p[0], az = q[1] - p[1]; const la = Math.hypot(ax, az) || 1; ax /= la; az /= la
			let bx = r[0] - q[0], bz = r[1] - q[1]; const lb = Math.hypot(bx, bz) || 1; bx /= lb; bz /= lb
			dx = ax + bx; dz = az + bz; const l = Math.hypot(dx, dz)
			if (l < 1e-3) { dx = ax; dz = az } else { dx /= l; dz /= l; miter = 1 / Math.max(dx * ax + dz * az, 0.5) }
		}
		out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, dx, dz, miter])
	}
	return out
}

function cumulative(P) {
	const cum = [0]
	for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
	return cum
}

// sorted, de-duplicated sample distances: the original vertices plus every kink of the marking functions
function samplePoints(cum, specials) {
	const total = cum[cum.length - 1], us = [...cum]
	for (const list of specials) {
		list.sort((a, b) => a.u - b.u)
		list.forEach((s, j) => {
			for (const d of s.kinks) us.push(s.u + d, s.u - d)
			us.push(s.u)
			if (j) us.push((s.u + list[j - 1].u) / 2)
		})
	}
	us.sort((a, b) => a - b)
	const out = []
	for (const u of us) if (u >= 0 && u <= total && (!out.length || u - out[out.length - 1] > 0.05)) out.push(u)
	if (out[out.length - 1] < total - 1e-6) out.push(total)
	return out
}

class Ribbons {
	constructor(attrs) { this.pos = []; this.idx = []; this.attrs = Object.fromEntries(attrs.map(([n, s]) => [n, { s, a: [] }])); this.list = Object.entries(this.attrs).map(([n, at]) => [n, at.a]) }
	// one strip: rows of vertices across (offsets, or offsets(i) per sample) at each sample; vals(i, j)
	// gives attribute values; y: one height, one per sample (bridges and their ramps) or y(i, j)
	strip(samples, offsets, y, vals) {
		const base = this.pos.length / 3, n = (typeof offsets === 'function' ? offsets(0) : offsets).length
		samples.forEach(([x, z, dx, dz, miter], i) => {
			const offs = typeof offsets === 'function' ? offsets(i) : offsets
			for (let j = 0; j < n; j++) {
				const o = offs[j] * miter
				this.pos.push(x - dz * o, typeof y === 'number' ? y : typeof y === 'function' ? y(i, j) : y[i], z + dx * o) // offset > 0 = right of travel
				const v = vals(i, j)
				for (const [name, a] of this.list) for (const x of v[name]) a.push(x)
			}
			if (i) for (let j = 0; j < n - 1; j++) {
				const a = base + (i - 1) * n + j, b = a + n
				this.idx.push(a, b, a + 1, a + 1, b, b + 1)
			}
		})
	}
	poly(P, holes, y, vals) {
		const base = this.pos.length / 3, flat = [], holeIdx = []
		for (const p of P) flat.push(p[0], p[1])
		for (const h of holes) { holeIdx.push(flat.length / 2); for (const p of h) flat.push(p[0], p[1]) }
		const tris = earcut(flat, holeIdx.length ? holeIdx : null)
		for (let i = 0; i < flat.length; i += 2) {
			this.pos.push(flat[i], y, flat[i + 1])
			const v = vals(flat[i], flat[i + 1])
			for (const [name, a] of this.list) for (const x of v[name]) a.push(x)
		}
		for (const t of tris) this.idx.push(base + t)
	}
	// typed arrays for a BufferGeometry (or a postMessage): { pos, idx, attrs: { name: [Float32Array, size] } }
	arrays() {
		const attrs = {}
		for (const [name, at] of Object.entries(this.attrs)) attrs[name] = [new Float32Array(at.a), at.s]
		return { pos: new Float32Array(this.pos), idx: new Uint32Array(faceUp(this.pos, this.idx)), attrs }
	}
}

// middle: how far it is to the middle of the median instead (its pavement ends there, or the two halves' pavements
// would lie on each other), for halves up to that many metres of median apart
export function medianLimits(roads, proj, { middle = 0 } = {}) {
	const C = 40, grid = new Map(), cell = (x, z) => Math.floor(x / C) * 100003 + Math.floor(z / C)
	for (const r of roads) {
		if (!r.o || r.n) continue
		const P = r.p.map(([lon, lat]) => proj(lon, lat)), hw = hwOf(r)
		for (let i = 0; i < P.length - 1; i++) {
			const [ax, az] = P[i], [bx, bz] = P[i + 1], l = Math.hypot(bx - ax, bz - az)
			if (l < 0.01) continue
			const s = { r, ax, az, ux: (bx - ax) / l, uz: (bz - az) / l, l, hw }
			for (let gx = Math.floor(Math.min(ax, bx) / C); gx <= Math.floor(Math.max(ax, bx) / C); gx++)
				for (let gz = Math.floor(Math.min(az, bz) / C); gz <= Math.floor(Math.max(az, bz) / C); gz++) {
					const k = gx * 100003 + gz
					if (!grid.has(k)) grid.set(k, [])
					grid.get(k).push(s)
				}
		}
	}
	return (r, x, z, dx, dz) => {
		if (!r.o || r.n) return Infinity
		const hw = hwOf(r), seen = new Set()
		let lim = Infinity
		for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of grid.get(cell(x + i * C, z + j * C)) || []) {
			if (s.r === r || seen.has(s)) continue
			seen.add(s)
			if (s.ux * dx + s.uz * dz > -0.8) continue // opposite direction, roughly parallel
			const t = (x - s.ax) * s.ux + (z - s.az) * s.uz
			if (t < -2 || t > s.l + 2) continue
			const px = s.ax + s.ux * Math.max(0, Math.min(s.l, t)), pz = s.az + s.uz * Math.max(0, Math.min(s.l, t))
			const wx = px - x, wz = pz - z, d = Math.hypot(wx, wz)
			if (d > hw + s.hw + Math.max(MEDIAN, middle) || wx * dz - wz * dx <= 0) continue // only halves on the left
			lim = Math.min(lim, !middle ? d * hw / (hw + s.hw) - MEDIAN / 2 : d > hw + s.hw + MEDIAN ? (d + hw - s.hw) / 2 : d * hw / (hw + s.hw))
		}
		return lim
	}
}

// elev: optional buildElevation() (or elevationProfiles()) result; bridges and their ramps follow its height profiles
// far: the version for tiles over a kilometre away, where the markings have faded out: samples only at
// the polyline's own vertices (and a bridge's height samples), no kinks for junctions and crossings, and
// sidewalks without the separate kerb strip (its colour comes from the interpolated distance anyway).
// doc.oldCity: optional [lon, lat] ring (inside the Old City's walls): paved all over in limestone setts,
// and its streets and lanes in the same setts instead of asphalt
const insideLL = ([x, z], P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) s = !s } return s }
// a way is the Old City's if most of its points are (those through the gates begin outside)
export const oldCityTest = old => l => !!old && l.p.length > 1 && l.p.filter(c => insideLL(c, old)).length * 2 >= l.p.length
// a way mostly outside that runs in over the edge: cut there, its inner stretches the Old City's
export function cutAtOldCity(l, old) {
	const runs = []
	let p = [l.p[0]]
	const end = () => { if (p.length > 1) { const [a, b] = p, oc = insideLL([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], old); runs.push({ ...l, p, oc }) } }
	for (let i = 1; i < l.p.length; i++) {
		const a = l.p[i - 1], b = l.p[i], ts = []
		for (let j = 1; j < old.length; j++) {
			const c = old[j - 1], d = old[j], rx = b[0] - a[0], ry = b[1] - a[1], qx = d[0] - c[0], qy = d[1] - c[1], den = rx * qy - ry * qx
			if (!den) continue
			const t = ((c[0] - a[0]) * qy - (c[1] - a[1]) * qx) / den, s = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den
			if (t > 1e-6 && t < 1 - 1e-6 && s >= 0 && s < 1) ts.push(t)
		}
		for (const t of ts.sort((x, y) => x - y)) { const m = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; p.push(m); end(); p = [m] }
		p.push(b)
	}
	end()
	return runs
}
export function streetArrays(doc, proj, elev = null, { far = false } = {}) {
	const old = doc.oldCity, most = oldCityTest(old), inOld = l => l.oc ?? most(l)
	const minor = !old ? doc.minor || [] : (doc.minor || []).flatMap(m => (m.p.length < 2 || most(m) || !m.p.some(c => insideLL(c, old)) ? [m] : cutAtOldCity(m, old)))
	const roads = doc.roads.filter(r => r.p.length > 1 && !inOld(r))
	// junctions: nodes with three or more street arms (an end node is one arm, an inner node two)
	const arms = new Map(), jhw = new Map()
	for (const r of roads) {
		const hw = hwOf(r)
		r.p.forEach((c, i) => {
			const k = key(c), a = i === 0 || i === r.p.length - 1 ? 1 : 2
			arms.set(k, (arms.get(k) || 0) + a)
			jhw.set(k, Math.max(jhw.get(k) || 0, hw))
		})
	}
	const crossings = new Set((doc.crossings || []).map(key))
	const innerLimit = medianLimits(roads, proj), medianMiddle = medianLimits(roads, proj, { middle: 2 * Math.max(...SIDEWALK_W) })

	const asphalt = new Ribbons([['aRd', 4], ['aRx', 4]])
	const pave = new Ribbons([['aPv', 3]])
	for (const r of roads) {
		const P = r.p.map(([lon, lat]) => proj(lon, lat)), cum = cumulative(P)
		const L = lanesOf(r)
		const hw = hwOf(r), tw = travelHwOf(r), rw = hw // right edge; the left one may be pulled in
		const junctions = [], cross = []
		r.p.forEach((c, i) => {
			const k = key(c)
			if (arms.get(k) >= 3) { const pad = jhw.get(k) + JUNCTION_PAD; junctions.push({ u: cum[i], pad, kinks: [pad, pad + CLR_MAX] }) }
			if (crossings.has(k)) cross.push({ u: cum[i], kinks: [DC_MAX, 2, 2.8, 3.2] })
		})
		const E = elev?.of(r)
		const lifts = E ? E.us.map(u => ({ u, kinks: [] })) : []
		const us = samplePoints(cum, far ? [lifts] : [junctions, cross, lifts])
		const S = sampleLine(P, cum, us)
		const clr = us.map(u => { let c = CLR_MAX; for (const j of junctions) c = Math.min(c, Math.abs(u - j.u) - j.pad); return c })
		const dc = us.map(u => { let best = DC_MAX; for (const c of cross) { const d = u - c.u; if (Math.abs(d) < Math.abs(best)) best = d } return Math.max(-DC_MAX, Math.min(DC_MAX, best)) })
		const mode = r.n ? 0 : r.k <= 1 ? (r.o ? 2 : 3) : r.k === 2 ? 2 : (L >= 2 && r.l ? 1 : 0)
		const lift = E ? us.map(u => E.h(u)) : null, ys = y => lift ? lift.map(h => y + h) : y
		// left edge per sample; the travel lanes span [-tl, tw], the shader sees them centred (s - m, half width hl)
		const lw = S.map(([x, z, dx, dz]) => Math.max(Math.min(hw, innerLimit(r, x, z, dx, dz)), Math.min(hw, 1.5)))
		const tl = lw.map(e => Math.min(tw, e)), m = tl.map(t => (tw - t) / 2), hl = tl.map(t => (tw + t) / 2)
		// a one-lane slip road lies a little lower than the avenue it leaves or joins, whose markings run on over it
		const slip = r.o && L === 1 && r.k < 3 ? 0.01 : 0
		asphalt.strip(S, i => [-lw[i], rw], ys(ROAD_Y[r.k] - slip), (i, j) => ({ aRd: [us[i], (j ? rw : -lw[i]) - m[i], hl[i], clr[i]], aRx: [dc[i], L, r.o ? 1 : 0, mode] }))
		if (r.n || r.m) continue
		const sw = SIDEWALK_W[r.k]
		for (const side of [-1, 1]) {
			const wide = side > 0 ? null : S.map(([x, z, dx, dz], i) => Math.min(sw, Math.max(0, medianMiddle(r, x, z, dx, dz) - lw[i])))
			const as = i => { const w = wide ? wide[i] : sw; return far ? [0, w] : [0, Math.min(0.3, w), w] }
			// the kerb's edge stands up, the slabs behind it fall away a little: so where two streets' pavements meet at a
			// corner, a kerb shows above slabs
			const slope = (i, j) => WALK_Y + (j ? KERB_UP * 0.15 * (1 - as(i)[j] / sw) : KERB_UP) + (lift ? lift[i] : 0)
			pave.strip(S, i => as(i).map(a => side > 0 ? rw + a : -(lw[i] + a)), slope, (i, j) => ({ aPv: [us[i], as(i)[j], 0] }))
		}
	}
	// asphalt between carriageways that split or merge at a shallow angle, the rounded kerbs at junction
	// corners and the outside of tight curves widened for buses (gores.mjs; far away: no corners); not on ramps
	const ground = roads.filter(r => !elev?.of(r))
	for (const g of far ? [...forkGores(ground, proj, hwOf), ...sweptWidening(ground, proj, hwOf, kerbLaneOf)] : junctionAsphalt(ground, proj, hwOf, doc.minor || [], kerbLaneOf))
		asphalt.poly(g, [], GORE_Y, () => ({ aRd: [0, 0, 3, -1], aRx: [DC_MAX, 1, 0, -1] }))
	// the Old City: setts under everything inside the walls, its streets and lanes a little above in the same
	if (old) {
		pave.poly(old.slice(0, -1).map(([lon, lat]) => proj(lon, lat)), [], OLD_Y, () => ({ aPv: [0, 1, 4] })) // under its gardens' lawns (groundLayers.mjs: 0.1)
		for (const l of [...doc.roads, ...minor]) {
			if (!inOld(l)) continue
			const P = l.p.map(([lon, lat]) => proj(lon, lat)), cum = cumulative(P), w = l.k != null ? Math.min(hwOf(l), 3.5) : 2.2
			pave.strip(sampleLine(P, cum, cum), [-w, w], MINOR_Y, (i, j) => ({ aPv: [cum[i], j * 2 * w, 4] }))
		}
	}
	for (const m of minor) {
		if (m.p.length < 2 || inOld(m)) continue
		const P = m.p.map(([lon, lat]) => proj(lon, lat)), cum = cumulative(P)
		const S = sampleLine(P, cum, cum)
		asphalt.strip(S, [-2.2, 2.2], MINOR_Y, (i, j) => ({ aRd: [cum[i], j ? 2.2 : -2.2, 2.2, -1], aRx: [DC_MAX, 1, 0, -1] }))
	}
	for (const p of doc.paths || []) {
		if (p.p.length < 2) continue
		const P = p.p.map(([lon, lat]) => proj(lon, lat)), cum = cumulative(P), w = p.s ? 1.6 : 1.2
		const E = elev?.ofPath(p)
		const us = E ? samplePoints(cum, [E.us.map(u => ({ u, kinks: [] }))]) : cum
		pave.strip(sampleLine(P, cum, us), [-w, w], E ? us.map(u => PATH_Y + E.h(u)) : PATH_Y, (i, j) => ({ aPv: [us[i], j * 2 * w, inOld(p) ? 4 : 1] }))
	}
	for (const pl of doc.plazas || []) {
		const P = pl.r.slice(0, -1).map(([lon, lat]) => proj(lon, lat))
		if (P.length < 3 || (pl.y == null && inOld({ p: pl.r.slice(0, -1) }))) continue // a square in the Old City: its setts are down already
		pave.poly(P, (pl.i || []).map(h => h.slice(0, -1).map(([lon, lat]) => proj(lon, lat))), pl.y ?? PLAZA_Y, () => ({ aPv: [0, 1, pl.c === 2 ? 3.3 : pl.c ? 3 : 2] })) // y: parks paved under their lawns
	}
	return { asphalt: asphalt.arrays(), pave: pave.arrays() }
}
