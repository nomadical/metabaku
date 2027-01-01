// Meshes for the sketch of the city beyond what a phone builds in full (farCityCore.mjs, nearCity.mjs).
import * as THREE from 'three'
import { boxOf, strips } from './farCityCore.mjs?v=1'
import { terrainMode } from './terrain.mjs?v=18'

const WALLS = [0xd9c79c, 0xcdb98e, 0xe2d3ae, 0xc4b08a, 0xd2c3a3] // the limestone of the city in full, in the mean

// The boxes' roofs dark and their walls darker towards the street, as the city in full; at night some windows lit, a
// grid of 3.6 x 3.2 m on the walls. Where a window is under a pixel or so, the walls carry the windows' mean light.
function boxMaterial(uNight) {
	const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.3 })
	mat.onBeforeCompile = sh => {
		sh.uniforms.uNight = uNight
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', '#include <common>\nvarying vec3 vBox; varying vec3 vBoxN; varying vec2 vBoxS;')
			.replace('#include <begin_vertex>', `#include <begin_vertex>
vec3 boxSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
vBox = position * boxSize; vBoxN = normal; vBoxS = vec2(boxSize.y, fract(dot(instanceMatrix[3].xz, vec2(0.137, 0.219))));`)
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', '#include <common>\nvarying vec3 vBox; varying vec3 vBoxN; varying vec2 vBoxS; uniform float uNight;')
			.replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb *= vBoxN.y > 0.5 ? 0.3 : 0.6 + 0.4 * sqrt(clamp(vBox.y / vBoxS.x, 0.0, 1.0));`)
			.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
	vec2 w = vec2(abs(vBoxN.x) > 0.5 ? vBox.z : vBox.x, vBox.y) / vec2(3.6, 3.2), c = floor(w), f = w - c, d = fwidth(w);
	float r = fract(sin(dot(c, vec2(12.9898, 78.233)) + vBoxS.y * 91.7 + vBoxN.x * 3.1 + vBoxN.z * 5.3) * 43758.5453);
	float lit = step(0.3, f.x) * step(f.x, 0.72) * step(0.3, f.y) * step(f.y, 0.8) * step(0.6, r);
	lit = mix(lit, 0.084, smoothstep(0.25, 0.7, max(d.x, d.y))); // 0.42 x 0.5 of a cell, two in five
	if (uNight > 0.0 && vBoxN.y < 0.5) totalEmissiveRadiance += lit * uNight * mix(vec3(1.0, 0.5, 0.16), vec3(1.0, 0.72, 0.34), fract(r * 31.3));
}`)
	}
	return mat
}

// buildings: [{ P: outline as [x, z], h }]; roads: OSM ways with p; hwOf: half a road's width; uNight: { value }, 0 by day to 1 at night
export function buildFarCity({ buildings, roads, proj, ground, hwOf, uNight }) {
	const group = new THREE.Group()
	const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mat = boxMaterial(uNight)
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
		group.add(mesh)
	}
	if (group.children.length) terrainMode(group, 'off') // on the ground already
	const s = strips(roads, proj, hwOf, 0.6), g = new THREE.BufferGeometry()
	g.setAttribute('position', new THREE.BufferAttribute(s.pos, 3)); g.setIndex(new THREE.BufferAttribute(s.idx, 1))
	g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(s.pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
	const road = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x4a4844, emissive: 0xffb060, emissiveIntensity: 0, roughness: 0.95, envMapIntensity: 0.3, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
	road.frustumCulled = false
	road.onBeforeRender = () => { road.material.emissiveIntensity = 0.1 * uNight.value } // no lamps out there: a faint glow at night
	group.add(road)
	return group
}
