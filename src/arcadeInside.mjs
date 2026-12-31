// The walk under the two houses over the arcade: groined vaults of small rough blocks between cross-arches of wedge stones, a
// floor of little tiles, light from a globe in every bay. From a photo on Wikimedia Commons, reference only: "Gallery on
// Nizami Küçəsi" (the long house); that the western house is vaulted alike is a guess. The shops' glass and the globes are
// nizami.mjs' and nizamiEast.mjs'; phones keep their plain walls and ceiling.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { inCells } from './farCells.mjs?v=1'
import * as N from './nizamiCore.mjs?v=4'
import { LIP } from './arcadeHousesCore.mjs?v=1'

const OUT = -LIP, IN = N.ARC.wall + 0.1, BACK = N.ARC.depth - 0.125, MID = 2, TOP = 4.2 // v: where the street front's own stone ends, the piers' inner face, the shops' wall, the axis
const STONES = 0, TILES = 1, WEDGE = 2, LAMP = 3.55

// frame: nizami.mjs' frame(); shops: bays of the western house with a shop behind glass -> { group, materials, update, far }
export function buildArcadeInside(frame, shops) {
	const parts = [], A = N.ARC, L = N.LONG, FA = frame(A.o, A.to), FL = frame(L.o, L.to), Wa = A.end / A.arches, Wl = FL.L / L.arches
	for (let i = 2; i <= A.arches; i++) { rib(parts, FA, i * Wa - 0.3, i * Wa + 0.3, Wa); if (i < A.arches) bay(parts, FA, i * Wa, Wa, !!shops[i - 2]) }
	for (let i = 0; i < L.arches; i++) { if (i) rib(parts, FL, i * Wl - 0.3, i * Wl + 0.3, Wl); bay(parts, FL, i * Wl, Wl, true, i ? 0.3 : 0.28, i < L.arches - 1 ? 0.3 : 0.5) }
	// the arches at the two ends: on the cut corner, on the open corner by Gogol Street
	{ const K = frame([176, 199.3], A.o), E = frame(L.to, L.end); wall(parts, K, 0, K.L, 2.1, 2.65, 0.85, IN, Wa); wall(parts, E, 0, 3.5, 3, 2.75, 0.85, IN, Wl); grid(parts, E, 2, 10, (s, t) => [3.5 + 0.5 * s, -0.1 + (TOP + 0.1) * t, IN], p => [p[0], p[1]], STONES, [3, 1.8, MID], Wl, nearFloor) }
	{ // by the bakery the ceiling is flat; the floor and it run on to the cut corner
		const x1 = 2 * Wa - 0.3, w = v => N.west(v), g = (y, k, flip) => grid(parts, FA, 30, 10, (s, t) => { const v = t * A.depth, u0 = (v < 1.92 ? -3.03 * v / 1.92 : w(v)) + (k ? 0 : 0.3); return [u0 + (x1 - u0) * s, y, v] }, p => [p[0], p[2]], k, [4, 1.8, 2], Wa, p => 1 - 0.3 * Math.exp(-Math.max(0, p[2] < 2 ? p[2] - IN : A.depth - p[2]) / 0.3))
		g(TOP - 0.02, STONES); g(0.025, TILES)
		for (const i of [0, 1]) wall(parts, FA, i * Wa, (i + 1) * Wa, Wa - 1.56, 2.75, 0.85, IN, Wa)
		floor(parts, FA, x1, 2 * Wa, Wa)
	}
	const G = mergeGeometries(parts), mat = masonry(), m = new THREE.Mesh(G, mat.m), group = new THREE.Group()
	m.receiveShadow = true; group.name = 'arcade-inside'; const cells = inCells(m, { cell: 0.25, spare: Infinity }); group.add(cells.group)
	return { group, materials: [mat.m], update: night => { mat.lamp.value = 0.5 + 2.35 * night }, far: cells.far }
}
// a sheet of nu x nv cells: at(s, t) -> [u, y, v]; wound to face `eye`. uv: metres along and across the courses
function grid(parts, F, nu, nv, at, uv, kind, eye, W, shade = () => 1, second = null) {
	const pos = [], tex = [], tex2 = [], info = [], idx = [], P = []
	for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = at(i / nu, j / nv); P.push(p); pos.push(p[0], p[1], -p[2]) }
	const a = (nv >> 1) * (nu + 1) + (nu >> 1), q = k => new THREE.Vector3().fromArray(pos, k * 3), o = q(a), n = q(a + 1).sub(o).cross(q(a + nu + 1).sub(o)), turn = n.dot(new THREE.Vector3(eye[0], eye[1], -eye[2]).sub(o)) < 0
	for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i, c = [k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1]; idx.push(...turn ? c.reverse() : c) }
	const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
	const M = g.attributes.normal
	P.forEach((p, k) => {
		tex.push(...uv(p, k % (nu + 1), Math.floor(k / (nu + 1)))); const s = second?.(p, k % (nu + 1), Math.floor(k / (nu + 1))); tex2.push(...s ? s.slice(0, 2) : [0, 0])
		let glow = 0; const b = Math.floor(p[0] / W); for (let i = b - 1; i <= b + 1; i++) { const d = [(i + 0.5) * W - p[0], LAMP - p[1], p[2] - MID], r = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; glow += Math.max(0, 0.25 + 0.75 * (d[0] * M.getX(k) + d[1] * M.getY(k) + d[2] * M.getZ(k)) / Math.sqrt(r)) / (0.7 + r) }
		info.push(kind, shade(p, s), glow, s ? s[2] : -1)
	})
	g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setAttribute('aUv2', new THREE.Float32BufferAttribute(tex2, 2)); g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 4))
	parts.push(g.toNonIndexed().applyMatrix4(F.m))
}
const nearFloor = p => 1 - 0.4 * Math.exp(-Math.max(0, p[1]) / 0.25)
const floor = (parts, F, x0, x1, W) => grid(parts, F, Math.max(1, Math.round((x1 - x0) / 0.5)), 12, (s, t) => [x0 + (x1 - x0) * s, 0.025, N.ARC.depth * t], p => [p[0], p[2]], TILES, [x0, 1.8, MID], W, p => 1 - 0.4 * Math.exp(-Math.min(Math.abs(p[2] - IN), N.ARC.depth - p[2]) / 0.3))
// a wall along the walk at v with an arch cut in it, wedge stones round the arch
function wall(parts, F, x0, x1, w, spring, rise, v, W, open = true) {
	const c = (x0 + x1) / 2, r = w / 2, eye = [c, 1.8, MID], uv = p => [p[0], p[1]], out = v < MID ? 0.02 : -0.02
	for (const [a, b] of [[x0, c - r], [c + r, x1]]) grid(parts, F, 2, 12, (s, t) => [a + (b - a) * s, -0.1 + (TOP + 0.1) * t, v], uv, STONES, eye, W, nearFloor)
	const arc = (s, e = 0) => { const a = Math.PI * (1 - s); return [c + Math.cos(a) * (r + e), spring + Math.sin(a) * (rise + e)] }
	grid(parts, F, 20, 3, (s, t) => { const [x, y] = arc(s); return [x, y + (TOP - y) * t, v] }, uv, STONES, eye, W)
	const len = [0]; for (let i = 1; i <= 24; i++) { const a = arc((i - 1) / 24), b = arc(i / 24); len.push(len[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])) }
	grid(parts, F, 24, 1, (s, t) => [...arc(s, 0.33 * t), v + out], (p, i, j) => [j * 0.33, len[i]], WEDGE, eye, W)
	const d = v < MID ? OUT - v : N.ARC.depth - v // the sides: out to the street, or in to the shop's glass
	grid(parts, F, 24, 1, (s, t) => [...arc(s), v + d * t], (p, i, j) => [j * Math.abs(d), len[i]], d < 0 ? STONES : WEDGE, [c, 1.8, v + d / 2], W, () => 0.8)
	for (const x of [c - r, c + r]) grid(parts, F, 1, 10, (s, t) => [x, -0.1 + (spring + 0.1) * t, v + d * s], p => [p[2], p[1]], STONES, [c, 1.8, v + d / 2], W, nearFloor)
	if (!open) grid(parts, F, 8, 10, (s, t) => { const [x, y] = arc(s); return [x, -0.1 + (y + 0.1) * t, v + d - 0.02] }, uv, STONES, eye, W, p => 0.85 * nearFloor(p))
}
// a cross-arch from the pier to a foot at the shops' wall
function rib(parts, F, x0, x1, W) {
	const r = 1.5, spring = 2.3, rise = 1.4, c = (x0 + x1) / 2, foot = N.ARC.depth - 0.5, arc = (s, e = 0) => { const a = Math.PI * (1 - s); return [spring + Math.sin(a) * (rise + e), MID + Math.cos(a) * (r + e)] }
	const len = [0]; for (let i = 1; i <= 28; i++) { const a = arc((i - 1) / 28), b = arc(i / 28); len.push(len[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])) }
	for (const [x, s] of [[x0, -1], [x1, 1]]) {
		const eye = [x + s * 2, 1.8, MID]
		grid(parts, F, 28, 2, (a, t) => { const [y, v] = arc(a); return [x, y + (TOP - y) * t, v] }, p => [p[2], p[1]], STONES, eye, W)
		grid(parts, F, 28, 1, (a, t) => [x + s * 0.02, ...arc(a, 0.36 * t)], (p, i, j) => [j * 0.33, len[i]], WEDGE, eye, W)
		grid(parts, F, 2, 10, (a, t) => [x, -0.1 + (TOP + 0.1) * t, foot + 0.5 * a], p => [p[2], p[1]], STONES, eye, W, nearFloor)
	}
	grid(parts, F, 28, 2, (a, t) => { const [y, v] = arc(a); return [x0 + (x1 - x0) * t, y, v] }, (p, i) => [p[0], len[i]], STONES, [c, 1.8, MID], W, () => 0.9)
	grid(parts, F, 2, 10, (a, t) => [x0 + (x1 - x0) * a, -0.1 + (spring + 0.1) * t, foot], p => [p[0], p[1]], STONES, [c, 1.2, MID], W, nearFloor)
}
// one bay: its floor, its two walls, the vault: where the barrel along the walk meets the lower one across it, a groin
function bay(parts, F, x, W, open, d0 = 0.3, d1 = 0.3) {
	const c = x + W / 2, a = x + d0, b = x + W - d1, h = (W - 1.3) / 2 + 0.08, V0 = IN - 0.02, V1 = BACK + 0.02, vc = (V0 + V1) / 2, vr = (V1 - V0) / 2, n = 30
	const barrel = v => 2.6 + 1.55 * Math.sqrt(Math.max(0, 1 - ((v - vc) / vr) ** 2)), cross = u => 2.85 + Math.sqrt(Math.max(0, 1 - ((u - c) / h) ** 2)), U = s => a + (b - a) * s, V = t => vc - vr * Math.cos(Math.PI * t)
	const lu = [0], lv = [0]; for (let i = 1; i <= n; i++) { lu.push(lu[i - 1] + Math.hypot(U(i / n) - U((i - 1) / n), cross(U(i / n)) - cross(U((i - 1) / n)))); lv.push(lv[i - 1] + Math.hypot(V(i / n) - V((i - 1) / n), barrel(V(i / n)) - barrel(V((i - 1) / n)))) }
	grid(parts, F, n, n, (s, t) => { const u = U(s), v = V(t); return [u, Math.max(barrel(v), cross(u)), v] }, (p, i, j) => [p[0], lv[j]], STONES, [c, 1.8, MID], W, (p, s) => 1 - 0.28 * Math.exp(-Math.abs(s[2]) / 0.12), (p, i) => [p[2], lu[i], cross(p[0]) - barrel(p[2])])
	floor(parts, F, x, x + W, W); wall(parts, F, x, x + W, W - 1.56, 2.75, 0.85, IN, W); wall(parts, F, x, x + W, W - 1.3, 2.9, 0.85, BACK, W, open)
}
// rough blocks in courses, wedges and tiles, drawn from metres along (x) and across (y) the courses
function masonry() {
	const m = new THREE.MeshStandardMaterial({ roughness: 0.88, envMapIntensity: 0.4 }), lamp = { value: 0.5 }
	const C = h => { const k = new THREE.Color(h); return `vec3(${k.r.toFixed(4)}, ${k.g.toFixed(4)}, ${k.b.toFixed(4)})` }
	m.onBeforeCompile = sh => {
		sh.uniforms.aiLamp = lamp
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aUv2; attribute vec4 aInfo; varying vec2 aiA, aiB; varying vec4 aiI;').replace('#include <begin_vertex>', '#include <begin_vertex>\naiA = uv; aiB = aUv2; aiI = aInfo;')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
			uniform float aiLamp; varying vec2 aiA, aiB; varying vec4 aiI;
			float aiH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
			float aiN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(aiH(i), aiH(i + vec2(1.0, 0.0)), f.x), mix(aiH(i + vec2(0.0, 1.0)), aiH(i + 1.0), f.x), f.y); }
			// x: height above the joint in metres, y: this stone's number, z: 1 in a joint
			vec3 aiStone(vec2 p, float kind) {
				if (kind > 0.5 && kind < 1.5) { vec2 q = mat2(0.7071, 0.7071, -0.7071, 0.7071) * p / 0.075, f = fract(q); float e = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)) * 0.075, j = 1.0 - smoothstep(0.002, 0.008, e); return vec3(0.004 * (1.0 - j), aiH(floor(q)), j); }
				vec2 w = p + 0.011 * (vec2(aiN(p * 17.0), aiN(p * 17.0 + 31.0)) - 0.5) * 2.0 + 0.006 * (vec2(aiN(p * 41.0), aiN(p * 41.0 + 7.0)) - 0.5) * 2.0; float row, k, e;
				if (kind > 1.5) { row = floor(w.y / 0.17); k = 0.0; e = min(w.y - row * 0.17, (row + 1.0) * 0.17 - w.y); e = min(e, min(p.x, 0.335 - p.x) + 0.006); }
				else { row = floor(w.y / 0.168); float l = 0.29 + 0.2 * aiH(vec2(row, 3.0)), x = w.x / l + aiH(vec2(row, 9.0)); k = floor(x); e = min(min(w.y - row * 0.168, (row + 1.0) * 0.168 - w.y), min(x - k, k + 1.0 - x) * l); }
				float j = 1.0 - smoothstep(0.004, 0.02, e); return vec3(0.016 * (1.0 - j) + 0.006 * aiN(p * 38.0) + 0.009 * aiN(p * 13.0), aiH(vec2(row, k + 17.0)), j);
			}`)
			.replace('#include <color_fragment>', `#include <color_fragment>
			vec2 aiP = aiI.w > 0.0 ? aiB : aiA; vec2 aiX = dFdx(aiA), aiY = dFdy(aiA); if (aiI.w > 0.0) { aiX = dFdx(aiB); aiY = dFdy(aiB); }
			vec3 aiS = aiStone(aiP, aiI.x); float aiFar = clamp(0.012 / max(length(aiX) + length(aiY), 1e-5), 0.0, 1.0);
			{
				vec3 c = aiI.x > 0.5 && aiI.x < 1.5 ? mix(${C(0xa08a66)}, ${C(0xb8a078)}, aiS.y) : aiS.y < 0.3 ? mix(${C(0xa8957a)}, ${C(0xb59d78)}, aiS.y / 0.3) : aiS.y < 0.8 ? mix(${C(0xb99c70)}, ${C(0xc9ab7c)}, (aiS.y - 0.3) * 2.0) : ${C(0xcfb58a)};
				c *= 0.84 + 0.3 * aiN(aiP * 9.0) * aiFar + 0.15 * (1.0 - aiFar) + 0.12 * (aiN(aiP * 1.3) - 0.5); c = mix(c, (aiI.x > 0.5 && aiI.x < 1.5 ? ${C(0x77664c)} : ${C(0x9c8868)}), max(aiS.z * (0.35 + 0.45 * aiFar), aiI.x > 0.5 ? 0.0 : 0.75 * smoothstep(0.62, 0.76, aiN(aiP * 5.0 + 3.0) * 0.75 + aiN(aiP * 23.0) * 0.25))); c *= 0.86;
				diffuseColor.rgb = c * aiI.y;
			}`)
			.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
			{
				float hx = aiStone(aiP + aiX, aiI.x).x - aiS.x, hy = aiStone(aiP + aiY, aiI.x).x - aiS.x; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
				if (abs(det) > 1e-12) normal = normalize(abs(det) * normal - sign(det) * (hx * r1 + hy * r2) * aiFar);
			}`)
			.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
			totalEmissiveRadiance += diffuseColor.rgb * ${C(0xffd08a)} * aiI.z * aiLamp;`)
	}
	return { m, lamp }
}
