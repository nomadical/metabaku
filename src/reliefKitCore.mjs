// What every stone front in relief shares (first made for Nizami 50), without three.js: the flat strip a front is laid out
// on (x along the street, y up from the paving, z out of the wall), how it bends round corners, and what is worked out
// from its relief. reliefKit.mjs draws the parts, scripts/test_relief_kit.mjs checks this.
export const SKIN = 0.3 // m the new face stands before the house's plain wall

// walls: [[a, b], [c, d], ...], metres east and north, each from left to right as the street sees it; where one follows
// another the corner is rounded, from `turn` metres before the place where the two would meet.
// -> { END: its length, ARCS: [[x0, x1], ...] the round parts, bend(x) -> { p: where its wall stands, t: along it to the right, n: out of it },
// on(i, d): the place d metres along wall i from the corner it starts at }
export function strip(walls, turn = 4.7) {
	const P = [], ARCS = [], S = [0]; let x = 0, from = walls[0][0]
	walls.forEach(([a, b], i) => {
		const L0 = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L0, (b[1] - a[1]) / L0], next = walls[i + 1]
		if (!next) { const L = Math.hypot(b[0] - from[0], b[1] - from[1]); P.push({ x0: x, x1: x + L, o: from, d }); x += L; return }
		const [c, e] = next, L1 = Math.hypot(e[0] - c[0], e[1] - c[1]), f = [(e[0] - c[0]) / L1, (e[1] - c[1]) / L1], s = ((c[0] - from[0]) * f[1] - (c[1] - from[1]) * f[0]) / (d[0] * f[1] - d[1] * f[0]), meet = [from[0] + d[0] * s, from[1] + d[1] * s]
		const angle = Math.acos(d[0] * f[0] + d[1] * f[1]), r = turn / Math.tan(angle / 2), L = s - turn, o = [from[0] + d[0] * L, from[1] + d[1] * L]
		P.push({ x0: x, x1: x + L, o: from, d }); x += L; P.push({ x0: x, x1: x + r * angle, o: [o[0] - d[1] * r, o[1] + d[0] * r], r, a: Math.atan2(d[1], d[0]) }); ARCS.push([x, x + r * angle]); x += r * angle
		S.push(x - turn); from = [meet[0] + f[0] * turn, meet[1] + f[1] * turn]
	})
	const bend = u => {
		const q = P.find(q => u <= q.x1) || P.at(-1)
		if (!q.r) return { p: [q.o[0] + q.d[0] * (u - q.x0), q.o[1] + q.d[1] * (u - q.x0)], t: q.d, n: [q.d[1], -q.d[0]] }
		const a = q.a + (u - q.x0) / q.r, n = [Math.sin(a), -Math.cos(a)]
		return { p: [q.o[0] + n[0] * q.r, q.o[1] + n[1] * q.r], t: [Math.cos(a), Math.sin(a)], n }
	}
	return { END: x, ARCS, bend, on: (i, d) => S[i] + d }
}

// The relief as a picture, from the flat strip's triangles: how far the wall stands out at each place, the same blurred
// over 0.15 m and 0.7 m (what stands in a hollow is darker) and the dirt that rain leaves under every ledge.
// pos: x, y, z a corner, nine numbers a triangle; END: the strip's length; use(i): does triangle i count. -> { data: RGBA bytes, w, h }
export const Z0 = -0.5, ZR = 2.5, Y0 = -1, YR = 21
// tall: metres from Y0 up that it shows
export function relief(END, pos, use, px = 0.035, tall = YR) {
	const w = Math.min(4096, Math.ceil(END / px)), h = Math.ceil(tall / px), sx = w / END, sy = h / tall, H = new Float32Array(w * h).fill(Z0)
	for (let i = 0, n = pos.length / 9; i < n; i++) {
		if (!use(i)) continue
		const o = i * 9, ax = pos[o] * sx, ay = (pos[o + 1] - Y0) * sy, az = pos[o + 2], bx = pos[o + 3] * sx, by = (pos[o + 4] - Y0) * sy, bz = pos[o + 5], cx = pos[o + 6] * sx, cy = (pos[o + 7] - Y0) * sy, cz = pos[o + 8]
		const D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(D) < 1e-6) continue
		const u0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), u1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), v0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), v1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy) - 0.5))
		for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) {
			const X = u + 0.5 - ax, Y = v + 0.5 - ay, s = (X * (cy - ay) - (cx - ax) * Y) / D, q = ((bx - ax) * Y - X * (by - ay)) / D
			if (s < -1e-6 || q < -1e-6 || s + q > 1.000001) continue
			const z = az + s * (bz - az) + q * (cz - az), k = v * w + u; if (z > H[k]) H[k] = z
		}
	}
	const blur = (src, r) => { // three passes of a running mean, near enough a soft round one
		let a = Float32Array.from(src), b = new Float32Array(src.length)
		for (let p = 0; p < 2; p++) {
			for (let v = 0; v < h; v++) { let s = 0; const o = v * w; for (let u = -r; u <= r; u++) s += a[o + Math.max(0, u)]; for (let u = 0; u < w; u++) { b[o + u] = s / (2 * r + 1); s += a[o + Math.min(w - 1, u + r + 1)] - a[o + Math.max(0, u - r)] } }
			const s = new Float32Array(w); for (let v = -r; v <= r; v++) for (let u = 0; u < w; u++) s[u] += b[Math.max(0, v) * w + u]
			for (let v = 0; v < h; v++) { const i = Math.min(h - 1, v + r + 1) * w, j = Math.max(0, v - r) * w, o = v * w; for (let u = 0; u < w; u++) { a[o + u] = s[u] / (2 * r + 1); s[u] += b[i + u] - b[j + u] } }
		}
		return a
	}
	const near = blur(H, Math.max(1, Math.round(0.075 * sy))), wide = blur(H, Math.round(0.35 * sy)), data = new Uint8Array(w * h * 4), byte = z => Math.max(0, Math.min(255, Math.round((z - Z0) / ZR * 255)))
	for (let u = 0; u < w; u++) {
		let wet = 0; const n = 0.5 + 0.5 * Math.sin(u * 0.37 + 3 * Math.sin(u * 0.051)) * Math.sin(u * 0.113 + 1.7), run = 0.55 + 1.5 * n * n // how far down its streak runs, m
		for (let v = h - 1; v >= 0; v--) {
			const k = v * w + u, over = v < h - 1 ? H[k + w] - H[k] : 0
			if (over > 0.05) wet = Math.min(1, Math.max(wet, 0.3 + 0.55 * n + over * 0.3)); else wet *= 1 - 1 / (run * sy)
			data.set([byte(H[k]), byte(near[k]), byte(wide[k]), Math.round(wet * 255)], k * 4)
		}
	}
	return { data, w, h }
}
