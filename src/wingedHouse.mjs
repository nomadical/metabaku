// Draws the house at N. Rəfibəyli 24 (layout and sources: wingedHouseCore.mjs) with the parts of reliefKit.mjs: grooved
// stone from the paving to the cornice, open arches with stone rails before a café, and on the cut corner two harpies
// under a balcony, with a small gable of busts over it all.
import * as THREE from 'three'
import * as K from './wingedHouseCore.mjs?v=1'
import { SKIN } from './reliefKitCore.mjs?v=1'
import { groundFloor, storeys, stoneRail, room, innerWall, slab, downpipe, spots, potted, rnd, TINT } from './grooved.mjs?v=1'
import { builder, finish, curve, tube, scroll, pierce, pediment, cooler, STONE, TRIMS, BASE, IRON, WALL, CARVED, PAINTED, GLOWING, METAL } from './reliefKit.mjs?v=2'
import { sheet, lathe } from './xaqani.mjs?v=1'

const S = SKIN, Y = K.Y, FIGURE = 0xc9aa86
const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z)

// shop(side, x0, x1, y0, y1, z, kind), sign(side, x0, x1, y0, y1, z, name, look): glass and lettering, x along that wall
// (nizami.mjs). -> reliefKit.mjs' finish()
export function buildWingedHouse({ at, y, shop, sign }) {
	const near = builder(K.STRIP), far = builder(K.STRIP, false), panes = [], none = () => {}
	near.tint = far.tint = TINT; draw(near, panes, shop, sign); draw(far, [], none, none)
	const house = finish(K.STRIP, { near, far, panes, at, y, wash: [5.3, Y.f2, 9], deep: 4.7 }); house.group.name = 'winged-house'; return house
}

// a harpy: a woman's head on a bird's body, scaled with small feathers from the neck down, wings raised behind her, her claws
// round the edge of a rock; y: where the balcony's underside rests on her
function harpy(G, x, y, side) {
	const near = G.fine, q = (a, b, c, r, sx = 1, sy = 1, sz = 1, turn = 0) => G.geo(new THREE.SphereGeometry(r, near ? 12 : 6, near ? 9 : 4).scale(sx, sy, sz).rotateZ(turn).translate(a, b, c)), bar = (P, r) => G.geo(tube(P, r, near ? 12 : 4, near ? 7 : 4)), n = near ? 26 : 9
	G.at(T(x, y, S + 0.1), () => {
		G.as(CARVED, FIGURE, 0.96); G.box(-0.36, 0.36, -2.0, 0, -0.14, 0.02) // the block she is carved from
		G.at(T(side * 0.02, -0.42, 0.22).multiply(new THREE.Matrix4().makeRotationX(0.26)).multiply(T(0, 0.42, -0.22)), () => { // her head, bent a little to the street
			G.as(CARVED, FIGURE, 1.05); q(0, -0.225, 0.26, 0.14, 0.84, 1.16, 0.95); if (!near) { q(0, -0.2, 0.18, 0.18, 1, 1.1, 0.9); return }
			q(0, -0.235, 0.396, 0.022, 0.8, 1.9, 1); q(0, -0.302, 0.383, 0.028, 1.2, 0.42, 0.6); q(0, -0.355, 0.36, 0.038, 1, 0.8, 0.8); for (const s of [-1, 1]) { q(s * 0.052, -0.197, 0.38, 0.03, 1.25, 0.4, 0.6); q(s * 0.05, -0.215, 0.375, 0.02, 1.2, 0.7, 0.7); q(s * 0.068, -0.275, 0.35, 0.042, 0.9, 1, 0.7) } // nose, lips, chin, brows, eyes, cheeks
			G.as(CARVED, FIGURE, 0.97); q(0, -0.17, 0.2, 0.175, 0.95, 0.95, 0.95); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const a = i / 6; bar([[s * (0.02 + a * 0.02), -0.045 - a * 0.01, 0.3 - a * 0.16], [s * (0.115 + a * 0.02), -0.12, 0.31 - a * 0.17], [s * (0.15 + a * 0.012), -0.26, 0.29 - a * 0.17], [s * (0.15 + a * 0.02), -0.43, 0.26 - a * 0.16]], 0.026) } // hair parted in the middle, straight to her shoulders
			if (side < 0) G.geo(new THREE.TorusGeometry(0.15, 0.014, 5, 24).scale(0.98, 1.05, 1).rotateX(Math.PI / 2 + 0.12).translate(0, -0.13, 0.225)) // the left one wears a band
		})
		G.as(CARVED, FIGURE); G.geo(new THREE.CylinderGeometry(0.07, 0.11, 0.2, near ? 12 : 6).translate(0, -0.43, 0.2))
		// her body, and the feathers over it: small scales on breast and belly, longer ones over the thighs
		const R = [[-0.46, 0.12, 0.17], [-0.53, 0.25, 0.17], [-0.64, 0.285, 0.21], [-0.78, 0.27, 0.23], [-0.95, 0.225, 0.2], [-1.12, 0.225, 0.19], [-1.3, 0.265, 0.21], [-1.5, 0.27, 0.2], [-1.68, 0.22, 0.17]], ring = ([h, r, d]) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI * 2; return [Math.sin(a) * r, h, 0.13 + Math.cos(a) * d] }); for (let i = 1; i < R.length; i++) sheet(G, ring(R[i - 1]), ring(R[i]), p => [p[0], 0.05, p[2] - 0.13])
		const at = h => { const i = Math.max(1, R.findIndex(r => r[0] <= h)), [a, b] = [R[i - 1], R[i]], t = (h - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] }
		const plume = (a, h, w, l, tone) => { const [r, d] = at(h); G.as(CARVED, FIGURE, tone); G.at(T(Math.sin(a) * r, h, 0.13 + Math.cos(a) * d).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeRotationX(0.16)), () => G.geo(new THREE.SphereGeometry(1, near ? 7 : 4, near ? 5 : 3).scale(w, l, 0.02))) }
		if (near) for (let r = 0; r < 13; r++) { const m = 13 - (r % 2); for (let i = 0; i < m; i++) plume(((i + 0.5) / m - 0.5) * 3.3, -0.55 - r * 0.052, 0.036, 0.045, 0.9 + 0.2 * rnd(i, r)) }
		for (let r = 0; r < (near ? 6 : 2); r++) { const m = near ? 10 - (r % 2) : 4; for (let i = 0; i < m; i++) plume(((i + 0.5) / m - 0.5) * 3.3, -1.22 - r * (near ? 0.075 : 0.2), near ? 0.05 : 0.1, 0.1, 0.88 + 0.22 * rnd(i, r + 20)) }
		// the wings: an arm rising from the shoulder, feathers falling away from it in two rows
		for (const s of [-1, 1]) {
			const P = [[0.15, -0.68], [0.24, -0.42], [0.31, -0.18], [0.42, -0.07], [0.53, -0.09]]; G.as(CARVED, FIGURE); bar(P.map(([a, b]) => [s * a, b, 0.05]), 0.045)
			for (const [row, m, l] of near ? [[0, 10, 0.62], [1, 9, 0.38], [2, 8, 0.2]] : [[0, 5, 0.6]]) for (let i = 0; i < m; i++) { const t = i / (m - 1), k = Math.min(3, Math.floor(t * 4)), e = t * 4 - k, px = P[k][0] + (P[k + 1][0] - P[k][0]) * e, py = P[k][1] + (P[k + 1][1] - P[k][1]) * e, L = l * (0.62 + 0.38 * t); G.as(CARVED, FIGURE, 0.92 + 0.14 * rnd(i, row)); G.geo(new THREE.SphereGeometry(1, near ? 8 : 4, near ? 6 : 3).scale(near ? 0.052 : 0.1, L / 2, 0.026).translate(0, -L / 2, 0).rotateZ(s * (0.5 - 0.3 * t)).translate(s * px, py + 0.02, 0.0 + row * 0.03 + i * 0.002)) }
		}
		// the legs, and three long claws in front on each foot
		for (const s of [-1, 1]) { G.as(CARVED, FIGURE); bar([[s * 0.11, -1.5, 0.2], [s * 0.12, -1.64, 0.27], [s * 0.12, -1.72, 0.27]], 0.055); for (let i = -1; i < 2; i++) bar([[s * 0.12, -1.7, 0.28], [s * 0.12 + i * 0.055, -1.7, 0.37], [s * 0.12 + i * 0.07, -1.77, 0.42], [s * 0.12 + i * 0.07, -1.86, 0.4]], 0.02) }
		// the rock: broken ledges, one on another, drawing in below
		const rock = [[-1.78, 0.37, 0.3], [-1.88, 0.41, 0.33], [-1.99, 0.4, 0.32], [-2.1, 0.36, 0.28], [-2.2, 0.29, 0.22], [-2.29, 0.2, 0.15], [-2.36, 0.12, 0.09]]
		rock.forEach(([h, w, d], r) => { const m = near ? 7 : 2; for (let i = 0; i < m; i++) { const a = ((i + 0.5) / m - 0.5) * 2.9, e = rnd(i, r + side + 40), g = new THREE.DodecahedronGeometry(1, near ? 1 : 0), V = g.attributes.position; for (let v = 0; v < V.count; v++) { const k = 0.86 + 0.24 * rnd(Math.round(V.getX(v) * 9) + i * 7, Math.round(V.getY(v) * 9) + Math.round(V.getZ(v) * 9) * 3 + r); V.setXYZ(v, V.getX(v) * k, V.getY(v) * k, V.getZ(v) * k) } g.computeVertexNormals(); G.as(CARVED, FIGURE, 0.88 + 0.2 * e); G.geo(g.scale(w * (0.36 + 0.14 * e), 0.062 + 0.02 * e, d * 0.55).rotateZ((e - 0.5) * 0.5).translate(Math.sin(a) * w * 0.72, h + (e - 0.5) * 0.05, 0.02 + Math.cos(a) * d * 0.62)) } })
	})
}
function bust(G, x, y, z, turn) { // a curly-headed boy, down to the shoulders
	G.at(T(x, y, z).multiply(new THREE.Matrix4().makeRotationY(turn)).scale(new THREE.Vector3(1.35, 1.35, 1.35)), () => {
		const b = (r, a, h, c, sx = 1, sy = 1, sz = 1) => G.geo(new THREE.SphereGeometry(r, G.fine ? 12 : 6, G.fine ? 9 : 4).scale(sx, sy, sz).translate(a, h, c)); G.as(CARVED, TRIMS)
		G.box(-0.24, 0.24, 0, 0.1, -0.16, 0.16); b(0.27, 0, 0.18, 0, 1, 0.72, 0.6); G.geo(new THREE.CylinderGeometry(0.075, 0.1, 0.16, 9).translate(0, 0.4, 0)); b(0.165, 0, 0.58, 0.015, 0.9, 1.08, 0.96); if (!G.fine) return
		b(0.026, 0, 0.565, 0.175); for (const s of [-1, 1]) b(0.05, s * 0.075, 0.535, 0.12); for (let i = 0; i < 26; i++) { const a = i * 2.4, h = 0.62 + 0.13 * (i / 26), r = 0.16 * Math.sqrt(1 - (i / 27) ** 2); if (Math.cos(a) > 0.55 && h < 0.68) continue; b(0.045, Math.sin(a) * r, h, Math.cos(a) * r * 0.95) }
	})
}
function draw(G, panes, shop, sign) {
	const low = K.ground, up = K.windows, M = K.MID, E = K.END, near = G.fine, side = [0, K.on(1, 0), K.on(2, 0)], inside = h => h.kind === 'open' || h.kind === 'rail' || h.kind === 'corner' || h.kind === 'way' || h.kind === 'yard'
	pierce(G, K.STRIP, [...low.map(h => ({ ...h, back: inside(h) ? -0.45 : 0 })), ...up], Y.top - 0.1)
	G.as(WALL, STONE); for (const [x, s] of [[0, -1], [E, 1]]) G.quad([x, -0.6, -0.1], [x, -0.6, S], [x, Y.top - 0.1, S], [x, Y.top - 0.1, -0.1], [s, 0, 0])

	// ---- the ground floor ----
	groundFloor(G, K, low)
	for (const h of low) if (h.kind === 'shop') { // Entrée's window over the stairs
		const o = side[0], a = h.x0 - o, b = h.x1 - o, top = 2.55, Z = 0.06 // glass, a board over it and more glass in the arch
		G.as(CARVED, BASE); G.box(h.x0, h.x1, -1, 0.08, 0, S + 0.12); shop(0, a, b, 0.1, h.y1, Z, 'food'); G.as(METAL, IRON)
		for (const x of [h.x0, h.x0 + (b - a) * 0.33, h.x0 + (b - a) * 0.67, h.x1 - 0.05]) G.box(x, x + 0.05, 0.08, h.y1 - (x > h.x0 && x < h.x1 - 0.06 ? 0 : h.rise), 0.07, 0.15); for (const y of [0.08, top - 0.06, 3.3]) G.box(h.x0, h.x1, y, y + 0.06, 0.07, 0.15)
		sign(0, a + 0.04, b - 0.04, top, top + 0.46, 0.2, 'Entrée', 'gilt')
	}
	// the passage behind the open arches (wingedHall.mjs): the front wall's own back, the thresholds, the lane's stone rails
	innerWall(G, K, 0, K.LEN[0] - K.FROM, K.LEN[0] - 0.15); innerWall(G, K, 1, 0.15, K.LEN[1] - 0.15); innerWall(G, K, 2, 0.15, K.LOGGIA.d1 + 0.03)
	for (const h of low) if (inside(h)) { G.as(CARVED, BASE); G.box(h.x0 - 0.15, h.x1 + 0.15, -0.6, 0.06, -0.5, S - 0.02); if (h.kind === 'rail') { stoneRail(G, h.x0, h.x1, 0.05); continue } G.box(h.x0 - 0.15, h.x1 + 0.15, -1, 0.03, S - 0.05, S + 0.42); if (h.kind === 'corner') G.box(h.x0 - 0.35, h.x1 + 0.35, -1, -0.12, S - 0.05, S + 0.78) }
	{ // the market's archway, right through to the yard: its name on a white board under the arch, shelves of goods, a lit door
		const h = low.find(h => h.kind === 'yard'), H = 4.25, D = Math.min(...K.YARD.cut.deep) - 0.02, B = -D, x0 = h.x0, x1 = h.x1; room(G, x0 - 0.16, x1 + 0.16, D, H)
		const n = near ? 18 : 8, r = (x1 - x0) / 2, A = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [h.x - Math.cos(a) * r, h.y1 - h.rise + Math.sin(a) * h.rise] }); G.as(WALL, STONE, 0.95)
		for (const [z, N] of [[-0.45, -1], [B + 0.3, 1], [B, -1]]) for (let i = 1; i < A.length; i++) G.quad([...A[i - 1], z], [...A[i], z], [A[i][0], H, z], [A[i - 1][0], H, z], [0, 0, N]); for (let i = 1; i < A.length; i++) { const m = (i - 0.5) / n * Math.PI; G.quad([...A[i - 1], B], [...A[i], B], [...A[i], B + 0.3], [...A[i - 1], B + 0.3], [Math.cos(m), -Math.sin(m), 0]) }
		for (const z of [-2.4, -8, -13.4]) { G.as(METAL, IRON); G.box(h.x - 0.01, h.x + 0.01, 3.62, H, z - 0.01, z + 0.01); G.as(GLOWING, 0xf3e2bd); G.geo(new THREE.SphereGeometry(0.13, near ? 14 : 6, near ? 10 : 4).translate(h.x, 3.5, z)) }
		G.as(PAINTED, 0xe9e6e4); G.box(x0 + 0.02, x1 - 0.02, 2.72, 3.26, -0.1, 0.1); sign(0, x0 + 0.04, x1 - 0.04, 2.74, 3.24, 0.12, 'MARKET', 'market')
		// the shelves along one side, and past them the shop's door
		const W = (a, b, c, d, e, f, hex) => { G.as(PAINTED, hex); G.box(a, b, c, d, e, f) }, HUES = [0xc2382f, 0xe0b53a, 0x2f6fb0, 0xf0ede4, 0x3f8f4f, 0xd9772b, 0x7a3b86, 0xb9d3df]
		W(x0, x0 + 0.04, 0.1, 2.15, -3.2, -0.8, 0xdcdcd6); for (let k = 0; k < 6; k++) { const y = 0.16 + k * 0.37; W(x0, x0 + 0.38, y - 0.03, y, -3.2, -0.8, 0xe8e8e2); if (k === 5) break; const m = near ? 17 : 5, st = 2.3 / m; for (let i = 0; i < m; i++) { const q = rnd(i, k), t = 0.17 + 0.13 * rnd(i >> 1, k + 3), z = -3.14 + i * st, hex = HUES[Math.floor(rnd(i >> 1, k + 7) * HUES.length)]; if (near && k % 2) { G.as(PAINTED, hex); G.geo(lathe([[0.045, 0], [0.047, t * 0.6], [0.018, t * 0.82], [0.018, t]], 8).translate(x0 + 0.27, y, z + st / 2)) } else W(x0 + 0.1, x0 + 0.33, y, y + t, z + 0.008, z + st - 0.012 - q * 0.02, hex) } }
		for (const z of [-3.24, -0.8]) W(x0, x0 + 0.4, 0.06, 2.2, z, z + 0.04, 0xc9c9c3)
		W(x0, x0 + 0.05, 0.06, 2.45, -4.75, -3.7, 0x3a3d3f); G.as(GLOWING, 0xfff0cf); G.box(x0 + 0.05, x0 + 0.06, 0.2, 2.35, -4.68, -3.77); for (const z of [-4.75, -4.25, -3.75]) W(x0 + 0.05, x0 + 0.09, 0.06, 2.45, z, z + 0.05, 0x2a2d2f)
	}
	{ // the column between Entrée's window and the archway stands forward in blocks
		for (const d of [6.75, 7.85]) for (let i = 0; i < 7; i++) { G.as(CARVED, TRIMS, 0.96 + 0.08 * rnd(i, d)); G.mould(K.off(0, d) - 0.3, K.off(0, d) + 0.3, 0.56 + i * 0.49, [[0.07, 0.01], [0.13, 0.03], [0.13, 0.46], [0.07, 0.48]]) }
	}
	{ // round the stairs to the shop below: a stone kerb, an iron railing of circles; open at the far end, over a low step
		const Q = K.STAIRS, a = K.off(0, Q.d1), b = K.off(0, Q.d0), z = Q.z1; G.as(CARVED, BASE); G.box(a - 0.2, b + 0.18, -1.2, Q.top + 0.04, z, z + 0.18); G.box(b, b + 0.18, -1.2, Q.top + 0.04, S, z); G.box(a, b, -1.2, Q.top + 0.02, S - 0.05, Q.z0); G.box(a - 0.25, a, -1.2, Q.top, S, z); G.box(a - 0.55, a - 0.25, -1.2, Q.top - 0.16, S, z)
		const bar = (p, q, r) => G.geo(tube([p, q], r, 1, near ? 5 : 3)), rail = (p, q) => { // p, q: [x, z]
			const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 1.1)), at = (t, y) => [p[0] + (q[0] - p[0]) * t, Q.top + y, p[1] + (q[1] - p[1]) * t], turn = Math.atan2(p[1] - q[1], q[0] - p[0]); G.as(METAL, IRON); for (const y of [0.08, 0.2, 0.72, 0.86]) bar(at(0, y), at(1, y), y > 0.8 ? 0.024 : 0.012)
			for (let i = 0; i <= n; i++) bar(at(i / n, 0), at(i / n, 0.88), 0.022)
			for (let i = 0; i < n; i++) { const c = (i + 0.5) / n, ring = r => G.at(T(...at(c, 0.46)).multiply(new THREE.Matrix4().makeRotationY(turn)), () => G.geo(new THREE.TorusGeometry(r, 0.012, 4, near ? 22 : 8))); ring(0.25); if (near) { ring(0.09); for (let k = 0; k < 8; k++) { const f = k * Math.PI / 4, u = r => at(c + Math.cos(f) * r / l, 0.46 + Math.sin(f) * r); bar(u(0.09), u(0.25), 0.007) } } for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const t = c + s * (0.31 + k * 0.1) / l; bar(at(t, 0.2), at(t, 0.72), 0.008) } }
		}
		rail([a, z + 0.09], [b + 0.09, z + 0.09]); rail([b + 0.09, z + 0.09], [b + 0.09, S + 0.05])
		// the big cooler standing on the pavement by it
		const x = K.off(0, 3.02); G.as(PAINTED, 0xc4c5c1); G.box(x - 0.38, x + 0.38, 0.02, 1.4, S + 0.2, S + 0.62); G.as(PAINTED, 0x8f918e); if (near) for (let i = 0; i < 14; i++) G.box(x - 0.32, x + 0.32, 0.22 + i * 0.078, 0.235 + i * 0.078, S + 0.62, S + 0.632); G.box(x + 0.38, x + 0.385, 0.1, 1.3, S + 0.26, S + 0.56)
		// MARKET once more, down a white board
		const v = K.LEN[0] - 11.15; G.as(PAINTED, 0xe9e6e4); G.box(v - 0.23, v + 0.23, 0.42, 2.76, S, S + 0.13); 'MARKET'.split('').forEach((c, i) => sign(0, v - 1.3, v + 1.3, 2.29 - i * 0.37, 2.75 - i * 0.37, S + 0.13, c, 'marketv')) // a letter to a line
	}

	// ---- the two storeys over it ----
	storeys(G, K, up, panes)
	for (const b of K.balconies) { slab(G, b.x - b.w / 2, b.x + b.w / 2, b.f === 2 ? Y.f2 : Y.f3, b.out); if (b.side === 0 || b.f === 3) for (const s of [-1, 1]) scroll(G, b.x + s * (b.w / 2 - 0.35), (b.f === 2 ? Y.f2 : Y.f3) - 0.34, 0.26, 0.8, b.out - 0.35) }

	// ---- the corner ----
	for (const x of K.FIGURES) harpy(G, x, Y.f2 - 0.34, Math.sign(x - M))
	for (const s of [-1, 1]) for (const [y0, y1] of [[Y.f2 + 0.05, 9.15], [Y.f3 + 0.1, 12.6]]) { const x = M + s * 1.62, n = 8, h = (y1 - y0) / n; for (let i = 0; i < n; i++) { G.as(CARVED, TRIMS, 0.96 + 0.08 * rnd(i, s)); G.mould(x - 0.36, x + 0.36, y0 + i * h, [[0.05, 0.01], [0.12, 0.035], [0.12, h - 0.035], [0.05, h - 0.01]]) } if (y0 < 8 && near) { G.as(CARVED, TRIMS); for (const r of [0.05, 0.12, 0.19]) G.geo(new THREE.TorusGeometry(r, 0.022, 5, 22).translate(x, 8.35, S + 0.135)) } }
	{ // a carved panel over the upper door, the gable, two boys and an urn
		G.as(CARVED, TRIMS); G.frame(M - 0.85, M + 0.85, 12.9, 13.3, [[0.05, 0], [0.05, 0.04], [0, 0.04], [-0.02, 0]], false); if (near) for (let i = -4; i < 5; i++) G.geo(new THREE.TorusGeometry(0.085, 0.024, 4, 12, 4.8).rotateZ(i * 0.9).translate(M + i * 0.17, 13.1 + 0.03 * (i % 2), S + 0.02))
		G.box(M - 2.3, M + 2.3, Y.top - 0.6, Y.top + 0.02, -0.4, S + 0.16); G.at(T(0, 0, 0.12), () => pediment(G, M, Y.top - 0.05, 4.5, 0.82, 0.34)); G.as(CARVED, TRIMS); G.box(M - 0.26, M + 0.26, Y.top + 0.8, Y.top + 1.12, -0.1, S + 0.36)
		G.geo(lathe([[0.02, 0], [0.12, 0], [0.13, 0.05], [0.06, 0.12], [0.06, 0.2], [0.19, 0.34], [0.21, 0.46], [0.13, 0.56], [0.15, 0.62], [0.05, 0.76], [0.06, 0.82], [0.01, 0.95]], near ? 18 : 7).translate(M, Y.top + 1.12, S + 0.1)); for (const s of [-1, 1]) { G.as(CARVED, TRIMS); G.box(M + s * 1.25 - 0.3, M + s * 1.25 + 0.3, Y.top + 0.3, Y.top + 0.72, -0.1, S + 0.36); bust(G, M + s * 1.25, Y.top + 0.72, S + 0.12, s * 0.35) }
	}

	// ---- what has come since: pipes, coolers, lamps, plaques, pots ----
	for (const x of [K.on(2, 0.3), K.on(0, K.LEN[0] - 0.3), K.on(2, 11.15)]) downpipe(G, x)
	for (const [x, y, k] of [[K.on(2, 6.78), 7.0, 2], [K.on(2, 6.78), 7.72, 0], [M - 1.45, 11.6, 2], [K.off(0, 2.6), 7.9, 1], [K.off(0, 4.75), 7.6, 0], [K.off(0, 9.1), 11.5, 1]]) cooler(G, x, y, k)
	spots(G, K, low.filter(h => h.side !== 1))
	{ const o = side[2]; sign(2, 0.3, 1.12, 2.3, 2.56, S + 0.11, 'N. Rəfibəyli 24', 'plaque'); G.as(CARVED, TRIMS); G.box(o + 0.28, o + 1.14, 2.08, 2.6, S, S + 0.09); G.frame(o + 0.31, o + 1.11, 2.11, 2.57, [[0.06, 0], [0.05, 0.045], [0, 0.045], [-0.01, 0]], false, 0.09); if (near) for (let i = -4; i < 5; i++) G.geo(new THREE.TorusGeometry(0.035, 0.011, 4, 10, 4.6).rotateZ(i * 0.8).translate(o + 0.71 + i * 0.075, 2.19, S + 0.1)); sign(0, K.LEN[0] - 1.12, K.LEN[0] - 0.42, 2.7, 2.95, S + 0.11, 'Rəsul Rza küçəsi', 'street') }
	for (const [x, z, k] of [[K.on(2, 3.15), 0.75, 1], [K.on(2, 7.1), 0.75, 2], [M - 1.7, 0.85, 3]]) potted(G, x, z, k)
	{ const x = M + 1.75; G.as(PAINTED, 0x26282a); G.geo(new THREE.CylinderGeometry(0.25, 0.25, 0.85, near ? 18 : 7).translate(x, 0.4, 0.95)); if (near) for (let i = 0; i < 5; i++) G.geo(new THREE.TorusGeometry(0.255, 0.014, 4, 18).rotateX(Math.PI / 2).translate(x, 0.08 + i * 0.18, 0.95)) } // the slatted bin
}
