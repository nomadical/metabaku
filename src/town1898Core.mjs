// Who goes about in the town of 1898, in numbers: people on the pavements, carts, donkeys and camels in the streets, each on
// a ring round a block of houses or up and down a street (data/baku1898_town.json, scripts/build_1898_town.py). Where someone is follows from the
// time alone, so only those near the camera need be worked out. No three.js here (scripts/test_town1898.mjs); town1898.mjs draws them.
const rnd = i => { const x = Math.sin(i * 12.9898 + 2.7) * 43758.5453; return x - Math.floor(x) }

// a line of the file: decimetres, each point from the one before; back: gone along there and back again
export function unpack(d, back = false) {
	const q = []; let x = 0, z = 0
	for (let i = 0; i < d.length; i += 2) q.push((x += d[i]) / 10, (z += d[i + 1]) / 10)
	if (back) for (let i = q.length - 4; i > 0; i -= 2) q.push(q[i], q[i + 1])
	return q
}
export function ring(q) { // a closed line [x, z, x, z ...] by its length
	const n = q.length / 2, cum = new Float32Array(n + 1), r = { q, n, cum, x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9 }
	for (let i = 0; i < n; i++) {
		const x = q[i * 2], z = q[i * 2 + 1], j = (i + 1) % n
		cum[i + 1] = cum[i] + Math.hypot(q[j * 2] - x, q[j * 2 + 1] - z)
		r.x0 = Math.min(r.x0, x); r.x1 = Math.max(r.x1, x); r.z0 = Math.min(r.z0, z); r.z1 = Math.max(r.z1, z)
	}
	r.len = cum[n]
	return r
}
export function along(r, s, out = [0, 0]) {
	s = ((s % r.len) + r.len) % r.len
	let a = 0, b = r.n - 1
	while (a < b) { const m = (a + b + 1) >> 1; if (r.cum[m] <= s) a = m; else b = m - 1 }
	const t = (s - r.cum[a]) / (r.cum[a + 1] - r.cum[a] || 1), j = (a + 1) % r.n
	out[0] = r.q[a * 2] + (r.q[j * 2] - r.q[a * 2]) * t; out[1] = r.q[a * 2 + 1] + (r.q[j * 2 + 1] - r.q[a * 2 + 1]) * t
	return out
}
export const CART = 0, DONKEY = 1, CAMEL = 2, CAB = 3
// people: one to so many metres of pavement; teams: metres of street between two of them
export function populate({ walks, strolls, drives, there }, { people = 70, teams = 170 } = {}) {
	const W = [...walks.map(q => ring(unpack(q))), ...strolls.map(q => ring(unpack(q, true)))], D = drives.map(q => ring(unpack(q))), walkers = [], beasts = []
	W.forEach((r, k) => { for (let i = 0, n = Math.round(r.len / people); i < n; i++) { const u = k * 97 + i; walkers.push({ r, s: rnd(u) * r.len, v: (rnd(u + 0.2) < 0.5 ? -1 : 1) * (0.9 + rnd(u + 0.4) * 0.6), kind: Math.floor(rnd(u + 0.6) * 10), rank: rnd(u + 0.8) }) } })
	const longest = [...D].sort((a, b) => b.len - a.len).slice(1, 5)
	D.forEach((r, k) => { // all on one ring go one way at one pace, so none runs into another
		if (longest.includes(r)) { for (let i = 0; i < 7; i++) beasts.push({ r, s: k * 31 + i * 4.6, v: 0.95, kind: CAMEL, rank: i / 7, lead: i === 6 }); return }
		const n = Math.floor(r.len / teams), v = 1.15 + rnd(k) * 0.35
		for (let i = 0; i < n; i++) { const u = rnd(k * 13 + i + 0.5); beasts.push({ r, s: (i + rnd(k + i * 7) * 0.4) * r.len / n, v, kind: u < 0.42 ? CART : u < 0.78 ? DONKEY : CAB, rank: rnd(k * 5 + i) }) }
	})
	// a street gone up and down again: one team to each, or they would meet head on
	there.map(q => ring(unpack(q, true))).forEach((r, k) => { const u = rnd(k * 3 + 0.7); if (r.len > teams * (0.6 + rnd(k) * 1.6)) beasts.push({ r, s: rnd(k + 0.1) * r.len, v: 1.1 + rnd(k + 0.2) * 0.4, kind: u < 0.4 ? CART : u < 0.8 ? DONKEY : CAB, rank: rnd(k + 0.3) }) })
	return { walkers, beasts }
}
const P = [0, 0], Q = [0, 0]
// calls put(mover, x, z, angle, metres gone) for those of the list within reach of (x, z) at time t; half: half its length, for its heading
export function nearby(list, t, x, z, reach, half, put) {
	let last = null, near = false
	for (const m of list) {
		const r = m.r
		if (r !== last) { last = r; near = r.x0 - reach < x && r.x1 + reach > x && r.z0 - reach < z && r.z1 + reach > z }
		if (!near) continue
		const went = m.v * t, d = m.v < 0 ? -half : half
		along(r, m.s + went + d, P); along(r, m.s + went - d, Q)
		const mx = (P[0] + Q[0]) / 2, mz = (P[1] + Q[1]) / 2
		if (Math.hypot(mx - x, mz - z) < reach) put(m, mx, mz, Math.atan2(P[0] - Q[0], P[1] - Q[1]), Math.abs(went))
	}
}
