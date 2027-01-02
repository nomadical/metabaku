// Spatial tiles for the city's big merged meshes and instanced crowds, so the renderer can skip what is
// off screen (frustum culling works per object: one mesh spanning the city is always "visible").
import * as THREE from 'three'
import { splitTiles } from './tileSplit.mjs?v=1'
import { pickTrees, mostAtOnce } from './treePick.mjs?v=1'

// Split a merged mesh into square tiles of `size` metres by triangle centroid. The mesh keeps its identity
// (code holding it can still hide it, swap uniforms, set defines): it stops drawing itself (no layers, an
// empty geometry) and draws through one child per tile, sharing its material and shadow settings.
// Call after castShadow / customDepthMaterial are set and before the first render. Returns the tiles.
// opts.free: drop each tile's CPU arrays once uploaded (nothing raycasts or edits the mesh afterwards).
// opts.origin: [x, z] of the tile grid's corner; each tile's userData.tile is its "i,j" key.
export function tileMesh(mesh, { size = 2000, free = false, origin = [0, 0] } = {}) {
	const g = mesh.geometry, pos = g.attributes.position, index = g.index
	if (!pos || Array.isArray(mesh.material) || g.groups.length > 1 || Object.keys(g.morphAttributes).length) return []
	const attrs = Object.entries(g.attributes)
	if (attrs.some(([, a]) => a.isInterleavedBufferAttribute) || !pos.array) return []
	const nTri = Math.floor((index ? index.count : pos.count) / 3)
	if (nTri < 50000) return []
	const tiles = splitTiles({ attributes: attrs.map(([n, a]) => [n, { array: a.array, itemSize: a.itemSize, normalized: a.normalized }]), index: index ? index.array : null }, { size, origin })
	g.dispose()
	return adoptTiles(mesh, tiles, { free })
}

// Make `mesh` draw through tiles from splitTiles (here or in a worker): one child per tile sharing its
// material and shadow settings; the mesh itself stops drawing (empty geometry, no layers). Returns the tiles.
export function adoptTiles(mesh, split, { free = false } = {}) {
	const tiles = []
	for (const t of split) {
		const geo = new THREE.BufferGeometry()
		if (t.index) geo.setIndex(new THREE.BufferAttribute(t.index, 1))
		for (const [name, a] of t.attributes) geo.setAttribute(name, new THREE.BufferAttribute(a.array, a.itemSize, a.normalized))
		const [x, y, z, r] = t.sphere
		geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r)
		if (free) for (const a of [...Object.values(geo.attributes), geo.index]) if (a) a.onUpload(function () { this.array = null })
		const m = new THREE.Mesh(geo, mesh.material)
		for (const k of ['castShadow', 'receiveShadow', 'renderOrder', 'customDepthMaterial', 'customDistanceMaterial', 'onBeforeRender']) m[k] = mesh[k]
		m.matrixAutoUpdate = false
		m.userData.tile = t.key
		// drawn (so uploaded) in the first frame wherever it is: no upload hitch when it first comes into view
		m.frustumCulled = false
		m.onAfterRender = () => { m.frustumCulled = true; m.onAfterRender = () => {} }
		mesh.add(m)
		tiles.push(m)
	}
	const empty = new THREE.BufferGeometry()
	empty.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3))
	empty.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0)
	mesh.geometry = empty
	mesh.layers.disableAll() // its own (empty) draw is skipped by every camera; the children still render
	return tiles
}

// Instanced crowds (trees) in square tiles with a cheaper far geometry: near tiles draw `mesh`'s
// geometry, tiles beyond `lodDist` (+ half the camera height) draw `lodGeometry`, beyond `far` nothing.
// Tiles within `shadowDist` cast shadows. update(cameraPosition) returns true when the set of
// shadow casters changed (a cached shadow map is then stale).
// midGeometry: a lighter version of the near geometry, for what stands over `midDist` from the camera (its height counted from
// the tile's ground: `ground`(x, z)), shadows included: whole tiles, and where part of a tile is nearer, tree by tree, all
// such tiles' trees together in two meshes (treePick.mjs). leaf: a circle on the ground, { x, y: z, z: radius }, whose
// trees somebody else draws
export function tileInstances(mesh, { size = 500, midGeometry = null, midDist = 250, ground = () => 0, lodGeometry, lodDist = 1200, far = Infinity, shadowDist = Infinity, coarse = 4, leaf = null } = {}) {
	const group = new THREE.Group(), buckets = new Map(), m = new THREE.Matrix4()
	for (let i = 0; i < mesh.count; i++) {
		mesh.getMatrixAt(i, m)
		const k = Math.floor(m.elements[12] / size) + ',' + Math.floor(m.elements[14] / size)
		let b = buckets.get(k); if (!b) buckets.set(k, b = []); b.push(i)
	}
	const list = [], c = new THREE.Color(), full = mesh.geometry, tags = mesh.userData.tags // a number per instance, which goes along with it: near.userData.tags
	for (const [k, idx] of buckets) {
		const [tx, tz] = k.split(',').map(Number)
		const near = new THREE.InstancedMesh(mesh.geometry, mesh.material, idx.length)
		idx.forEach((i, j) => {
			mesh.getMatrixAt(i, m); near.setMatrixAt(j, m)
			if (mesh.instanceColor) { mesh.getColorAt(i, c); near.setColorAt(j, c) }
		})
		if (tags) near.userData.tags = Uint8Array.from(idx, i => tags[i])
		near.castShadow = mesh.castShadow; near.receiveShadow = mesh.receiveShadow
		near.computeBoundingSphere()
		const lod = lodGeometry ? lodOf(near, lodGeometry) : null
		group.add(near); if (lod) group.add(lod)
		list.push({ near, lod, x: (tx + 0.5) * size, z: (tz + 0.5) * size, tx, tz })
	}
	// Far off, a few hundred trees per tile make hundreds of tiny draws (a third of the overview's). Each
	// block of coarse x coarse tiles also gets one far mesh with all their trees, drawn in place of its
	// tiles' own far meshes whenever every one of them would draw its far mesh.
	const blocks = new Map()
	if (lodGeometry && coarse > 1) {
		for (const t of list) {
			const k = Math.floor(t.tx / coarse) + ',' + Math.floor(t.tz / coarse)
			let b = blocks.get(k); if (!b) blocks.set(k, b = { tiles: [] }); b.tiles.push(t)
		}
		for (const b of blocks.values()) {
			if (b.tiles.length < 2) continue
			const n = b.tiles.reduce((a, t) => a + t.near.count, 0)
			const lod = new THREE.InstancedMesh(lodGeometry, mesh.material, n)
			let j = 0
			for (const t of b.tiles) for (let i = 0; i < t.near.count; i++, j++) {
				t.near.getMatrixAt(i, m); lod.setMatrixAt(j, m)
				if (t.near.instanceColor) { t.near.getColorAt(i, c); lod.setColorAt(j, c) }
			}
			lod.computeBoundingSphere()
			lod.receiveShadow = mesh.receiveShadow
			lod.visible = false
			group.add(lod)
			b.lod = lod
		}
	}
	let picked = null, lastTiles = '', stale = true; const last = new THREE.Vector3(Infinity), lastLeaf = new THREE.Vector3()
	if (midGeometry && list.length) {
		const most = mostAtOnce(list)
		picked = [full, midGeometry].map(g => { const p = new THREE.InstancedMesh(g, mesh.material, most); p.setColorAt(0, c.set(0xffffff)); for (const a of [p.instanceMatrix, p.instanceColor]) a.setUsage(THREE.DynamicDrawUsage); p.count = 0; p.castShadow = mesh.castShadow; p.receiveShadow = mesh.receiveShadow; p.frustumCulled = false; p.visible = false; group.add(p); return p })
	}
	mesh = null // its instances are in the tiles now; update() would keep it, and them, for good
	let useBlocks = true, useMid = true
	function update(cam) {
		let changed = updateLod(list, cam, lodDist, far, shadowDist)
		const parts = []
		if (midGeometry) for (const t of list) {
			if (!t.near.visible) continue
			const away = tileDistance(t, size, cam, t.y ??= ground(t.x, t.z)) > midDist
			if (useMid && !away) { t.near.visible = false; parts.push(t); continue }
			const g = useMid ? midGeometry : full
			if (t.near.geometry !== g) { t.near.geometry = g; changed ||= t.near.castShadow } // the same instances: only the shape changes
		}
		if (picked) changed = pick(parts, cam) || changed
		for (const b of blocks.values()) {
			if (!b.lod) continue
			const all = useBlocks && b.tiles.every(t => t.lod.visible)
			b.lod.visible = all
			if (all) for (const t of b.tiles) t.lod.visible = false
		}
		return changed
	}
	// the trees of the tiles that are partly near: again when the camera has moved 3 m, or the trees in leaves are others
	function pick(parts, cam) {
		const tiles = parts.map(t => t.tx + ',' + t.tz).join(' '), others = tiles !== lastTiles
		if (!others && !stale && last.distanceToSquared(cam) < 9 && (!leaf || lastLeaf.equals(leaf))) return false
		lastTiles = tiles; stale = false; last.copy(cam); if (leaf) lastLeaf.copy(leaf)
		const to = picked.map(p => ({ matrix: p.instanceMatrix.array, color: p.instanceColor.array, n: 0 }))
		for (const t of parts) pickTrees({ matrix: t.near.instanceMatrix.array, color: t.near.instanceColor.array, n: t.near.count }, cam, t.y, midDist, leaf, ...to)
		picked.forEach((p, k) => { p.count = to[k].n; p.visible = p.count > 0; if (p.visible) for (const a of [p.instanceMatrix, p.instanceColor]) { a.clearUpdateRanges(); a.addUpdateRange(0, p.count * a.itemSize); a.needsUpdate = true } })
		return others // else the shadows stay as good as the same
	}
	// after editing the tiles' instance matrices: copy them into the blocks' far meshes
	function refresh() {
		stale = true
		for (const b of blocks.values()) {
			if (!b.lod) continue
			let j = 0
			for (const t of b.tiles) for (let i = 0; i < t.near.count; i++, j++) { t.near.getMatrixAt(i, m); b.lod.setMatrixAt(j, m) }
			b.lod.instanceMatrix.needsUpdate = true
		}
	}
	// blocks(false): tests, each tile its own far mesh as before; mid(false): the full near geometry at any distance
	return { group, update, refresh, tiles: list, picked, blocks: v => { useBlocks = v }, mid: v => { useMid = v } }
}

// a far version of an instanced tile: same instances (shared GPU buffers), cheaper geometry, no shadows
export function lodOf(near, lodGeometry) {
	const lod = new THREE.InstancedMesh(lodGeometry, near.material, near.count)
	lod.instanceMatrix = near.instanceMatrix
	lod.instanceColor = near.instanceColor
	lod.computeBoundingSphere()
	lod.receiveShadow = near.receiveShadow
	lod.visible = false
	return lod
}

// from the camera to the nearest point of a tile lying at height y
export function tileDistance(t, size, cam, y = 0) {
	return Math.hypot(Math.max(Math.abs(t.x - cam.x) - size / 2, 0), cam.y - y, Math.max(Math.abs(t.z - cam.z) - size / 2, 0))
}

export function updateLod(list, cam, lodDist, far, shadowDist) {
	const lodAt = lodDist + Math.max(cam.y, 0) * 0.5, farAt = far + Math.max(cam.y, 0)
	let changed = false
	for (const t of list) {
		const d2 = (t.x - cam.x) ** 2 + (t.z - cam.z) ** 2
		const vis = d2 < farAt * farAt, useLod = !!t.lod && d2 > lodAt * lodAt
		t.near.visible = vis && !useLod
		if (t.lod) t.lod.visible = vis && useLod
		// a hidden tile casts nothing either: what casts is near tiles within shadowDist
		const cast = t.near.visible && d2 < shadowDist * shadowDist
		if (t.cast !== cast) { t.cast = cast; changed = true }
		t.near.castShadow = cast
	}
	return changed
}
