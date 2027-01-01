// The town of 1898 beyond its houses: lamps, trees, what stands in the yards, balconies, awnings and chimneys, the
// refineries' tanks and smoking stacks, and people, carts, donkeys and camels in the streets. Places are worked out
// from the plan (scripts/build_1898_town.py), the kinds of thing come from photographs of the 1890s; how many, and
// who goes where, is ours. What stands still is instanced in squares of TILE metres, each drawn within its reach.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { terrainMode } from './terrain.mjs?v=18'
import { part, box, rod, ball, beam, person, horse, wheel, sitting, phaeton, moving, HOOF } from './embankment1898.mjs?v=4'
import { populate, nearby, CART, DONKEY, CAMEL, CAB } from './town1898Core.mjs?v=1'
import { busy } from './embankment1898Core.mjs?v=1'

const TILE = 400, WHITE = 0xffffff, WOOD = 0x6a5038, GREY = 0x7d6f5c, DARK = 0x1d1a1a, SACK = 0xb39b6e
const rnd = i => { const x = Math.sin(i * 12.9898 + 5.3) * 43758.5453; return x - Math.floor(x) }

function lampPost() { // a kerosene lantern on a cast post
	const C = 0x2a2f2b
	return mergeGeometries([rod(0.17, 0.12, 0.5, 0, 0, 0, C, undefined, 0, 6), rod(0.06, 0.045, 2.7, 0, 0.5, 0, C, undefined, 0, 5), box(0.6, 0.04, 0.04, 0, 2.95, 0, C), rod(0.1, 0.14, 0.05, 0, 3.2, 0, C, undefined, 0, 4), rod(0.22, 0.03, 0.2, 0, 3.62, 0, C, undefined, 0, 4)])
}
const lampGlass = () => rod(0.12, 0.19, 0.38, 0, 3.24, 0, 0xf3e2b8, undefined, 0, 4)
function tree(tall) { // 0: a mulberry or fig in a yard; 1: a garden's acacia or plane
	const P = [rod(0.16, 0.1, tall ? 2.6 : 1.7, 0, 0, 0, 0x4a3a2c, undefined, 0, 5)], h = tall ? 4.3 : 2.9
	for (const [x, y, z, r] of [[0, h + 0.7, 0, 1.6], [1.1, h, 0.4, 1.2], [-0.9, h + 0.1, -0.6, 1.25], [0.1, h - 0.2, 1.1, 1.05]]) {
		const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position
		for (let k = 0; k < p.count; k++) { const f = 1 + 0.2 * Math.sin(p.getX(k) * 5.1 + x * 3) * Math.cos(p.getY(k) * 4.7 + z * 2); p.setXYZ(k, p.getX(k) * f, p.getY(k) * f * 0.85, p.getZ(k) * f) }
		g.computeVertexNormals(); P.push(part(g.translate(x, y, z), [0x4b5a2c, 0x55652f, 0x3f4f28][Math.round(r * 10) % 3], undefined, 1))
	}
	return mergeGeometries(P)
}
const PROPS = [
	() => mergeGeometries([rod(0.75, 0.7, 0.8, 0, 0, 0, 0x9a8b6c, undefined, 0, 10), rod(0.55, 0.55, 0.02, 0, 0.8, 0, 0x14181a, undefined, 0, 10), rod(0.06, 0.05, 2, -0.8, 0, 0, WOOD), rod(0.06, 0.05, 2, 0.8, 0, 0, WOOD), beam([-0.9, 1.9, 0], [0.9, 1.9, 0], 0.07, WOOD), rod(0.13, 0.16, 0.28, 0.2, 0.85, 0.5, GREY)]), // a well
	() => { const P = []; for (let k = 0; k < 9; k++) P.push(beam([-0.9 + rnd(k) * 0.2, 0.14 + Math.floor(k / 4) * 0.24, (k % 4) * 0.27 - 0.4 + Math.floor(k / 4) * 0.1], [0.9 - rnd(k + 0.5) * 0.2, 0.14 + Math.floor(k / 4) * 0.24, (k % 4) * 0.27 - 0.4 + Math.floor(k / 4) * 0.1], 0.12, k % 2 ? 0x7a6248 : 0x5e4a36)); return mergeGeometries(P) },
	() => mergeGeometries([ball(0.8, 0, 0.3, 0, 0xa58a63, 0, 1, 0.95, 1), rod(0.3, 0.26, 0.14, 0, 0.98, 0, 0x8a7150), rod(0.2, 0.2, 0.02, 0, 1.11, 0, 0x17120e), box(0.9, 0.5, 0.6, 1.2, 0.25, 0, 0x9a8b6c)]), // a bread oven
	() => { const P = [rod(0.05, 0.04, 2.1, -2.2, 0, 0, WOOD), rod(0.05, 0.04, 2.1, 2.2, 0, 0, WOOD), beam([-2.2, 2.05, 0], [2.2, 2.05, 0], 0.012, DARK)]; [[-1.5, 0xe4ddca], [-0.7, 0x8c3b36], [0.1, 0xe9e4d6], [0.95, 0x4d6078], [1.6, 0xd9cfb4]].forEach(([x, c], i) => P.push(box(0.6, 0.7 + (i % 3) * 0.18, 0.03, x, 1.68 - (i % 3) * 0.09, 0, c))); return mergeGeometries(P) },
	() => mergeGeometries([...wheel(0.75, 0.8, 0, WOOD), ...wheel(-0.75, 0.8, 0, WOOD), part(new THREE.BoxGeometry(1.3, 0.1, 2.6).rotateX(0.24).translate(0, 0.9, 0), WOOD), beam([-0.5, 0.65, 1.2], [-0.45, 0.08, 3], 0.05, WOOD), beam([0.5, 0.65, 1.2], [0.45, 0.08, 3], 0.05, WOOD)]),
	() => mergeGeometries([[0, 0], [0.8, 0.1], [0.35, 0.75]].flatMap(([x, z]) => [rod(0.27, 0.33, 0.45, x, 0, z, 0x6e4f33, undefined, 0, 9), rod(0.33, 0.27, 0.45, x, 0.45, z, 0x6e4f33, undefined, 0, 9), rod(0.335, 0.335, 0.06, x, 0.42, z, DARK, undefined, 0, 9)])),
	() => { const P = []; for (const x of [-1.6, 1.6]) for (const z of [-1.2, 1.2]) P.push(rod(0.06, 0.05, 2.3, x, 0, z, WOOD)); for (let k = 0; k < 7; k++) P.push(ball(0.75, -1.4 + (k % 4) * 0.95, 2.35, k < 4 ? -0.6 : 0.6, [0x4f6330, 0x5c6f37][k % 2], 0, 1, 0.35, 1)); return mergeGeometries(P) }, // a vine
]
function balcony() { // shushaband: a glazed timber box on brackets; one metre wide, scaled; its back at z = 0
	const T = 0x6d4c33, P = [box(1, 0.14, 1.15, 0, 0, 0.575, T), box(1.04, 0.1, 1.25, 0, 3, 0.6, 0x57524a), box(1, 0.95, 0.06, 0, 0.5, 1.12, T), box(1, 2, 0.02, 0, 1.95, 1.08, 0x33393b)]
	for (const s of [-1, 1]) P.push(box(0.03, 2.95, 1.1, 0.485 * s, 1.5, 0.56, T), beam([0.4 * s, -0.75, 0.02], [0.4 * s, -0.05, 0.95], 0.05, T))
	for (let k = 0; k <= 6; k++) P.push(box(k % 3 ? 0.014 : 0.03, 2, 0.06, -0.485 + k * 0.97 / 6, 1.95, 1.12, T))
	for (const y of [1.7, 2.4]) P.push(box(1, 0.04, 0.05, 0, y, 1.12, T))
	return mergeGeometries(P)
}
const awning = () => mergeGeometries([part(new THREE.BoxGeometry(1, 0.03, 1.9).rotateX(0.32).translate(0, 2.75, 0.95), WHITE, undefined, 1), box(1, 0.22, 0.02, 0, 2.36, 1.85, WHITE, undefined, 1), rod(0.03, 0.03, 2.4, 0.47, 0, 1.8, WOOD, undefined, 0, 4), rod(0.03, 0.03, 2.4, -0.47, 0, 1.8, WOOD, undefined, 0, 4), box(0.8, 0.7, 0.6, 0, 0.35, 0.6, 0x7a6246), box(0.74, 0.12, 0.54, 0, 0.75, 0.6, 0xa8552f)])
const chimney = () => mergeGeometries([box(0.55, 1.5, 0.55, 0, 0.55, 0, WHITE, undefined, 1), box(0.7, 0.14, 0.7, 0, 1.3, 0, 0x5b5148)])
function tank() { // riveted iron, a low cone on top; radius 1 and height 1, scaled
	const I = 0x5a4a42, P = [part(new THREE.CylinderGeometry(1, 1, 1, 22, 1, true).translate(0, 0.5, 0), WHITE, undefined, 1), part(new THREE.ConeGeometry(1.02, 0.12, 22).translate(0, 1.05, 0), I)]
	for (const y of [0.02, 0.34, 0.67, 0.98]) P.push(part(new THREE.CylinderGeometry(1.012, 1.012, 0.02, 22, 1, true).translate(0, y, 0), 0x2e2723))
	return mergeGeometries(P)
}
const stack = () => mergeGeometries([box(0.17, 0.12, 0.17, 0, 0.06, 0, 0x8a5a44), rod(0.062, 0.036, 0.88, 0, 0.12, 0, 0x94583f, undefined, 0, 10), rod(0.046, 0.046, 0.03, 0, 0.965, 0, 0x5c3a2c, undefined, 0, 10)]) // brick; a metre high, scaled

const small = (P, k) => { for (const g of P) { g.scale(k, k, k); const j = g.attributes.aJoint; for (let i = 0; i < j.count; i++) j.setXY(i, j.getX(i) * k, j.getY(i) * k) } return P }
function donkey() { // under two panniers, a boy up
	const P = small(horse(0, 0.95, 0x7b7066), 0.72)
	for (const s of [-1, 1]) P.push(ball(0.34, 0.4 * s, 0.86, -0.1, WHITE, 1, 0.75, 1, 1.25), rod(0.03, 0.015, 0.2, 0.07 * s, 1.38, 0.82, 0x7b7066))
	P.push(box(0.5, 0.07, 0.6, 0, 1.12, -0.1, 0x7a3b30), rod(0.17, 0.18, 0.5, 0, 1.12, -0.15, 0x4a4238), ball(0.11, 0, 1.75, -0.15, 0xb98463, 0, 1, 1.15, 1), rod(0.12, 0.14, 0.14, 0, 1.82, -0.15, 0x2b211b))
	return mergeGeometries(P)
}
function cart() { // an arba: two wheels as high as the horse, a load of sacks or a water cask
	const P = [...wheel(0.86, 0.95, -1.5, WOOD), ...wheel(-0.86, 0.95, -1.5, WOOD), box(1.4, 0.12, 2.7, 0, 1.12, -1.4, WOOD), beam([-0.5, 1.1, -0.1], [-0.42, 1.15, 2.4], 0.05, WOOD), beam([0.5, 1.1, -0.1], [0.42, 1.15, 2.4], 0.05, WOOD)]
	for (const s of [-1, 1]) P.push(box(0.06, 0.45, 2.6, 0.7 * s, 1.4, -1.4, WOOD))
	for (const [x, y, z] of [[-0.32, 1.4, -2.1], [0.33, 1.4, -2], [-0.3, 1.4, -1.1], [0.33, 1.42, -1], [0, 1.8, -1.6]]) P.push(ball(0.36, x, y, z, WHITE, 1, 0.95, 0.75, 1.35))
	P.push(...sitting(0, 1.3, -0.35, 0x4a4238, 0x2b211b), ...horse(0, 2.5, 0x55382a))
	return mergeGeometries(P)
}
function camel() { // two-humped, as the caravans to Shemakha and Persia had them, with bales
	const C = 0x9b7a50, P = [ball(0.52, 0, 1.55, -0.2, C, 0, 0.85, 0.9, 2.1), ball(0.3, 0, 2.02, 0.3, 0x7d5f3c, 0, 0.7, 1.25, 0.9), ball(0.3, 0, 2.02, -0.6, 0x7d5f3c, 0, 0.7, 1.25, 0.9), beam([0, 1.6, 0.75], [0, 1.45, 1.35], 0.18, C), beam([0, 1.42, 1.3], [0, 2.25, 1.65], 0.13, C), ball(0.17, 0, 2.32, 1.82, C, 0, 0.8, 0.8, 1.6), beam([0, 1.6, -1.25], [0, 1, -1.4], 0.04, 0x7d5f3c)]
	for (const s of [-1, 1]) P.push(ball(0.42, 0.62 * s, 1.55, -0.15, WHITE, 1, 0.75, 0.9, 1.4))
	for (const [x, z, off] of [[-0.24, 0.55, 0], [0.24, 0.55, Math.PI], [-0.24, -0.95, Math.PI], [0.24, -0.95, 0]]) P.push(rod(0.07, 0.12, 1.35, x, 0.06, z, C, [1.4, z, HOOF, off]), rod(0.12, 0.1, 0.08, x, 0, z, 0x6b5236, [1.4, z, HOOF, off]))
	P.push(box(0.75, 0.05, 0.5, 0, 1.98, -0.15, 0x7a3b30))
	return mergeGeometries(P)
}

function smokeMesh(stacks, ground, uTime, uNight) { // each stack a string of puffs that rise, widen and thin out down the wind
	const N = 16, g = new THREE.InstancedBufferGeometry(), at = new Float32Array(stacks.length * N * 4), k = new Float32Array(stacks.length * N)
	stacks.forEach(([x, z, h], i) => { for (let j = 0; j < N; j++) { at.set([x, ground(x, z) + h, z, rnd(i) * 7], (i * N + j) * 4); k[i * N + j] = j / N } })
	g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3])
	g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('aK', new THREE.InstancedBufferAttribute(k, 1)); g.instanceCount = k.length
	const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
		uniforms: { uTime, uNight }, transparent: true, depthWrite: false,
		vertexShader: `#include <common>
			#include <logdepthbuf_pars_vertex>
			attribute vec4 aAt; attribute float aK; uniform float uTime; varying vec2 vQ; varying float vL; varying float vS;
			void main() {
				float t = fract(aK + uTime * 0.021 + aAt.w); vL = t; vS = aAt.w + aK * 9.0; vQ = position.xy;
				vec3 c = aAt.xyz + vec3(-0.35, 0.0, 0.94) * (t * t * 95.0 + t * 12.0) + vec3(0.0, 30.0 * sqrt(t + 0.002) - 1.3, 0.0);
				vec4 mvPosition = viewMatrix * vec4(c, 1.0); mvPosition.xy += position.xy * (1.1 + 17.0 * t);
				gl_Position = projectionMatrix * mvPosition;
				#include <logdepthbuf_vertex>
			}`,
		fragmentShader: `#include <common>
			#include <logdepthbuf_pars_fragment>
			uniform float uNight; varying vec2 vQ; varying float vL; varying float vS;
			float h(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
			float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
			void main() {
				#include <logdepthbuf_fragment>
				float d = length(vQ) + 0.45 * (n(vQ * 2.6 + vS) - 0.5) + 0.2 * (n(vQ * 6.0 - vS) - 0.5);
				float a = (1.0 - smoothstep(0.25, 0.95, d)) * 0.8 * pow(1.0 - vL, 1.5);
				if (a < 0.004) discard;
				gl_FragColor = vec4(mix(vec3(0.05, 0.045, 0.042), vec3(0.2, 0.19, 0.18), vL) * (1.0 - 0.85 * uNight), a);
			}`,
	}))
	m.frustumCulled = false; m.renderOrder = 3
	return m
}

export function buildTown({ plan, ground, solids, stand, phone = false }) {
	const group = new THREE.Group(), o = new THREE.Object3D(), tint = new THREE.Color(), tiles = [], uTime = { value: 0 }, uNight = { value: 0 }, far = phone ? 0.55 : 1
	group.name = 'town1898'
	const still = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, envMapIntensity: 0.4 })
	still.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aTint;').replace('#include <color_vertex>', 'vColor = vec4(color.rgb, 1.0);\n#ifdef USE_INSTANCING_COLOR\n	vColor.rgb *= mix(vec3(1.0), instanceColor.rgb, aTint);\n#endif') }
	still.customProgramCacheKey = () => 'town1898'
	const glass = new THREE.MeshStandardMaterial({ color: 0xf3e2b8, emissive: 0xffb45e, emissiveIntensity: 0, roughness: 0.4 })
	// list: { x, y, z, a, size: number | [x, y, z], c }; drawn within reach metres of the camera
	const scatter = (geo, list, reach, { mat = still, shadow = true } = {}) => {
		const by = new Map()
		for (const p of list) { const k = Math.floor(p.x / TILE) + ',' + Math.floor(p.z / TILE); by.get(k)?.push(p) || by.set(k, [p]) }
		for (const L of by.values()) {
			const m = new THREE.InstancedMesh(geo, mat, L.length)
			L.forEach((p, i) => {
				o.position.set(p.x, p.y, p.z); o.rotation.set(0, p.a || 0, 0); Array.isArray(p.size) ? o.scale.set(...p.size) : o.scale.setScalar(p.size || 1)
				o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (p.c !== undefined) m.setColorAt(i, tint.set(p.c))
			})
			m.castShadow = shadow; m.receiveShadow = shadow; m.userData.noLift = true; m.computeBoundingSphere(); m.computeBoundingBox()
			tiles.push({ m, reach: reach * far, x: m.boundingSphere.center.x, y: m.boundingSphere.center.y, z: m.boundingSphere.center.z, r: m.boundingSphere.radius }); group.add(m)
		}
	}
	const spot = (x, z, more) => ({ x, z, y: ground(x, z), ...more })
	const solid = (x, z, r, h) => solids.push({ P: [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], holes: [], bottom: ground(x, z) - 0.5, top: ground(x, z) + h })

	const lamps = plan.lamps.map(([x, z], i) => spot(x, z, { a: rnd(i) * 6 }))
	scatter(lampPost(), lamps, 600); scatter(lampGlass(), lamps, 1100, { mat: glass, shadow: false })
	for (const p of lamps) solid(p.x, p.z, 0.15, 3.6)
	{ // their light on the ground: a faint pool, drawn over it
		const pool = new THREE.ShaderMaterial({
			uniforms: { ...Object.fromEntries(Object.entries(THREE.ShaderLib.basic.uniforms).filter(([k]) => k.startsWith('uTerrain'))), uNight }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
			vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec2 vQ; void main() { vQ = position.xz / 7.0; vec4 w = instanceMatrix * vec4(position, 1.0); w.y = w.y - instanceMatrix[3].y + terrainH(w.xz) + 0.12; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <logdepthbuf_vertex>\n}',
			fragmentShader: '#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform float uNight; varying vec2 vQ; void main() {\n#include <logdepthbuf_fragment>\nfloat d = dot(vQ, vQ); gl_FragColor = vec4(vec3(1.0, 0.6, 0.26) * 0.5 * uNight * pow(max(0.0, 1.0 - d), 2.0) / (1.0 + 5.0 * d), 1.0); }',
		})
		scatter(new THREE.CircleGeometry(7, 20).rotateX(-Math.PI / 2), lamps, 1800, { mat: pool, shadow: false })
		group.userData.pool = pool
	}
	for (const k of [0, 1]) {
		const L = plan.trees.filter(t => t[2] === k).map(([x, z], i) => spot(x, z, { a: rnd(i) * 6, size: 0.75 + rnd(i + 0.5) * 0.5, c: tint.setHSL(0.17 + rnd(i + 0.3) * 0.08, 0.25, 0.62 + rnd(i + 0.7) * 0.25).getHex() }))
		scatter(tree(k), L, 2600); for (const p of L) solid(p.x, p.z, 0.2, 2)
	}
	const sizes = [0.8, 0.9, 0.9, 2.2, 1.3, 0.8, 1.7]
	PROPS.forEach((make, k) => { const L = plan.props.filter(p => p[2] === k).map(([x, z, , a]) => spot(x, z, { a: a * Math.PI / 180 })); scatter(make(), L, 380); if (k !== 3 && k !== 6) for (const p of L) solid(p.x, p.z, sizes[k], 1) })
	const on = ([i, x, z, a, w]) => stand[i] && { x, z, base: stand[i][0], h: stand[i][1], a: (a || 0) * Math.PI / 180, w }
	const storey = h => Math.min(5.4, Math.max(3.8, h / Math.max(1, Math.floor(h / 4.6 + 0.5)))) // as the facade has it (surfaceDetail.mjs)
	scatter(balcony(), plan.balconies.map(on).filter(Boolean).map(p => ({ ...p, y: p.base + storey(p.h) + 0.15, size: [p.w, 1, 1] })), 900)
	scatter(awning(), plan.awnings.map(on).filter(Boolean).map((p, i) => ({ ...p, y: Math.max(ground(p.x + Math.sin(p.a) * 1.5, p.z + Math.cos(p.a) * 1.5), p.base), size: [p.w, 1, 1], c: [0xb9a27a, 0x9c4a38, 0xcabf9f, 0x6e7f72, 0x8f7a55][i % 5] })), 700)
	scatter(chimney(), plan.chimneys.map(on).filter(Boolean).map((p, i) => ({ ...p, y: p.base + p.h - (p.h >= 5 ? 0.8 : 0), a: rnd(i) * 1.5, c: [0xa8987a, 0x8c6b52, 0xc2b596][i % 3] })), 900)
	// the refineries
	scatter(tank(), plan.tanks.map(([x, z, r], i) => spot(x, z, { size: [r, r * (0.75 + rnd(i) * 0.35), r], c: [0x6b5a50, 0x54504d, 0x7c6a58, 0x8a4a36, 0x3f3b3a][Math.floor(rnd(i + 0.4) * 5)] })), 9000)
	for (const [x, z, r] of plan.tanks) solids.push({ P: Array.from({ length: 10 }, (_, k) => [x + r * Math.cos(k * Math.PI / 5), z + r * Math.sin(k * Math.PI / 5)]), holes: [], bottom: ground(x, z) - 1, top: ground(x, z) + r })
	scatter(stack(), plan.stacks.map(([x, z, h]) => spot(x, z, { size: h })), 9000); for (const [x, z, h] of plan.stacks) solid(x, z, h * 0.08, h)
	group.add(smokeMesh(plan.stacks, ground, uTime, uNight))

	// who goes about
	const { walkers, beasts } = populate(plan, phone ? { people: 110, teams: 260 } : {}), mat = moving()
	const crew = (geo, n) => {
		const q = new THREE.InstancedMesh(geo, mat, n); q.count = 0; q.frustumCulled = false; q.castShadow = q.receiveShadow = true
		geo.setAttribute('aGait', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage)); q.setColorAt(0, tint.set(WHITE)); group.add(q); return q
	}
	const most = phone ? 45 : 110, KIND = [0, 0, 0, 1, 2, 2, 2, 3, 4, 4], folk = [0, 1, 2, 3, 4].map(k => crew(person(k), most)), herd = []
	herd[CART] = crew(cart(), 40); herd[DONKEY] = crew(donkey(), 40); herd[CAMEL] = crew(camel(), 28); herd[CAB] = crew(phaeton(true), 24)
	const CLOTH = [[0x4a4238, 0x5b5044, 0x2f3440, 0x6b5b45], [0x2b2a30, 0x3a2f28, 0x26304a, 0x4a4238], [0x5a4632, 0x2b2a30, 0x6a2f28, 0x7d6c50], [0xd8cdb8, 0x7a3b3b, 0x4d5b73, 0xb9a7a0], [0x1c1b22, 0x2b2b45, 0x5a4a5e, 0xc8bda8]]
	const LOAD = [SACK, 0x8f7a55, 0x7a4a34, 0x9a9078]
	const put = (q, x, z, a, went, swing, size, c, reach) => {
		if (q.count >= q.instanceMatrix.count) return
		const i = q.count++, y = ground(x, z)
		o.position.set(x, y + 0.03, z); o.rotation.set(reach ? -Math.atan2(ground(x + Math.sin(a) * reach, z + Math.cos(a) * reach) - ground(x - Math.sin(a) * reach, z - Math.cos(a) * reach), 2 * reach) : 0, a, 0, 'YXZ'); o.scale.setScalar(size); o.updateMatrix()
		q.setMatrixAt(i, o.matrix); q.geometry.attributes.aGait.setXY(i, went % 6283.2, swing); q.setColorAt(i, tint.set(c))
	}
	terrainMode(group, 'off')
	function update(t, { cam, hour, night }) {
		uTime.value = t; uNight.value = night; glass.emissiveIntensity = night * 2.4
		group.userData.pool.visible = night > 0.02
		for (const T of tiles) T.m.visible = Math.hypot(T.x - cam.x, T.y - cam.y, T.z - cam.z) - T.r < T.reach && (T.m.material !== group.userData.pool || night > 0.02)
		for (const q of [...folk, ...herd]) q.count = 0
		const up = Math.max(0, cam.y - ground(cam.x, cam.z)), share = busy(hour), sight = r => Math.sqrt(Math.max(0, r * r - up * up)) * far
		if (up < 320) nearby(walkers, t, cam.x, cam.z, sight(320), 0.4, (m, x, z, a, went) => { if (m.rank < share) { const k = KIND[m.kind]; put(folk[k], x, z, a, went, 0.42, 0.93 + m.rank * 0.12, CLOTH[k][Math.floor(m.rank * 97) % 4], 0) } })
		if (up < 700) nearby(beasts, t, cam.x, cam.z, sight(700), 1.4, (m, x, z, a, went) => { if (m.kind === CAMEL || m.rank < share) put(herd[m.kind], x, z, a, went, 0.34, 1, m.kind === CAB ? 0x2a2226 : LOAD[Math.floor(m.rank * 97) % 4], 1.2) })
		for (const q of [...folk, ...herd]) { q.instanceMatrix.needsUpdate = true; q.geometry.attributes.aGait.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true }
	}
	return { group, update, walkers, beasts, count: () => ({ folk: folk.map(q => q.count), herd: herd.map(q => q.count), tiles: tiles.filter(T => T.m.visible).length }) }
}
