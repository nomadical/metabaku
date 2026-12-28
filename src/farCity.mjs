// Meshes for the sketch of the city beyond what a phone builds in full (farCityCore.mjs, nearCity.mjs).
import * as THREE from 'three'
import { boxOf, strips } from './farCityCore.mjs?v=1'
import { terrainMode } from './terrain.mjs?v=16'

const WALLS = [0xd9c79c, 0xcdb98e, 0xe2d3ae, 0xc4b08a, 0xd2c3a3] // the limestone of the city in full, in the mean

// buildings: [{ P: outline as [x, z], h }]; roads: OSM ways with p; hwOf: half a road's width; uNight: { value }, 0 by day to 1 at night
export function buildFarCity({ buildings, roads, proj, ground, hwOf, uNight }) {
	const group = new THREE.Group(), glow = (mesh, k) => { mesh.onBeforeRender = () => { mesh.material.emissiveIntensity = k * uNight.value } } // no lamps or windows out there: a warm glow at night
	const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mat = new THREE.MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.3, emissive: 0xffb060, emissiveIntensity: 0 })
	unit.setIndex([...unit.index.array].filter((_, i) => i < 18 || i > 23)) // no underside
	// by eighths of the compass, so those behind the camera are skipped
	const parts = Array.from({ length: 8 }, () => [])
	for (const b of buildings) { const o = boxOf(b.P); o.h = b.h; parts[Math.floor((Math.atan2(o.z, o.x) / Math.PI + 1) * 4) % 8].push(o) }
	const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), size = new THREE.Vector3(), c = new THREE.Color()
	for (const list of parts) {
		if (!list.length) continue
		const mesh = new THREE.InstancedMesh(unit, mat, list.length)
		list.forEach((o, i) => {
			// from the lowest of its corners' ground, so that none hangs over a slope
			const cs = Math.cos(o.a), sn = Math.sin(o.a)
			let g = Infinity
			for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 0]]) { const du = u * o.w / 2, dv = v * o.d / 2; g = Math.min(g, ground(o.x + du * cs + dv * sn, o.z - du * sn + dv * cs)) }
			m.compose(at.set(o.x, g, o.z), q.setFromAxisAngle(up, o.a), size.set(o.w, o.h, o.d))
			mesh.setMatrixAt(i, m)
			mesh.setColorAt(i, c.setHex(WALLS[Math.abs(Math.round(o.x * 7 + o.z * 13)) % WALLS.length]))
		})
		for (const a of [mesh.instanceMatrix, mesh.instanceColor]) a.needsUpdate = true
		mesh.computeBoundingSphere()
		glow(mesh, 0.05)
		group.add(mesh)
	}
	if (group.children.length) terrainMode(group, 'off') // on the ground already
	const s = strips(roads, proj, hwOf, 0.6), g = new THREE.BufferGeometry()
	g.setAttribute('position', new THREE.BufferAttribute(s.pos, 3)); g.setIndex(new THREE.BufferAttribute(s.idx, 1))
	g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(s.pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
	const road = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x4a4844, emissive: 0xffb060, emissiveIntensity: 0, roughness: 0.95, envMapIntensity: 0.3, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
	road.frustumCulled = false
	glow(road, 0.45)
	group.add(road)
	return group
}
