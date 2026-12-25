// Fair-weather clouds: low-poly puffs drifting with the real wind, as many as the reported cloud cover asks for. An
// overcast sky is the flat deck in weather.mjs; in a clear one there are none.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { lump } from './toon.mjs?v=1'

const MAX = 70, SPAN = 26000 // m: the field repeats around the camera
export function buildClouds() {
	const light = (x, y) => { const k = Math.min(Math.max((y + 0.1) / 0.7, 0), 1); return [0.72 + 0.28 * k, 0.78 + 0.22 * k, 0.9 + 0.1 * k] }
	const P = [[0.5, 0.42, 0, 0.3, 0], [0.4, 0.3, 0.5, 0.2, 0.08], [0.42, 0.32, -0.48, 0.22, -0.05], [0.28, 0.2, 0.86, 0.12, 0], [0.3, 0.2, -0.86, 0.12, 0.05], [0.34, 0.3, 0.2, 0.44, -0.14], [0.3, 0.24, -0.2, 0.4, 0.18]]
	const g = mergeGeometries(P.map(p => lump(...p, light, 0.12)))
	const pos = g.attributes.position
	for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0.04) pos.setY(i, 0.04 + (pos.getY(i) - 0.04) * 0.2) // flat undersides
	g.computeVertexNormals()
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, envMapIntensity: 0, emissive: 0xffffff, emissiveIntensity: 0 })
	mat.defines = { TERRAIN_OFF: '' }
	const mesh = new THREE.InstancedMesh(g, mat, MAX)
	mesh.frustumCulled = false; mesh.count = 0; mesh.name = 'clouds'
	let seed = 23
	const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
	const C = Array.from({ length: MAX }, () => ({ x: rnd() * SPAN, z: rnd() * SPAN, y: 1100 + rnd() * 900, s: 260 + rnd() ** 2 * 620, a: (rnd() - 0.5) * 1.2, f: 0.8 + rnd() * 0.5 }))
	const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3()
	const wrap = d => ((d % SPAN) + SPAN * 1.5) % SPAN - SPAN / 2
	return {
		mesh,
		// cover 0..1; drift: how far the wind has carried them (m); day 0..1
		update(cam, cover, drift, day, color) {
			const n = cover < 0.03 || cover > 0.93 ? 0 : Math.round(MAX * Math.min(1, 0.1 + cover * 1.1))
			mesh.count = n; mesh.visible = n > 0
			for (let i = 0; i < n; i++) {
				const c = C[i], dx = wrap(c.x - drift.x - cam.x), dz = wrap(c.z - drift.y - cam.z)
				const k = Math.min(1, (SPAN / 2 - Math.max(Math.abs(dx), Math.abs(dz))) / 1800) // they grow in and shrink away at the field's edge
				mesh.setMatrixAt(i, m.compose(v.set(cam.x + dx, c.y, cam.z + dz), q.setFromAxisAngle(up, c.a), s.set(c.s * k, c.s * c.f * 0.8 * k, c.s * 0.8 * k)))
			}
			mesh.instanceMatrix.needsUpdate = true
			mat.color.copy(color); mat.emissive.copy(color); mat.emissiveIntensity = 0.12 + 0.75 * day
		},
	}
}
