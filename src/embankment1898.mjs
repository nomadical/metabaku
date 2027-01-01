// The Alexandrovskaya embankment in 1898, alive: phaetons, the horse tram, people, the three-armed lamps, telegraph
// poles and trees of A. Michon's photograph (photo1898.mjs), on a cobbled street with its rails. What there is comes from
// the photograph and the plan; how many, how they move, and the cars' and carriages' make are ours.
// Where everything is and goes: embankment1898Core.mjs. Each kind of thing is one instanced mesh; legs swing and wheels
// turn in the vertex shader.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { terrainMode } from './terrain.mjs?v=18'
import { TRACKS, KERB, LEN, at, round, busy, layOut, createStreet } from './embankment1898Core.mjs?v=1'

export const LEG = 1, WHEEL = 2, HOOF = 3 // how a part moves; its joint: the height and depth it turns about
// one coloured part. joint: [y, z, how, offset]; tint: takes the instance's own colour
export function part(g, c, joint = [0, 0, 0, 0], tint = 0) {
	g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv')
	const k = new THREE.Color(c), n = g.attributes.position.count, col = new Float32Array(n * 3), j = new Float32Array(n * 4), t = new Float32Array(n).fill(tint)
	for (let i = 0; i < n; i++) { col.set([k.r, k.g, k.b], i * 3); j.set(joint, i * 4) }
	g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aJoint', new THREE.BufferAttribute(j, 4)); g.setAttribute('aTint', new THREE.BufferAttribute(t, 1))
	return g
}
export const box = (w, h, d, x, y, z, c, joint, tint) => part(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c, joint, tint) // about its middle
export const rod = (r0, r1, h, x, y, z, c, joint, tint, seg = 7) => part(new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y + h / 2, z), c, joint, tint) // standing on y
export const ball = (r, x, y, z, c, tint = 0, sx = 1, sy = 1, sz = 1) => part(new THREE.SphereGeometry(r, 9, 6).scale(sx, sy, sz).translate(x, y, z), c, undefined, tint)
export const beam = (a, b, r, c) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return part(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), c) }

export const SKIN = 0xb98463, DARK = 0x1d1a1a, HAIR = 0x241a14, WHITE = 0xffffff
// people, facing +z, 1.7 m: 0 coat and cap, 1 frock coat and bowler, 2 chokha and papakha, 3 long dress and hat, 4 chadra
export function person(kind) {
	const P = [], legs = c => { for (const s of [-1, 1]) P.push(rod(0.075, 0.09, 0.78, 0.095 * s, 0.05, 0, c, [0.85, 0, LEG, s > 0 ? 0 : Math.PI]), box(0.12, 0.09, 0.27, 0.095 * s, 0.045, 0.05, DARK, [0.85, 0, LEG, s > 0 ? 0 : Math.PI])) }
	const arms = () => { for (const s of [-1, 1]) P.push(rod(0.055, 0.065, 0.58, 0.25 * s, 0.82, 0, WHITE, [1.38, 0, LEG, s > 0 ? Math.PI : 0], 1), ball(0.055, 0.25 * s, 0.8, 0, SKIN)) }
	const head = () => P.push(ball(0.115, 0, 1.56, 0, SKIN, 0, 1, 1.2, 1.05), rod(0.05, 0.05, 0.1, 0, 1.4, 0, SKIN))
	if (kind === 4) { P.push(rod(0.33, 0.21, 1.2, 0, 0.04, 0, WHITE, undefined, 1, 10), rod(0.21, 0.13, 0.28, 0, 1.24, 0, WHITE, undefined, 1, 10), ball(0.155, 0, 1.55, -0.015, WHITE, 1, 1, 1.15, 1), ball(0.09, 0, 1.55, 0.08, SKIN, 0, 1, 1.15, 0.9)); return mergeGeometries(P) }
	if (kind === 3) {
		P.push(rod(0.36, 0.14, 0.98, 0, 0.03, 0, WHITE, undefined, 1, 11), rod(0.13, 0.19, 0.4, 0, 1.0, 0, WHITE, undefined, 1, 9)); arms(); head()
		P.push(ball(0.13, 0, 1.62, -0.04, HAIR), rod(0.25, 0.24, 0.03, 0, 1.69, 0, 0xcbb48a, undefined, 0, 12), rod(0.12, 0.1, 0.09, 0, 1.71, 0, 0x6f2f2a))
		return mergeGeometries(P)
	}
	legs(kind === 2 ? 0x2a2522 : 0x2d2b2e)
	P.push(rod(kind === 0 ? 0.2 : 0.27, 0.17, kind === 0 ? 0.35 : 0.55, 0, kind === 0 ? 0.68 : 0.48, 0, WHITE, undefined, 1, 9), rod(0.17, 0.215, 0.42, 0, 1.0, 0, WHITE, undefined, 1, 9)); arms(); head()
	if (kind === 0) P.push(rod(0.135, 0.15, 0.08, 0, 1.64, 0, DARK), box(0.17, 0.02, 0.1, 0, 1.64, 0.14, DARK))
	if (kind === 1) P.push(rod(0.19, 0.19, 0.025, 0, 1.63, 0, DARK, undefined, 0, 11), ball(0.13, 0, 1.66, 0, DARK, 0, 1, 0.95, 1.1), box(0.1, 0.05, 0.05, 0, 1.51, 0.11, HAIR))
	if (kind === 2) P.push(rod(0.135, 0.165, 0.2, 0, 1.61, 0, 0x2b211b, undefined, 0, 9), box(0.36, 0.05, 0.3, 0, 0.98, 0, 0x8d7a55), box(0.13, 0.1, 0.05, 0, 1.49, 0.1, HAIR))
	return mergeGeometries(P)
}
// a horse, its hooves on y = 0, its chest at z; 1.5 m at the withers
export function horse(x, z, c) {
	const P = [ball(0.31, x, 1.12, z - 0.75, c, 0, 0.92, 1, 2.6), ball(0.33, x, 1.17, z - 1.35, c, 0, 0.95, 1, 1.05), ball(0.3, x, 1.17, z - 0.2, c, 0, 0.9, 1.1, 1)]
	const tube = (a, b, r0, r1, col) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r1, r0, d.length(), 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); P.push(part(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), col)) }
	tube([x, 1.2, z - 0.15], [x, 1.78, z + 0.32], 0.22, 0.12, c); tube([x, 1.84, z + 0.26], [x, 1.6, z + 0.72], 0.125, 0.075, c) // neck, head
	tube([x, 1.36, z - 0.22], [x, 1.94, z + 0.2], 0.05, 0.05, HAIR); tube([x, 1.28, z - 1.64], [x, 0.62, z - 1.82], 0.05, 0.075, HAIR) // mane, tail
	for (const s of [-1, 1]) P.push(rod(0.03, 0.01, 0.12, x + 0.06 * s, 1.88, z + 0.24, c))
	for (const [dx, dz, off] of [[-0.15, -0.2, 0], [0.15, -0.2, Math.PI], [-0.15, -1.4, Math.PI], [0.15, -1.4, 0]]) P.push(rod(0.045, 0.085, 0.95, x + dx, 0.06, z + dz, c, [1.0, z + dz, HOOF, off]), rod(0.065, 0.05, 0.1, x + dx, 0, z + dz, DARK, [1.0, z + dz, HOOF, off]))
	P.push(part(new THREE.TorusGeometry(0.29, 0.035, 5, 10).scale(0.95, 1.1, 1).translate(x, 1.16, z - 0.02), 0x3a2417)) // collar
	return P
}
export function wheel(x, r, z, c) {
	const j = [r, z, WHEEL, r], P = [part(new THREE.TorusGeometry(r - 0.03, 0.035, 5, 18).rotateY(Math.PI / 2).translate(x, r, z), 0x2b2320, j), part(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 7).rotateZ(Math.PI / 2).translate(x, r, z), c, j)]
	for (let k = 0; k < 5; k++) P.push(part(new THREE.BoxGeometry(0.03, 2 * r - 0.08, 0.04).rotateX(k * Math.PI / 5).translate(x, r, z), c, j))
	return P
}
export const sitting = (x, y, z, coat, hat) => [rod(0.19, 0.2, 0.55, x, y, z, coat), box(0.34, 0.16, 0.5, x, y + 0.08, z + 0.24, coat), rod(0.07, 0.08, 0.45, x - 0.1, y - 0.42, z + 0.46, 0x2d2b2e), rod(0.07, 0.08, 0.45, x + 0.1, y - 0.42, z + 0.46, 0x2d2b2e), ball(0.115, x, y + 0.7, z, SKIN, 0, 1, 1.2, 1), rod(0.14, 0.15, 0.13, x, y + 0.78, z, hat)]
// a phaeton and pair, the coachman up, the hood folded: from the axle in the middle, 6 m long
export function phaeton(riders) {
	const RED = 0x6b241c, P = []
	for (const s of [-1, 1]) P.push(...wheel(0.68 * s, 0.5, -1.75, RED), ...wheel(0.6 * s, 0.38, -0.1, RED))
	P.push(box(1.05, 0.12, 2.3, 0, 0.72, -0.95, DARK), box(1.2, 0.5, 0.75, 0, 1.0, -1.6, WHITE, undefined, 1), box(1.2, 0.55, 0.12, 0, 1.45, -1.98, WHITE, undefined, 1), box(1.0, 0.1, 0.62, 0, 1.28, -1.55, 0x5a2a22), box(0.95, 0.5, 0.5, 0, 1.0, -0.15, WHITE, undefined, 1), box(1.0, 0.45, 0.08, 0, 0.98, 0.2, DARK))
	for (let k = 0; k < 4; k++) P.push(part(new THREE.BoxGeometry(1.28, 0.62, 0.07).translate(0, 0.31, 0).rotateX(-0.5 - k * 0.28).translate(0, 1.42, -1.98), 0x17151a)) // the hood
	P.push(...sitting(0, 1.27, -0.2, 0x26304a, DARK))
	if (riders) P.push(...sitting(-0.26, 1.33, -1.6, 0x3a3436, DARK), ...sitting(0.28, 1.33, -1.6, 0x8b7355, 0xcbb48a))
	P.push(...horse(-0.48, 2.85, 0x4a2c1c), ...horse(0.48, 2.85, 0x33231b), beam([0, 0.7, 0.2], [0, 0.95, 2.7], 0.04, 0x4a3323), beam([-0.48, 1.55, -0.02 + 0.3], [-0.48, 1.62, 3.3], 0.012, DARK), beam([0.48, 1.55, 0.28], [0.48, 1.62, 3.3], 0.012, DARK))
	return mergeGeometries(P)
}
// the horse tram: an open summer car on four small wheels with a pair in front
function tram() {
	const P = [], OAK = 0x8a5a34, CREAM = 0xd9c89c, IRON = 0x2c2a2c
	for (const s of [-1, 1]) {
		for (const z of [-2.2, -0.5]) P.push(part(new THREE.CylinderGeometry(0.38, 0.38, 0.08, 14).rotateZ(Math.PI / 2).translate(0.76 * s, 0.38, z), IRON))
		P.push(box(0.05, 0.42, 4.4, 1.0 * s, 0.98, -1.35, WHITE, undefined, 1), box(0.06, 0.06, 4.4, 1.01 * s, 1.21, -1.35, CREAM), box(0.12, 0.05, 5.6, 1.08 * s, 0.45, -1.35, OAK), box(0.04, 0.3, 5.4, 1.06 * s, 2.72, -1.35, CREAM))
		for (let k = 0; k < 6; k++) P.push(box(0.07, 2.0, 0.07, 1.0 * s, 1.85, -3.55 + k * 0.88, OAK))
	}
	P.push(box(2.05, 0.14, 5.8, 0, 0.75, -1.35, OAK), box(2.35, 0.1, 6.3, 0, 2.9, -1.35, CREAM), box(1.2, 0.2, 4.6, 0, 3.04, -1.35, CREAM), box(1.9, 0.75, 0.06, 0, 1.15, 1.5, WHITE, undefined, 1), box(1.9, 0.75, 0.06, 0, 1.15, -4.2, WHITE, undefined, 1))
	for (let k = 0; k < 5; k++) { P.push(box(1.9, 0.06, 0.4, 0, 1.12, -3.2 + k * 0.88, OAK), box(1.9, 0.4, 0.05, 0, 1.36, -3.42 + k * 0.88, OAK)); if (k % 2 === 0) P.push(...sitting(-0.5 + (k % 3) * 0.5, 1.15, -3.2 + k * 0.88, [0x3a3436, 0x6b5b45, 0x26304a][k % 3], k ? DARK : 0xcbb48a)) }
	P.push(...person2(0.3, 0.82, 1.15))
	P.push(...horse(-0.5, 4.6, 0x5a3a26), ...horse(0.5, 4.6, 0x3b2a20), box(1.5, 0.07, 0.07, 0, 0.75, 2.45, 0x4a3323), beam([0, 0.6, 1.5], [0, 0.75, 2.45], 0.03, IRON))
	return mergeGeometries(P)
}
const person2 = (x, y, z) => [rod(0.09, 0.1, 0.8, x - 0.09, y, z, 0x2d2b2e), rod(0.09, 0.1, 0.8, x + 0.09, y, z, 0x2d2b2e), rod(0.23, 0.2, 0.7, x, y + 0.72, z, 0x26304a), ball(0.115, x, y + 1.58, z, SKIN, 0, 1, 1.2, 1), rod(0.14, 0.15, 0.08, x, y + 1.67, z, DARK)] // the driver on the platform
function lamp() { // three arms and a top light, as in the photograph; the globes are a mesh of their own
	const C = 0x24302b, P = [rod(0.62, 0.55, 0.22, 0, 0, 0, 0x9a8c74, undefined, 0, 10), rod(0.3, 0.17, 0.7, 0, 0.2, 0, C), rod(0.1, 0.07, 3.6, 0, 0.9, 0, C), ball(0.14, 0, 1.0, 0, C), ball(0.12, 0, 4.1, 0, C)]
	for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, x = Math.sin(a), z = Math.cos(a); P.push(beam([0, 4.1, 0], [x * 0.5, 4.0, z * 0.5], 0.035, C), beam([x * 0.5, 4.0, z * 0.5], [x * 0.72, 4.45, z * 0.72], 0.035, C), rod(0.05, 0.16, 0.12, x * 0.72, 4.42, z * 0.72, C), rod(0.17, 0.02, 0.2, x * 0.72, 4.98, z * 0.72, C)) }
	P.push(rod(0.05, 0.05, 0.8, 0, 4.4, 0, C), rod(0.05, 0.18, 0.12, 0, 5.05, 0, C), rod(0.19, 0.02, 0.24, 0, 5.62, 0, C))
	return mergeGeometries(P)
}
const globes = () => mergeGeometries([[0, 5.38, 0, 0.24], ...[0, 1, 2, 3].map(k => [Math.sin(k * Math.PI / 2) * 0.72, 4.75, Math.cos(k * Math.PI / 2) * 0.72, 0.2])].map(([x, y, z, r]) => ball(r, x, y, z, 0xf3ead2)))
function pole() { const W = 0x4c3a2b, P = [rod(0.15, 0.1, 12.6, 0, 0, 0, W)]; for (let k = 0; k < 4; k++) { P.push(box(2.6, 0.1, 0.1, 0, 12.2 - k * 0.55, 0.12, W)); for (const x of [-1.2, -0.8, -0.4, 0.4, 0.8, 1.2]) P.push(rod(0.04, 0.03, 0.14, x, 12.25 - k * 0.55, 0.12, 0xe8e2d2, undefined, 0, 5)) } return mergeGeometries(P) }
function tree() { // a dusty acacia; its fence round the foot
	const P = [rod(0.17, 0.11, 3.4, 0, 0, 0, 0x4a3a2c)], G = [0x4b5a2c, 0x55652f, 0x3f4f28]
	;[[0, 5.6, 0, 1.9], [1.1, 4.7, 0.5, 1.35], [-1.0, 4.9, -0.5, 1.45], [0.2, 4.5, -1.1, 1.25], [-0.3, 4.6, 1.2, 1.3]].forEach(([x, y, z, r], i) => {
		const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position
		for (let k = 0; k < p.count; k++) { const f = 1 + 0.13 * Math.sin(p.getX(k) * 4.1 + i) * Math.cos(p.getY(k) * 3.7) + 0.09 * Math.sin(p.getZ(k) * 6.3 + i * 2); p.setXYZ(k, p.getX(k) * f, p.getY(k) * f * 0.85, p.getZ(k) * f) }
		g.computeVertexNormals(); P.push(part(g.translate(x, y, z), G[i % 3], undefined, 1))
	})
	for (const [x, z, w, d] of [[0, 0.65, 1.3, 0.04], [0, -0.65, 1.3, 0.04], [0.65, 0, 0.04, 1.3], [-0.65, 0, 0.04, 1.3]]) P.push(box(w, 0.05, d, x, 0.85, z, 0x5c4a38), box(w, 0.05, d, x, 0.4, z, 0x5c4a38))
	for (const x of [-0.65, 0.65]) for (const z of [-0.65, 0.65]) P.push(box(0.07, 1, 0.07, x, 0.5, z, 0x5c4a38))
	return mergeGeometries(P)
}

export function moving() {
	const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })
	m.onBeforeCompile = sh => {
		sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aJoint; attribute float aTint; attribute vec2 aGait; // aGait: metres gone, how much the legs swing
float jointAngle() { float how = aJoint.z; if (how < 0.5) return 0.0; if (how > 1.5 && how < 2.5) return aGait.x / aJoint.w; return sin(aGait.x * (how < 1.5 ? 4.3 : 2.7) + aJoint.w) * aGait.y; }
vec3 jointTurn(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }`)
			.replace('#include <color_vertex>', `vColor = vec4(color.rgb, 1.0);
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= mix(vec3(1.0), instanceColor.rgb, aTint);
#endif`)
			.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n	float jointA = jointAngle(); objectNormal = jointTurn(objectNormal, jointA);')
			.replace('#include <begin_vertex>', '#include <begin_vertex>\n	{ float ja = jointAngle(); vec3 jp = vec3(0.0, aJoint.xy); transformed = jointTurn(transformed - jp, ja) + jp; }')
	}
	m.customProgramCacheKey = () => 'embankment1898'
	return m
}

function cobbles() { // 2.6 m of setts, tiling
	const c = document.createElement('canvas'); c.width = c.height = 256
	const g = c.getContext('2d'); g.fillStyle = '#8b8270'; g.fillRect(0, 0, 256, 256)
	let n = 7; const r = () => (n = (n * 16807) % 2147483647) / 2147483647
	for (let row = 0; row < 16; row++) for (let k = 0; k < 13; k++) for (const dx of [0, 256]) {
		const v = 156 + Math.sin(row * 7.3 + k * 12.1) * 13 + r() * 12, x = (k + (row % 2) / 2) * 256 / 13 - (dx && k > 11 ? 256 : 0)
		g.fillStyle = `rgb(${v * 1.05 | 0},${v | 0},${v * 0.88 | 0})`; g.beginPath(); g.ellipse(x + 10, row * 16 + 8, 8.4, 6.6, 0, 0, 7); g.fill()
	}
	const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
	return t
}
// a strip along the street from one offset to another (numbers or functions of s), lying lift m over the ground
function strip(o0, o1, lift, ground, across = 4, from = 2, to = LEN - 2) {
	const pos = [], uv = [], idx = [], n = Math.ceil((to - from) / 2.5), f = o => typeof o === 'function' ? o : () => o, a = f(o0), b = f(o1), h = f(lift)
	for (let i = 0; i <= n; i++) for (let k = 0; k <= across; k++) {
		const s = from + (to - from) * i / n, o = a(s) + (b(s) - a(s)) * k / across, [x, z] = at(s, o)
		pos.push(x, ground(x, z) + h(s), z); uv.push(o / 2.6, s / 2.6)
		if (i < n && k < across) { const q = i * (across + 1) + k; idx.push(q, q + 1, q + across + 1, q + 1, q + across + 2, q + across + 1) }
	}
	const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
	return g
}

const COATS = [0x2b2a30, 0x3a2f28, 0x4a4238, 0x26304a, 0x5b5044, 0x1f2224], DRESSES = [0xd8cdb8, 0x7a3b3b, 0x4d5b73, 0x8a7a5c, 0xb9a7a0, 0x3d3440], CHADRAS = [0x1c1b22, 0x2b2b45, 0x5a4a5e, 0xc8bda8]
// built, sea: as in layOut; onTram(): the horse tram came by someone on foot. solids gets what stands still
export function buildEmbankment({ ground, built, sea, solids, onTram }) {
	const plan = layOut(built, sea), street = createStreet(plan), group = new THREE.Group(), mat = moving(), o = new THREE.Object3D(), tint = new THREE.Color()
	group.name = 'embankment1898'
	const mesh = (geo, n, m = mat) => {
		const q = new THREE.InstancedMesh(geo, m, Math.max(1, n)); q.count = n
		geo.setAttribute('aGait', new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 2), 2).setUsage(THREE.DynamicDrawUsage))
		q.frustumCulled = false; q.castShadow = q.receiveShadow = true; group.add(q)
		return q
	}
	const put = (q, i, x, z, a, went = 0, swing = 0, size = 1, reach = 0) => {
		o.rotation.set(reach ? -Math.atan2(ground(x + Math.sin(a) * reach, z + Math.cos(a) * reach) - ground(x - Math.sin(a) * reach, z - Math.cos(a) * reach), 2 * reach) : 0, a, 0, 'YXZ')
		o.position.set(x, ground(x, z) + 0.1, z); o.scale.setScalar(size); o.updateMatrix(); q.setMatrixAt(i, o.matrix); q.geometry.attributes.aGait.setXY(i, went % 6283.2, swing)
	}
	const fresh = q => { q.instanceMatrix.needsUpdate = true; q.geometry.attributes.aGait.needsUpdate = true }
	const solid = (x, z, r, h) => solids.push({ P: [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], holes: [], bottom: ground(x, z) - 0.5, top: ground(x, z) + h })
	// what stands still
	const still = (geo, L, f = () => 1, m) => { const q = mesh(geo, L.length, m); L.forEach((p, i) => put(q, i, p.x, p.z, p.a, 0, 0, f(i))); fresh(q); return q }
	const glow = new THREE.MeshStandardMaterial({ color: 0xf3ead2, emissive: 0xffcf8a, emissiveIntensity: 0, roughness: 0.4 })
	still(lamp(), plan.lamps); still(globes(), plan.lamps, undefined, glow).castShadow = false
	still(pole(), plan.poles)
	const trees = still(tree(), plan.trees, i => 0.86 + (i * 37 % 10) * 0.035)
	plan.trees.forEach((p, i) => trees.setColorAt(i, tint.setHSL(0.2, 0.1, 0.62 + (i * 53 % 10) * 0.03)))
	for (const p of plan.lamps) solid(p.x, p.z, 0.35, 5)
	for (const p of plan.poles) solid(p.x, p.z, 0.15, 12)
	for (const p of plan.trees) solid(p.x, p.z, 0.65, 1)
	const cab = (n, riders) => { const q = mesh(phaeton(riders), n); for (let i = 0; i < n; i++) q.setColorAt(i, tint.setHex([0x2a2226, 0x3a1f1c, 0x1f2a2c][i % 3])); return q }
	const waiting = cab(plan.waiting.length, false)
	plan.waiting.forEach((p, i) => { put(waiting, i, p.x, p.z, p.a + (i ? 0.12 : Math.PI), 0, 0, 1, 1.5); for (const d of [-1.3, 0, 1.3, 2.4]) solid(p.x + Math.sin(p.a + (i ? 0.12 : Math.PI)) * d, p.z + Math.cos(p.a + (i ? 0.12 : Math.PI)) * d, 0.6, 1.5) })
	fresh(waiting)
	const cabs = cab(street.cabs.length, true), trams = mesh(tram(), street.trams.length)
	street.trams.forEach((t, i) => trams.setColorAt(i, tint.setHex([0x7a2f26, 0x2f4f45][i])))
	// a third of the men in caps, some in bowlers, some in chokhas; women in dresses, others in chadras
	const kinds = [0, 0, 0, 0, 1, 1, 2, 2, 3, 4], crowd = [0, 1, 2, 3, 4].map(k => { const list = street.walkers.filter(w => kinds[w.kind] === k).sort((a, b) => a.rank - b.rank), q = mesh(person(k), list.length); list.forEach((w, i) => { const C = k === 3 ? DRESSES : k === 4 ? CHADRAS : COATS; q.setColorAt(i, tint.setHex(C[Math.floor(w.rank * 997) % C.length])) }); return { q, list } })
	// the street itself
	const lay = (g, m) => { const q = new THREE.Mesh(g, m); q.receiveShadow = true; q.frustumCulled = false; group.add(q); return q }
	const flatMat = p => new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...p })
	lay(strip(KERB, s => Math.min(10, plan.edge.shore(s) - 3), 0.06, ground, 8), flatMat({ map: cobbles(), color: 0xf0e8d8 }))
	const slab = flatMat({ color: 0xb3a487 })
	lay(strip(s => -plan.edge.wall(s) - 0.6, KERB, 0.16, ground, 3), slab); lay(strip(s => Math.min(10, plan.edge.shore(s) - 3), s => plan.edge.shore(s) - 0.3, 0.12, ground, 3), slab)
	const iron = flatMat({ color: 0x4c4742, roughness: 0.5, metalness: 0.5, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
	for (const t of TRACKS) for (const g of [-0.76, 0.76]) lay(strip(t + g - 0.05, t + g + 0.05, 0.085, ground, 1), iron)
	terrainMode(group, 'off')
	let met = false
	function update(dt, { hour, night, cam = null }) { // cam: whoever is on foot; the traffic stops for them
		street.step(dt, cam ? (x, z, dx, dz) => { const ex = cam.x - x, ez = cam.z - z, f = ex * dx + ez * dz; return f > 0 && Math.abs(ex * dz - ez * dx) < 1.7 ? f : Infinity } : undefined)
		street.cabs.forEach((c, i) => { const f = round(c.u + 1.2), b = round(c.u - 1.2); c.x = (f[0] + b[0]) / 2; c.z = (f[1] + b[1]) / 2; put(cabs, i, c.x, c.z, Math.atan2(f[0] - b[0], f[1] - b[1]), c.went, Math.min(0.55, c.v * 0.2), 1, 1.5) }); fresh(cabs)
		let near = false
		street.trams.forEach((t, i) => { const f = at(t.s + t.dir, t.o), b = at(t.s - t.dir, t.o), x = (f[0] + b[0]) / 2, z = (f[1] + b[1]) / 2; t.x = x; t.z = z; put(trams, i, x, z, Math.atan2(f[0] - b[0], f[1] - b[1]), t.went, Math.min(0.5, t.v * 0.17), 1, 1.8); if (cam && Math.hypot(cam.x - x, cam.z - z) < 22) near = true }); fresh(trams)
		if (near && !met) { met = true; onTram?.() }
		const share = busy(hour)
		for (const { q, list } of crowd) { q.count = Math.ceil(list.length * share); for (let i = 0; i < q.count; i++) { const w = list[i], p = street.walker(w); put(q, i, p.x, p.z, p.a, w.went, w.v ? 0.42 : 0, 0.94 + w.rank * 0.12) } fresh(q) }
		glow.emissiveIntensity = night * 2.2
	}
	update(0, { hour: 12, night: 0 })
	return { group, update, plan, street, carriages: [...street.cabs, ...street.trams] } // each with its x, z, v, went (sound.mjs)
}
