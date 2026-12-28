// Nizami 50, the house with the round corner by Fountains Square, as a front with real relief: its layout, unrolled into
// one flat strip (x along the street from its east end, round the corner and down Rəsul Rza; y up from the paving; z out
// of the wall), and what is worked out from that strip's relief. From photos on Wikimedia Commons ("Yaşayış binası,
// Nizami küçəsi, 50 (2)", "Nezami Street"), reference only: they show the half from the big doorway to the corner; the
// half to the east repeats it, and sizes are read off by eye. No three.js: nizami50.mjs draws it, scripts/test_nizami50.mjs checks it.
export const A = [246.4, 208.4], B = [190.1, 190.1], C = [187.1, 184.6], D = [195.7, 169.8] // the walls' ends, metres round Fountains Square's ORIGIN
export const BAY = Math.hypot(A[0] - B[0], A[1] - B[1]) / 13, SKIN = 0.3, TOP = 19.15
export const FLOORS = [0, 4.4, 8.5, 13, 16.45] // the storeys' floors, and where the cornice begins
const TURN = 4.7 // m from where the two streets' walls would meet to where the round corner begins

const unit = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L] }
const d1 = unit(A, B), d2 = unit(C, D), cross = d1[0] * d2[1] - d1[1] * d2[0]
const t = ((C[0] - A[0]) * d2[1] - (C[1] - A[1]) * d2[0]) / cross, meet = [A[0] + d1[0] * t, A[1] + d1[1] * t]
const angle = Math.acos(d1[0] * d2[0] + d1[1] * d2[1]), a0 = Math.atan2(d1[1], d1[0])
export const R = TURN / Math.tan(angle / 2)
export const ARC0 = t - TURN, ARC1 = ARC0 + R * angle, MID = (ARC0 + ARC1) / 2
const after = [meet[0] + d2[0] * TURN, meet[1] + d2[1] * TURN]
export const END = ARC1 + Math.hypot(D[0] - after[0], D[1] - after[1])
// a place on the strip -> { p: where its wall stands, t: along the wall to the right, n: out of it }, metres east and north
export function bend(x) {
	if (x <= ARC0) return { p: [A[0] + d1[0] * x, A[1] + d1[1] * x], t: d1, n: [d1[1], -d1[0]] }
	if (x >= ARC1) return { p: [after[0] + d2[0] * (x - ARC1), after[1] + d2[1] * (x - ARC1)], t: d2, n: [d2[1], -d2[0]] }
	const a = a0 + (x - ARC0) / R, s = [A[0] + d1[0] * ARC0, A[1] + d1[1] * ARC0], n = [Math.sin(a), -Math.cos(a)]
	return { p: [s[0] - d1[1] * R + n[0] * R, s[1] + d1[0] * R + n[1] * R], t: [Math.cos(a), Math.sin(a)], n }
}

// what stands where. axis: a bay with doors onto balconies, 2: the great ones over a doorway
export const BAYS = []
const AXIS = { 0: 1, 3: 1, 6: 2, 11: 2 }, WEST = 4, W = (END - ARC1) / WEST
for (let i = 0; i < 13; i++) BAYS.push({ x: (i + 0.5) * BAY, w: BAY, axis: AXIS[i] || 0, i, ac: (i * 7) % 5 })
for (let i = 0; i < WEST; i++) BAYS.push({ x: ARC1 + (i + 0.5) * W, w: W, axis: i === 1 ? 2 : 0, i: 13 + i, ac: (i * 3 + 1) % 5, west: 1 })
// openings: x0, x1, y0, y1, arch, kind: pvc, wood, shop, door, barred, real (Miniso's own front: nizamiEast.mjs)
export function openings() {
	const O = [], add = (x, w, y0, y1, kind, more) => O.push({ x0: x - w / 2, x1: x + w / 2, y0, y1, kind, ...more })
	for (const b of BAYS) {
		const [, f1, f2, f3] = FLOORS
		if (b.axis) add(b.x, 1.3, f1 + 0.22, f1 + 3.05, 'pvc', { f: 1, door: 1, b }); else add(b.x, 1.3, f1 + 0.95, f1 + 3.15, 'pvc', { f: 1, b })
		add(b.x, 1.25, f2 + 0.2, f2 + 2.95, 'wood', { f: 2, door: 1, b })
		if (b.axis) add(b.x, 1.15, f3 + 0.2, f3 + 2.7, 'pvc', { f: 3, door: 1, b }); else add(b.x, 1.15, f3 + 0.85, f3 + 2.7, 'pvc', { f: 3, b })
	}
	for (const s of [-1, 0, 1]) { const x = MID + s * 1.16; add(x, 0.82, 5.3, 7.75, 'pvc', { f: 1, drum: 1 }); add(x, 0.82, 8.75, 11.7, 'wood', { f: 2, door: 1, drum: 1 }); add(x, 0.82, 13.25, 15.9, 'pvc', { f: 3, drum: 1 }) }
	add(MID, 2.1, -0.4, 3.75, 'door', { arch: 1, drum: 1 })
	return O
}
// is a place on the strip clear of other houses' fronts? the shops drawn by nizami.mjs keep theirs: glass and lettering
export const SHOP = { w: 3.5, top: 3.98, glass: 3.05 }

// The relief as a picture, from the flat strip's triangles: how far the wall stands out at each place, the same blurred
// over 0.15 m and 0.7 m (what stands in a hollow is darker) and the dirt that rain leaves under every ledge.
// pos: x, y, z a corner, nine numbers a triangle; use(i): does triangle i count. -> { data: RGBA bytes, w, h }
export const Z0 = -0.5, ZR = 2.5, Y0 = -1, YR = 21
export function relief(pos, use, px = 0.035) {
	const w = Math.min(4096, Math.ceil(END / px)), h = Math.ceil(YR / px), sx = w / END, sy = h / YR, H = new Float32Array(w * h).fill(Z0)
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
