// What a driver, a cat or a bird can bump into, stand on or be stopped by: houses and walls (walk.mjs' prisms), the
// streets with their bridges, the parked and the moving cars, lamp posts and trunks. No three.js here: tested by
// scripts/test_play.mjs. Heights are world heights; ROAD is how far the asphalt is drawn over the bare ground.
import { CarBody, LooseBody, GROUND, wallTouch, postTouch, carTouch } from './carBody.mjs?v=1'

export const ROAD = 0.3, PAVED = 0.2
const RANK = [0.3, 0.28, 0.26, 0.24] // streetsCore.mjs' ROAD_Y: the lesser street lies under the greater
const SEG = 40, CELL = 24, key = (i, j) => i * 100003 + j
export const OUTLINE = [{ hl: 2.05, hw: 0.81, mass: 1100 }, { hl: 2.05, hw: 0.81, mass: 1090 }, { hl: 1.87, hw: 0.84, mass: 1230 }]

// a grid of things by place
function grid(size) {
	const m = new Map()
	return {
		add(x0, z0, x1, z1, it) { for (let i = Math.floor(x0 / size); i <= Math.floor(x1 / size); i++) for (let j = Math.floor(z0 / size); j <= Math.floor(z1 / size); j++) { const k = key(i, j), a = m.get(k); if (a) a.push(it); else m.set(k, [it]) } },
		near(x, z, r) { const out = new Set(); for (let i = Math.floor((x - r) / size); i <= Math.floor((x + r) / size); i++) for (let j = Math.floor((z - r) / size); j <= Math.floor((z + r) / size); j++) for (const it of m.get(key(i, j)) || []) out.add(it); return out },
	}
}

// ground(x, z); ways: trafficSim's; solids(x, z, r): prisms { P, holes, bottom, top } near by; cars: the traffic's; take(car): out
// of the traffic; parked: [[x, z, heading, kind]]; unpark(i): not drawn any more; posts: [[x, z, r, true: stands at a kerb, known to be off the street]];
// trees: { n, x, z } (typed arrays, too many for a grid)
export function createPlayWorld({ ground, ways, solids, cars = [], take = () => {}, parked = [], unpark = () => {}, posts = [], trees = null }) {
	const segs = grid(SEG), postGrid = grid(CELL), spotGrid = grid(CELL), gone = new Set()
	for (const w of ways) if (!w.under) for (let i = 1; i < w.P.length; i++) {
		const a = w.P[i - 1], b = w.P[i], l = w.cum[i] - w.cum[i - 1]
		if (l < 0.01) continue
		const s = { w, a, l, ex: (b[0] - a[0]) / l, ez: (b[1] - a[1]) / l, u: w.u0 + w.cum[i - 1], hw: w.hw + 0.6 }
		segs.add(Math.min(a[0], b[0]) - s.hw, Math.min(a[1], b[1]) - s.hw, Math.max(a[0], b[0]) + s.hw, Math.max(a[1], b[1]) + s.hw, s)
	}
	for (const p of posts) if (p[3] || !road(p[0], p[1])) postGrid.add(p[0], p[1], p[0], p[1], p) // a lamp hanging over the street has its post elsewhere
	parked.forEach((p, i) => spotGrid.add(p[0], p[1], p[0], p[1], i))
	// the trunks within reach, picked out again when one has gone a way
	let trunks = [], trunksAt = null
	function trunksBy(x, z) {
		if (!trees) return trunks
		if (!trunksAt || Math.hypot(x - trunksAt[0], z - trunksAt[1]) > 90) {
			trunks = []; trunksAt = [x, z]
			for (let i = 0; i < trees.n; i++) { const tx = trees.x[i], tz = trees.z[i]; if (Math.abs(tx - x) < 150 && Math.abs(tz - z) < 150 && !(trees.skip?.(i)) && !onRoad(tx, tz)) trunks.push([tx, tz, 0.17]) }
		}
		return trunks
	}
	// the street at x, z for someone at height y: { y: its surface, deck: metres over the ground, seg } or null off the streets
	function road(x, z, y = Infinity, from = segs.near(x, z, 1)) {
		let best = null
		const g = ground(x, z)
		for (const s of from) {
			const dx = x - s.a[0], dz = z - s.a[1], e = dx * s.ex + dz * s.ez, off = Math.abs(dz * s.ex - dx * s.ez)
			if (off > s.hw || e < -s.hw * 0.7 || e > s.l + s.hw * 0.7) continue
			const deck = s.w.E ? Math.max(0, s.w.E.h(s.u + Math.max(0, Math.min(s.l, e)))) : 0, top = g + deck + (RANK[s.w.k] ?? ROAD)
			if (top > y + 1.3) continue
			if (!best || top > best.y + 0.01) best = { y: top, deck, seg: s, off, ground: g }
		}
		return best
	}
	const onRoad = (x, z) => !!road(x, z)
	// what is underfoot for the wheels, for a car at height y
	function under(car, y) {
		const from = segs.near(car.x, car.z, 6)
		const at = (x, z) => road(x, z, y, from)
		return {
			kind: (x, z) => at(x, z) ? 0 : 1,
			height: (x, z) => at(x, z)?.y ?? ground(x, z) + PAVED,
			rough: (x, z, kind) => kind ? 0.012 * Math.sin(x * 5.1) * Math.sin(z * 4.7) : 0.003 * Math.sin(x * 3.3 + z * 2.1),
		}
	}
	const outline = c => { const o = OUTLINE[c.kind ?? 0]; return { x: c.x, z: c.z, fx: c.dx, fz: c.dz, hl: o.hl, hw: o.hw } }
	const spotOutline = i => { const [x, z, h, k] = parked[i], o = OUTLINE[k]; return { x, z, fx: Math.sin(h), fz: Math.cos(h), hl: o.hl, hw: o.hw } }

	// ---- cars knocked out of their place, or left standing by the player: { body, kind, col, still }
	const loose = [], MOST = 24, wall = new LooseBody(1e7, 1, 1)
	function free(x, z, fx, fz, kind, col, v = 0) {
		const o = OUTLINE[kind], b = new LooseBody(o.mass, o.hl, o.hw)
		b.place(x, z, Math.atan2(fx, -fz)); b.vx = fx * v; b.vz = fz * v
		const l = { body: b, kind, col, still: 0, y: road(x, z)?.y ?? ground(x, z) + ROAD }
		if (loose.length >= MOST) loose.splice(loose.findIndex(q => !q.kept), 1)
		loose.push(l)
		return l
	}
	// the walls' edges by a body
	function* walls(o, y, reach = 3.2) {
		for (const c of solids(o.x, o.z, reach)) {
			if (c.top <= y + 0.32 || c.bottom >= y + 1.3) continue
			for (const R of [c.P, ...(c.holes || [])]) for (let i = 0, j = R.length - 1; i < R.length; j = i++) {
				const t = wallTouch(o, R[j][0], R[j][1], R[i][0], R[i][1])
				if (t) yield t
			}
		}
	}
	// everything car touches this frame, and what it does to both; onBlow(speed, what, touch)
	function settle(car, y, onBlow) {
		for (const l of [...loose]) { const t = l !== car.own && Math.abs(l.y - y) < 2.5 && carTouch(car, l.body); if (t) { const blow = car.hit(t, l.body); l.still = 0; if (blow > 0.4) onBlow?.(blow, 'car', t) } }
		for (const c of cars) {
			if (!c.on || c.under || Math.abs(c.x - car.x) > 6 || Math.abs(c.z - car.z) > 6 || Math.abs(ground(c.x, c.z) + c.h + ROAD - y) > 2.5) continue
			const t = carTouch(car, outline(c))
			if (!t) continue
			// a touch is stood up to; a blow knocks it out of its lane, and nobody steers it any more
			const [ax, az] = car.at(t.x, t.z), into = -((ax - c.dx * c.v) * t.nx + (az - c.dz * c.v) * t.nz)
			if (into > 1.6) { const l = free(c.x, c.z, c.dx, c.dz, c.kind, c.col, c.v); take(c); onBlow?.(car.hit(t, l.body), 'car', t) }
			else { wall.place(c.x, c.z, Math.atan2(c.dx, -c.dz)); wall.vx = c.dx * c.v; wall.vz = c.dz * c.v; car.hit(t, wall) }
		}
		for (const i of spotGrid.near(car.x, car.z, 5)) {
			if (gone.has(i)) continue
			const t = carTouch(car, spotOutline(i))
			if (!t) continue
			const [ax, az] = car.at(t.x, t.z), into = -(ax * t.nx + az * t.nz)
			if (into > 1.6) { const p = pick(i), l = free(p.x, p.z, p.dx, p.dz, p.kind, p.col); onBlow?.(car.hit(t, l.body), 'car', t) }
			else car.hit(t)
		}
		const R = car.hl + 0.4, here = p => Math.abs(p[0] - car.x) < R && Math.abs(p[1] - car.z) < R
		if (!(road(car.x, car.z, y)?.deck > 1.5)) for (const list of [postGrid.near(car.x, car.z, R), trunksBy(car.x, car.z)]) for (const p of list) if (here(p)) { const t = postTouch(car, p[0], p[1], p[2]); if (t) { const b = car.hit(t); if (b > 0.4) onBlow?.(b, 'post', t) } }
		rail(car, y, onBlow)
		for (let k = 0; k < 2; k++) for (const t of walls(car, y)) { const b = car.hit(t); if (b > 0.4) onBlow?.(b, 'wall', t) } // last, so that nothing ends up in a house
	}
	// a bridge has a parapet: whoever is up on one stays between its edges
	function rail(car, y, onBlow) {
		const r = road(car.x, car.z, y)
		if (!r || r.deck < 1.2) return
		for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
			const x = car.x + car.fx * car.hl * a - car.fz * car.hw * b, z = car.z + car.fz * car.hl * a + car.fx * car.hw * b, q = road(x, z, y)
			if (q && q.deck > r.deck - 1.2) continue
			const s = r.seg, side = Math.sign((z - s.a[1]) * s.ex - (x - s.a[0]) * s.ez) || 1, off = Math.abs((z - s.a[1]) * s.ex - (x - s.a[0]) * s.ez)
			const n = car.hit({ nx: s.ez * side, nz: -s.ex * side, depth: Math.min(0.5, Math.max(0.02, off - s.hw)), x, z })
			if (n > 0.4) onBlow?.(n, 'wall', { x, z })
		}
	}
	// a parked car leaves its place in the row
	function pick(i) { const [x, z, h, kind] = parked[i]; gone.add(i); return { x, z, dx: Math.sin(h), dz: Math.cos(h), kind, col: unpark(i) ?? 0xf3ecd8 } }

	// the loose ones roll on until their tyres stop them; those long still and far away go back to where they came from: nowhere
	function update(dt, x, z) {
		for (let i = loose.length - 1; i >= 0; i--) {
			const l = loose[i], b = l.body
			if (b.speed > 0.02 || Math.abs(b.spin) > 0.01) {
				b.coast(dt); l.still = 0
				for (const t of walls(b, l.y)) b.hit(t)
				l.y = road(b.x, b.z, l.y)?.y ?? ground(b.x, b.z) + ROAD
			} else l.still += dt
			if (!l.kept && l.still > 40 && Math.hypot(b.x - x, b.z - z) > 220) loose.splice(i, 1)
		}
	}
	// the nearest car one could get into, within reach metres of its side
	function carBy(x, z, y, reach = 2.2) {
		let best = null, bd = reach
		const gap = o => { const dx = x - o.x, dz = z - o.z, u = Math.abs(dx * o.fx + dz * o.fz) - o.hl, v = Math.abs(dz * o.fx - dx * o.fz) - o.hw; return Math.hypot(Math.max(u, 0), Math.max(v, 0)) }
		const test = (o, it) => { const d = gap(o); if (d < bd) { bd = d; best = it } }
		for (const l of loose) if (Math.abs(l.y - y) < 2) test(l.body, { loose: l })
		for (const i of spotGrid.near(x, z, reach + 2.5)) if (!gone.has(i)) test(spotOutline(i), { spot: i })
		for (const c of cars) if (c.on && !c.under && c.v < 2.5 && Math.abs(c.x - x) < 7 && Math.abs(c.z - z) < 7) test(outline(c), { car: c })
		return best
	}
	// ...and into it: { x, z, dx, dz, kind, col }
	function claim(b) {
		if (b.loose) { loose.splice(loose.indexOf(b.loose), 1); const o = b.loose.body; return { x: o.x, z: o.z, dx: o.fx, dz: o.fz, kind: b.loose.kind, col: b.loose.col } }
		if (b.car) { const { x, z, dx, dz, kind, col } = b.car; take(b.car); return { x, z, dx, dz, kind, col } }
		return pick(b.spot)
	}
	// is there room for a car standing so?
	function room(o, y) {
		if (!walls(o, y).next().done) return false
		for (const i of spotGrid.near(o.x, o.z, 5)) if (!gone.has(i) && carTouch(o, spotOutline(i))) return false
		for (const c of cars) if (c.on && !c.under && carTouch(o, outline(c))) return false
		for (const l of loose) if (carTouch(o, l.body)) return false
		for (const p of [...postGrid.near(o.x, o.z, 3), ...trunksBy(o.x, o.z)]) if (postTouch(o, p[0], p[1], p[2])) return false
		return true
	}
	// a place on the street near x, z where a car can stand in its lane: { x, z, yaw, y } or null
	function lane(x, z, reach = 160, o = OUTLINE[0]) {
		const found = []
		for (const s of segs.near(x, z, reach)) if (!(s.w.E && s.w.E.h(s.u + s.l / 2) > 0.5)) for (let d = Math.min(4, s.l / 2); d <= s.l; d += 8) {
			const off = s.w.one ? 0 : Math.min(s.w.hw / 2, 2.6), px = s.a[0] + s.ex * d - s.ez * off, pz = s.a[1] + s.ez * d + s.ex * off
			found.push([Math.hypot(px - x, pz - z), px, pz, s])
		}
		found.sort((a, b) => a[0] - b[0])
		for (const [, px, pz, s] of found.slice(0, 80)) { const y = ground(px, pz) + ROAD; if (room({ x: px, z: pz, fx: s.ex, fz: s.ez, hl: o.hl + 0.3, hw: o.hw + 0.15 }, y)) return { x: px, z: pz, y, yaw: Math.atan2(s.ex, -s.ez) } }
		return null
	}
	// the roof or bonnet of a standing car under x, z, for a cat: its height, or null
	function carTop(x, z, maxY) {
		let best = null
		const test = (o, y, kind) => { const u = (x - o.x) * o.fx + (z - o.z) * o.fz, v = Math.abs((z - o.z) * o.fx - (x - o.x) * o.fz); if (Math.abs(u) > o.hl || v > o.hw) return; const top = y + (u < 0.75 && u > (kind ? -1.95 : -1.2) && v < 0.6 ? (kind === 2 ? 1.62 : 1.42) : kind === 2 ? 1.03 : 0.92); if (top <= maxY && !(best >= top)) best = top }
		for (const i of spotGrid.near(x, z, 3)) if (!gone.has(i)) test(spotOutline(i), ground(x, z) + ROAD, parked[i][3])
		for (const l of loose) test(l.body, l.y, l.kind)
		return best
	}
	const addPosts = L => { for (const p of L) postGrid.add(p[0], p[1], p[0], p[1], p) } // what was put up later, known to be off the street
	return { addPosts, carTop, gone: i => gone.has(i), road, under, settle, update, loose, free, carBy, claim, room, lane, walls, onRoad, trunksBy, spotOutline, spotsBy: (x, z, r) => [...spotGrid.near(x, z, r)].filter(i => !gone.has(i)), segsBy: (x, z, r) => segs.near(x, z, r) }
}
