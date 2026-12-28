// What a kiosk must keep clear of, for scripts/build_kiosks.mjs and its test.
import fs from 'node:fs'
import { ground } from './walker.mjs'
import { KIOSK } from '../../src/kiosksCore.mjs'
export const { w: W, d: D } = KIOSK
const WALK = [4, 4.5, 3.5, 2.5], CELL = 40 // the pavements' widths: SIDEWALK_W
const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) }
const inside = (x, z, P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) s = !s; return s }
class Grid {
	m = new Map()
	add(P, pad, it) { const X = P.map(p => p[0]), Z = P.map(p => p[1]); for (let i = Math.floor((Math.min(...X) - pad) / CELL); i <= Math.floor((Math.max(...X) + pad) / CELL); i++) for (let j = Math.floor((Math.min(...Z) - pad) / CELL); j <= Math.floor((Math.max(...Z) + pad) / CELL); j++) { const k = i + ',' + j; if (!this.m.has(k)) this.m.set(k, []); this.m.get(k).push(it) } }
	at(x, z) { return this.m.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || [] }
}
export function city() {
	const KX = Math.cos(40.375 * Math.PI / 180) * 111320, KY = 110540, pt = ([a, b]) => [(a - 49.85) * KX, -(b - 40.375) * KY], read = f => JSON.parse(fs.readFileSync(f, 'utf8'))
	const core = fs.readFileSync('src/streetsCore.mjs', 'utf8')
	return { KX, KY, pt, read, ...lay(core) }
	function lay(core) {
		// hwOf without earcut, as in test_city_walk.mjs: the widths' own lines
		const from = core.indexOf('const LANE_W'), to = core.indexOf('// offset of th')
		if (from < 0 || to < 0) throw new Error('streetsCore.mjs has changed')
		const hwOf = new Function(core.slice(from, to).replace(/^export /gm, '') + '\nreturn hwOf')()
		const roads = read('data/roads.json'), lines = new Grid(), areas = new Grid(), points = new Grid()
		roads.roads.forEach((r, id) => { const P = r.p.map(pt), hw = hwOf(r); for (let i = 1; i < P.length; i++) lines.add([P[i - 1], P[i]], 24, { a: P[i - 1], b: P[i], id, r, hw, clear: hw + (r.n ? 0.6 : WALK[r.k]), what: 'street' }) })
		const line = (p, clear, what) => { const P = p.map(pt); for (let i = 1; i < P.length; i++) lines.add([P[i - 1], P[i]], 24, { a: P[i - 1], b: P[i], clear, what }) }
		for (const m of roads.minor) line(m.p, 2.9, 'lane')
		for (const m of roads.paths) line(m.p, 2, 'path')
		const area = (r, what, clear = 0.5) => { const P = r.map(pt); areas.add(P, 6, { P, what, clear }) }
		for (const b of read('data/buildings.json').buildings) area(b.r, 'house')
		const G = read('data/buildings_gba.json')
		for (const a of G.buildings) { let x = a[1], y = a[2]; const R = [[G.center[0] + x * G.q, G.center[1] + y * G.q]]; for (let i = 3; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; R.push([G.center[0] + x * G.q, G.center[1] + y * G.q]) } area(R, 'satellite house') }
		const D0 = read('data/park_detail.json'), detail = read('data/city_detail.json'), water = read('data/water.json')
		for (const p of D0.pitches) area(p.r, 'pitch', 1)
		for (const k of ['play', 'gyms', 'ponds', 'hedges']) for (const r of D0[k]) if (Array.isArray(r[0])) k === 'hedges' ? line(r, 0.8, k) : area(r, k, 1)
		for (const w of D0.walls) line(w.p, 0.8, 'wall')
		area(detail.oldCity, 'Old City', 10); for (const w of detail.walls) line(w.p, 4, 'city wall')
		// shores as lines: one of the lakes has 34,000 points and a box as big as the city
		for (const l of water.lakes) line(l, 3, 'shore')
		const waters = [water.sea, ...water.lakes].map(r => { const P = r.map(pt), X = P.map(p => p[0]), Z = P.map(p => p[1]); return { P, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) } })
		const point = (p, r, what) => { const q = pt(p); points.add([q], r + 3, { p: q, r, what }) }
		for (const t of read('data/tree_inventory.json').trees) if (Number.isFinite(t[1])) point([t[1], t[2]], 0.6, 'tree')
		for (const t of read('data/green.json').trees) point(t, 0.6, 'tree')
		for (const k of ['lamps', 'benches', 'bins', 'water', 'playPts', 'gymPts']) for (const p of D0[k]) point(p, k === 'lamps' || k === 'bins' ? 0.5 : 1.5, k)
		for (const m of read('data/monuments.json').monuments) point(m.at, 7, 'monument')
		for (const e of read('data/metro_entrances.json').entrances) point([e.lon, e.lat], 12, 'metro door')
		for (const p of read('data/bike_lanes.json').parking) point(p, 2.5, 'bicycle rack')
		for (const p of [...roads.crossings, ...roads.signals]) point(p, 5, 'crossing')
		const corners = (p, turn, m = 0) => { const f = [Math.sin(turn), Math.cos(turn)], o = []; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const a = i / 2 * (W / 2 + m), b = j / 2 * (D / 2 + m); o.push([p[0] + f[1] * a + f[0] * b, p[1] - f[0] * a + f[1] * b]) } return o }
		return {
			// the nearest street a bus stop can be on
			street(x, z) {
				let best = null, bd = 22
				for (const s of lines.at(x, z)) if (s.r && !s.r.n && !s.r.b && !s.r.m && s.r.k >= 1) { const d = segDist(x, z, s.a, s.b); if (d < bd) { bd = d; best = s } }
				if (!best) return null
				const dx = best.b[0] - best.a[0], dz = best.b[1] - best.a[1], l = Math.hypot(dx, dz) || 1, t = [dx / l, dz / l], u = (x - best.a[0]) * t[0] + (z - best.a[1]) * t[1], foot = [best.a[0] + t[0] * u, best.a[1] + t[1] * u], s = (x - foot[0]) * -t[1] + (z - foot[1]) * t[0] < 0 ? -1 : 1
				return { foot, t, side: [-t[1] * s, t[0] * s], hw: best.hw, walk: WALK[best.r.k] }
			},
			// what is in the way of a kiosk there, or null
			trouble(p, turn) {
				let lo = Infinity, hi = -Infinity
				for (const [x, z] of corners(p, turn)) {
					for (const s of lines.at(x, z)) if (segDist(x, z, s.a, s.b) < s.clear) return s.what
					for (const a of areas.at(x, z)) if (inside(x, z, a.P) || a.P.some((q, i) => segDist(x, z, q, a.P[(i + 1) % a.P.length]) < a.clear)) return a.what
					for (const q of points.at(x, z)) if (Math.hypot(q.p[0] - x, q.p[1] - z) < q.r) return q.what
					const g = ground(x, z); lo = Math.min(lo, g); hi = Math.max(hi, g)
				}
				if (hi - lo > 0.5) return 'slope'
				return waters.some(w => p[0] > w.x0 && p[0] < w.x1 && p[1] > w.z0 && p[1] < w.z1 && inside(p[0], p[1], w.P)) ? 'water' : null
			},
		}
	}
}
