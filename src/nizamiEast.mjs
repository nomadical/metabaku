// Draws the block of Nizami east of the crossing, up to Gogol Street (layout: nizamiCore.mjs, LONG and MINI): the arcade
// under the long house, the tall arches of the house across from it, and Miniso, which one can walk into.
// k: the tools of nizami.mjs, which draws the plainer fronts of this block with all the others
import * as THREE from 'three'
import { paint, ball, box } from './fountainsSquare.mjs?v=4'
import * as N from './nizamiCore.mjs?v=6'

const PLUSH = [0xf0b6c6, 0xf4f1ea, 0xa9c4e6, 0xf2d15c, 0xb79ad6, 0x9a6a45, 0xe88aa5, 0x7fc0b0, 0x3b3f4a], RED = 0xa81f2b, BLUE = 0x3f6f9f, WHITE = 0xf1efea

export function buildEast({ at, frame, block, arched, pier, pane, bars, sign, archfront, put, parts, inner, heads, clear, lamps, small, colors }) { // small: phones draw the arcade's front here, others in arcadeHouses.mjs
	const { STONE, STONE2, TRIM, PLINTH, IRON, UP } = colors, h = N.GH, lift = (F, y, z = 0) => ({ ...F, m: F.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, y, z)) })
	const see = (F, x0, x1, y0, y1, z) => put(clear, F, new THREE.PlaneGeometry(x1 - x0, y1 - y0).translate((x0 + x1) / 2, (y0 + y1) / 2, z))

	// ---- the tall house (tallArches.mjs, but on phones and in light mode): over each shop an arched window two storeys high between rusticated piers, a low window under a flat hood on top ----
	if (small) for (const H of N.HOUSES) if (H.grand) for (const w of H.walls) {
		const F = frame(w.a, w.b), G = lift(F, h), n = w.bays.length, D = F.L / n, top = H.grand - h
		for (let i = 0; i < n; i++) {
			const x0 = i * D, x1 = x0 + D, c = (x0 + x1) / 2, o = 3.5
			arched(G, x0, x1, top, o, 8.5, 0, 0.24, i % 2 ? STONE2 : STONE); pane(G, c - o / 2, c + o / 2, 0.7, 8.5, 0.05, 'clothes', 6, null, 1); block(G, c - o / 2, c + o / 2, 0, 0.7, 0.05, 0.2, TRIM)
			for (const x of [-0.58, 0.58]) block(G, c + x - 0.04, c + x + 0.04, 0.7, 8.4, 0.05, 0.14, IRON, 0); for (const y of [2.6, 4.5, 6.4]) block(G, c - o / 2, c + o / 2, y, y + (y === 4.5 ? 0.35 : 0.08), 0.05, 0.14, IRON, 0)
			block(G, x0 + 1.2, x1 - 1.2, top, top + 0.95, 0, 0.3, STONE2); block(G, x0 + 1, x1 - 1, top + 0.95, top + 1.2, 0, 0.6, TRIM); block(G, x0 + 1.7, x1 - 1.7, top + 0.15, top + 0.8, 0.28, 0.33, IRON, 0) // the attic window under its flat hood
		}
		for (let i = 0; i <= n; i++) {
			const x0 = Math.max(0, i * D - 0.55), x1 = Math.min(F.L, i * D + 0.55), c = (x0 + x1) / 2; pier(lift(F, h + 0.6), x0, x1, top - 1.2, 0.42)
			for (const s of [-0.25, 0.25]) block(F, c + s - 0.12, c + s + 0.12, h - 0.75, h + 0.05, 0.28, 0.62, TRIM) // the brackets on the piers below
			block(G, x0 - 0.05, x1 + 0.05, top - 0.6, top + 0.5, 0, 0.55, TRIM)
			if (i && i < n) put(heads, F, box(0.3, 0.1, 0.12, c, h - 0.95, 0.4)) // the lights that wash the stone
		}
		block(G, 0, F.L, top - 0.25, top, 0, 0.6, TRIM)
	}

	// ---- the arcade ----
	{
		const A = N.LONG, F = frame(A.o, A.to), W = F.L / A.arches, t = N.ARC.wall, p = A.depth, E = frame(A.to, A.end), back = lift(F, 0, -p)
		for (let i = 0; i < A.arches; i++) {
			const x0 = i * W, x1 = x0 + W, [kind, name, door] = A.shops[i]
			if (small) arched(F, x0, x1, h - 0.3, W - 1.56, 3.6, -t, 0, i % 2 ? STONE2 : STONE)
			archfront(back, x0, x1, { kind, name, door, look: 'dark' }, 4.2, 0.12, i, !small)
			put(parts, F, paint(new THREE.CylinderGeometry(0.01, 0.01, 0.5, 5).translate(x0 + W / 2, 3.95, -2), IRON)); put(heads, F, ball(0.13, x0 + W / 2, 3.6, -2, 1, 1.2, 1, 8))
			if (i % 3 === 1) { const q = at(A.o.map((v, k) => v + (A.to[k] - v) * (i + 0.5) / A.arches + (A.end[k] - A.to[k]) * 2 / 6.26)); lamps.push([q[0], F.y - UP, q[1], 3.6, 0.75, 1]) }
		}
		for (let i = 0; i <= A.arches; i++) { // a flat rusticated pilaster on each pier with a light over it, a cross-arch behind
			const c = Math.min(F.L - 0.33, Math.max(0.33, i * W)); if (small) for (let y = 0.5; y < 3.4; y += 0.34) block(F, c - 0.3, c + 0.3, y, y + 0.27, 0, 0.12, STONE2)
			if (small) { block(F, c - 0.36, c + 0.36, -0.6, 0.44, 0, 0.16, PLINTH); block(F, c - 0.38, c + 0.38, 3.45, 3.6, 0, 0.24, TRIM) } if (small) put(heads, F, box(0.42, 0.1, 0.14, c, 3.62, 0.16))
			if (small && i && i < A.arches) { const K = frame(N.longUV(i * W, 0), N.longUV(i * W, p)); arched({ ...K, m: K.m.clone().setPosition(K.p[0], F.y, K.p[1]) }, t - 0.5, p, 4.25, 3.5 - t, 3.7, -0.3, 0.3, STONE) }
		}
		block(F, 0, F.L, -0.5, small ? 0.02 : -0.03, -p, 0, 0xcdb994, 0.03); if (small) block(F, 0, F.L, 3.95, 4.05, -p, -t, 0xe0cfa6, 0.02, inner)
		if (small) block(F, 0, F.L, h - 0.3, h - 0.12, 0, 0.13, TRIM); if (small) block(F, 0, F.L, h - 0.12, h, 0, 0.25, TRIM)
		{ const G = { ...E, m: E.m.clone().setPosition(E.p[0], F.y, E.p[1]) }; if (small) arched(G, t - 0.5, p, h - 0.3, 3.5 - t, 3.6, -t, 0, STONE2); if (small) block(G, p, E.L, -0.6, h - 0.3, 0, 0.06, STONE); if (small) block(G, 0, E.L, h - 0.3, h, 0, 0.2, TRIM) } // its end on the open corner
	}

	// ---- Miniso ----
	{
		const M = N.MINI, F = frame(M.a, M.b), [x0, x1] = M.x, [z1, z0] = M.z, [d0, d1] = N.miniDoor(), T = M.top, B = M.bay, r = (a, b, c, d, e, f, hex, v = 0.02) => block(F, a, b, c, d, e, f, hex, v, inner)
		// the front: two wide windows in dark frames, the door in the second
		for (const i of M.bays) { const a = i * B, e = a + B; pier(F, a, a + 0.5, h - 0.3); pier(F, e - 0.5, e, h - 0.3); block(F, a + 0.5, e - 0.5, 3.8, h - 0.3, 0, 0.28, STONE2); sign(F, a + 0.5, e - 0.5, 3.02, 3.8, 0.3, 'MINISO', 'mini') }
		for (const [a, e] of [[B + 0.5, 2 * B - 0.5], [2 * B + 0.5, d0], [d1, 3 * B - 0.5]]) { block(F, a, e, -0.6, 0.35, 0, 0.26, PLINTH); bars(F, a, e, 0.35, 3.05, 0.05); see(F, a, e, 0.38, 3.02, 0.08) }
		block(F, d0, d1, -0.6, M.floor, -0.3, 0.3, PLINTH); bars(F, d0 - 0.05, d1 + 0.05, 0, 3.05, 0.05); see(F, d0, d1, 2.45, 3, 0.08); block(F, d0, d1, 2.38, 2.45, 0.05, 0.12, IRON, 0)
		for (const s of [-1, 1]) { const x = s < 0 ? d0 : d1; r(x - 0.03, x + 0.03, M.floor, 2.38, -0.85, 0.04, 0x2b2c30, 0) } // both leaves stand open
		for (const [a, e] of [[B, B + 0.5], [2 * B - 0.5, 2 * B + 0.5], [3 * B - 0.5, 3 * B]]) r(a, e, 0, T, -0.3, -0.02, WHITE) // the piers from inside: no light through their joints
		r(B, 3 * B, 3.05, T, -0.3, -0.02, WHITE)
		// the shell: grey stone tiles, white walls and ceiling
		r(x0, x1, 0, M.floor, z0, 0, 0xa9abab); for (let x = x0 + 0.6; x < x1; x += 0.6) r(x, x + 0.012, M.floor, M.floor + 0.003, z0, 0, 0x8d8f8f, 0); for (let z = z0 + 0.6; z < 0; z += 0.6) r(x0, x1, M.floor, M.floor + 0.003, z, z + 0.012, 0x8d8f8f, 0)
		r(B, 3 * B, T, T + 0.1, z0, 0, WHITE); r(x0, x1, T, T + 0.1, z0, 0, WHITE); r(x0 - 0.02, x0 + 0.04, 0, T, z0, 0, WHITE); r(x1 - 0.04, x1 + 0.02, 0, T, z0, 0, WHITE); r(x0, x1, 0, T, z0, z0 + 0.05, WHITE)
		// the wall across it, its arches lined red and blue
		M.arches.forEach(([a, e], i) => {
			const c = (a + e) / 2, half = (e - a) / 2, l = i ? (M.arches[0][1] + a) / 2 : x0, m = i ? x1 : (e + M.arches[1][0]) / 2, y = 1.5, path = (s, R) => { s.lineTo(c - R, y); for (let k = 1; k <= 16; k++) { const q = Math.PI * (1 - k / 16); s.lineTo(c + Math.cos(q) * R, y + Math.sin(q) * R * 0.95) } s.lineTo(c + R, 0) }
			const s = new THREE.Shape(); s.moveTo(l, 0); s.lineTo(c - half, 0); path(s, half); s.lineTo(m, 0); s.lineTo(m, T); s.lineTo(l, T)
			put(inner, F, paint(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false }).translate(0, 0, M.wall[0]), WHITE))
			const lining = new THREE.Shape(), R = half - 0.05; lining.moveTo(c - half, 0); path(lining, half); lining.lineTo(c + R, 0); lining.lineTo(c + R, y); for (let k = 15; k >= 0; k--) { const q = Math.PI * (1 - k / 16); lining.lineTo(c + Math.cos(q) * R, y + Math.sin(q) * R * 0.95) } lining.lineTo(c - R, 0)
			put(inner, F, paint(new THREE.ExtrudeGeometry(lining, { depth: 0.24, bevelEnabled: false }).translate(0, 0, M.wall[0] - 0.02), i ? BLUE : RED))
		})
		// a soft toy: body, head and two ears, facing `turn`
		let n = 0
		const toy = (x, y, z, turn, size) => {
			const hex = PLUSH[Math.floor(n / 4) * 5 % PLUSH.length], tall = n++ % 8 < 4 ? 0.12 : 0.07
			for (const g of [ball(0.13, 0, 0.11, 0, 1, 0.9, 0.9, 6), ball(0.105, 0, 0.29, 0.02, 1.1, 1, 1, 6), ball(0.045, 0, 0.27, 0.11, 1.2, 0.8, 0.8, 4), ...[-0.07, 0.07].map(e => new THREE.ConeGeometry(0.04, tall * 1.6, 4).translate(e, 0.37 + tall * 0.6, 0))]) put(inner, F, paint(g, hex, 0.06).scale(size, size, size).rotateY(turn).translate(x, y, z))
		}
		// shelves on a wall: from s0 to s1 along it, a lit panel over them
		const LEVELS = [0.35, 0.8, 1.25, 1.7, 2.1], D = M.shelf
		const shelves = (side, s0, s1) => {
			const q = (a, b, y0, y1, d0, d1, hex, v) => side === 'back' ? r(a, b, y0, y1, z0 + d0, z0 + d1, hex, v) : side === 'left' ? r(x0 + d0, x0 + d1, y0, y1, a, b, hex, v) : r(x1 - d1, x1 - d0, y0, y1, a, b, hex, v)
			q(s0, s1, M.floor, 0.32, 0.04, D - 0.04, 0xe2e0da); q(s0, s1, 2.55, 3.35, 0.04, 0.2, 0xb9dcf2, 0); q(s0, s1, 2.5, 2.56, 0.04, 0.24, 0xffffff, 0)
			for (const y of LEVELS) q(s0, s1, y - 0.03, y, 0.04, D - 0.06, 0xfafafa, 0)
			for (const y of LEVELS) for (let a = s0 + 0.2; a < s1 - 0.12; a += 0.36) { const d = D - 0.24; if (side === 'back') toy(a, y, z0 + d, 0, 0.92); else toy(side === 'left' ? x0 + d : x1 - d, y, a, side === 'left' ? Math.PI / 2 : -Math.PI / 2, 0.92) }
		}
		shelves('left', M.wall[1] + 0.05, z1 - 1.2); shelves('right', M.wall[1] + 0.05, z1 - 1.2); shelves('right', z0 + 0.55, M.wall[0] - 0.05); shelves('back', M.counter[1] + 0.5, x1 - D - 0.05)
		// white bins heaped with small things
		for (const [x, z] of M.bins) {
			r(x - 0.55, x + 0.55, M.floor, 0.72, z - 0.75, z + 0.75, 0xf4f3ef); for (const s of [-1, 1]) { r(x + s * 0.53 - 0.02, x + s * 0.53 + 0.02, 0.72, 0.9, z - 0.75, z + 0.75, 0xffffff, 0); r(x - 0.55, x + 0.55, 0.72, 0.9, z + s * 0.73 - 0.02, z + s * 0.73 + 0.02, 0xffffff, 0) } r(x - 0.02, x + 0.02, 0.72, 0.9, z - 0.75, z + 0.75, 0xffffff, 0)
			for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { const k = (i * 7 + j * 3) % PLUSH.length, u = x - 0.43 + i * 0.172, v = z - 0.62 + j * 0.205; r(u - 0.06, u + 0.06, 0.72, 0.82 + 0.02 * (k % 4), v - 0.08, v + 0.08, i < 3 ? PLUSH[k] : [0xd6337c, 0x2f7fc4, 0xf0c02f, 0x39a56b][(j + i) % 4], 0.05) }
		}
		{ // the counter and its till
			const [a, e, c, d] = M.counter; r(a, e, M.floor, 1, c, d, WHITE); r(a, e, 0.3, 0.42, d, d + 0.015, RED, 0); r(a - 0.04, e + 0.04, 1, 1.05, c - 0.04, d + 0.04, 0xdcd9d2, 0)
			for (const x of [a + 0.7, e - 0.7]) { r(x - 0.03, x + 0.03, 1.05, 1.2, c + 0.25, c + 0.3, 0x222326, 0); r(x - 0.2, x + 0.2, 1.18, 1.46, c + 0.26, c + 0.29, 0x222326, 0) } r(a, e, 2.2, 3.2, z0 + 0.05, z0 + 0.12, RED, 0)
		}
		for (const x of [6.4, 9, 11.7]) { // spots on black rails
			r(x - 0.02, x + 0.02, T - 0.06, T, z0 + 0.6, z1 - 0.4, 0x1e1e20, 0)
			for (let z = -1.2; z > z0 + 0.6; z -= 1.5) { put(inner, F, paint(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 8).rotateX(0.5).translate(x, T - 0.2, z), 0xffffff)); put(heads, F, ball(0.045, x, T - 0.31, z - 0.05, 1, 1, 1, 6)) }
		}
	}
}
