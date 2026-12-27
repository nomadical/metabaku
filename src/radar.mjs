// The round map in the corner, as games of the 2000s have it: turns with you, streets on dull green, the sea, the parks,
// buses, metro stations and kiosks as marks, north on its rim. Drawn ten times a second on a canvas of its own.
const CELL = 600, SIZE = 172 // m; CSS px
const INK = { land: '#6f6a4a', sea: '#5d8796', park: '#5c7242', wall: '#8a4a2c' }
const WIDTH = [15, 13, 9, 6], TONE = ['#efe3c4', '#e8dcbd', '#d6caab', '#bdb294'] // by the road's rank

// all in metres: roads [{ k, P }], parks and lakes [ring], sea [point], oldCity ring; stations [{ x, z, colour }], kiosks [{ x, z }]
export function createRadar({ canvas, roads, parks = [], sea = [], oldCity = null, stations = [], kiosks = [] }) {
	const g = canvas.getContext('2d'), cells = new Map(), cell = k => { if (!cells.has(k)) cells.set(k, { roads: [null, null, null, null], park: null }); return cells.get(k) }
	const trace = (path, P, close) => { P.forEach((p, i) => i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])); if (close) path.closePath() }
	// a street is kept piece by piece in the squares its pieces start in; a park in every square it touches
	for (const { k, P } of roads) for (let i = 0, key = null, path; i + 1 < P.length; i++) {
		const now = Math.floor(P[i][0] / CELL) + ',' + Math.floor(P[i][1] / CELL)
		if (now !== key) { key = now; path = cell(key).roads[k] ||= new Path2D(); path.moveTo(P[i][0], P[i][1]) }
		path.lineTo(P[i + 1][0], P[i + 1][1])
	}
	for (const P of parks) {
		let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
		for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) }
		if ((x1 - x0) * (z1 - z0) < 900) continue
		for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) trace(cell(i + ',' + j).park ||= new Path2D(), P, true)
	}
	const water = new Path2D(), walls = new Path2D()
	trace(water, sea, true)
	if (oldCity) trace(walls, oldCity, true)
	let drawn = -1, range = 0, px = 0
	// at x, z; yaw: the way ahead (0 north, clockwise); reach: metres from the middle to the rim; buses [{ x, z, colour }]
	return { draw(now, { x, z, yaw, reach, buses = [], you = 0 }) {
		if (now - drawn < 95) return
		const jump = drawn < 0 || now - drawn > 1500
		drawn = now
		range = jump ? reach : range + (reach - range) * 0.25
		const d = Math.min(globalThis.devicePixelRatio || 1, 2), s = SIZE * d
		if (px !== s) { canvas.width = canvas.height = px = s }
		const R = s / 2, m = (R - 5 * d) / range // canvas px to a metre
		g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, s, s)
		g.save(); g.beginPath(); g.arc(R, R, R - 4 * d, 0, 7); g.clip()
		g.fillStyle = INK.land; g.fillRect(0, 0, s, s)
		g.translate(R, R); g.rotate(-yaw); g.scale(m, m); g.translate(-x, -z)
		const near = []
		for (let i = Math.floor((x - range) / CELL) - 1; i <= Math.floor((x + range) / CELL) + 1; i++) for (let j = Math.floor((z - range) / CELL) - 1; j <= Math.floor((z + range) / CELL) + 1; j++) { const c = cells.get(i + ',' + j); if (c) near.push(c) }
		g.fillStyle = INK.park; for (const c of near) if (c.park) g.fill(c.park)
		g.fillStyle = INK.sea; g.fill(water)
		g.lineCap = g.lineJoin = 'round'
		const last = range > 1500 ? 2 : 3
		for (const [grow, tone] of [[2.2 * d / m, '#3a3222'], [0, null]]) for (let k = last; k >= 0; k--) { g.lineWidth = Math.max(WIDTH[k], (3.4 - k * 0.7) * d / m) + grow; g.strokeStyle = tone || TONE[k]; for (const c of near) if (c.roads[k]) g.stroke(c.roads[k]) }
		if (oldCity) { g.strokeStyle = INK.wall; g.lineWidth = 3 * d / m; g.stroke(walls) }
		g.restore()
		const c = Math.cos(yaw), n = Math.sin(yaw), rim = R - 11 * d
		// where a place falls on the round map; pin: kept on the rim when it lies beyond
		const spot = (X, Z, pin) => { const a = (X - x) * m, b = (Z - z) * m, u = a * c + b * n, v = -a * n + b * c, l = Math.hypot(u, v); if (l > rim && !pin) return null; const f = l > rim ? rim / l : 1; return [R + u * f, R + v * f, l] }
		g.lineWidth = d; g.strokeStyle = '#1c140c'
		if (range < 700) for (const k of kiosks) { const p = spot(k.x, k.z); if (p) { g.fillStyle = '#fff1cf'; g.beginPath(); g.rect(p[0] - 2.5 * d, p[1] - 2.5 * d, 5 * d, 5 * d); g.fill(); g.stroke() } }
		if (range < 1600) for (const b of buses) { const p = spot(b.x, b.z); if (p) { g.fillStyle = b.colour; g.beginPath(); g.arc(p[0], p[1], 3 * d, 0, 7); g.fill(); g.stroke() } }
		g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${9 * d}px "Trebuchet MS", Arial, sans-serif`
		let first = null, fd = Infinity
		for (const s of stations) { const l = Math.hypot(s.x - x, s.z - z); if (l < fd) { fd = l; first = s } }
		for (const s of stations) { const p = spot(s.x, s.z, s === first); if (!p) continue; g.fillStyle = s.colour; g.beginPath(); g.arc(p[0], p[1], 7 * d, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillText('M', p[0], p[1] + 0.5 * d) }
		// the rim, north, and you in the middle
		g.lineWidth = 5 * d; g.strokeStyle = '#120d08'; g.beginPath(); g.arc(R, R, R - 3.5 * d, 0, 7); g.stroke()
		const N = [R - Math.sin(yaw) * rim, R - Math.cos(yaw) * rim]
		g.fillStyle = '#120d08'; g.beginPath(); g.arc(N[0], N[1], 8 * d, 0, 7); g.fill(); g.fillStyle = '#fff4dc'; g.font = `800 ${11 * d}px "Trebuchet MS", Arial, sans-serif`; g.fillText('N', N[0], N[1] + 0.5 * d)
		g.save(); g.translate(R, R); g.rotate(you); g.beginPath(); g.moveTo(0, -8 * d); g.lineTo(5.5 * d, 6 * d); g.lineTo(0, 3 * d); g.lineTo(-5.5 * d, 6 * d); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.5 * d; g.strokeStyle = '#120d08'; g.stroke(); g.restore()
	} }
}
