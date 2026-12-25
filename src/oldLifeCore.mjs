// What stands and hangs in the Old City's lanes: signs, café tables, carpets, copperware, lamps. The places are
// OpenStreetMap's (scripts/old_city_life.json): each finds itself the nearest door on a street and hangs its sign
// there; whether it sets tables or goods out depends on the room before it. The trade street by Gasim bey's
// caravanserai is laid by hand from two photos (Wikimedia Commons, reference only). The lamps are ours: on the walls
// about every 12 m where a lane runs by, on a post where no wall is near.
// Nothing here may stand in a doorway, in a house, on a lane's middle, where the strollers walk (cityWalkCore.mjs), or
// in another thing. No three.js: oldLife.mjs draws it, scripts/test_old_life.mjs checks it.
import { DOOR, SHOP, inside } from './oldHousesCore.mjs?v=4'
import { GASIM, side } from './oldLandmarksCore.mjs?v=3'

const LANE = 1.8 // m kept free each side of a footpath's middle
const WORD = { food: 'Restoran', cafe: 'Çay evi', hotel: 'Hotel', carpets: 'Xalça · Suvenir', market: 'Market', bakery: 'Çörək', wine: 'Şərab evi', office: 'Turizm', museum: 'Muzey' }
// other things' places, for `points`: the carpet rack, the pomegranate cart, the rind (streetScenes.mjs, slip.mjs), as lon, lat
export const SCENES = [[49.83705, 40.36628], [49.83629, 40.36876], [49.8332364, 40.3640506]]
export const LAMP_H = 3.3, POST_H = 4.1 // m up to a bracket lamp's foot, and to a post's lantern
const rand = (a, b) => { const v = Math.sin(a * 91.7 + b * 47.3) * 43758.5453; return v - Math.floor(v) }
const segDist = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t) }

// ---------- the trade street ----------
// against a line a-b (the thing stands on its left looking from a to b): a = [x, z]
export const TRADE = {
	leanTo: { a: [-1157.65, 1045.49], b: [-1145.67, 1035.6], depth: 2.8, name: 'Xalça · Çay evi' }, // the café under a tin roof on the house next to Gasim bey's
	goods: [ // rows of copperware on the pavement over the way: [x, z, looks towards nx, nz], moved along it to the nearest free place
		[-1155.3, 1031.0, 0.94, 0.33], [-1152.4, 1023.2, 0.94, 0.33], [-1149.6, 1014.5, 0.8, 0.6]],
	rugs: [[-1140.2, 1023.0, 0.8, -0.6], [-1138.4, 1021.6, 0.8, -0.6], [-1136.5, 1020.2, 0.8, -0.6]], // carpets laid out on the setts, before the pavement
	hung: ground => { const e = side(GASIM.P, 0), p = GASIM.portal, y = ground(...GASIM.on) + GASIM.pave[1] + 0.35 + 1.1; return [-1, 1].map((s, i) => [...e.q(p.at + s * (p.aw / 2 + 0.75), p.out + 0.04), y, ...e.n, 2 + i * 2]) },
	carts: [[-1127.2, 1006.4, 0.62, -0.78], [-1124.4, 1008.2, 0.62, -0.78]], // the little electric cars
}

// venues: [[kind, name, x, z]]; houses: [{ P, r, lay }] as laid out by oldHousesCore; roofs(x, z): the highest there;
// lines: from lifeLines; ring: the walls; keepOff(x, z): other things' ground (monuments, the city wall)
// returns { items, signs, rugs, lamps, posts, solids }, heights absolute
export function layLife({ venues, houses, roofs, ground, lines, ring, keepOff = () => false, points = [] }) {
	const items = [], signs = [], rugs = [], solids = [], taken = []
	const segs = lines.flatMap(l => l.p.slice(1).map((b, i) => [l.p[i], b, l.half]))
	const cells = new Map(), C = 12, key = (x, z) => Math.floor(x / C) + ',' + Math.floor(z / C)
	for (const s of segs) { const [a, b] = s, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4) || 1, seen = new Set(); for (let i = 0; i <= n; i++) for (const dx of [-C / 2, 0, C / 2]) for (const dz of [-C / 2, 0, C / 2]) seen.add(key(a[0] + (b[0] - a[0]) * i / n + dx, a[1] + (b[1] - a[1]) * i / n + dz)); for (const k of seen) cells.has(k) ? cells.get(k).push(s) : cells.set(k, [s]) }
	const toLane = (x, z) => { let d = 99; for (const [a, b, w] of cells.get(key(x, z)) || []) d = Math.min(d, segDist(x, z, a, b) - w); return d } // m to the ground kept free
	const wallAt = (w, u, d) => [w.p[0] + w.t[0] * u + w.n[0] * d, w.p[1] + w.t[1] * u + w.n[1] * d]
	const rect = (at, n, hw, d0, d1) => [[-hw, d0], [hw, d0], [hw, d1], [-hw, d1]].map(([s, d]) => [at[0] + n[1] * s + n[0] * d, at[1] - n[0] * s + n[1] * d])
	const cross = (P, Q) => { // two convex outlines meet
		for (const R of [P, Q]) for (let i = 0; i < R.length; i++) {
			const a = R[i], b = R[(i + 1) % R.length], nx = b[1] - a[1], nz = a[0] - b[0], span = S => { let lo = Infinity, hi = -Infinity; for (const p of S) { const v = p[0] * nx + p[1] * nz; lo = Math.min(lo, v); hi = Math.max(hi, v) } return [lo, hi] }
			const [l0, h0] = span(P), [l1, h1] = span(Q)
			if (h0 <= l1 || h1 <= l0) return false
		}
		return true
	}
	const mid = P => [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length]
	const taken2 = P => { const m = mid(P); return taken.some(T => Math.hypot(T.m[0] - m[0], T.m[1] - m[1]) < T.r + 4 && cross(T.P, P)) }
	const take = P => { const m = mid(P); taken.push({ P, m, r: Math.max(...P.map(p => Math.hypot(p[0] - m[0], p[1] - m[1]))) }) }
	// room on the ground for an outline: no house, thing or lane in it, and near enough level
	const free = (P, { level = 0.45, lane = 0 } = {}) => {
		if (taken2(P)) return false
		let lo = Infinity, hi = -Infinity
		const n = Math.ceil(Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) / 0.5), k = Math.ceil(Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]) / 0.5)
		for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) {
			const a = i / n, b = j / k, x = P[0][0] + (P[1][0] - P[0][0]) * a + (P[3][0] - P[0][0]) * b, z = P[0][1] + (P[1][1] - P[0][1]) * a + (P[3][1] - P[0][1]) * b
			if (roofs(x, z) > -Infinity || toLane(x, z) < lane || keepOff(x, z) || !inside(x, z, ring)) return false
			const g = ground(x, z); lo = Math.min(lo, g); hi = Math.max(hi, g)
		}
		return hi - lo < level && !points.some(p => inside(p[0], p[1], P) || P.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.7))
	}
	const solid = (P, h) => { const on = mid(P); solids.push({ P, on, bottom: -1, top: h, holes: [] }) }
	const put = (part, x, z, nx, nz, more) => items.push({ part, x, y: ground(x, z), z, nx, nz, ...more })

	// what is already there: every doorway, step and pot
	const doors = []
	for (const h of houses) for (const w of h.lay.walls) for (const o of w.openings) if (o.type === DOOR || o.type === SHOP) { take(rect(wallAt(w, o.u, 0), w.n, o.w / 2 + 0.25, 0, 1.5)); if (!w.ring) doors.push({ h, w, o, at: wallAt(w, o.u, 0) }) }
	for (const h of houses) for (const f of h.lay.fits) if (f.part === 'pot') take(rect([f.x, f.z], [f.nx, f.nz], 0.3, -0.3, 0.3))
	// is a strip of wall bare: no opening, balcony, lamp, pipe or box in it
	const bare = (h, w, u0, u1, y0, y1) => u0 > 0.12 && u1 < w.L - 0.12 && y1 < w.y1 - 0.25 && !w.openings.some(o => o.u + o.w / 2 + 0.12 > u0 && o.u - o.w / 2 - 0.12 < u1 && o.y1 + 0.12 > y0 && o.y0 - 0.12 < y1) &&
		!h.lay.fits.some(f => { const d = (f.x - w.p[0]) * w.n[0] + (f.z - w.p[1]) * w.n[1], u = (f.x - w.p[0]) * w.t[0] + (f.z - w.p[1]) * w.t[1], half = (f.w || 0.5) / 2 + 0.1; if (Math.abs(d) > 0.6 || f.nx * w.n[0] + f.nz * w.n[1] < 0.9 || u + half < u0 || u - half > u1) return false; const [a, b] = f.part === 'pipe' ? [0, 99] : f.part === 'lamp' ? [-0.3, 0.5] : f.part === 'ac' ? [-0.1, 0.7] : f.part === 'step' || f.part === 'pot' ? [-0.2, 0] : [-0.6, f.part === 'canopy' ? 2.8 : f.h || 1.1]; return f.y + b > y0 && f.y + a < y1 }) &&
		!hung.some(q => q.w === w && q.u1 > u0 && q.u0 < u1 && q.y1 > y0 && q.y0 < y1)
	const hung = [], hang = (w, u0, u1, y0, y1) => hung.push({ w, u0, u1, y0, y1 })

	// ---------- the trade street ----------
	{
		const { a, b, depth, name } = TRADE.leanTo, L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [t[1], -t[0]], at = (u, d) => [a[0] + t[0] * u + n[0] * d, a[1] + t[1] * u + n[1] * d], P = rect(at(L / 2, 0), n, L / 2, 0, depth)
		const spots = []; for (let u = 1.5; u < L - 0.9; u += 1.9) if (!taken2(rect(at(u, 1.4), n, 0.9, -0.45, 0.45))) spots.push(at(u, 1.4))
		take(P)
		const y = Math.max(...[0, 0.5, 1].map(k => ground(...at(L * k, depth))))
		items.push({ part: 'leanTo', x: at(L / 2, 0)[0], y, z: at(L / 2, 0)[1], nx: n[0], nz: n[1], L, depth, foot: Math.min(...P.map(p => ground(...p))) - y })
		signs.push({ text: name, look: 1, x: at(L / 2, depth + 0.07)[0], y: y + 2.32, z: at(L / 2, depth + 0.07)[1], nx: n[0], nz: n[1], w: 3, h: 0.36 })
		for (const [x, z] of spots) { put('table', x, z, ...n, { cloth: 1 }); solid(rect([x, z], n, 0.85, -0.42, 0.42), 0.8) }
		for (const u of [0.05, L - 0.05]) solid(rect(at(u, depth / 2), n, 0.05, -depth / 2, depth / 2), 1.1) // its lattice ends
		const bd = at(L * 0.55, depth + 0.5); put('board', ...bd, ...n); take(rect(bd, n, 0.4, -0.3, 0.3))
		TRADE.goods.forEach(([x0, z0, nx, nz], i) => {
			const tries = []; for (let s = -5; s <= 5; s += 0.25) for (let d = -1; d <= 1.5; d += 0.25) tries.push([Math.hypot(s, d), x0 + nz * s + nx * d, z0 - nx * s + nz * d])
			for (const [, x, z] of tries.sort((p, q) => p[0] - q[0])) { const R = rect([x, z], [nx, nz], 1.17, -0.64, 0.64); if (free(R)) { take(R); put('copper', x, z, nx, nz, { no: i }); solid(R, 0.35); return } }
		})
		for (const [i, [x, z, nx, nz]] of TRADE.rugs.entries()) { take(rect([x, z], [nx, nz], 0.75, -1.1, 1.1)); rugs.push({ x, y: ground(x, z), z, nx, nz, w: 1.35, h: 2, lie: true, no: i + 2 }) }
		for (const [x, z, nx, nz] of TRADE.carts) { const R = rect([x, z], [nx, nz], 0.65, -1.2, 1.2); take(R); put('cart', x, z, nx, nz); solid(R, 1.9) }
	}

	// the two carpets each side of Gasim bey's door
	for (const [x, z, y, nx, nz, no] of TRADE.hung(ground)) rugs.push({ x, y, z, nx, nz, w: 1.1, h: 2.2, no })

	// ---------- signs, tables, goods ----------
	const used = new Set()
	venues.forEach(([kind, name, x, z], vi) => {
		let best = null
		for (const d of doors) {
			if (used.has(d.o)) continue
			const l = Math.hypot(d.at[0] - x, d.at[1] - z), s = l - (inside(x, z, d.h.P) ? 4 : 0) - (d.o.type === SHOP ? 1 : 0)
			if (l < 13 && (!best || s < best.s)) best = { ...d, s }
		}
		if (!best) { // no door left near it: a board on the nearest bare wall
			const text = name || WORD[kind], W = Math.min(2.6, Math.max(1.3, text.length * 0.17 + 0.3)); let b = null
			for (const h of houses) for (const w of h.lay.walls) if (w.open && !w.ring && segDist(x, z, w.p, wallAt(w, w.L, 0)) < 13) for (let u = W / 2 + 0.2; u < w.L - W / 2 - 0.2; u += 0.5) {
				const [cx, cz] = wallAt(w, u, 0), l = Math.hypot(cx - x, cz - z), y = Math.max(ground(...wallAt(w, u - W / 2, 0.4)), ground(...wallAt(w, u + W / 2, 0.4))) + 2.5
				if (l < 13 && (!b || l < b.l) && [-W / 2, 0, W / 2].every(s => [0.12, 0.8, 1.6].every(d => roofs(...wallAt(w, u + s, d)) === -Infinity)) && bare(h, w, u - W / 2, u + W / 2, y, y + 0.42)) b = { l, w, u, y }
			}
			if (b) { const [sx, sz] = wallAt(b.w, b.u, 0.09); signs.push({ text, look: Math.floor(rand(vi + 1, 0) * 5), x: sx, y: b.y + 0.21, z: sz, nx: b.w.n[0], nz: b.w.n[1], w: W, h: 0.42 }); hang(b.w, b.u - W / 2, b.u + W / 2, b.y, b.y + 0.42) }
			return
		}
		const { h, w, o } = best, text = name || WORD[kind], r = i => rand(vi + 1, i), look = Math.floor(r(0) * 5), g = ground(...wallAt(w, o.u, 0.3))
		used.add(o)
		// over the door if the wall is bare there, else a small board hung out beside it
		const wide = Math.min(3.4, Math.max(1.3, text.length * 0.17 + 0.3))
		let done = false
		for (const W of [wide, Math.min(wide, 1.7)]) for (const up of [0.24, 0.5]) if (!done && o.y1 + up > g + 2.3 && bare(h, w, o.u - W / 2, o.u + W / 2, o.y1 + up, o.y1 + up + 0.42)) { const [sx, sz] = wallAt(w, o.u, 0.09); signs.push({ text, look, x: sx, y: o.y1 + up + 0.21, z: sz, nx: w.n[0], nz: w.n[1], w: W, h: 0.42 }); hang(w, o.u - W / 2, o.u + W / 2, o.y1 + up, o.y1 + up + 0.42); done = true }
		if (!done) for (const s of [1, -1, 1.5, -1.5]) { const u = o.u + s * (o.w / 2 + 0.45), y = Math.max(g, ground(...wallAt(w, u, 0.6))) + 2.55, [px, pz] = wallAt(w, u, 0.9); if (!done && bare(h, w, u - 0.15, u + 0.15, y, y + 0.6) && roofs(px, pz) === -Infinity) { signs.push({ text, look, blade: true, x: wallAt(w, u, 0.5)[0], y: y + 0.28, z: wallAt(w, u, 0.5)[1], nx: w.n[0], nz: w.n[1], w: 0.8, h: 0.5 }); hang(w, u - 0.5, u + 0.5, y, y + 0.6); done = true } }
		const steps = [...Array(9)].flatMap((_, i) => [1, -1].map(s => s * i * 0.5)).slice(1)
		if (kind === 'food' || kind === 'cafe') {
			// under parasols where there is room for them, else small tables by the wall
			const hung = h.lay.fits.filter(f => ['balcony', 'canopy', 'box'].includes(f.part)), most = kind === 'food' ? 4 : 3
			let n = 0
			for (const big of [true, false]) {
				if (n) break
				for (const s of steps) {
					const u = o.u + s * 1.6, d = big ? 1.7 : 0.65, half = big ? 1.4 : 0.95
					if (n >= most || u < half * 0.6 || u > w.L - half * 0.6) continue
					const c = wallAt(w, u, 0), R = rect(c, w.n, half, big ? 0.3 : 0.12, big ? 3.1 : 1.2), [tx, tz] = wallAt(w, u, d)
					if (!free(R, { level: big ? 0.6 : 0.4 }) || (big && hung.some(f => Math.hypot(f.x - tx, f.z - tz) < (f.w || 2) / 2 + 2.2))) continue
					take(R); n++
					put('table', tx, tz, ...w.n, { cloth: +(r(4) < 0.4) }); if (big) put('parasol', tx, tz, ...w.n, { tint: r(5) })
					solid(rect([tx, tz], w.n, 0.85, -0.42, 0.42), 0.8)
				}
			}
			for (const s of [1, -1]) { const c = wallAt(w, o.u + s * (o.w / 2 + 0.75), 0.9), R = rect(c, w.n, 0.38, -0.3, 0.3); if (free(R)) { take(R); put('board', ...c, ...w.n); solid(R, 0.9); break } }
		}
		if (kind === 'carpets') {
			let n = 0
			for (const s of [...Array(24)].flatMap((_, i) => [1, -1].map(q => q * (i * 0.3 + o.w / 2 + 0.85)))) {
				const u = o.u + s, W = 1.1, y1 = ground(...wallAt(w, u, 0.3)) + 2.75, y0 = y1 - 1.75
				if (n >= 6 || !bare(h, w, u - W / 2, u + W / 2, y0, y1)) continue
				const [cx, cz] = wallAt(w, u, 0.07); rugs.push({ x: cx, y: (y0 + y1) / 2, z: cz, nx: w.n[0], nz: w.n[1], w: W, h: y1 - y0, no: vi * 5 + n }); hang(w, u - W / 2 - 0.06, u + W / 2 + 0.06, y0, y1); n++
			}
			for (const s of steps) { const c = wallAt(w, o.u + s * 2, 0.95), R = rect(c, w.n, 1.3, -0.75, 0.75); if (free(R)) { take(R); put('copper', ...c, ...w.n, { no: vi }); solid(R, 0.35); break } }
		}
		if (kind === 'market' || kind === 'bakery' || kind === 'wine') for (const s of [1, -1]) { const c = wallAt(w, o.u + s * (o.w / 2 + 0.95), 0.45), R = rect(c, w.n, 0.6, -0.32, 0.32); if (free(R)) { take(R); put(kind === 'wine' ? 'barrel' : 'crates', ...c, ...w.n, { no: vi }); solid(R, 0.7); break } }
	})

	// ---------- lamps ----------
	const lamps = houses.flatMap(h => h.lay.fits.filter(f => f.part === 'lamp').map(f => [f.x, f.z])), added = [], posts = [], GAP = 12
	const lit = (x, z, d) => lamps.some(l => Math.hypot(l[0] - x, l[1] - z) < d)
	for (const h of houses) for (const w of h.lay.walls) {
		if (w.ring || !w.open || w.L < 3) continue
		for (const u of [w.L - 0.4, w.L / 2, 0.4, w.L / 4, w.L * 3 / 4]) {
			const [x, z] = wallAt(w, u, 0.5); if (toLane(x, z) > 3 || !inside(x, z, ring) || lit(x, z, GAP)) continue
			const y = ground(...wallAt(w, u, 0.3)) + LAMP_H
			if (!bare(h, w, u - 0.22, u + 0.22, y - 0.25, y + 0.5) || [0.3, 0.8, 1.5, 2.2].some(d => roofs(...wallAt(w, u, d)) > -Infinity) || keepOff(x, z)) continue
			const [px, pz] = wallAt(w, u, 0)
			added.push({ part: 'lamp', x: px, y, z: pz, nx: w.n[0], nz: w.n[1], house: h }); lamps.push([x, z]); hang(w, u - 0.3, u + 0.3, y - 0.3, y + 0.5)
		}
	}
	for (const [a, b, w] of segs) {
		const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) continue
		const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]
		for (let s = 1; s < L; s += 2) for (const k of [1, -1]) {
			const x = a[0] + t[0] * s - t[1] * k * (w + 0.3), z = a[1] + t[1] * s + t[0] * k * (w + 0.3), n = [t[1] * k, -t[0] * k], R = rect([x, z], n, 0.25, -0.25, 0.25)
			if (lit(x, z, 15) || !free(R)) continue
			lamps.push([x, z]); posts.push({ x, y: ground(x, z), z, nx: n[0], nz: n[1] }); take(R); solid(rect([x, z], n, 0.12, -0.12, 0.12), POST_H)
		}
	}
	return { items, signs, rugs, lamps: added, posts, solids }
}

// ground that is not the houses' but taken all the same: the monuments' solids, and 2.6 m each side of the city wall's line
export function keptOff(built, walls) {
	const Q = built.map(P => ({ P, x0: Math.min(...P.map(p => p[0])), x1: Math.max(...P.map(p => p[0])), z0: Math.min(...P.map(p => p[1])), z1: Math.max(...P.map(p => p[1])) }))
	const W = walls.flatMap(l => l.slice(1).map((b, i) => [l[i], b]))
	return (x, z) => Q.some(q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && inside(x, z, q.P)) || W.some(([a, b]) => segDist(x, z, a, b) < 2.6)
}
// the streets, lanes and footpaths that run inside the walls, in scene metres: { p, half }, half: m to keep free each side.
// hwOf(road): half the width of a carriageway with the cars parked along it
export function lifeLines(doc, pt, ring, hwOf) {
	const out = []
	for (const [list, half] of [[doc.roads, r => Math.max(LANE, hwOf(r) + 0.2)], [doc.minor || [], () => LANE], [doc.paths || [], () => LANE]]) for (const l of list) { const p = l.p.map(pt); if (p.some(q => inside(q[0], q[1], ring))) out.push({ p, half: half(l) }) }
	return out
}
