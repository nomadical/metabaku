// Television aerials on the flat roofs of the blocks and the old houses, a small wood of them on every five-storey, as
// they stood until cable came. Three sorts: the long comb for the first channels, the "Polish" grid with its bow ties,
// and now and then the first satellite dish of the stairwell. The combs and grids look at the TV Tower, the dishes south.
// Instanced in 300 m tiles, drawn within FAR.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const TILE = 300, FAR = 480, CLEAR = 0.9 // m; CLEAR: from the roof's edge
const STEEL = [0.16, 0.13, 0.12], WORN = [0.24, 0.2, 0.17], DISH = [0.86, 0.83, 0.75]
const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v) }

// places on a roof (ring and holes in scene metres, y its height): pushes x, y, z, sort (0 comb, 1 grid, 2 dish), a number of its own
export function antennaSpots(P, holes, y, seed, out) {
	let area = 0, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
	P.forEach(([x, z], i) => { const q = P[(i + 1) % P.length]; area += (x * q[1] - q[0] * z) / 2; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) })
	area = Math.abs(area)
	const want = Math.min(6, Math.floor(area / 170 + hash(seed, 1) * 1.3))
	const rings = [P, ...holes], put = []
	const ok = (x, z) => {
		let odd = false
		for (const R of rings) for (let i = 0, j = R.length - 1; i < R.length; j = i++) {
			const [ax, az] = R[j], [bx, bz] = R[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
			if (Math.hypot(x - ax - dx * t, z - az - dz * t) < CLEAR) return false
			if ((bz > z) !== (az > z) && x < (ax - bx) * (z - bz) / (az - bz) + bx) odd = !odd
		}
		return odd && !put.some(p => Math.hypot(p[0] - x, p[1] - z) < 2.2)
	}
	for (let t = 0; t < want * 8 && put.length < want; t++) {
		const x = x0 + (x1 - x0) * hash(seed, t * 2 + 11), z = z0 + (z1 - z0) * hash(seed, t * 2 + 12)
		if (!ok(x, z)) continue
		put.push([x, z])
		const r = hash(x, z)
		out.push(x, y, z, r < 0.56 ? 0 : r < 0.92 ? 1 : 2, hash(z, x))
	}
}

function box(w, h, d, x, y, z, rgb, rx = 0) {
	const g = new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z)
	g.deleteAttribute('uv')
	g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => rgb).flat(), 3))
	return g
}
// thicker than life, to be seen from the street; all face +z. The foot goes a little into the roof: the old houses' lie lower than their walls
const mast = h => box(0.09, h + 0.6, 0.09, 0, h / 2 - 0.3, 0, STEEL)
const comb = () => mergeGeometries([mast(3.4), box(0.06, 0.06, 2.0, 0, 3.3, 0.15, WORN), ...[1.5, 1.35, 1.12, 1.02, 0.94, 0.88].map((w, i) => box(w * 1.25, 0.05, 0.05, 0, 3.32, -0.8 + i * 0.37, WORN)),
	box(0.05, 0.05, 0.9, 0, 2.5, 0.2, WORN), ...[0.5, 0.4, 0.36, 0.33].map((w, i) => box(w * 1.3, 0.045, 0.045, 0, 2.52, -0.18 + i * 0.25, WORN))])
const grid = () => {
	const o = [mast(2.9)]
	for (let i = 0; i < 6; i++) o.push(box(0.8, 0.036, 0.036, 0, 2.1 + i * 0.16, 0.05, WORN))
	for (const x of [-0.4, 0, 0.4]) o.push(box(0.036, 0.82, 0.036, x, 2.5, 0.05, WORN))
	for (let i = 0; i < 4; i++) for (const s of [-1, 1]) o.push(box(0.26, 0.06, 0.02, s * 0.16, 2.2 + i * 0.2, 0.17, STEEL))
	return mergeGeometries(o)
}
const dish = () => {
	const p = new THREE.CylinderGeometry(0.55, 0.12, 0.16, 12, 1, true).rotateX(Math.PI / 2 - 0.65).translate(0, 1.15, 0.1).toNonIndexed(), back = new THREE.CircleGeometry(0.14, 8).rotateX(-0.65).translate(0, 1.1, 0.04).toNonIndexed()
	for (const g of [p, back]) { g.deleteAttribute('uv'); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => DISH).flat(), 3)) }
	return mergeGeometries([...[box(0.07, 1.7, 0.07, 0, 0.35, 0, STEEL), box(0.03, 0.03, 0.62, 0, 1.28, 0.42, STEEL, -0.55), box(0.09, 0.09, 0.12, 0, 1.44, 0.66, DISH)].map(g => g.toNonIndexed()), p, back])
}

// tower: [x, z] of the TV Tower
export function buildAntennas(spots, tower) {
	const group = new THREE.Group(); group.name = 'antennas'
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.2, envMapIntensity: 0.4, side: THREE.DoubleSide })
	const geos = [comb(), grid(), dish()], tiles = new Map(), list = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3()
	for (let i = 0; i < spots.length; i += 5) {
		const k = Math.floor(spots[i] / TILE) + ',' + Math.floor(spots[i + 2] / TILE)
		if (!tiles.has(k)) tiles.set(k, [[], [], []])
		tiles.get(k)[spots[i + 3]].push(i)
	}
	for (const [k, sorts] of tiles) {
		const [a, b] = k.split(',').map(Number), meshes = []
		sorts.forEach((I, sort) => {
			if (!I.length) return
			const m = new THREE.InstancedMesh(geos[sort], mat, I.length)
			I.forEach((i, j) => {
				const [x, y, z, , r] = spots.slice(i, i + 5), turn = (sort === 2 ? 0.25 : Math.atan2(tower[0] - x, tower[1] - z)) + (r - 0.5) * 0.45
				m.setMatrixAt(j, M.compose(v.set(x, y, z), q.setFromAxisAngle(up, turn), s.set(1, 0.95 + 0.6 * ((r * 7.3) % 1), 1)))
			})
			m.receiveShadow = false; m.visible = false; m.name = 'antennas'; m.computeBoundingSphere()
			group.add(m); meshes.push(m)
		})
		list.push({ x: (a + 0.5) * TILE, z: (b + 0.5) * TILE, meshes })
	}
	return { group, count: spots.length / 5, update(cam) { for (const t of list) { const on = Math.hypot(t.x - cam.x, t.z - cam.z) < FAR + Math.max(cam.y, 0) * 0.3; for (const m of t.meshes) m.visible = on } } }
}
