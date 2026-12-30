// The goods and dummies in the windows of Nizami Street as real things (layout: shopWindowsCore.mjs), for the windows
// close by; further off, and on phones, the glass paints flat ones (nizami.mjs). The rooms behind the glass are not built,
// so a wall of the house stands where the goods should: they are drawn at their true place on the screen but at the depth
// of their pane, and cut off at its edges, so what is in front of the glass still hides them. They reflect as the glass does.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { goods, DUMMIES, isDoor } from './shopWindowsCore.mjs?v=1'
import { pose, apply } from './peopleCore.mjs?v=1'

export const REACH = 34 // m, as a 50° lens sees them

// ---------- models: colours of their own, or A / C: the thing's first or second colour, times how light ----------
const own = (g, hex, dye = 0, k = 1) => {
	const n = g.attributes.position.count, c = new THREE.Color(hex), t = new Float32Array(n * 4) // as seen, not linear: the glass squares them
	c.getRGB(c, THREE.SRGBColorSpace); for (let i = 0; i < n; i++) t.set([c.r * k, c.g * k, c.b * k, dye], i * 4)
	for (const key of Object.keys(g.attributes)) if (key !== 'position' && key !== 'normal') g.deleteAttribute(key)
	g.setAttribute('tint', new THREE.BufferAttribute(t, 4)); return g
}
const A = (g, k) => own(g, 0xffffff, 1, k), C = (g, k) => own(g, 0xffffff, 2, k)
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z) // stands on y
const turned = (P, n = 16) => new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), n)
const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1, n = 10) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)).scale(sx, sy, sz).translate(x, y, z)
const rod = (P, r, n = 12, k = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p))), n, r, k)
const ring = (R, r, x, y, z, n = 18) => new THREE.TorusGeometry(R, r, 6, n).translate(x, y, z)
// rings of points one after another, closed at both ends
function loft(rings) {
	const m = rings[0].length, pos = rings.flat(2), idx = [], g = new THREE.BufferGeometry()
	for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; idx.push(a, a + m, b, b, a + m, b + m) }
	for (const [i, s] of [[0, 1], [rings.length - 1, -1]]) for (let j = 1; j + 1 < m; j++) idx.push(i * m, ...(s > 0 ? [i * m + j, i * m + j + 1] : [i * m + j + 1, i * m + j]))
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g
}
// a shoe, toe towards the street: [z, half width, sole's height, upper's height] from heel to toe
function shoe(P, m = 14) {
	const at = lift => P.map(([z, w, y, h]) => Array.from({ length: m }, (_, j) => { const a = j / m * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); return [Math.sign(c) * Math.abs(c) ** 0.8 * w, y + (s > 0 ? h * s ** 0.75 : -lift * 0.35), z] }))
	return loft(at(0.01))
}
const sole = (P, t) => loft(P.map(([z, w, y]) => [[-w * 1.06, y - t, z], [w * 1.06, y - t, z], [w * 1.06, y + 0.002, z], [-w * 1.06, y + 0.002, z]]))
const FLAT = [[-0.13, 0.018, 0.03, 0.05], [-0.122, 0.03, 0.03, 0.075], [-0.09, 0.036, 0.03, 0.085], [-0.045, 0.034, 0.028, 0.09], [0, 0.034, 0.026, 0.078], [0.05, 0.041, 0.024, 0.055], [0.1, 0.04, 0.024, 0.042], [0.135, 0.028, 0.026, 0.032], [0.15, 0.01, 0.028, 0.018]]
const PUMP = [[-0.112, 0.014, 0.095, 0.04], [-0.105, 0.025, 0.094, 0.052], [-0.07, 0.029, 0.086, 0.042], [-0.02, 0.026, 0.058, 0.028], [0.03, 0.033, 0.024, 0.026], [0.07, 0.036, 0.014, 0.036], [0.105, 0.027, 0.013, 0.028], [0.135, 0.007, 0.014, 0.012]]
function garment() { // on its hanger, seen from the front; shoulders at the top, folds down it
	const n = 9, rings = [[0, 0.05, 0.012], [-0.03, 0.12, 0.022], [-0.07, 0.2, 0.03], [-0.16, 0.215, 0.032], [-0.4, 0.2, 0.03], [-0.62, 0.21, 0.034], [-0.72, 0.215, 0.036]]
	return loft(rings.map(([y, w, d]) => Array.from({ length: n * 2 }, (_, j) => { const a = j / (n * 2) * Math.PI * 2; return [Math.cos(a) * w, y, Math.sin(a) * d * (1 + 0.35 * Math.sin(a * 5) * Math.min(1, -y * 2))] })))
}
const MODELS = {
	block: () => [A(box(1, 1, 1))],
	rail: () => [own(rod([[-0.5, 1.56, 0], [0, 1.56, 0], [0.5, 1.56, 0]], 0.013, 2), 0xb9b9b5), ...[-0.5, 0.5].flatMap(x => [own(box(0.012, 1.56, 0.024, x), 0xb9b9b5), own(box(0.014, 0.03, 0.46, x), 0xa5a5a0)])],
	garment: () => [A(garment()), own(rod([[0, 0, 0], [0, 0.05, 0], [0.018, 0.075, 0], [0, 0.09, 0]], 0.003, 6, 4), 0xc8c8c4)],
	bag: () => [A(loft([[0, 0.15, 0.055], [0.02, 0.165, 0.065], [0.12, 0.158, 0.058], [0.2, 0.142, 0.04], [0.225, 0.134, 0.02]].map(([y, w, d]) => Array.from({ length: 20 }, (_, j) => { const a = j / 20 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.4 * w, y, Math.sign(s) * Math.abs(s) ** 0.5 * d] })))), A(box(0.2, 0.1, 0.012, 0, 0.12, 0.052).rotateX(-0.08), 0.86), own(box(0.035, 0.022, 0.012, 0, 0.125, 0.064), 0xe0b860), ...[-0.022, 0.022].map(z => A(rod([[-0.085, 0.2, z], [-0.075, 0.3, z * 0.6], [0, 0.35, z * 0.4], [0.075, 0.3, z * 0.6], [0.085, 0.2, z]], 0.006, 16, 5), 0.75))],
	shoe: () => [A(shoe(FLAT)), C(sole(FLAT, 0.014)), C(box(0.062, 0.022, 0.07, 0, 0, -0.09)), own(ball(0.026, 0, 0.112, -0.062, 1, 0.22, 1.7), 0x2a211b), ...[0, 1, 2].map(i => own(box(0.034 - i * 0.004, 0.004, 0.005, 0, 0.1 - i * 0.012, 0.004 + i * 0.018), 0xcfc6b4))],
	heel: () => [A(shoe(PUMP)), C(sole(PUMP, 0.006)), A(new THREE.CylinderGeometry(0.014, 0.0055, 0.09, 8).translate(0, 0.045, -0.092), 0.8), own(ball(0.02, 0, 0.116, -0.055, 1.05, 0.2, 2.2), 0xc7a98a)],
	bust: () => [A(turned([[0.07, 0], [0.075, 0.012], [0.03, 0.03], [0.028, 0.05], [0.085, 0.09], [0.098, 0.14], [0.085, 0.19], [0.045, 0.225], [0.036, 0.27], [0.03, 0.29], [0, 0.295]], 20).scale(1, 1, 0.62)), C(ring(0.056, 0.0032, 0, 0, 0, 26).scale(1, 1.25, 1).rotateX(-0.42).translate(0, 0.185, 0.046), 1.25), C(ball(0.011, 0, 0.118, 0.066, 1, 1.4, 0.7, 8), 1.4), C(ring(0.037, 0.0022, 0, 0, 0, 20).rotateX(Math.PI / 2 - 0.15).scale(1, 1, 0.8).translate(0, 0.245, 0.004), 1.2)],
	ring: () => [A(box(0.062, 0.028, 0.055)), A(box(0.062, 0.05, 0.008, 0, 0.026, -0.03).rotateX(-0.12), 0.9), own(box(0.05, 0.004, 0.044, 0, 0.0265), 0xe9e2d6), C(ring(0.0125, 0.0022, 0, 0.039, 0), 1.3), own(ball(0.0052, 0, 0.054, 0, 1, 1, 1, 6), 0xffffff, 0, 1.6)],
	bangle: () => [A(turned([[0.032, 0], [0.034, 0.01], [0.02, 0.02], [0.019, 0.09], [0, 0.093]])), C(ring(0.026, 0.0036, 0, 0, 0).rotateX(Math.PI / 2 - 0.2).translate(0, 0.045, 0), 1.25), C(ring(0.026, 0.0028, 0, 0, 0).rotateX(Math.PI / 2 + 0.15).translate(0, 0.065, 0), 1.25)],
	carton: () => [A(box(1, 1, 1)), C(box(1.002, 0.22, 1.004, 0, 0.12)), C(box(0.6, 0.1, 1.01, 0, 0.62), 0.8)],
	bottle: () => [A(turned([[0, 0], [0.032, 0], [0.034, 0.008], [0.034, 0.13], [0.026, 0.15], [0.012, 0.158], [0.012, 0.17]])), C(turned([[0.0345, 0.035], [0.0348, 0.036], [0.0348, 0.105], [0.0345, 0.106]])), own(turned([[0.016, 0.166], [0.016, 0.195], [0.013, 0.198], [0, 0.198]], 12), 0xf0f0ee)],
	flacon: () => [A(box(0.066, 0.085, 0.034)), A(box(0.05, 0.012, 0.026, 0, 0.085), 1.1), own(new THREE.CylinderGeometry(0.011, 0.011, 0.02, 10).translate(0, 0.106, 0), 0xd8b45a), C(new THREE.CylinderGeometry(0.018, 0.02, 0.034, 12).translate(0, 0.132, 0)), C(box(0.036, 0.03, 0.036, 0, 0.026), 0.95)],
	glasses: () => [own(turned([[0.03, 0], [0.03, 0.006], [0.005, 0.01], [0.005, 0.085]], 12), 0xd8d6d0), ...[-1, 1].flatMap(e => [A(new THREE.TorusGeometry(0.025, 0.0036, 6, 20).scale(1.12, 0.86, 1).translate(e * 0.034, 0.1, 0.03)), C(new THREE.CircleGeometry(0.024, 16).scale(1.12, 0.86, 1).translate(e * 0.034, 0.1, 0.0295)), A(rod([[e * 0.062, 0.108, 0.029], [e * 0.066, 0.108, -0.04], [e * 0.064, 0.102, -0.085], [e * 0.062, 0.08, -0.108]], 0.0028, 10, 5))]), A(rod([[-0.008, 0.104, 0.031], [0, 0.109, 0.034], [0.008, 0.104, 0.031]], 0.0028, 6, 5))],
	book: () => [A(box(1, 1, 1)), own(box(0.86, 0.86, 0.02, 0, 0.07, -0.495), 0xefe8d8)],
	cover: () => { const lean = g => g.rotateX(-0.22).translate(0, 0, 0.02); return [A(lean(box(0.165, 0.24, 0.022))), own(lean(box(0.158, 0.232, 0.016, 0.005, 0.004, -0.001)), 0xefe8d8), C(lean(box(0.12, 0.09, 0.003, 0, 0.115, 0.012))), own(lean(box(0.11, 0.016, 0.003, 0, 0.066, 0.012)), 0xf4efe2), own(lean(box(0.07, 0.009, 0.003, 0, 0.035, 0.012)), 0xf4efe2), own(box(0.09, 0.1, 0.006, 0, 0, -0.06).rotateX(0.3), 0x6b4a2f)] },
	table: () => [A(new THREE.CylinderGeometry(0.36, 0.35, 0.032, 28).translate(0, 0.745, 0)), own(new THREE.CylinderGeometry(0.028, 0.028, 0.72, 10).translate(0, 0.37, 0), 0x1c1b1b), own(turned([[0.23, 0], [0.23, 0.012], [0.05, 0.035], [0.03, 0.06]], 20), 0x1c1b1b)],
	chair: () => [A(box(0.4, 0.05, 0.39, 0, 0.43)), A(box(0.38, 0.27, 0.03, 0, 0.6, -0.19).rotateX(-0.06)), ...[[-0.17, 0.16], [0.17, 0.16]].map(([x, z]) => own(box(0.028, 0.43, 0.028, x, 0, z), 0x3a2618)), ...[-0.17, 0.17].map(x => own(box(0.028, 0.88, 0.028, x, 0, -0.185), 0x3a2618))],
	lamp: () => [A(turned([[0.17, 0], [0.165, 0.03], [0.11, 0.12], [0.035, 0.17], [0.02, 0.2]], 20)), own(ball(0.05, 0, 0.035, 0), 0xffe2b0, 0, 2), own(new THREE.CylinderGeometry(0.005, 0.005, 1.5, 5).translate(0, 0.94, 0), 0x151515)],
	cup: () => [own(turned([[0, 0], [0.055, 0.004], [0.072, 0.012], [0.07, 0.015], [0.03, 0.008]], 18), 0xf4f1ea), own(turned([[0.02, 0.008], [0.03, 0.02], [0.038, 0.06], [0.036, 0.061], [0.028, 0.022]], 18), 0xf7f4ee), own(new THREE.CircleGeometry(0.034, 14).rotateX(-Math.PI / 2).translate(0, 0.053, 0), 0x3a1d0e), own(ring(0.015, 0.0035, 0.048, 0.037, 0, 12), 0xf4f1ea)],
	vase: () => [A(turned([[0, 0], [0.045, 0], [0.05, 0.01], [0.082, 0.09], [0.078, 0.15], [0.04, 0.22], [0.034, 0.26], [0.046, 0.285], [0.042, 0.287], [0.03, 0.262]], 22))],
	pot: () => [A(turned([[0, 0], [0.095, 0], [0.105, 0.01], [0.108, 0.1], [0.112, 0.104]], 24)), A(turned([[0.112, 0.105], [0.09, 0.122], [0.03, 0.138], [0, 0.14]], 24), 0.92), own(ball(0.016, 0, 0.152, 0), 0x2b2522), ...[-1, 1].map(e => own(rod([[e * 0.104, 0.075, -0.03], [e * 0.14, 0.08, 0], [e * 0.104, 0.075, 0.03]], 0.008, 8, 6), 0x2b2522))],
	plates: () => [...[0, 1, 2, 3, 4].map(i => (i % 2 ? C : A)(turned([[0, 0], [0.06, 0], [0.115, 0.016], [0.114, 0.02], [0.058, 0.006]], 26).translate(0, i * 0.012, -0.0))), A(turned([[0, 0], [0.06, 0], [0.12, 0.014], [0.118, 0.018], [0.06, 0.006], [0, 0.006]], 26).rotateX(Math.PI / 2 - 0.2).translate(0, 0.12, -0.12)), C(ring(0.085, 0.004, 0, 0, 0, 26).rotateX(-0.2).translate(0, 0.122, -0.105))],
	cushion: () => { const g = new THREE.SphereGeometry(1, 20, 14), p = g.attributes.position, f = v => Math.sign(v) * Math.abs(v) ** 0.45; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, f(x) * 0.19, f(y) * 0.19, p.getZ(i) * 0.075) } g.computeVertexNormals(); return [A(g.rotateX(-0.28).translate(0, 0.185, 0)), C(rod([[-0.1, 0.06, 0.058], [0, 0.18, 0.082], [0.1, 0.32, 0.018]], 0.004, 8, 4))] },
	bouquet: () => { const L = [C(turned([[0, 0], [0.085, 0], [0.105, 0.24], [0.112, 0.245], [0.1, 0.236]], 18))]; for (let i = 0; i < 19; i++) { const r = 0.155 * Math.sqrt((i + 0.4) / 19), a = i * 2.4, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.46 - r * 0.75 + 0.02 * (i % 3); L.push(A(ball(0.031, x, y, z, 1, 0.78, 1, 7), 0.82 + 0.09 * (i % 3)), A(ball(0.017, x, y + 0.016, z, 1, 0.8, 1, 5), 0.6), own(rod([[x * 0.4, 0.22, z * 0.4], [x * 0.75, 0.33, z * 0.75], [x, y - 0.02, z]], 0.0035, 4, 3), 0x4f7a38)) } for (let i = 0; i < 12; i++) { const a = i * 0.55, r = 0.13 + 0.03 * (i % 2); L.push(own(ball(0.045, Math.cos(a) * r, 0.3 + 0.03 * (i % 3), Math.sin(a) * r, 1, 0.3, 0.55, 6), [0x3f6b2e, 0x588a3c, 0x33582a][i % 3])) } return L },
}
// ---------- shop dummies: the bodies and clothes of the city's people, without hair, bags or faces ----------
const STAND = {
	contra: { hips: [0, 4, 3], spine: [0, -2, -3], chest: [-1, -4, -1], head: [0, 14, 0], 'thigh.l': [-10, 0, -2], 'shin.l': [16, 0, 0], 'foot.l': [-6, 8, 0], 'foot.r': [0, -8, 0], 'arm.l': [6, 0, 5], 'fore.l': [-16, 0, 0], 'arm.r': [-6, 0, -5], 'fore.r': [-24, 0, 0] },
	hip: { hips: [0, -5, -3], spine: [0, 3, 3], chest: [-1, 4, 1], head: [-2, -16, 0], 'thigh.r': [-9, 0, 3], 'shin.r': [14, 0, 0], 'foot.r': [-5, -10, 0], 'foot.l': [0, 8, 0], 'arm.l': [12, 0, 26], 'fore.l': [-46, 0, -62], 'arm.r': [-4, 0, -4], 'fore.r': [-14, 0, 0] },
	pocket: { hips: [0, 0, 2], spine: [0, 0, -2], chest: [-2, 2, 0], head: [-2, -8, 0], 'thigh.l': [-6, 0, 3], 'shin.l': [9, 0, 0], 'foot.l': [-3, 9, 0], 'foot.r': [0, -9, 0], 'arm.l': [14, 0, 9], 'fore.l': [-30, 0, -12], 'arm.r': [14, 0, -9], 'fore.r': [-30, 0, 12] },
}
function dummy(p, stand) {
	const l = p.levels[0], M = pose(p, STAND[stand]), P = l.position.array, Q = l.normal.array, B = l.bone.array, W = l.weight.array, T = l.color.array, n = P.length / 4, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), tint = new Float32Array(n * 4)
	for (let i = 0; i < n; i++) {
		const v = [0, 1, 2].map(k => p.min[k] + P[i * 4 + k] / 65535 * p.size[k]), m = new Array(12).fill(0); let sum = 0
		for (let b = 0; b < 4; b++) { const w = W[i * 4 + b] / 255; sum += w; if (w) M[B[i * 4 + b]].forEach((x, k) => { m[k] += x * w }) }
		pos.set(apply(m.map(x => x / sum), v), i * 3); const N = [0, 1, 2].map(r => m[r * 4] * Q[i * 4] + m[r * 4 + 1] * Q[i * 4 + 1] + m[r * 4 + 2] * Q[i * 4 + 2]), L = Math.hypot(...N) || 1; nor.set(N.map(x => x / L), i * 3)
		const slot = T[i * 4 + 3], ao = (T[i * 4] + T[i * 4 + 1] + T[i * 4 + 2]) / 3 / 255 * 1.6, k = slot === 5 || slot === 0 ? 0.86 + 0.14 * Math.min(1, ao) : 0.45 + 0.55 * Math.min(1, ao); tint.set(slot === 1 ? [k, k, k, 1] : slot === 2 ? [k, k, k, 2] : slot === 3 ? [0.16 * k, 0.13 * k, 0.12 * k, 0] : [0.93 * k, 0.91 * k, 0.88 * k, 0], i * 4)
	}
	const I = l.index.array, idx = []; for (let i = 0; i < I.length; i += 3) { const s = T[I[i] * 4 + 3]; if (s !== 4 && s !== 6 && s !== 7) idx.push(I[i], I[i + 1], I[i + 2]) }
	const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('tint', new THREE.BufferAttribute(tint, 4)); g.setIndex(idx)
	return mergeGeometries([g.translate(0, 0.012, 0), own(turned([[0.17, 0], [0.17, 0.008], [0.165, 0.012], [0, 0.012]], 24), 0xb4b4b0)])
}

function material(uGlow, uView) {
	const m = new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 0.06, metalness: 0, envMapIntensity: 0.55, side: THREE.DoubleSide }) // the glass, lit through by the goods
	m.onBeforeCompile = sh => {
		sh.uniforms.uGlow = uGlow; sh.uniforms.uView = uView
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tint; attribute vec3 aO, aA, aC; attribute vec4 aR; attribute vec2 aY; varying vec3 vG, vL, vE; varying vec4 vF; varying vec3 vNo; flat varying vec3 vPane; flat varying float vFar;')
			.replace('#include <project_vertex>', `#include <project_vertex>
			{
				vec3 W = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz, r = vec3(aR.x, 0.0, aR.y), n = vec3(-aR.y, 0.0, aR.x), a = W - aO, e = cameraPosition - aO;
				vL = vec3(dot(a, r), a.y, dot(a, n)); vE = vec3(dot(e, r), e.y, dot(e, n)); vF = vec4(aR.z, aY, 0.0);
				vec3 N = mat3(modelMatrix) * mat3(instanceMatrix) * (normal / vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)));
				vNo = vec3(dot(N, r), N.y, dot(N, n)); vG = tint.rgb * (tint.a < 0.5 ? vec3(1.0) : tint.a < 1.5 ? aA : aC);
				vPane = mat3(viewMatrix) * n; vFar = dot((viewMatrix * vec4(aO, 1.0)).xyz, vPane);
			}`)
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow; uniform vec4 uView; uniform mat4 projectionMatrix; varying vec3 vG, vL, vE; varying vec4 vF; varying vec3 vNo; flat varying vec3 vPane; flat varying float vFar;')
			.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
			vec2 pane = vE.xy + (vL.xy - vE.xy) * (vE.z / (vE.z - vL.z)); if (pane.x < 0.0 || pane.x > vF.x || pane.y < vF.y || pane.y > vF.z) discard;
			{ // the depth of the pane at this pixel, the same sum for everything in the window, and a little of its own to sort by
				vec2 at = (gl_FragCoord.xy - uView.xy) / uView.zw * 2.0 - 1.0; vec3 ray = vec3((at.x + projectionMatrix[2][0]) / projectionMatrix[0][0], (at.y + projectionMatrix[2][1]) / projectionMatrix[1][1], -1.0);
				float t = vFar / dot(ray, vPane); gl_FragDepth = projectionMatrix[3][2] / t - projectionMatrix[2][2] + 0.004 * gl_FragCoord.z;
			}`)
			.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vPane);')
			.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
			{ // the ceiling's lamps from above, the street from in front, darker towards the floor and the back
				vec3 N = normalize(vNo) * (gl_FrontFacing ? 1.0 : -1.0), S = normalize(vec3(0.35, 0.8, 0.5)), V = normalize(vE - vL); float l = 0.46 + 0.3 * max(0.0, dot(N, S)) + 0.2 * N.y + 0.14 * max(0.0, N.z);
				vec3 c = vG * l * 1.38 * (0.8 + 0.2 * smoothstep(0.2, 1.7, vL.y)) * mix(1.0, 0.72, clamp(-vL.z / 5.0, 0.0, 1.0)); c += 0.1 * pow(max(0.0, dot(N, normalize(S + V))), 40.0);
				totalEmissiveRadiance += c * c * uGlow * vec3(1.0, 0.96, 0.9);
			}`)
	}
	return m
}

// panes: [{ F (the wall's frame, nizami.mjs), x0, x1, y0, y1, z, kind, own }]; uGlow: the shops' light
// -> { group, uNear, people(who), update(camera) }: uNear: how near (m) windows have real goods, [goods, dummies]
export function buildShopWindows(panes, uGlow) {
	const group = new THREE.Group(), uNear = { value: new THREE.Vector2() }, nets = {}, M = new THREE.Matrix4(), T = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), rgb = hex => { c.setHex(hex).getRGB(c, THREE.SRGBColorSpace); return [c.r, c.g, c.b] }
	group.name = 'shop windows'; group.visible = false
	const all = panes.map(p => ({ ...p, w: p.x1 - p.x0, o: new THREE.Vector3(p.x0, 0, p.z).applyMatrix4(p.F.m) })).filter(p => !isDoor(p.w, p.y0)), uView = { value: new THREE.Vector4(0, 0, 1, 1) }, mat = material(uGlow, uView); mat.defines = { ...mat.defines, TERRAIN_OFF: '' } // (terrain.mjs' terrainMode sees only what is there from the start)
	mat.customProgramCacheKey = () => 'shop-windows'
	const fill = p => { // worked out when one first comes near
		p.things = goods(p.kind, p.w, p.y0, p.own).map(g => ({ m: g.m, at: M.copy(p.F.m).multiply(T.compose(new THREE.Vector3(p.x0 + g.x, g.y, p.z - g.b), q.setFromAxisAngle(up, g.turn), new THREE.Vector3(...(g.s.length ? g.s : [g.s, g.s, g.s])))).toArray(), a: rgb(g.a), c: rgb(g.c) })); return p.things
	}
	const SIZE = { aO: 3, aR: 4, aY: 2, aA: 3, aC: 3 }
	function net(name, n) { // room for n of a model
		const old = nets[name]; if (old && old.instanceMatrix.count >= n) return old
		const base = old ? old.geometry : mergeGeometries(MODELS[name]()), g = new THREE.BufferGeometry(), cap = Math.ceil(n * 1.5) + 4; for (const k of ['position', 'normal', 'tint']) g.setAttribute(k, base.attributes[k]); g.setIndex(base.index)
		for (const k in SIZE) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(cap * SIZE[k]), SIZE[k]).setUsage(THREE.DynamicDrawUsage))
		if (old) { group.remove(old); old.geometry.dispose(); old.dispose() }
		const m = new THREE.InstancedMesh(g, mat, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.onBeforeRender = r => { r.getCurrentViewport(uView.value) }; m.name = 'window-' + name; group.add(m); return nets[name] = m
	}
	let dummies = false, was = null, list = []
	return {
		group, uNear, material: mat, get shown() { return list.length },
		people(who) { // once they are loaded: their clothes on the dummies
			if (dummies) return
			const L = DUMMIES.map(([name, stand]) => { const w = who.find(w => w.name === name) || who.find(w => !w.child); return w?.person && dummy(w.person, stand) }); if (L.some(g => !g)) return
			L.forEach((g, i) => { MODELS['dummy' + i] = () => [g] }); dummies = true; was = null
		},
		update(camera) {
			const reach = camera.reversedDepth ? REACH / (Math.tan(camera.fov * Math.PI / 360) / 0.466) : 0, p = camera.position // needs the depth it is worked out for
			uNear.value.set(reach, dummies ? reach : 0); if (was && was.reach === reach && was.p.distanceToSquared(p) < 0.04) return
			was = { reach, p: p.clone() }
			const next = all.filter(w => (w.kind !== 'clothes' || dummies) && w.o.distanceTo(p) < reach && (p.x - w.o.x) * -w.F.r[1] + (p.z - w.o.z) * w.F.r[0] > 0.02)
			if (next.length === list.length && next.every((w, i) => w === list[i])) return
			list = next; group.visible = list.length > 0; const by = {}
			for (const w of list) for (const t of w.things || fill(w)) (by[t.m] ||= []).push([t, w])
			for (const k in nets) if (!by[k]) nets[k].visible = false
			for (const k in by) {
				const L = by[k], m = net(k, L.length), a = m.geometry.attributes; m.visible = true; m.count = L.length
				L.forEach(([t, w], i) => { m.instanceMatrix.array.set(t.at, i * 16); a.aO.array.set([w.o.x, w.o.y, w.o.z], i * 3); a.aR.array.set([w.F.r[0], w.F.r[1], w.w, 0], i * 4); a.aY.array.set([w.y0, w.y1], i * 2); a.aA.array.set(t.a, i * 3); a.aC.array.set(t.c, i * 3) })
				m.instanceMatrix.needsUpdate = true; for (const key in SIZE) a[key].needsUpdate = true
			}
		},
	}
}
