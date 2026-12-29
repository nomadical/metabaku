// The black press kiosk with a dome in the middle of Rəsul Rza (place, size and source: wingedHouseCore.mjs): shutter down
// as in the photo, bulbs round it, a drinks fridge in the lower box beside it.
import * as THREE from 'three'
import { KIOSK as Q, kioskAt } from './wingedHouseCore.mjs?v=1'
import { strip, SKIN } from './reliefKitCore.mjs?v=1'
import { builder, finish, curve, tube, CARVED, PAINTED, GLOWING, METAL } from './reliefKit.mjs?v=2'
import { sheet, lathe } from './xaqani.mjs?v=1'

const S = SKIN, BLACK = 0x1b1e1d, SOFT = 0x272b29, GREEN = 0x15584c, W = Q.w, D = S - Q.d, T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z)
const rnd = (a, b = 0) => { const v = Math.sin(a * 91.7 + b * 12.9898) * 43758.5453; return v - Math.floor(v) }
export const FRONT = [kioskAt(-W / 2, Q.d / 2 - S), kioskAt(W / 2, Q.d / 2 - S)] // the line its front is laid out on, S behind it

// sign(x0, x1, y0, y1, z, name, look): lettering on its front (nizami.mjs) -> reliefKit.mjs' finish()
export function buildPressKiosk({ at, y, sign }) {
	const line = strip([FRONT], 0.02), near = builder(line), far = builder(line, false); draw(near, sign); draw(far, () => {})
	const k = finish(line, { near, far, panes: [[2, 2.01, 1, 1.01, 0.02, 1, 2, 2.01, 1, 1.01]], at, y, wash: [0, 0, 6], deep: -10 }); k.group.name = 'press-kiosk'; return k // it stands free: lit all round
}
function crest(G, x0, x1, y, z, turn = 0) { // a wavy board with a shell on every wave, along the edge of the roof
	const L = x1 - x0, n = Math.max(1, Math.round(L / 1.3)), m = n * (G.fine ? 16 : 6), h = i => 0.07 + 0.13 * Math.pow(Math.abs(Math.cos(Math.PI * i / m * n)), 3), row = (f, zz) => Array.from({ length: m + 1 }, (_, i) => [x0 + L * i / m, y + f(i), zz])
	const put = () => { G.as(PAINTED, BLACK, 1.15); sheet(G, row(() => 0, z), row(h, z), [0, 0, 1]); sheet(G, row(() => 0, z - 0.05), row(h, z - 0.05), [0, 0, -1]); sheet(G, row(h, z), row(h, z - 0.05), [0, 1, 0]); if (G.fine) for (let i = 0; i <= n; i++) { const x = Math.min(x1 - 0.13, Math.max(x0 + 0.13, x0 + L * i / n)); for (let k = -3; k < 4; k++) G.geo(new THREE.SphereGeometry(1, 6, 4).scale(0.018, 0.075, 0.018).translate(0, 0.075, 0).rotateZ(-k * 0.38).translate(x, y + 0.03, z + 0.012)); G.geo(new THREE.SphereGeometry(0.03, 8, 6).translate(x, y + 0.03, z + 0.02)) } }
	turn ? G.at(turn, put) : put()
}
function draw(G, sign) {
	const near = G.fine, B = (x0, x1, y0, y1, z0, z1, hex, light = 1, kind = PAINTED) => { G.as(kind, hex, light); G.box(x0, x1, y0, y1, z0, z1); G.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1]) }, M = Q.main
	// two boxes, the right one a little lower and set back
	B(0, M, -0.5, Q.eaves, D, S - 0.12, BLACK); B(M, W, -0.5, Q.eaves - 0.12, D + 0.15, S - 0.75, BLACK)
	for (const x of [0, 1.0, M - 0.1]) B(x, x + 0.1, -0.3, Q.eaves, S - 0.14, S - 0.02, SOFT)
	B(0, 1.05, 0, 0.32, S - 0.14, S - 0.04, SOFT); for (const z of [D, (D + S) / 2]) B(-0.03, 0.03, 0, Q.eaves, z, z + 0.09, SOFT)
	if (near) for (let i = 0; i < 9; i++) { G.as(PAINTED, SOFT); G.box(-0.012, 0.012, 0.3 + i * 0.3, 0.32 + i * 0.3, D + 0.1, S - 0.14); G.box(0.3, M - 0.3, 0.3 + i * 0.3, 0.32 + i * 0.3, D - 0.015, D + 0.01) }
	// the eaves: a green strip, a moulding, a crest on every side
	for (const [x0, x1, y, z0, z1] of [[-0.14, M + 0.06, Q.eaves, D - 0.14, S + 0.12], [M + 0.06, W + 0.12, Q.eaves - 0.12, D + 0.02, S - 0.5]]) {
		const P = [[0, 0], [0.02, 0.05], [0.02, 0.12], ...curve(0.03, 0.13, 0.1, 0.23, -1, 4), [0.12, 0.25], [0.12, 0.33]], ring = ([o, h]) => [[x0 - o, y + h, z1 + o], [x1 + o, y + h, z1 + o], [x1 + o, y + h, z0 - o], [x0 - o, y + h, z0 - o], [x0 - o, y + h, z1 + o]], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
		for (let j = 1; j < P.length; j++) { G.as(PAINTED, j === 2 ? GREEN : BLACK, j > 3 ? 1.2 : 1); const a = ring(P[j - 1]), b = ring(P[j]), N = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]]; for (let i = 0; i < 4; i++) sheet(G, [a[i], a[i + 1]], [b[i], b[i + 1]], N[i]) }
		G.as(PAINTED, BLACK); G.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, -1, 0]); G.as(PAINTED, SOFT); G.quad([x0 - 0.12, y + 0.33, z0 - 0.12], [x1 + 0.12, y + 0.33, z0 - 0.12], [x1 + 0.12, y + 0.33, z1 + 0.12], [x0 - 0.12, y + 0.33, z1 + 0.12], [0, 1, 0])
		const w = (x1 - x0) / 2 + 0.12, d = (z1 - z0) / 2 + 0.12; for (const [turn, l, e] of [[0, w, d], [Math.PI, w, d], [Math.PI / 2, d, w], [-Math.PI / 2, d, w]]) crest(G, -l, l, 0, e, T(cx, y + 0.33, cz).multiply(new THREE.Matrix4().makeRotationY(turn)))
	}
	{ // the dome on its eight-sided drum: vents, a crown of points, ribs, a spike
		const cx = M * 0.5 + 0.25, cz = (D + S) / 2, y0 = Q.eaves + 0.33, n = near ? 32 : 8, H = Q.dome - y0 - 0.42
		G.at(T(cx, y0, cz), () => {
			G.as(PAINTED, BLACK, 1.1); const eight = r => Array.from({ length: 9 }, (_, i) => { const a = (i + 0.5) * Math.PI / 4; return [Math.sin(a) * r, 0, Math.cos(a) * r] }), lift = (P, y) => P.map(p => [p[0], y, p[2]]), out = p => [p[0], 0, p[2]]
			sheet(G, lift(eight(0.86), 0), lift(eight(0.8), 0.3), out); sheet(G, lift(eight(0.8), 0.3), lift(eight(0.97), 0.36), p => [p[0], -1, p[2]]); sheet(G, lift(eight(0.97), 0.36), lift(eight(0.97), 0.44), out); sheet(G, lift(eight(0.97), 0.44), lift(eight(0.7), 0.46), [0, 1, 0])
			for (let i = 0; i < 8; i++) G.at(new THREE.Matrix4().makeRotationY(i * Math.PI / 4), () => { G.as(PAINTED, 0x090a0a); G.box(-0.2, 0.2, 0.07, 0.23, 0.7, 0.775); if (near) { G.as(PAINTED, SOFT); for (let k = 0; k < 4; k++) G.box(-0.2, 0.2, 0.08 + k * 0.04, 0.095 + k * 0.04, 0.76, 0.79) } G.as(PAINTED, BLACK, 1.2); const z = 0.9; G.tri([-0.36, 0.44, z], [0.36, 0.44, z], [0, 0.6, z], [0, 0, 1]); for (const s of [-1, 1]) G.tri([s * 0.37, 0.44, z], [s * 0.37, 0.7, z + 0.02], [s * 0.17, 0.44, z], [0, 0, 1]); if (near) for (let k = -2; k < 3; k++) G.geo(new THREE.SphereGeometry(1, 6, 4).scale(0.016, 0.055, 0.016).translate(0, 0.055, 0).rotateZ(-k * 0.45).translate(0, 0.47, z + 0.012)) })
			G.as(PAINTED, 0x2b302f); const R = Array.from({ length: near ? 13 : 5 }, (_, i) => { const t = i / (near ? 12 : 4); return [0.8 * Math.pow(Math.cos(t * Math.PI / 2), 0.82), 0.42 + H * Math.sin(t * Math.PI / 2)] }); G.geo(lathe(R.map(([r, y]) => [Math.max(0.03, r), y]), n))
			G.as(PAINTED, BLACK, 1.3); if (near) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; G.geo(tube(R.slice(0, -1).map(([r, y]) => [Math.sin(a) * r, y + 0.005, Math.cos(a) * r]), 0.02, 14, 5)) }
			const t = 0.42 + H, tip = Q.tip - y0; G.geo(lathe([[0.13, t - 0.05], [0.14, t], [0.05, t + 0.05], [0.04, t + 0.12], [0.085, t + 0.19], [0.05, t + 0.27], [0.028, t + 0.33], [0.012, t + 0.42], [0.004, tip]], near ? 12 : 5))
		})
	}
	// the shutter, its board and its bulbs
	const a = 1.12, b = M - 0.12, top = 2.42, foot = 0.36, n = near ? 26 : 5, h = (top - foot) / n
	for (let i = 0; i < n; i++) { const y = foot + i * h; G.as(PAINTED, 0x33362f, 0.9 + 0.2 * rnd(i)); G.quad([a, y, S - 0.05], [b, y, S - 0.05], [b, y + h * 0.8, S - 0.035], [a, y + h * 0.8, S - 0.035], [0, -0.1, 1]); G.as(PAINTED, 0x33362f, 0.5); G.quad([a, y + h * 0.8, S - 0.035], [b, y + h * 0.8, S - 0.035], [b, y + h, S - 0.05], [a, y + h, S - 0.05], [0, 0.8, 0.5]) }
	sign(a, b, top + 0.08, top + 0.5, S + 0.03, 'Kiosk Press', 'press')
	if (near) for (const [x, y] of [...Array.from({ length: 9 }, (_, i) => [a + 0.18 + i * (b - a - 0.36) / 8, top + 0.02]), ...[-1, 1].flatMap(s => Array.from({ length: 5 }, (_, i) => [s < 0 ? a - 0.02 : b + 0.02, 0.8 + i * 0.36]))]) { G.as(PAINTED, 0xd8d5cc); G.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.04, 6).translate(x, y, S + 0.03)); G.as(GLOWING, 0xffe6b8); G.geo(new THREE.SphereGeometry(0.03, 8, 6).scale(1, 1.25, 1).translate(x, y - 0.045, S + 0.03)) }
	// two views of the city in the side panel: the Flame Towers at dusk, the white sweep of the Heydar Aliyev Centre
	{ const z = S - 0.1, x0 = 0.2, x1 = 0.9, flat = (P, hex, d) => { G.as(PAINTED, hex); for (let i = 2; i < P.length; i++) G.tri([...P[0], z + d], [...P[i - 1], z + d], [...P[i], z + d], [0, 0, 1]) }, box = (y0, y1, hex, d) => flat([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], hex, d)
		box(1.55, 2.4, 0x9fc0c9, 0.01); box(1.55, 1.8, 0x7b8f6c, 0.014); for (const [x, t] of [[0.4, 0.42], [0.56, 0.5], [0.72, 0.4]]) flat([[x - 0.05, 1.78], [x + 0.06, 1.78], [x + 0.075, 1.78 + t * 0.45], [x + 0.02, 1.78 + t], [x - 0.045, 1.78 + t * 0.6]], 0x4f86a6, 0.018)
		box(0.6, 1.45, 0x5e93c4, 0.01); box(0.6, 0.82, 0x86a565, 0.014); { const C = [[0.24, 0.83], [0.32, 0.93], [0.4, 0.99], [0.46, 1.1], [0.51, 1.22], [0.56, 1.27], [0.61, 1.2], [0.65, 1.04], [0.71, 0.95], [0.78, 0.92], [0.87, 0.83]]; for (let i = 1; i < C.length; i++) flat([[C[i - 1][0], 0.8], [C[i][0], 0.8], C[i], C[i - 1]], 0xf3f3ef, 0.018) }
	}
	// the plank bench before it
	for (const [x0, x1, y] of [[1.0, 2.5, 0.27], [2.52, 3.95, 0.25]]) { B(x0, x1, y, y + 0.035, S + 0.02, S + 0.36, 0xb9b6ad); for (const x of [x0 + 0.06, x1 - 0.1]) B(x, x + 0.05, -0.2, y, S + 0.06, S + 0.3, 0xa7a399) }; B(1.15, 1.95, 0.31, 0.36, S + 0.05, S + 0.3, 0xe5e1d6); B(1.2, 1.5, 0.36, 0.385, S + 0.07, S + 0.28, 0xc9c4b8)
	{ // the fridge, its shelves of bottles, and the box's door standing open beside it
		const x0 = M + 0.12, x1 = x0 + 0.58, z = S - 0.72, f = z + 0.52, RED = 0xb3211f; B(x0, x1, -0.3, 0.24, z, f - 0.02, 0xe3e1da); B(x0, x1, 0.24, 0.42, z, f, RED); B(x0, x1, 2.0, 2.24, z, f, RED); for (const x of [x0, x1 - 0.05]) B(x, x + 0.05, 0.42, 2.0, z, f, RED); B(x0 + 0.05, x1 - 0.05, 0.42, 2.0, z, z + 0.04, 0xe9eef0)
		for (let s = 0; s < 5; s++) { const y = 0.46 + s * 0.31; B(x0 + 0.05, x1 - 0.05, y - 0.02, y, z + 0.04, f - 0.06, 0xdfe3e4); if (near) for (let i = 0; i < 7; i++) { G.as(PAINTED, [0x8f1a1a, 0x2f6b34, 0xd8792a, 0x1f4c9a, 0x3a2016, 0xd9c53b][(i + s * 2) % 6]); G.geo(lathe([[0.028, 0], [0.029, 0.13], [0.012, 0.18], [0.012, 0.21]], 8).translate(x0 + 0.1 + i * 0.064, y, f - 0.13)) } }
		G.at(T(W - 0.32, 0, S - 0.75).multiply(new THREE.Matrix4().makeRotationY(-0.35)), () => { B(0, 0.62, 0.08, 2.25, 0, 0.05, BLACK, 1.1); B(0.1, 0.44, 1.4, 1.95, 0.05, 0.056, 0xe9e7e2); B(0.15, 0.39, 1.48, 1.7, 0.056, 0.06, 0x44484c); B(0.15, 0.39, 1.78, 1.84, 0.056, 0.06, 0xb3282a) })
	}
	{ // a wire cage of flattened bottles behind the door
		const x0 = W + 0.02, x1 = W + 0.5, z0 = D + 0.3, z1 = S - 0.95, H = 1.3, bar = (p, q) => G.geo(tube([p, q], 0.007, 1, 3)); G.as(METAL, 0x9a9d9f); const k = near ? 8 : 3
		for (let i = 0; i <= k; i++) { const z = z0 + (z1 - z0) * i / k, y = H * i / k; bar([x1, 0.05, z], [x1, H, z]); bar([x1, y, z0], [x1, y, z1]); bar([x0, y, z1], [x1, y, z1]); bar([x0, y, z0], [x1, y, z0]) } for (let i = 0; i <= 3; i++) { const x = x0 + (x1 - x0) * i / 3; bar([x, 0, z1], [x, H, z1]); bar([x, 0, z0], [x, H, z0]) }
		for (let i = 0; i < (near ? 60 : 14); i++) { G.as(PAINTED, [0x9fb7c4, 0x3f6fa8, 0xb8c9b0, 0xd9dcd8, 0x8f2a28][i % 5], 0.8 + 0.4 * rnd(i)); G.geo(new THREE.SphereGeometry(near ? 0.07 : 0.14, 5, 4).scale(1.5, 0.7, 0.9).rotateY(i).rotateZ(rnd(i, 3) * 2).translate(x0 + 0.1 + (x1 - x0 - 0.2) * rnd(i, 1), 0.08 + 0.62 * rnd(i, 2), z0 + 0.1 + (z1 - z0 - 0.2) * rnd(i, 4))) }
	}
}
