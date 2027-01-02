// Where the road signs and the bus stops stand. No three.js here: tested by scripts/test_signs.mjs. The signs follow from the streets
// themselves: give way where a smaller street meets a bigger one, no entry where a one-way street ends, the arrows where a turn is not
// allowed, the zebra's sign before every zebra; "no stopping", by far the commonest in the centre (as Mapillary's photos count them), along the
// bigger streets by lot. So none of them contradicts the street it stands in, but which real corner has which sign is a guess.
// The stops are OSM's, with their names and the routes that call; a shelter where there is room for it behind the kerb, else a pole.
import { bySide, hash } from './lampPostsCore.mjs?v=3'
import { ROAD_Y } from './streetsCore.mjs?v=9'

// the plates, in the order of their pictures (signs.mjs)
export const PLATES = ['stop', 'yield', 'noentry', 'nostopping', 'priority', 'zebra', 'parking', 'bus', 'oneway', 'straightright', 'straightleft', 'straight', 'right', 'left']
const N = Object.fromEntries(PLATES.map((p, i) => [p, i]))
export const SHELTER = { l: 4.2, d: 1.6 } // m, along the street and across
const INNER = 4500, LIT = 25, ALONE = 3.2 // m: "no stopping" within this of the centre; lights this near rule the junction; no two signs closer

// People walk down the middle of a pavement: past a shelter they have to step aside, to the kerb's side of it. -> f(x0, z0, x1, z1): how far those
// who walk side by side between these two points must move, [dx, dz] (all of them alike), or null
export function roundShelters(stops) {
	const C = 32, G = new Map(), k = (x, z) => Math.floor(x / C) * 65536 + Math.floor(z / C), H = SHELTER.l / 2, CLEAR = SHELTER.d / 2 + 0.45
	for (const s of stops) if (s.shelter) for (const i of [-8, 8]) for (const j of [-8, 8]) { const q = k(s.x + i, s.z + j), L = G.get(q); if (!L) G.set(q, [s]); else if (!L.includes(s)) L.push(s) }
	return (x0, z0, x1, z1) => {
		for (const s of G.get(k((x0 + x1) / 2, (z0 + z1) / 2)) || []) {
			if (s.free === false) continue // not there: a house is
			const a = Math.abs(((x0 + x1) / 2 - s.x) * s.nz - ((z0 + z1) / 2 - s.z) * s.nx) - H - 0.7, b0 = (x0 - s.x) * s.nx + (z0 - s.z) * s.nz, b1 = (x1 - s.x) * s.nx + (z1 - s.z) * s.nz, b = Math.min(b0, b1)
			if (a > 3 || b > CLEAR || Math.max(b0, b1) < -CLEAR) continue // past it, before it, or behind its back
			const t = Math.min(1, 1 - a / 3), w = t * t * (3 - 2 * t) * (CLEAR - b); return [s.nx * w, s.nz * w]
		}
		return null
	}
}

// doc: roads.json; routes: bus_routes_osm.json's; the rest as for lampPosts.
// -> { signs: [{ x, z, y, nx, nz (the way it faces), plates: [1 or 2 numbers], stop (a number, or -1) }],
//      stops: [{ x, z, y, nx, nz (towards the street), name, lines: ['5', ...], shelter: true | false }] }
export function streetSigns(doc, proj, { elev = null, skip = null, houses = null, areas = [], off = [], routes = [], centre = [0, 0], shared = null } = {}) {
	const { roads, streets, room, put } = bySide(doc, proj, { elev, houses, areas, off, shared }), signs = [], stops = []
	const level = (R, u) => !R.E || R.E.h(u) < 0.3
	for (const R of roads) { R.L = [0]; for (let i = 1; i < R.P.length; i++) R.L.push(R.L[i - 1] + Math.hypot(R.P[i][0] - R.P[i - 1][0], R.P[i][1] - R.P[i - 1][1])); R.whole = R.L[R.L.length - 1] }
	const on = (R, d) => { const { P, L } = R; let i = 1; while (i < P.length - 1 && L[i] < d) i++; const l = L[i] - L[i - 1] || 1, t = (d - L[i - 1]) / l; return { x: P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, z: P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t, tx: (P[i][0] - P[i - 1][0]) / l, tz: (P[i][1] - P[i - 1][1]) / l } }
	// a sign for those who drive along R the way `go` (1, -1), d m from its start, on their right; moved back against their way where there is no room
	const sign = (R, d, go, plates, stop = -1, back = [0, 1.5, 3, 5, 7.5, -1.5]) => {
		for (const b of back) {
			const at = d - b * go; if (at < 0 || at > R.whole || !level(R, at)) continue
			const q = on(R, at), tx = q.tx * go, tz = q.tz * go; if (skip?.(q.x, q.z)) return false
			for (const o of [0.45, 0.3, 0.75]) { const x = q.x - tz * (R.hw + o), z = q.z + tx * (R.hw + o); if (!room(x, z, 0.06, R.id, 0)) continue; put(x, z, ALONE); signs.push({ x, z, y: ROAD_Y[R.r.k] + 0.1, nx: -tx, nz: -tz, plates: plates.map(p => N[p]), stop }); return true }
		}
		return false
	}

	// ---- bus stops first: they need the most room ----
	const calls = new Map()
	for (const r of routes) for (const s of r.stops || []) { const k = s.lon.toFixed(5) + s.lat.toFixed(5), c = calls.get(k); if (c) c.lines.add(r.number); else calls.set(k, { name: s.name || '', at: proj(s.lon, s.lat), lines: new Set([r.number]) }) }
	const taken = []
	for (const { name, at: [x, z], lines } of calls.values()) {
		let best = null, bd = 28
		for (const s of streets.at(x, z)) { if (s.id < 0 || roads[s.id].r.n || roads[s.id].r.m) continue; const e = Math.max(0, Math.min(s.l, (x - s.ax) * s.ex + (z - s.az) * s.ez)), d = Math.max(0, Math.hypot(x - s.ax - s.ex * e, z - s.az - s.ez * e) - s.hw); if (d < bd) { bd = d; best = [s, s.u + e, (z - s.az) * s.ex - (x - s.ax) * s.ez] } }
		if (!best) for (const R of roads) { if (R.r.n || R.r.m) continue; for (let i = 1; i < R.P.length; i++) { const [ax, az] = R.P[i - 1], l = R.L[i] - R.L[i - 1]; if (l < 0.01 || Math.abs(ax - x) > l + 30 || Math.abs(az - z) > l + 30) continue; const ex = (R.P[i][0] - ax) / l, ez = (R.P[i][1] - az) / l, e = Math.max(0, Math.min(l, (x - ax) * ex + (z - az) * ez)), d = Math.hypot(x - ax - ex * e, z - az - ez * e) - R.hw; if (d < bd) { bd = d; best = [{ id: R.id }, R.L[i - 1] + e, (z - az) * ex - (x - ax) * ez] } } }
		if (!best) continue
		const R = roads[best[0].id], go = R.r.o || best[2] >= 0 ? 1 : -1, q0 = on(R, best[1]) // the doors are on the right
		if (!level(R, best[1]) || skip?.(q0.x, q0.z)) continue
		const twin = taken.find(t => Math.hypot(t.q.x - q0.x, t.q.z - q0.z) < 32 && t.q.tx * t.go * q0.tx * go + t.q.tz * t.go * q0.tz * go > 0.5)
		if (twin) { for (const l of lines) twin.lines.add(l); continue }
		const S = { name, lines: new Set(lines), q: q0, go }
		let got = null
		if (R.r.k < 3 || hash(x, z) < 0.45) for (const c of [3.1, 2.8, 2.5]) { for (const m of [0, 5, -5, 10, -10, 16, -16]) {
			const d = best[1] + m; if (d < 3 || d > R.whole - 3 || !level(R, d)) continue
			const q = on(R, d), tx = q.tx * go, tz = q.tz * go, px = q.x - tz * (R.hw + c), pz = q.z + tx * (R.hw + c), H = SHELTER.l / 2 + 0.15, D = SHELTER.d / 2 + 0.1
			let free = true; for (const a of [-1, -0.5, 0, 0.5, 1]) for (const b of [-1, 0, 1]) if (free && !room(px + tx * a * H - tz * b * D, pz + tz * a * H + tx * b * D, 0.12, R.id, 0)) free = false
			if (free) { got = { x: px, z: pz, nx: tz, nz: -tx, tx, tz, d }; break }
		} if (got) break }
		if (got) { for (const a of [-1.6, 0, 1.6]) put(got.x + got.tx * a, got.z + got.tz * a, 1.1); stops.push({ x: got.x, z: got.z, y: ROAD_Y[R.r.k] + 0.1, nx: got.nx, nz: got.nz, name, lines: S.lines, shelter: true }) }
		// the blue plate on its pole, before the shelter; without one it carries the name as well
		const n = stops.length - (got ? 1 : 0), up = sign(R, (got ? got.d : best[1]) + go * (got ? 3.4 : 0), go, ['bus'], got ? -1 : n, [0, 1.5, -1.5, 4, -4, 8, -8, 12, -12])
		if (!got) { if (!up) continue; const s = signs[signs.length - 1]; stops.push({ x: s.x, z: s.z, y: s.y, nx: s.nx, nz: s.nz, name, lines: S.lines, shelter: false }) }
		taken.push(S)
	}
	for (const s of stops) s.lines = [...s.lines].sort((a, b) => parseInt(a) - parseInt(b) || (a < b ? -1 : 1))

	// ---- the junctions ----
	const nodes = new Map(), lights = (doc.signals || []).map(c => proj(...c)), lit = (x, z) => lights.some(l => Math.abs(l[0] - x) < LIT && Math.abs(l[1] - z) < LIT)
	for (const R of roads) { if (R.r.n || R.r.m) continue; R.r.p.forEach((c, j) => { const k = c[0] + ',' + c[1]; let L = nodes.get(k); if (!L) nodes.set(k, L = []); L.push([R, j]) }) }
	for (const L of nodes.values()) {
		// its arms: out along u (the street's own way: w = 1)
		const arms = []
		for (const [R, j] of L) for (const w of [1, -1]) { if (w > 0 ? j === R.P.length - 1 : j === 0) continue; const d = R.L[j], far = Math.max(0, Math.min(R.whole, d + w * 9)), p = on(R, far), [x, z] = R.P[j], l = Math.hypot(p.x - x, p.z - z); if (l > 0.5) arms.push({ R, d, w, k: R.r.k, ux: (p.x - x) / l, uz: (p.z - z) / l, into: !R.r.o || w < 0, out: !R.r.o || w > 0 }) }
		if (arms.length < 3) continue
		const [x, z] = L[0][0].P[L[0][1]], top = Math.min(...arms.map(a => a.k)), ruled = lit(x, z), own = hash(x, z)
		arms.forEach((a, i) => {
			const away = Math.max(...arms.filter(b => Math.abs(b.ux * a.uz - b.uz * a.ux) > 0.4).map(b => b.R.hw), 3), lot = q => hash(x + i * 7.3, z + q * 3.1), room = a.w > 0 ? a.R.whole - a.d : a.d
			if (room < away + 4) return
			if (a.into) { // those who come along it: towards the node, against u
				const plates = [], side = b => { const c = -(a.ux * b.ux + a.uz * b.uz), s = -a.ux * b.uz + a.uz * b.ux; return c > 0.7 ? 'straight' : c < -0.77 ? null : s > 0 ? 'right' : 'left' } // right of the way they go
				if (!ruled && a.k > top && (a.k < 3 || top < 3)) plates.push(lot(1) < 0.25 ? 'stop' : 'yield')
				else if (!ruled && a.k === top && a.k < 3 && arms.some(b => b.k > top && b.into) && lot(2) < 0.3) plates.push('priority')
				const ways = { straight: 0, right: 0, left: 0 }, may = { ...ways }; for (const b of arms) { const s = b !== a && side(b); if (s) { ways[s]++; if (b.out) may[s]++ } }
				const yes = Object.keys(may).filter(s => may[s]), no = Object.keys(ways).filter(s => ways[s] && !may[s])
				if (no.length && yes.length && lot(3) < 0.65) { const p = yes.length === 1 ? yes[0] : yes.includes('straight') ? 'straight' + yes.find(s => s !== 'straight') : null; if (p && N[p] !== undefined) plates.push(p) }
				if (plates.length) sign(a.R, a.d + a.w * (away + 2.2), -a.w, plates)
			}
			if (!a.out && lot(4) < (a.k < 2 ? 0.3 : 0.85)) sign(a.R, a.d + a.w * (away + 1.6), a.w, ['noentry'], -1, [0, -1.5, -3, -5, -7.5]) // it comes out here: nobody goes in
			else if (a.R.r.o && a.out && a.k > 1 && own < 0.5) sign(a.R, a.d + a.w * (away + 2), a.w, ['oneway'], -1, [0, -1.5, -3, -5])
		})
	}

	// ---- zebras: a sign each way ----
	for (const c of doc.crossings || []) {
		const [x, z] = proj(...c); let best = null, bd = 9
		for (const s of streets.at(x, z)) { if (s.id < 0 || roads[s.id].r.n) continue; const e = Math.max(0, Math.min(s.l, (x - s.ax) * s.ex + (z - s.az) * s.ez)), d = Math.hypot(x - s.ax - s.ex * e, z - s.az - s.ez * e); if (d < bd) { bd = d; best = [roads[s.id], s.u + e] } }
		if (!best || lit(x, z) && hash(x, z) < 0.6) continue
		for (const go of best[0].r.o ? [1] : [1, -1]) sign(best[0], best[1] - go * 3, go, ['zebra'])
	}

	// ---- along the streets ----
	for (const R of roads) {
		if (R.r.n || R.r.m || R.r.k > 2 && !R.r.pk || R.whole < 50) continue
		for (const go of R.r.o ? [1] : [1, -1]) for (let d = 28 + 30 * hash(R.id, go); d < R.whole - 20; d += 75 + 50 * hash(R.id, d)) {
			const q = on(R, d), near = Math.hypot(q.x - centre[0], q.z - centre[1]), t = hash(d, R.id)
			if (R.r.pk) { if (t < 0.5) sign(R, d, go, ['parking']) } else if (near < INNER && t < 0.55) sign(R, d, go, ['nostopping'])
		}
	}
	return { signs, stops }
}
