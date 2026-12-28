// The city beyond what a phone builds in full (nearCity.mjs), as a sketch: a box for each building and a plain strip
// for each main road. The numbers only, no three.js (farCity.mjs makes the meshes).

// the box round an outline of [x, z] points, turned along its longest side: { x, z, w, d, a }, a turn of a about y
// taking the box's own x axis (its width w) onto that side
export function boxOf(P) {
	let best = 0, ux = 1, uz = 0
	for (let i = 0; i < P.length; i++) { const q = P[(i + 1) % P.length], dx = q[0] - P[i][0], dz = q[1] - P[i][1], L = Math.hypot(dx, dz); if (L > best) { best = L; ux = dx / L; uz = dz / L } }
	let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity
	for (const [x, z] of P) { const u = x * ux + z * uz, v = z * ux - x * uz; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v }
	const u = (u0 + u1) / 2, v = (v0 + v1) / 2
	return { x: u * ux - v * uz, z: u * uz + v * ux, w: u1 - u0, d: v1 - v0, a: Math.atan2(-uz, ux) }
}

const CUT = 60 // m: a strip has a vertex at least this often, to follow the ground

// strips of half width hw(r) along the roads, flat at height y: { pos, idx }
export function strips(roads, proj, hw, y) {
	const pos = [], idx = []
	for (const r of roads) {
		const P = r.p.map(([lon, lat]) => proj(lon, lat)), h = hw(r), L = []
		P.forEach((p, i) => {
			if (i) { const q = P[i - 1], n = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / CUT); for (let k = 1; k < n; k++) L.push([q[0] + (p[0] - q[0]) * k / n, q[1] + (p[1] - q[1]) * k / n]) }
			L.push(p)
		})
		const base = pos.length / 3
		L.forEach((p, i) => {
			const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * h, nz = (b[0] - a[0]) / l * h
			pos.push(p[0] + nx, y, p[1] + nz, p[0] - nx, y, p[1] - nz)
			if (i) { const k = base + i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1) }
		})
	}
	return { pos: new Float32Array(pos), idx: new Uint32Array(idx) }
}
