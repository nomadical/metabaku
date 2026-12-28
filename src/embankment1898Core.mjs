// The embankment of 1898 in numbers: the street, who drives and walks on it, what stands there. No three.js here
// (scripts/test_embankment1898.mjs); drawn by embankment1898.mjs.
// WAY: the middle of the street, scene metres, south-west to north-east: the horse tram's line on the plan of 1898-1900,
// moved up to 7 m towards the sea to leave the houses, whose fronts are no surer than that, their pavement. A place on the street is
// s, metres along it, and o, metres to its right (the sea is on the right, the houses on the left).
export const WAY = [[-1221.7, 1253.1], [-1208, 1224.7], [-1195.1, 1205], [-1174.7, 1183.4], [-1153.4, 1162.4], [-1132.6, 1140.7], [-1111.3, 1119.4], [-1089, 1099.6], [-1067.2, 1079], [-1044.8, 1059.4], [-1025.6, 1042.1], [-1012.1, 1022.9], [-1010, 998.6], [-1010.2, 978.3], [-1007, 953.5], [-1004.2, 931.7]]
export const TRACKS = [-5, -2], LANE = 8, KERB = -9.8, LAMPS = 0.3, STAND = 11.8
const cum = [0]
for (let i = 1; i < WAY.length; i++) cum.push(cum[i - 1] + Math.hypot(WAY[i][0] - WAY[i - 1][0], WAY[i][1] - WAY[i - 1][1]))
export const LEN = cum[cum.length - 1]
const line = s => { let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1]), a = WAY[i - 1], b = WAY[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] } // runs straight on past its ends
// corners are rounded: the middle and the direction are taken over 24 m of the line
const R = 12
export function at(s, o = 0) {
	const a = line(s - R), b = line(s + R), m = line(s), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz)
	return [(a[0] + b[0] + 2 * m[0]) / 4 - dz / l * o, (a[1] + b[1] + 2 * m[1]) / 4 + dx / l * o]
}
// the cabs' round: up the sea side, a half circle, back along the houses, a half circle
const TURN = Math.PI * LANE
export const ROUND = 2 * (LEN + TURN)
export function round(u) {
	u = ((u % ROUND) + ROUND) % ROUND
	if (u < LEN) return at(u, LANE)
	if ((u -= LEN) < TURN) return at(LEN + Math.sin(u / LANE) * LANE, Math.cos(u / LANE) * LANE)
	if ((u -= TURN) < LEN) return at(LEN - u, -LANE)
	u -= LEN
	return at(-Math.sin(u / LANE) * LANE, -Math.cos(u / LANE) * LANE)
}
const rnd = i => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x) }
// how busy, by hour: a street of errands by day, a stroll by the sea in the evening
export const busy = hour => { const h = ((hour % 24) + 24) % 24; return h < 5 ? 0.08 : h < 8 ? 0.08 + (h - 5) / 3 * 0.7 : h < 20 ? 1 : 1 - (h - 20) / 4 * 0.92 }

// built(x, z): inside a house; sea(x, z). Returns the street's edges and everything on it
export function layOut(built, sea) {
	const N = Math.ceil(LEN / 2), wall = [], shore = []
	const march = (hit, s, sign, max) => { for (let o = 3; o < max; o += 0.5) if (hit(...at(s, sign * o))) return o - 0.5; return max }
	for (let i = 0; i <= N; i++) { wall.push(march(built, i * LEN / N, -1, 17)); shore.push(march(sea, i * LEN / N, 1, 24)) }
	const least = (A, s, reach) => { let m = 1e9; for (let i = Math.max(0, Math.floor((s - reach) / LEN * N)); i <= Math.min(N, Math.ceil((s + reach) / LEN * N)); i++) m = Math.min(m, A[i]); return m }
	const mean = (A, s) => { let t = 0; for (let k = -4; k <= 4; k++) t += least(A, Math.min(LEN, Math.max(0, s + k * 2)), 9); return t / 9 } // follows the walls without their jogs
	const edge = { wall: s => Math.min(mean(wall, s), least(wall, s, 3)), shore: s => Math.min(mean(shore, s), least(shore, s, 3)) }
	const pavement = s => -Math.max(9.6, edge.wall(s) - 1.9), promenade = s => Math.min(16.5, edge.shore(s) - 2)
	const every = (from, step, f) => { const r = []; for (let s = from % step; s < LEN - 6; s += step) if (s > 6) { const q = f(s); if (q) r.push(q) } return r }
	const place = (s, o) => { const [x, z] = at(s, o), [x2, z2] = at(s + 0.5, o); return { s, o, x, z, a: Math.atan2(x2 - x, z2 - z) } }
	return {
		edge, pavement, promenade, place,
		lamps: every(PHOTO.lamp, 44, s => place(s, LAMPS)),
		poles: every(PHOTO.pole, 38, s => s >= PHOTO.pole - 1 && edge.shore(s) > 11.5 && place(s, 10.4)),
		trees: every(PHOTO.tree, 9.5, s => edge.wall(s) > 13 && rnd(s) > 0.16 && place(s, KERB - 0.7)),
		// cabs waiting, as in the photograph: one by the lamps, a rank along the sea side
		waiting: [place(PHOTO.cab, 2.4), ...every(PHOTO.rank, 7.5, s => s >= PHOTO.rank - 1 && s < PHOTO.rank + 40 && edge.shore(s) > 15 && place(s, STAND))],
	}
}
// where along the street the photograph's things are: each one's column in the picture, at its place across the street
// (the poles' is not: the street bends more on the plan than in the picture)
export const PHOTO = { cab: 67.5, lamp: 94.5, pole: 170, tree: 83, rank: 98 }

// the moving ones. free(x, z, dx, dz): metres clear ahead of someone on foot, else Infinity
export function createStreet(plan, { cabs = 8, people = 130 } = {}) {
	const C = Array.from({ length: cabs }, (_, i) => ({ u: (i + rnd(i) * 0.5) * ROUND / cabs, v: 0, top: 2.6 + rnd(i + 0.3) * 1.2, went: 0 }))
	const T = TRACKS.map((o, i) => ({ o, s: i ? LEN * 0.3 : LEN * 0.62, dir: i ? 1 : -1, v: 0, wait: 0, went: 0 }))
	const W = Array.from({ length: people }, (_, i) => {
		const sea = rnd(i + 0.1) < 0.45, stands = rnd(i + 0.6) < 0.28
		return { s: 5 + rnd(i) * (LEN - 10), sea, side: (rnd(i + 0.2) - 0.5) * 1.3, dir: rnd(i + 0.4) < 0.5 ? 1 : -1, v: stands ? 0 : 0.9 + rnd(i + 0.5) * 0.6, went: rnd(i + 0.7) * 9, turn: rnd(i + 0.8) * 6.28, kind: Math.floor(rnd(i + 0.9) * 10), rank: rnd(i + 0.15) }
	})
	function step(dt, ahead = () => Infinity) {
		dt = Math.min(dt, 0.1)
		C.forEach((c, i) => {
			let gap = Infinity
			C.forEach((d, j) => { if (j !== i) gap = Math.min(gap, ((d.u - c.u) % ROUND + ROUND) % ROUND - 7.5) })
			const p = round(c.u), q = round(c.u + 1); gap = Math.min(gap, ahead(p[0], p[1], q[0] - p[0], q[1] - p[1]) - 4.5)
			const want = Math.max(0, Math.min(c.top, gap * 0.6))
			c.v += Math.max(-4 * dt, Math.min(1.2 * dt, want - c.v)); if (gap <= 0) c.v = 0
			c.u = (c.u + c.v * dt) % ROUND; c.went += c.v * dt
		})
		for (const t of T) {
			if (t.wait > 0) { t.wait -= dt; if (t.wait <= 0) t.dir = -t.dir; t.v = 0; continue }
			const p = at(t.s, t.o), q = at(t.s + t.dir, t.o), gap = Math.min(ahead(p[0], p[1], q[0] - p[0], q[1] - p[1]) - 6.5, (t.dir > 0 ? LEN - 14 - t.s : t.s - 14) + 0.4)
			t.v += Math.max(-3 * dt, Math.min(0.8 * dt, Math.max(0, Math.min(3.1, gap * 0.6)) - t.v)); if (gap <= 0) t.v = 0
			t.s += t.dir * t.v * dt; t.went += t.v * dt
			if (t.dir > 0 ? t.s >= LEN - 14.2 : t.s <= 14.2) t.wait = 14 // the horses are led round to the other end
		}
		for (const w of W) { if (!w.v) continue; w.s += w.dir * w.v * dt; w.went += w.v * dt; if (w.s > LEN - 4) w.dir = -1; else if (w.s < 4) w.dir = 1 }
	}
	const walker = w => { const o = (w.sea ? plan.promenade(w.s) : plan.pavement(w.s)) + w.side * (w.v ? 1 : 0.7), [x, z] = at(w.s, o), [x2, z2] = at(w.s + w.dir, o); return { x, z, a: w.v ? Math.atan2(x2 - x, z2 - z) : w.turn } }
	// someone sets up a camera at (x, z): the cabs spread out over the rest of their round
	function makeRoom(x, z) {
		let u = 0, d = 1e9; for (let k = 0; k < ROUND; k++) { const p = round(k), e = Math.hypot(p[0] - x, p[1] - z); if (e < d) { d = e; u = k } }
		C.forEach((c, i) => { c.u = (u + 24 + i * (ROUND - 44) / (C.length - 1)) % ROUND })
	}
	return { cabs: C, trams: T, walkers: W, step, walker, makeRoom }
}
