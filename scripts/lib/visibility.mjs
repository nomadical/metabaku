// How much of the view each building fills: rays from where people look in this city (the tour's orbits, the main streets
// and the boulevard at eye height, denser towards the centre) over a 10 m raster of roofs. A building's score is the
// angle it covers above what stands in front of it, summed over the viewpoints; a rough measure, for putting them in order.
// B: [{ P: ring in metres [x, z], c: its middle, h: height }]; ground(x, z); sights: [{ x, z, y, r, up }]; roads: [[x, z], ...] main streets' points
const pin = ([x, y], P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) s = !s } return s }

export function visibility(B, ground, sights, roads) {
	const S = 10, X0 = -9000, Z0 = -11000, W = 2600, H = 2100, top = new Float32Array(W * H), who = new Int32Array(W * H).fill(-1), base = new Float32Array(B.length)
	B.forEach((b, i) => {
		const g = base[i] = ground(...b.c), t = g + b.h
		let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9
		for (const [x, z] of b.P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) }
		const put = (u, v) => { if (u < 0 || v < 0 || u >= W || v >= H) return; const k = v * W + u; if (t > top[k]) { top[k] = t; who[k] = i } }
		put(Math.floor((b.c[0] - X0) / S), Math.floor((b.c[1] - Z0) / S))
		for (let v = Math.floor((z0 - Z0) / S); v <= (z1 - Z0) / S; v++) for (let u = Math.floor((x0 - X0) / S); u <= (x1 - X0) / S; u++) if (pin([X0 + (u + 0.5) * S, Z0 + (v + 0.5) * S], b.P)) put(u, v)
	})
	const V = [], seen = new Set()
	for (const s of sights) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; V.push([s.x + Math.sin(a) * s.r, s.z + Math.cos(a) * s.r, ground(s.x, s.z) + s.y + s.up, 3]) }
	for (const [x, z] of roads) {
		const d = Math.hypot(x, z), cell = d < 2500 ? 120 : 300, k = `${cell}:${Math.round(x / cell)}:${Math.round(z / cell)}`
		if (d > 7000 || seen.has(k)) continue
		seen.add(k); V.push([x, z, ground(x, z) + 2, d < 2500 ? 1 : 0.5])
	}
	const score = new Float64Array(B.length), views = new Uint16Array(B.length), NR = 360
	for (const [x, z, y, w] of V) {
		const hit = new Map()
		for (let r = 0; r < NR; r++) {
			const a = r / NR * 2 * Math.PI, dx = Math.sin(a), dz = Math.cos(a)
			let hor = -Math.PI / 2
			for (let d = 15; d < 3500; d += d < 400 ? 8 : 16) {
				const u = Math.floor((x + dx * d - X0) / S), v = Math.floor((z + dz * d - Z0) / S)
				if (u < 0 || v < 0 || u >= W || v >= H) break
				const k = v * W + u, i = who[k]
				if (i < 0) continue
				const e = Math.atan2(top[k] - y, d)
				if (e <= hor) continue
				hit.set(i, (hit.get(i) || 0) + e - Math.max(hor, Math.atan2(base[i] - y, d))); hor = e
			}
		}
		for (const [i, s] of hit) if (s > 0.01) { score[i] += w * Math.min(s, 4); views[i]++ }
	}
	return { score, views, points: V.length }
}
