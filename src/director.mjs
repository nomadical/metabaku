// Film mode's director: one shot after another about the city, cut every six to nine seconds. From a bus's bonnet, along
// its side, from the kerb as it goes by; a slow push in on a kiosk; the sun through the aerials on a roof; a crane going up
// by a landmark; a slow pass high over one. A shot is taken only from where a camera could stand (`clear`: no wall there)
// and sees its subject, and is cut short when something gets in the way. No three.js here: plain numbers.
const ORDER = ['bonnet', 'pass', 'kiosk', 'side', 'aerial', 'crane', 'kerb', 'pass', 'behind', 'crane']
const CENTRE = [-1130, 465], REACH = 5500, SIGHTS_REACH = 9000 // m: Fountains Square
const mix = (a, b, t) => a + (b - a) * t, soft = t => t * t * (3 - 2 * t)

// buses(): those running, { id, x, z, h (deck over the ground), dx, dz (its heading), route, ikarus, low (by an underpass: not taken) }; kiosks: [{ x, z, fx, fz }];
// aerials: [x, y, z, sort, r, ...]; sights: [{ name, x, z, y (over the ground), r, up }]
// clear(x, y, z): no wall there; leaves(x, y, z): in the crown or the trunk of a tree
export function createDirector({ ground, clear, leaves = () => false, buses, kiosks = [], aerials = [], sights = [], random = Math.random }) {
	let n = -1, shot = null, t = 0, hidden = 0
	const seen = [], fresh = s => Math.hypot(s.x - CENTRE[0], s.z - CENTRE[1]) < SIGHTS_REACH && !seen.includes(s.name) // none of the last few again
	const pick = a => a[Math.floor(random() * a.length)]
	// nothing in the way from a to b, but for the last `short` metres (the thing itself)
	const sees = (a, b, short = 2) => {
		const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), k = Math.ceil(d / 1.5)
		for (let i = 0; i <= k; i++) { const f = i / k; if (d * (1 - f) < short) break; const x = mix(a[0], b[0], f), y = mix(a[1], b[1], f), z = mix(a[2], b[2], f); if (y < ground(x, z) + 0.25 || !clear(x, y, z) || (d * f < 9 && leaves(x, y, z))) return false }
		return true
	}
	// from a bus: back/ahead along it, side to its left (+: the middle of the road), up over the street
	const onBus = (along, side, up, toAlong, toUp, fov, name) => () => {
		const all = buses().filter(b => Math.hypot(b.x - CENTRE[0], b.z - CENTRE[1]) < REACH && !b.low)
		if (!all.length) return null
		const old = all.filter(b => b.ikarus), id = pick(old.length && random() < 0.7 ? old : all).id
		let dx = null, dz = null, was = null
		return { id, fov, len: 8, name, at(f, dt) {
			const b = buses().find(b => b.id === id)
			if (!b || b.low || (was && Math.hypot(b.x - was.x, b.z - was.z) > 4 + 30 * dt)) return null // gone, or off on another trip
			was = b
			const k = dx === null ? 1 : 1 - Math.exp(-dt * 3)
			dx = mix(dx ?? b.dx, b.dx, k); dz = mix(dz ?? b.dz, b.dz, k)
			const l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, a = along + (f - 0.5) * 2.5, g = ground(b.x, b.z) + (b.h || 0)
			const x = b.x + ux * a + uz * side, z = b.z + uz * a - ux * side
			this.name = `${b.ikarus ? 'İkarus' : 'BakuBus'} · ${b.route}`
			return { from: [x, Math.max(g, ground(x, z)) + up, z], to: [b.x + ux * toAlong, g + toUp, b.z + uz * toAlong], short: 8 }
		} }
	}
	const TAKES = {
		bonnet: onBus(15, 2.6, 1.3, 2, 1.7, 38), side: onBus(5, 8.5, 1.5, -0.5, 1.6, 46), behind: onBus(-26, 1.5, 6.5, 14, 1.5, 40),
		kerb() {
			const take = onBus(0, 0, 0, 0, 1.6, 34)()
			if (!take) return null
			let stand = null
			return { ...take, len: 7, at(f, dt) {
				const s = take.at.call(this, f, dt)
				if (!s) return null
				if (!stand) { const b = buses().find(b => b.id === take.id),  x = b.x + b.dx * 42 + b.dz * 5, z = b.z + b.dz * 42 - b.dx * 5; stand = [x, ground(x, z) + 1.1, z] }
				return { from: stand, to: s.to, short: 8 }
			} }
		},
		kiosk() {
			if (!kiosks.length) return null
			const k = pick(kiosks), s = random() < 0.5 ? -1 : 1, g = ground(k.x, k.z)
			// along the pavement, not from the road: cars are parked there
			return { fov: 48, len: 7, name: 'Köşk', at(f) { const d = mix(4.7, 3.7, soft(f)), o = s * mix(5.5, 1.3, soft(f)), x = k.x + k.fx * d + k.fz * o, z = k.z + k.fz * d - k.fx * o; return { from: [x, ground(x, z) + 1.55, z], to: [k.x + k.fx * 0.8, g + 1.75, k.z + k.fz * 0.8], short: 1.2 } } }
		},
		aerial(sun) {
			if (!aerials.length) return null
			const i = Math.floor(random() * (aerials.length / 5)) * 5, [x, y, z] = [aerials[i], aerials[i + 1], aerials[i + 2]]
			if (Math.hypot(x - CENTRE[0], z - CENTRE[1]) > REACH) return null
			// against the sun while it is low, else towards the middle of the city
			const low = sun && sun.y > -0.05 && sun.y < 0.6, a = low ? Math.atan2(sun.z, sun.x) : Math.atan2(CENTRE[1] - z, CENTRE[0] - x)
			return { fov: 40, len: 7, name: 'Damda antenalar', at(f) { const o = mix(-1.6, 1.6, f), d = mix(10, 8.5, f); return { from: [x - Math.cos(a) * d - Math.sin(a) * o, y + 1.5, z - Math.sin(a) * d + Math.cos(a) * o], to: [x + Math.cos(a) * 3, y + 2.9, z + Math.sin(a) * 3], short: 4 } } }
		},
		crane() {
			const s = pick(sights.filter(s => s.r <= 130 && fresh(s)))
			if (!s) return null
			const a0 = random() * Math.PI * 2, turn = random() < 0.5 ? -0.35 : 0.35, g = ground(s.x, s.z)
			return { fov: 42, len: 9, name: s.name, at(f) { const e = soft(f), a = a0 + turn * e, r = s.r * mix(0.75, 0.95, e), x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r; return { from: [x, Math.max(ground(x, z) + 2.2, g + mix(2.5, s.up * 1.3, e)), z], to: [s.x, g + mix(s.y * 1.2, s.y, e), s.z], short: s.r * 0.45 } } }
		},
		pass() {
			const s = pick(sights.filter(s => s.r > 130 && fresh(s)))
			if (!s) return null
			const a0 = random() * Math.PI * 2, turn = random() < 0.5 ? -0.3 : 0.3, g = ground(s.x, s.z)
			return { fov: 34, len: 9, name: s.name, at(f) { const a = a0 + turn * f, r = s.r * mix(1.25, 1.05, f), x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r; return { from: [x, Math.max(ground(x, z) + 25, g + s.up + s.y * mix(0.5, 0.9, f)), z], to: [s.x, g + s.y * 0.85, s.z], short: s.r * 0.6 } } }
		},
	}
	function next(o) {
		for (let tries = 0; tries < 60; tries++) {
			if (tries % 6 === 0) n++ // six tries at each sort of shot
			const kind = ORDER[n % ORDER.length]
			if (o.fast && ['bonnet', 'side', 'behind', 'kerb'].includes(kind)) { tries += 5 - tries % 6; continue } // in time-lapse buses go too fast
			const take = TAKES[kind](o.sun), p = take?.at(0, 0)
			if (!p || !sees(p.from, p.to, p.short)) continue
			// and at its end, for those that do not hang on a bus
			if (!['bonnet', 'side', 'behind', 'kerb'].includes(kind)) { const e = take.at(1, 0); if (!e || !sees(e.from, e.to, e.short)) continue }
			shot = { ...take, take, kind }; t = 0; hidden = 0
			if (kind === 'crane' || kind === 'pass') { seen.push(take.name); if (seen.length > 6) seen.shift() }
			return true
		}
		shot = null
		return false
	}
	return {
		start() { shot = null },
		// where the camera is this frame: { from, to, fov, cut (a new shot), name, kind }, or null with nothing to show
		update(dt, o = {}) {
			let cut = false
			t += dt
			let p = shot && t < shot.len ? shot.take.at(t / shot.len, dt) : null
			if (p) { hidden = sees(p.from, p.to, p.short) ? 0 : hidden + dt; if (hidden > 0.5) p = null }
			if (!p) { if (!next(o)) return null; cut = true; p = shot.take.at(0, 0); if (!p) return null }
			return { from: p.from, to: p.to, fov: shot.fov, cut, name: shot.take.name, kind: shot.kind }
		},
		cut() { t = Infinity },
	}
}

// is a point in a tree? trees: [x, z, height]; a crown from 2.2 m up, a trunk below
export function crownTest(trees, ground) {
	const CELL = 12, cells = new Map()
	for (const t of trees) { const k = Math.floor(t[0] / CELL) + ',' + Math.floor(t[1] / CELL); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t) }
	return (x, y, z) => {
		const i = Math.floor(x / CELL), j = Math.floor(z / CELL)
		for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const [tx, tz, h] of cells.get(a + ',' + b) || []) {
			const up = y - ground(tx, tz)
			if (up < h + 1 && Math.hypot(tx - x, tz - z) < (up > 2.2 ? Math.min(5, Math.max(2, h * 0.38)) : 0.7)) return true
		}
		return false
	}
}
