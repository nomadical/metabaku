// Distance LOD for the ground: the terrain grid in square tiles, each with coarser versions (every 2nd,
// 4th, 8th sample). A tile goes coarse only beyond NEAR_MIN and only while its height error stays under
// TAU x distance (about a pixel and a half). Heights still come from the shader's lookup at each vertex;
// a coarse vertex is lowered (position.y) by exactly what keeps every coarse triangle at or under the
// fine surface it replaces, plus MARGIN: whatever is draped on the fine ground (streets, parks, rails,
// buildings' bases) can then never sink into a coarse tile. Skirts hang from every tile's edge so tiles
// of different levels meet without cracks.
// attach(key, near, far): meshes (street tiles) shown with the tile: `far` where it is coarse or beyond NEAR_MIN. Hilly
// tiles stay fine for kilometres; the far streets, up to 0.25 m off the ground, still clear it there: it is drawn 0.5 m low.
import * as THREE from 'three'
import { makeGround } from './groundSample.mjs?v=5'

export const GROUND_CELLS = 64, NEAR_MIN = 1100 // grid cells to a tile, and where the coarse ground and streets begin (m)
const TAU = 0.0008, MARGIN = 0.3

export function buildTerrainLod(terrain, material, { base = 1, cells = GROUND_CELLS, levels = 4 } = {}) {
	const { x0, z0, step, w, h, patches } = terrain.grid
	// the finer pieces in the grid's own cells: their tiles' nearest versions are drawn at a piece's step there
	const fine = (patches || []).map(patch => ({ i0: (patch.x0 - x0) / step, i1: (patch.x0 - x0 + (patch.w - 1) * patch.step) / step, j0: (patch.z0 - z0) / step, j1: (patch.z0 - z0 + (patch.h - 1) * patch.step) / step, n: Math.round(step / patch.step), at: makeGround({ ...patch, patches: null }, patch.data) }))
	const H = terrain.uniforms.uTerrain.value.image.data
	const at = (i, j) => H[j * w + i]
	const group = new THREE.Group(), tiles = new Map()
	const size = cells * step
	for (let tj = 0; tj * cells < h - 1; tj++) for (let ti = 0; ti * cells < w - 1; ti++) {
		const i0 = ti * cells, i1 = Math.min(i0 + cells, w - 1), j0 = tj * cells, j1 = Math.min(j0 + cells, h - 1)
		let lo = Infinity, hi = -Infinity
		for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const v = at(i, j); if (v < lo) lo = v; if (v > hi) hi = v }
		const meshes = [], errs = []
		for (let l = 0; l < levels; l++) {
			const k = base << l
			if (l && k > Math.max(i1 - i0, j1 - j0)) break
			const { geo, err } = tileGeometry(at, i0, i1, j0, j1, k, l ? MARGIN : 0, x0, z0, step, fine)
			const cx = x0 + (i0 + i1) / 2 * step, cz = z0 + (j0 + j1) / 2 * step
			const hx = (i1 - i0) / 2 * step, hz = (j1 - j0) / 2 * step
			geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, (lo + hi) / 2, cz), Math.hypot(hx, hz, (hi - lo) / 2 + 30))
			const m = new THREE.Mesh(geo, material)
			m.receiveShadow = true
			m.userData.noLift = true // bounds already on the ground (see liftBounds)
			m.userData.tile = ti + ',' + tj
			m.matrixAutoUpdate = false
			m.visible = l === 0
			group.add(m)
			meshes.push(m); errs.push(err)
		}
		tiles.set(ti + ',' + tj, {
			meshes, errs, level: 0, isFar: false, near: [], far: [],
			x0: x0 + i0 * step, x1: x0 + i1 * step, z0: z0 + j0 * step, z1: z0 + j1 * step, y: (lo + hi) / 2,
		})
	}
	return {
		group, size, origin: [x0, z0],
		attach(key, near, far) { const t = tiles.get(key); if (!t) return false; t.near.push(...near); t.far.push(...far); for (const m of far) m.visible = false; return true },
		update(cam) {
			for (const t of tiles.values()) {
				const dx = Math.max(t.x0 - cam.x, 0, cam.x - t.x1), dz = Math.max(t.z0 - cam.z, 0, cam.z - t.z1)
				const d = Math.hypot(dx, dz, cam.y - t.y)
				let l = 0
				if (d > NEAR_MIN) while (l + 1 < t.meshes.length && t.errs[l + 1] <= TAU * d) l++
				const far = l > 0 || d > NEAR_MIN
				if (far !== t.isFar) {
					for (const m of t.near) m.visible = !far
					for (const m of t.far) m.visible = far
					t.isFar = far
				}
				if (l === t.level) continue
				t.meshes[t.level].visible = false; t.meshes[l].visible = true
				t.level = l
			}
		},
		_tiles: () => tiles.values(), // tests: force a level
		get levels() { const c = []; for (const t of tiles.values()) c[t.level] = (c[t.level] || 0) + 1; return c },
	}
}

// one tile at stride k (the last row/column may be shorter): PlaneGeometry's triangulation (diagonal
// from (i, j+1) to (i+1, j)), each vertex lowered by the deficit of its triangles + margin, and a skirt.
// err: bound on the distance between the coarse and the fine surface anywhere (what a viewer could notice):
// the largest lowering plus the most a fine sample rises above its coarse triangle (a cut-off ridge)
function tileGeometry(at, i0, i1, j0, j1, k, margin, x0, z0, step, fine) {
	const inFine = (a, b, c, d) => fine.find(f => a < f.i1 && b > f.i0 && c < f.j1 && d > f.j0)
	const xs = [], zs = []
	for (let i = i0; i < i1; i += k) xs.push(i); xs.push(i1)
	for (let j = j0; j < j1; j += k) zs.push(j); zs.push(j1)
	const nx = xs.length, nz = zs.length
	const drop = new Float32Array(nx * nz) // per vertex, lowering below its sample
	let under = 0
	if (k > 1) for (let b = 0; b < nz - 1; b++) for (let a = 0; a < nx - 1; a++) {
		const ia = xs[a], ib = xs[a + 1], ja = zs[b], jb = zs[b + 1]
		const A = at(ia, ja), B = at(ia, jb), C = at(ib, jb), D = at(ib, ja)
		let d1 = 0, d2 = 0
		for (let j = ja; j <= jb; j++) for (let i = ia; i <= ib; i++) {
			const u = (i - ia) / (ib - ia), v = (j - ja) / (jb - ja), f = at(i, j)
			if (u + v <= 1) { const p = A + u * (D - A) + v * (B - A); d1 = Math.max(d1, p - f); under = Math.max(under, f - p) }
			if (u + v >= 1) { const p = C + (1 - u) * (B - C) + (1 - v) * (D - C); d2 = Math.max(d2, p - f); under = Math.max(under, f - p) }
		}
		for (const p of fine) for (let j = Math.max(ja, p.j0) * p.n; j <= Math.min(jb, p.j1) * p.n; j++) for (let i = Math.max(ia, p.i0) * p.n; i <= Math.min(ib, p.i1) * p.n; i++) {
			const u = (i / p.n - ia) / (ib - ia), v = (j / p.n - ja) / (jb - ja), f = p.at(x0 + i / p.n * step, z0 + j / p.n * step)
			if (u + v <= 1) { const p = A + u * (D - A) + v * (B - A); d1 = Math.max(d1, p - f); under = Math.max(under, f - p) }
			if (u + v >= 1) { const p = C + (1 - u) * (B - C) + (1 - v) * (D - C); d2 = Math.max(d2, p - f); under = Math.max(under, f - p) }
		}
		const q = (aa, bb) => bb * nx + aa
		for (const [aa, bb, d] of [[a, b, d1], [a, b + 1, Math.max(d1, d2)], [a + 1, b, Math.max(d1, d2)], [a + 1, b + 1, d2]]) drop[q(aa, bb)] = Math.max(drop[q(aa, bb)], d)
	}
	let err = 0
	if (k > 1) { for (let q = 0; q < drop.length; q++) { drop[q] += margin; err = Math.max(err, drop[q]) } err += under }
	// ring of edge vertices for the skirt (around the grid, in order)
	const ring = []
	for (let a = 0; a < nx; a++) ring.push([a, 0])
	for (let b = 1; b < nz; b++) ring.push([nx - 1, b])
	for (let a = nx - 2; a >= 0; a--) ring.push([a, nz - 1])
	for (let b = nz - 2; b > 0; b--) ring.push([0, b])
	const nv = nx * nz + ring.length, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3)
	let skirt = 10
	for (let q = 0; q < drop.length; q++) skirt = Math.max(skirt, drop[q] + 10)
	for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) {
		const q = b * nx + a
		pos.set([x0 + xs[a] * step, -0.5 - drop[q], z0 + zs[b] * step], q * 3)
	}
	ring.forEach(([a, b], r) => { const q = b * nx + a; pos.set([pos[q * 3], -0.5 - skirt, pos[q * 3 + 2]], (nx * nz + r) * 3) })
	for (let q = 0; q < nv; q++) nor[q * 3 + 1] = 1 // up: the shader gives draped ground the terrain's normal
	const idx = []
	const extra = [] // the finer pieces' cells, each cut into n x n
	for (let b = 0; b < nz - 1; b++) for (let a = 0; a < nx - 1; a++) {
		const p0 = !margin && inFine(xs[a], xs[a + 1], zs[b], zs[b + 1])
		if (p0) { extra.push([xs[a], xs[a + 1], zs[b], zs[b + 1], p0.n]); continue }
		const p = b * nx + a, pb = p + nx, pd = p + 1, pc = pb + 1
		idx.push(p, pb, pd, pb, pc, pd)
	}
	ring.forEach(([a, b], r) => {
		const s = (r + 1) % ring.length, [a2, b2] = ring[s]
		const t0 = b * nx + a, t1 = b2 * nx + a2, s0 = nx * nz + r, s1 = nx * nz + s
		idx.push(t0, s0, t1, t1, s0, s1, t0, t1, s0, t1, s1, s0) // both windings: seen from either side
	})
	// grid faces up (counter-clockwise from above)
	for (let t = 0; t < ((nx - 1) * (nz - 1) - extra.length) * 6; t += 3) {
		const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3
		const cy = (pos[c] - pos[a]) * (pos[b + 2] - pos[a + 2]) - (pos[b] - pos[a]) * (pos[c + 2] - pos[a + 2])
		if (cy < 0) { const tmp = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = tmp }
	}
	const more = [], ids = new Map(), node = (i, j, n) => { const q = i / n + ',' + j / n; if (!ids.has(q)) { ids.set(q, nv + more.length / 3); more.push(x0 + i / n * step, -0.5, z0 + j / n * step) } return ids.get(q) }
	for (const [ia, ib, ja, jb, n] of extra) for (let j = ja * n; j < jb * n; j++) for (let i = ia * n; i < ib * n; i++) {
		const p = node(i, j, n), pb = node(i, j + 1, n), pd = node(i + 1, j, n), pc = node(i + 1, j + 1, n)
		idx.push(p, pb, pd, pb, pc, pd)
	}
	const P = new Float32Array(pos.length + more.length), N = new Float32Array(P.length)
	P.set(pos); P.set(more, pos.length); N.set(nor); for (let q = nv; q < P.length / 3; q++) N[q * 3 + 1] = 1
	const geo = new THREE.BufferGeometry()
	geo.setAttribute('position', new THREE.BufferAttribute(P, 3))
	geo.setAttribute('normal', new THREE.BufferAttribute(N, 3))
	geo.setIndex(idx)
	return { geo, err }
}
