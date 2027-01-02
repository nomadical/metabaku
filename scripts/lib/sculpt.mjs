// Tools for figures shaped by hand as distance fields (scripts/build_hajibeyov.mjs, scripts/build_free_woman.mjs):
// rounded volumes that melt into one another, a field's surface as triangles, fewer triangles, and the glTF file.
const { sin, abs, min, max, hypot, exp, PI } = Math

// ---------- distances ----------
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v
export const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const melt = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4 }
export const carve = (a, b, k) => -melt(-a, b, k)
export const ball = (x, y, z, c, r) => hypot(x - c[0], y - c[1], z - c[2]) - r
export const egg = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = hypot(a, b, d), g = hypot(a / r[0], b / r[1], d / r[2]); return g < 1e-9 ? -min(...r) : k * (k - 1) / g }
export let along = 0 // how far along the last limb the nearest point lies
export const limb = (x, y, z, a, b, r0, r1) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = along = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return hypot(px - bx * t, py - by * t, pz - bz * t) - (r0 + (r1 - r0) * t) }
export const chain = (x, y, z, P, R, k = 0.02) => { let d = 9; for (let i = 1; i < P.length; i++) d = i === 1 ? limb(x, y, z, P[0], P[1], R[0], R[1]) : melt(d, limb(x, y, z, P[i - 1], P[i], R[i - 1], R[i]), k); return d }
export const block = (x, y, z, c, h, r = 0) => { const a = abs(x - c[0]) - h[0] + r, b = abs(y - c[1]) - h[1] + r, d = abs(z - c[2]) - h[2] + r; return hypot(max(a, 0), max(b, 0), max(d, 0)) + min(max(a, b, d), 0) - r }
// a crease or a ridge of cloth between two points, reaching w
export const fold = (x, y, z, a, b, w, h) => { const d = limb(x, y, z, a, b, 0, 0), t = along; return d > w * 2.5 ? 0 : h * exp(-d * d / (w * w)) * sin(PI * clamp(0.12 + t * 0.76)) }

// ---------- a field's surface as triangles ----------
export function mesh(f, [x0, x1, y0, y1, z0, z1], s) {
	const nx = Math.ceil((x1 - x0) / s) + 1, ny = Math.ceil((y1 - y0) / s) + 1, nz = Math.ceil((z1 - z0) / s) + 1, D = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k)
	// in blocks: one well away from the surface needs no closer look
	const B = 6, far = B * s * 1.9; for (let c = 0; c < nz; c += B) for (let b = 0; b < ny; b += B) for (let a = 0; a < nx; a += B) {
		const m = f(x0 + (a + B / 2) * s, y0 + (b + B / 2) * s, z0 + (c + B / 2) * s), skip = abs(m) > far
		for (let k = c; k < min(nz, c + B); k++) for (let j = b; j < min(ny, b + B); j++) for (let i = a; i < min(nx, a + B); i++) { const d = skip ? m : f(x0 + i * s, y0 + j * s, z0 + k * s); D[at(i, j, k)] = i && j && k && i < nx - 1 && j < ny - 1 && k < nz - 1 ? d : max(1e-4, d) }
	}
	const V = [], F = [], id = new Int32Array(nx * ny * nz).fill(-1)
	for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
		const o = at(i, j, k), q = D[o] < 0; if (q === D[o + 1] < 0 && q === D[o + nx] < 0 && q === D[o + nx + 1] < 0 && q === D[o + nx * ny] < 0 && q === D[o + nx * ny + 1] < 0 && q === D[o + nx * ny + nx] < 0 && q === D[o + nx * ny + nx + 1] < 0) continue
		let n = 0, sx = 0, sy = 0, sz = 0
		for (let e = 0; e < 12; e++) { const ax = e >> 2, u = e & 1, v = e >> 1 & 1, a = ax === 0 ? [0, u, v] : ax === 1 ? [u, 0, v] : [u, v, 0], b = a.slice(); b[ax] = 1; const p = D[at(i + a[0], j + a[1], k + a[2])], q = D[at(i + b[0], j + b[1], k + b[2])]; if (p < 0 === q < 0) continue; const t = p / (p - q); sx += a[0] + (b[0] - a[0]) * t; sy += a[1] + (b[1] - a[1]) * t; sz += a[2] + (b[2] - a[2]) * t; n++ }
		if (n) { id[at(i, j, k)] = V.length / 3; V.push(x0 + (i + sx / n) * s, y0 + (j + sy / n) * s, z0 + (k + sz / n) * s) }
	}
	const quad = (a, b, c, d, turn) => turn ? F.push(a, c, b, a, d, c) : F.push(a, b, c, a, c, d)
	for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
		const p = D[at(i, j, k)] < 0
		if (p !== D[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !p)
		if (p !== D[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !p)
		if (p !== D[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !p)
	}
	return { V: Float64Array.from(V), F: Int32Array.from(F) }
}
// fewer triangles with the least harm: the edge whose removal strays least from the planes round it goes first (Garland & Heckbert)
export function thin({ V, F }, want) {
	const n = V.length / 3, m = F.length / 3, Q = new Float64Array(n * 10), near = Array.from({ length: n }, () => new Set()), stamp = new Int32Array(n), dead = new Uint8Array(m)
	const normal = (a, b, c) => { const ux = V[b * 3] - V[a * 3], uy = V[b * 3 + 1] - V[a * 3 + 1], uz = V[b * 3 + 2] - V[a * 3 + 2], vx = V[c * 3] - V[a * 3], vy = V[c * 3 + 1] - V[a * 3 + 1], vz = V[c * 3 + 2] - V[a * 3 + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] }
	for (let t = 0; t < m; t++) { const T = [F[t * 3], F[t * 3 + 1], F[t * 3 + 2]], N = normal(...T), l = hypot(...N) || 1e-12, [a, b, c] = N.map(v => v / l), d = -(a * V[T[0] * 3] + b * V[T[0] * 3 + 1] + c * V[T[0] * 3 + 2]), q = [a * a, a * b, a * c, a * d, b * b, b * c, b * d, c * c, c * d, d * d]; for (const v of T) { near[v].add(t); for (let i = 0; i < 10; i++) Q[v * 10 + i] += q[i] * l } }
	const cost = (a, b, x, y, z) => { const q = i => Q[a * 10 + i] + Q[b * 10 + i]; return q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9) }
	const H = [], up = e => { let i = H.push(e) - 1; while (i) { const p = i - 1 >> 1; if (H[p][0] <= e[0]) break; H[i] = H[p]; i = p } H[i] = e }, pop = () => { const r = H[0], e = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= e[0]) break; H[i] = H[c]; i = c } H[i] = e } return r }
	const offer = (a, b) => { let best = null; for (const t of [0, 0.5, 1]) { const p = [0, 1, 2].map(i => V[a * 3 + i] * (1 - t) + V[b * 3 + i] * t), c = cost(a, b, ...p); if (!best || c < best[0]) best = [c, p] } const l = hypot(V[a * 3] - V[b * 3], V[a * 3 + 1] - V[b * 3 + 1], V[a * 3 + 2] - V[b * 3 + 2]); up([best[0] + 1e-9 * l * l, a, b, stamp[a], stamp[b], best[1]]) }
	const seen = new Set(); for (let t = 0; t < m; t++) for (let i = 0; i < 3; i++) { const a = F[t * 3 + i], b = F[t * 3 + (i + 1) % 3], k = a < b ? a * n + b : b * n + a; if (!seen.has(k)) { seen.add(k); offer(a, b) } }
	let left = m
	while (left > want && H.length) {
		const [, a, b, sa, sb, p] = pop(); if (stamp[a] !== sa || stamp[b] !== sb) continue
		const ring = v => { const r = new Set(); for (const t of near[v]) for (let i = 0; i < 3; i++) r.add(F[t * 3 + i]); return r }, ra = ring(a), shared = [...ring(b)].filter(v => ra.has(v)).length; if (shared !== 4) continue // would pinch the surface
		let flips = false; for (const v of [a, b]) for (const t of near[v]) { const T = [F[t * 3], F[t * 3 + 1], F[t * 3 + 2]]; if (T.includes(a) && T.includes(b)) continue; const N = normal(...T), old = [V[v * 3], V[v * 3 + 1], V[v * 3 + 2]]; V.set(p, v * 3); const M = normal(...T); V.set(old, v * 3); if (N[0] * M[0] + N[1] * M[1] + N[2] * M[2] < 0.3 * hypot(...N) * hypot(...M)) { flips = true; break } }
		if (flips) continue
		V.set(p, a * 3); for (let i = 0; i < 10; i++) Q[a * 10 + i] += Q[b * 10 + i]
		for (const t of near[b]) { const T = [0, 1, 2].map(i => F[t * 3 + i]); if (T.includes(a)) { dead[t] = 1; left--; for (const v of T) if (v !== b) near[v].delete(t) } else { F[t * 3 + T.indexOf(b)] = a; near[a].add(t) } }
		near[b].clear(); stamp[b] = -1; stamp[a]++; for (const v of ring(a)) if (v !== a) offer(a, v)
	}
	const id = new Map(), W = [], I = []; for (let t = 0; t < m; t++) if (!dead[t]) for (let i = 0; i < 3; i++) { const v = F[t * 3 + i]; if (!id.has(v)) { id.set(v, W.length / 3); W.push(V[v * 3], V[v * 3 + 1], V[v * 3 + 2]) } I.push(id.get(v)) }
	return { V: W, I }
}

// ---------- glTF: positions in 16 bits, normals and colours in 8 ----------
// P, N, I: flat lists; C: [r, g, b] in bytes for each point; scale and origin: from modelling units to metres, the point that becomes the model's own (left out: its height is `height`, its foot the lowest point)
export function glb({ P, N, C, I, name, generator, height, scale, origin, bronze = [0.25, 0.148, 0.09] }) {
	const lo = [9, 9, 9], hi = [-9, -9, -9]; P.forEach((v, i) => { lo[i % 3] = min(lo[i % 3], v); hi[i % 3] = max(hi[i % 3], v) })
	const n = P.length / 3, half = max(...hi.map((v, i) => v - lo[i])) / 2, c = lo.map((v, i) => (v + hi[i]) / 2), pos = new Int16Array(n * 4), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4).fill(255), idx = new Uint16Array(I); if (n > 65535) throw new Error('too many points: ' + n)
	for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { pos[i * 4 + k] = Math.round((P[i * 3 + k] - c[k]) / half * 32767); nor[i * 4 + k] = Math.round(N[i * 3 + k] * 127); col[i * 4 + k] = C[i][k] }
	const pad = b => Buffer.concat([b, Buffer.alloc(-b.length & 3)]), parts = [idx, pos, nor, col].map(a => pad(Buffer.from(a.buffer))), bin = Buffer.concat(parts), K = scale ?? height / (hi[1] - lo[1]), [ox, oy, oz] = origin ?? [0, lo[1], 0]; let o = 0
	const views = parts.map((b, i) => { const v = { buffer: 0, byteOffset: o, byteLength: b.length, target: i ? 34962 : 34963 }; if (i) v.byteStride = i === 1 ? 8 : 4; o += b.length; return v })
	const bound = f => [0, 1, 2].map(k => { let r = pos[k]; for (let i = 0; i < n; i++) r = f(r, pos[i * 4 + k]); return r })
	const json = { asset: { version: '2.0', generator }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name, mesh: 0, scale: [half * K, half * K, half * K], translation: [(c[0] - ox) * K, (c[1] - oy) * K, (c[2] - oz) * K] }], meshes: [{ primitives: [{ attributes: { POSITION: 1, NORMAL: 2, COLOR_0: 3 }, indices: 0, material: 0 }] }], materials: [{ name: 'bronze', pbrMetallicRoughness: { baseColorFactor: [...bronze, 1], metallicFactor: 0.4, roughnessFactor: 0.46 } }],
		accessors: [{ bufferView: 0, componentType: 5123, count: I.length, type: 'SCALAR' }, { bufferView: 1, componentType: 5122, normalized: true, count: n, type: 'VEC3', min: bound(min), max: bound(max) }, { bufferView: 2, componentType: 5120, normalized: true, count: n, type: 'VEC3' }, { bufferView: 3, componentType: 5121, normalized: true, count: n, type: 'VEC4' }], bufferViews: views, buffers: [{ byteLength: bin.length }] }
	let text = Buffer.from(JSON.stringify(json)); text = Buffer.concat([text, Buffer.alloc(-text.length & 3, 32)])
	const head12 = Buffer.alloc(12), h1 = Buffer.alloc(8), h2 = Buffer.alloc(8); head12.writeUInt32LE(0x46546c67, 0); head12.writeUInt32LE(2, 4); head12.writeUInt32LE(28 + text.length + bin.length, 8); h1.writeUInt32LE(text.length, 0); h1.writeUInt32LE(0x4e4f534a, 4); h2.writeUInt32LE(bin.length, 0); h2.writeUInt32LE(0x4e4942, 4)
	return Buffer.concat([head12, h1, text, h2, bin])
}
