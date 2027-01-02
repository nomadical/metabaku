// Balconies as real geometry: a concrete slab with a painted metal parapet (open), or the glazed
// enclosures most Baku blocks have grown since the 1990s. Instanced per 300 m tile; tiles further than
// MAX_DIST from the camera are hidden, the rest are frustum-culled by three.
import * as THREE from 'three'
import { lodOf } from './tiles.mjs?v=13'
import { toonU } from './toon.mjs?v=8'
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js'

const W = 3.4, D = 1.25, TILE = 300, MAX_DIST = 950, SHADOW_DIST = 350, PLAIN_DIST = 420, WASH_DIST = 550 // only nearby tiles cast shadows: the far ones cost a lot for nothing visible

// box in balcony space: x along the wall, y up from the floor level, z out of the wall
function box(x0, x1, y0, y1, z0, z1, rgb) {
	const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
	g.deleteAttribute('uv')
	const n = g.attributes.position.count, c = new Float32Array(n * 3)
	for (let i = 0; i < n; i++) c.set(rgb, i * 3)
	g.setAttribute('color', new THREE.BufferAttribute(c, 3))
	return g
}
const SLAB = [0.62, 0.6, 0.56], PANEL = [1, 1, 1], FRAME = [0.85, 0.85, 0.82], GLASS = [1, 1, 1]
const t = 0.06, x0 = -W / 2, x1 = W / 2

function openGeometry() {
	const parts = [
		box(x0, x1, -0.18, 0, 0, D, SLAB),
		box(x0, x1, 0, 1.0, D - t, D, PANEL),           // front parapet
		box(x0, x0 + t, 0, 1.0, 0, D - t, PANEL),       // sides
		box(x1 - t, x1, 0, 1.0, 0, D - t, PANEL),
		box(x0, x1, 1.0, 1.06, D - 0.09, D + 0.02, FRAME), // handrail
	]
	return BufferGeometryUtils.mergeGeometries(parts, false)
}
// glazed: solid lower panel, a glass band with frames, its own canopy; group 0 frame/panel, group 1 glass
function glazedGeometry() {
	const solid = [
		box(x0, x1, -0.18, 0, 0, D, SLAB),
		box(x0, x1, 0, 0.95, D - t, D, PANEL),
		box(x0, x0 + t, 0, 0.95, 0, D - t, PANEL),
		box(x1 - t, x1, 0, 0.95, 0, D - t, PANEL),
		box(x0 - 0.03, x1 + 0.03, 2.62, 2.74, 0, D + 0.06, SLAB), // canopy
	]
	for (const fx of [x0, -W / 6, W / 6, x1 - 0.07]) solid.push(box(fx, fx + 0.07, 0.95, 2.62, D - 0.07, D, FRAME)) // mullions
	solid.push(box(x0, x1, 0.95, 1.01, D - 0.08, D, FRAME), box(x0, x1, 2.56, 2.62, D - 0.08, D, FRAME)) // sill and head
	const glass = [
		box(x0 + 0.02, x1 - 0.02, 1.01, 2.56, D - 0.04, D - 0.02, GLASS),
		box(x0 + 0.01, x0 + 0.03, 1.01, 2.56, 0, D - 0.04, GLASS),
		box(x1 - 0.03, x1 - 0.01, 1.01, 2.56, 0, D - 0.04, GLASS),
	]
	return BufferGeometryUtils.mergeGeometries([BufferGeometryUtils.mergeGeometries(solid, false), BufferGeometryUtils.mergeGeometries(glass, false)], true)
}

// washing on a line in front of the parapet: sheets, shirts, a striped rug, trousers, small things. Three lines' worth
const CLOTH = { sheet: [0.95, 0.92, 0.84], blue: [0.42, 0.6, 0.68], red: [0.72, 0.2, 0.15], ochre: [0.86, 0.6, 0.22], pink: [0.9, 0.62, 0.55], navy: [0.2, 0.26, 0.4], green: [0.42, 0.55, 0.36] }
const LINES = [
	[['sheet', 0.95, 0.95], ['blue', 0.45, 0.6], ['pink', 0.42, 0.5], ['sheet', 0.4, 0.55], ['navy', 0.36, 0.85]],
	[['red', 0.8, 1.05], ['sheet', 0.42, 0.6], ['ochre', 0.42, 0.55], ['green', 0.4, 0.6], ['sheet', 0.62, 0.8]],
	[['navy', 0.36, 0.85], ['sheet', 0.42, 0.58], ['sheet', 1.0, 0.9], ['red', 0.3, 0.35], ['ochre', 0.3, 0.35], ['blue', 0.3, 0.35]],
]
const LINE_Y = 0.92, LINE_Z = D + 0.42
function washing(items) {
	const parts = [box(x0, x1, LINE_Y, LINE_Y + 0.012, LINE_Z, LINE_Z + 0.012, [0.3, 0.28, 0.26])]
	for (const x of [x0 + 0.02, x1 - 0.05]) parts.push(box(x, x + 0.03, LINE_Y - 0.02, LINE_Y + 0.01, D, LINE_Z + 0.03, [0.35, 0.32, 0.3])) // the arms that hold it out
	const gap = (W - 0.3 - items.reduce((a, i) => a + i[1], 0)) / (items.length - 1)
	let x = x0 + 0.15
	for (const [c, w, h] of items) { parts.push(box(x, x + w, LINE_Y - h, LINE_Y, LINE_Z, LINE_Z + 0.015, CLOTH[c])); x += w + gap }
	return BufferGeometryUtils.mergeGeometries(parts, false)
}
// it swings with the wind, the hem most
function washingMaterial() {
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.3 })
	mat.onBeforeCompile = sh => {
		Object.assign(sh.uniforms, toonU)
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uToon, uSway;').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
	float hang = max(${LINE_Y.toFixed(2)} - position.y, 0.0) * step(${(LINE_Z - 0.01).toFixed(2)}, position.z);
	transformed.z += hang * uSway * (0.14 + 0.16 * sin(uToon * 2.1 + position.x * 1.7 + dot(instanceMatrix[3].xyz, vec3(0.31, 0.77, 0.23))));
#endif`)
	}
	mat.customProgramCacheKey = () => 'washing'
	return mat
}
const HANGS = 0.3 // the share of open balconies with washing out

// tints for the parapets: off-white, grey, beige, a few painted blue or green, dark brown
const TINTS = [[0.82, 0.8, 0.76], [0.62, 0.62, 0.6], [0.74, 0.66, 0.54], [0.5, 0.6, 0.66], [0.52, 0.6, 0.5], [0.38, 0.3, 0.24]]

// slots: flat array from balconySlots, 7 numbers per balcony
// further than PLAIN_DIST, a few pixels wide: the sides one can see, no thickness; a seventh of the triangles
function plainOpen() { return shell([[-0.18, 0, D, SLAB], [0, 1.06, D, PANEL]]) }
function plainGlazed() { return BufferGeometryUtils.mergeGeometries([shell([[-0.18, 0, D, SLAB], [0, 1.01, D, PANEL], [2.56, 2.74, D + 0.06, SLAB]]), shell([[1.01, 2.56, D - 0.02, GLASS]])], true) }
// storeys of a box open at the back, each: from y, to y, how far out, colour
function shell(rows) {
	const g = BufferGeometryUtils.mergeGeometries(rows.map(([y0, y1, d, c]) => box(x0, x1, y0, y1, 0, d, c)), false), I = g.index.array, N = g.attributes.normal, keep = []
	for (let i = 0; i < I.length; i += 3) if (N.getZ(I[i]) > -0.5) keep.push(I[i], I[i + 1], I[i + 2])
	g.setIndex(keep)
	return g
}

export function buildBalconies(slots, uNight) {
	const group = new THREE.Group()
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.05, envMapIntensity: 0.35 })
	// the parapets close by: ribbed sheet, flat sheets with seams, or rendered, each with the rust and dirt that runs down it
	mat.onBeforeCompile = sh => {
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBp, vBt; varying float vBk;').replace('#include <begin_vertex>', `#include <begin_vertex>
	vBp = position; vBt = vec3(0.0); vBk = 0.0;
#ifdef USE_INSTANCING
	float side = step(0.5, abs(normal.x)); vBp.x = mix(position.x, position.z, side);
	vBk = (1.0 - step(0.5, abs(normal.y))) * (1.0 + fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453));
	vBt = normalize(normalMatrix * mat3(instanceMatrix) * mix(vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, 1.0), side));
#endif`)
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vBp, vBt; varying float vBk;
float bH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float bN(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(bH(i), bH(i + vec2(1, 0)), f.x), mix(bH(i + vec2(0, 1)), bH(i + 1.0), f.x), f.y); }`)
			.replace('#include <color_fragment>', `#include <color_fragment>
	float bk = fract(vBk), near = step(1.0, vBk) * step(0.0, vBp.y) * step(vBp.y, 1.0) * (1.0 - smoothstep(45.0, 90.0, length(vViewPosition)));
	float ribbed = step(bk, 0.5), seamed = step(0.5, bk) * step(bk, 0.8), sx = fract(vBp.x / 0.85 + 0.5);
	float streak = bN(vec2(vBp.x * 9.0 + bk * 90.0, vBp.y * 0.9)) * bN(vec2(vBp.x * 31.0, vBp.y * 2.0 + bk * 40.0));
	float seam = seamed * (1.0 - smoothstep(0.0, 0.02, min(sx, 1.0 - sx)));
	diffuseColor.rgb *= 1.0 - near * (0.45 * seam + 0.5 * smoothstep(0.25, 0.75, streak) + 0.22 * smoothstep(0.25, 0.0, vBp.y) + 0.14 * ribbed * (0.5 + 0.5 * cos(vBp.x * 57.1)));
	diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.15, 0.08), near * (1.0 - step(0.8, bk)) * 0.55 * smoothstep(0.5, 0.8, streak + 0.25 * smoothstep(0.2, 0.0, vBp.y)));`)
			.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	normal = normalize(normal + vBt * near * ribbed * 0.55 * sin(vBp.x * 57.1));`)
	}
	mat.customProgramCacheKey = () => 'balconies'
	const glassMat = new THREE.MeshStandardMaterial({ color: 0x1d2630, roughness: 0.12, metalness: 0.5, envMapIntensity: 0.9, emissive: 0xffbd6b, emissiveIntensity: 0 })
	const geos = [openGeometry(), glazedGeometry()], plain = [plainOpen(), plainGlazed()], mats = [mat, [mat, glassMat]]
	const lines = LINES.map(washing), clothMat = washingMaterial()
	const pick = i => { const v = Math.sin(slots[i] * 12.99 + slots[i + 1] * 78.23 + slots[i + 4] * 37.7) * 43758.5453; return v - Math.floor(v) }
	const tiles = new Map()
	for (let i = 0; i < slots.length; i += 7) {
		const key = Math.floor(slots[i] / TILE) + ',' + Math.floor(slots[i + 1] / TILE)
		let tl = tiles.get(key)
		if (!tl) tiles.set(key, tl = [[], []])
		tl[slots[i + 5]].push(i)
	}
	const m = new THREE.Matrix4(), col = new THREE.Color(), list = []
	for (const [key, kinds] of tiles) {
		const [tx, tz] = key.split(',').map(Number)
		const centre = new THREE.Vector3((tx + 0.5) * TILE, 0, (tz + 0.5) * TILE)
		const meshes = [], fars = []
		kinds.forEach((idx, kind) => {
			if (!idx.length) return
			const mesh = new THREE.InstancedMesh(geos[kind], mats[kind], idx.length)
			idx.forEach((i, j) => {
				const x = slots[i], z = slots[i + 1], nx = slots[i + 2], nz = slots[i + 3], y = slots[i + 4]
				// columns: x' = (nz, 0, -nx) (so the basis stays right-handed), y' = up, z' = wall normal
				m.set(nz, 0, nx, x, 0, 1, 0, y, -nx, 0, nz, z, 0, 0, 0, 1)
				mesh.setMatrixAt(j, m)
				const tc = TINTS[Math.floor(slots[i + 6] * TINTS.length)]
				const v = 0.92 + 0.16 * ((j * 0.618) % 1) // a little variation balcony to balcony
				mesh.setColorAt(j, col.setRGB(tc[0] * v, tc[1] * v, tc[2] * v))
			})
			mesh.castShadow = false; mesh.receiveShadow = true
			mesh.computeBoundingSphere()
			const far = lodOf(mesh, plain[kind])
			group.add(mesh, far); meshes.push(mesh); fars.push(far)
		})
		// the washing: open balconies only, each line its own set
		const wash = LINES.map(() => [])
		for (const i of kinds[0]) { const r = pick(i); if (r < HANGS) wash[Math.floor(r / HANGS * LINES.length)].push(i) }
		const cloths = []
		wash.forEach((idx, k) => {
			if (!idx.length) return
			const mesh = new THREE.InstancedMesh(lines[k], clothMat, idx.length)
			idx.forEach((i, j) => { const nx = slots[i + 2], nz = slots[i + 3]; mesh.setMatrixAt(j, m.set(nz, 0, nx, slots[i], 0, 1, 0, slots[i + 4], -nx, 0, nz, slots[i + 1], 0, 0, 0, 1)) })
			mesh.receiveShadow = true; mesh.name = 'washing'
			mesh.computeBoundingSphere()
			group.add(mesh); cloths.push(mesh)
		})
		list.push({ centre, meshes, fars, cloths })
	}
	const count = slots.length / 7
	return {
		group, count, tiles: list.length,
		update(cam) {
			// a hint of light behind the glazing at night, under the lit windows' level
			glassMat.emissiveIntensity = uNight.value * 0.18
			const reach = MAX_DIST + Math.max(cam.y, 0) * 0.5
			let changed = false // did a tile start or stop casting shadows (the cached shadow map is stale)?
			for (const tl of list) {
				const dx = tl.centre.x - cam.x, dz = tl.centre.z - cam.z
				const d2 = dx * dx + dz * dz, vis = d2 < reach * reach, shade = d2 < SHADOW_DIST * SHADOW_DIST, plainly = d2 + Math.max(cam.y, 0) ** 2 > PLAIN_DIST * PLAIN_DIST
				for (const c of tl.cloths) c.visible = d2 < WASH_DIST * WASH_DIST
				for (const ms of tl.meshes) { if (ms.castShadow !== shade) changed = true; ms.visible = vis && !plainly; ms.castShadow = shade }
				for (const f of tl.fars) f.visible = vis && plainly
			}
			return changed
		},
	}
}
