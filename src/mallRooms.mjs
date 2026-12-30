// The rooms of Nərgiz Mall one can walk into: McDonald's behind its porch, Zara and Bershka; and Costa Coffee's deck. Laid out in nizamiCore.mjs
// (ROOMS, in the axes of the mall's south wall: u along it, d out from it, so indoors d is negative).
// The fronts, the porch, the deck and Bershka's white floor and slatted ceiling are from photos; the rest indoors follows the
// chains' usual fittings.
import * as THREE from 'three'
import { paint, ball, box, tube } from './fountainsSquare.mjs?v=2'
import { ROOMS, COSTA, TERRACE, MALL } from './nizamiCore.mjs?v=3'
import { SITTING, SIT, foodTurn, porchTurn, COSTA_TURN } from './shopPeopleCore.mjs?v=3'

const DARK = 0x26272a, WHITE = 0xe9e6df, WOOD = 0x9a6b42
// kit: what nizami.mjs draws with { block, put, sign, parts, inner, clear, heads }
export function drawRooms(F, { block, put, sign, parts, inner, clear, heads }) {
	const b = (u0, u1, y0, y1, d0, d1, hex, v = 0.03) => block(F, u0, u1, y0, y1, Math.min(d0, d1), Math.max(d0, d1), hex, v, inner)
	const pane = (u0, u1, y0, y1, d) => put(clear, F, new THREE.PlaneGeometry(u1 - u0, y1 - y0).translate((u0 + u1) / 2, (y0 + y1) / 2, d))
	const shell = (R, floor, wall, ceiling) => {
		const [u0, u1] = R.u, [d1, d0] = R.d, y = R.floor
		b(u0, u1, y - 0.1, y + 0.02, d0, d1, floor, 0); b(u0, u1, R.top, R.top + 0.08, d0, d1, ceiling, 0); b(u0, u1, y, R.top, d0, d0 + 0.08, wall, 0); b(u0, u0 + 0.08, y, R.top, d0, d1, wall, 0)
	}
	const disc = (u, y, d, r = 0.09) => put(heads, F, new THREE.CylinderGeometry(r, r, 0.03, 12).translate(u, y, d))
	const group = (u, y, d, turn, gs, list = inner) => { for (const g of gs) put(list, F, g.rotateY(turn).translate(u, y, d)) }
	const table = (u, d, y, turn, seat, list = inner) => group(u, y, d, turn, [paint(box(0.7, 0.04, 0.7, 0, 0.72), 0xd8cdb8), paint(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 8).translate(0, 0.36, 0), DARK), paint(box(0.42, 0.03, 0.42), DARK),
		...[-1, 1].flatMap(s => [paint(box(0.42, 0.05, 0.42, 0, 0.43, s * 0.66), seat), paint(box(0.42, 0.42, 0.04, 0, 0.47, s * 0.86), seat), ...[-0.17, 0.17].flatMap(x => [0.48, 0.84].map(z => paint(box(0.03, 0.43, 0.03, x, 0, s * z), DARK)))])], list)

	const arch = x => tube([[x - 0.42, 0, 0], [x - 0.34, 0.75, 0], [x - 0.18, 1.18, 0], [x, 1.18, 0], [x + 0.16, 0.75, 0], [x + 0.24, 0.1, 0]], 0.065, 24, 8)
	{ // ---- McDonald's ----
		const R = ROOMS.food, [u0, u1] = R.u, [d1, d0] = R.d, y = R.floor, [a, e] = R.door
		shell(R, 0xa9a59d, 0xd9d2c4, 0xe6e3dc)
		block(F, u0 - 0.4, 68.07, y - 0.1, y + 0.02, d1, 0, 0x8f8a80, 0, parts); block(F, u0 - 0.4, 68.07, R.top - 0.75, R.top - 0.65, d1, 0, 0xd3c5a8, 0, parts) // the porch: floor and ceiling
		block(F, u0 - 0.4, u0 - 0.3, y, R.top - 0.65, d1, 0, 0xddd1b7, 0.03, parts); block(F, u0 - 0.4, u0, y, R.top - 0.65, d1 - 0.1, d1 + 0.06, 0xddd1b7, 0.03, parts) // its closed end
		// its glass wall, a doorway in it
		for (const [p, q] of [[u0, a], [e, u1]]) { pane(p, q, y + 0.3, 3.7, d1); block(F, p, q, y, y + 0.3, d1 - 0.05, d1 + 0.05, DARK, 0); const n = Math.round((q - p) / 1.6); for (let i = 0; i <= n; i++) block(F, p + (q - p) * i / n - 0.03, p + (q - p) * i / n + 0.03, y, 3.75, d1 - 0.05, d1 + 0.05, DARK, 0) }
		pane(a, e, 2.95, 3.7, d1); block(F, a, e, 2.88, 2.95, d1 - 0.05, d1 + 0.05, DARK, 0); sign(F, 62.4, 66.6, 3.05, 3.7, d1 + 0.08, 'McCafé', 'dark')
		for (const [u, d] of R.porch) table(u, d, y, porchTurn(u), 0xc9652a, parts)
		block(F, 67.95, 68.05, y + 0.85, y + 0.92, d1, -0.6, DARK, 0); for (let i = 0; i < 6; i++) block(F, 67.98, 68.02, y, y + 0.88, -0.65 - i * 0.3, -0.62 - i * 0.3, DARK, 0) // a rail at its open end
		// the counter, tills, and the menu above
		const [c0, c1, k0, k1] = R.counter
		b(c0, c1, y, y + 1, k0, k1, 0xf0ece4, 0); b(c0 - 0.05, c1 + 0.05, y + 1, y + 1.06, k0 - 0.05, k1 + 0.05, 0x3a3b3e, 0); b(c0, c1, y + 0.1, y + 0.9, k1, k1 + 0.03, WOOD, 0.1)
		for (let i = 0; i < 4; i++) { const u = c0 + 0.9 + i * (c1 - c0 - 1.8) / 3; b(u - 0.17, u + 0.17, y + 1.15, y + 1.42, k0 + 0.35, k0 + 0.39, DARK, 0); b(u - 0.03, u + 0.03, y + 1.05, y + 1.2, k0 + 0.35, k0 + 0.39, DARK, 0) }
		for (let i = 0; i < 5; i++) { // five lit boards: a picture, a name and a price in each row
			const w = (c1 - c0) / 5, p = c0 + i * w + 0.06, q = p + w - 0.12; b(p, q, 2.75, 3.75, k0 - 0.3, k0 - 0.25, i % 2 ? 0x2b2c30 : 0xf6f1e6, 0)
			for (let r = 0; r < 3; r++) { const h = 3.5 - r * 0.3; put(inner, F, paint(ball(0.1, p + 0.25, h, k0 - 0.23, 1.2, 0.8, 0.3, 8), [0xc98a42, 0xb5402a, 0xe0b04a][(i + r) % 3], 0.05)); b(p + 0.45, q - 0.35, h - 0.02, h + 0.03, k0 - 0.25, k0 - 0.24, i % 2 ? 0xe8e4d8 : 0x3a3a3a, 0); b(q - 0.25, q - 0.08, h - 0.03, h + 0.04, k0 - 0.25, k0 - 0.24, 0xe0a81f, 0) }
		}
		b(c0, c1 + 0.2, 3.8, R.top, k0 - 0.35, k0 - 0.2, 0xd9a21c, 0); b(c0, c1, y, y + 2.1, d0 + 0.08, d0 + 0.6, 0xb9bcc0, 0.04); for (let i = 0; i < 6; i++) b(c0 + 0.2 + i * 1.25, c0 + 1.2 + i * 1.25, y + 1.05, y + 1.5, d0 + 0.6, d0 + 0.62, i % 2 ? 0x55585c : 0xe2b25a, 0) // the kitchen's steel
		// McCafé: its own counter with a glazed case of cakes
		const [m0, m1, n0, n1] = R.cafe; b(m0, m1, y, y + 0.95, n0, n1, 0x3b2a20); b(m0, m1, y + 0.95, y + 1, n0, n1, 0xd8d0c2, 0); b(m0 + 0.1, m0 + 0.75, y + 1, y + 1.4, n0 + 0.1, n0 + 0.5, 0xb9bcc0, 0)
		put(clear, F, box(m1 - m0 - 1, 0.42, 0.5, (m0 + m1) / 2 + 0.4, y + 1, (n0 + n1) / 2)); for (let i = 0; i < 7; i++) put(inner, F, paint(new THREE.CylinderGeometry(0.1, 0.1, 0.09, 12).translate(m0 + 1.05 + i * 0.28, y + 1.06, (n0 + n1) / 2), [0x5a3320, 0xe9dcc2, 0xb3392f][i % 3], 0.05))
		// ordering screens, tables, the golden arches on the west wall
		for (const [u, d] of R.kiosks) { b(u - 0.3, u + 0.3, y, y + 0.7, d - 0.12, d + 0.12, 0xe6e3dc, 0); b(u - 0.33, u + 0.33, y + 0.7, y + 1.95, d - 0.06, d + 0.06, DARK, 0); for (const s of [-0.075, 0.07]) { b(u - 0.28, u + 0.28, y + 0.78, y + 1.88, d + s, d + s + 0.005, 0xfaf4e4, 0); for (let i = 0; i < 6; i++) b(u - 0.22 + (i % 2) * 0.24, u - 0.02 + (i % 2) * 0.24, y + 0.9 + (i >> 1) * 0.3, y + 1.1 + (i >> 1) * 0.3, d + s - 0.003, d + s + 0.008, [0xc9852f, 0xb5402a, 0x6d8f3a][i % 3], 0.05) } }
		R.tables.forEach(([u, d], i) => { table(u, d, y, foodTurn(i), [0x7d8a3c, 0xc9652a, 0x55585c][i % 3]); if (i % 2 === 0) { put(inner, F, paint(new THREE.CylinderGeometry(0.01, 0.01, 1.4, 5).translate(u, 3.85, d), DARK)); put(heads, F, ball(0.13, u, 3.1, d)) } })
		for (const s of [-1, 1]) put(inner, F, paint(arch(0), 0xf2b81c, 0).applyMatrix4(new THREE.Matrix4().makeScale(s, 1, 1)).translate(-s * 0.24, 0, 0).rotateY(Math.PI / 2).translate(u0 + 0.15, 2.1, -6.5))
		for (let u = u0 + 1.2; u < u1; u += 2.1) for (let d = d1 - 1; d > d0 + 0.8; d -= 2.1) disc(u, R.top - 0.02, d)
	}
	const CLOTH = [0x1f2126, 0x6f6a60, 0xb9ab92, 0xe8e2d4, 0x3b4a5e, 0x7a4a34, 0x4e5844, 0x9c2f2b]
	// clothes on a rail from u0 to u1 (or, turned, along d): each a thin slab on its hanger
	const rail = (p, q, d, h, turned = false) => {
		const n = Math.floor((q - p) / 0.085), k = Math.abs(Math.round((p * 7 + d * 13 + h * 5) * 3)); const bx = (a, e, y0, y1, w, hex, v) => turned ? b(d - w, d + w, y0, y1, a, e, hex, v) : b(a, e, y0, y1, d - w, d + w, hex, v)
		bx(p, q, h, h + 0.03, 0.015, DARK, 0)
		for (let i = 0; i < n; i++) { const g = Math.floor(i / 6) + k, a = p + 0.04 + i * 0.085, len = 0.62 + 0.42 * ((g * 0.618) % 1); bx(a, a + 0.05, h - 0.06 - len, h - 0.06, 0.21, CLOTH[(g * 5) % 8], 0.12) }
	}
	const stand = (p, q, d, y) => { rail(p, q, d, y + 1.45); for (const u of [p, q]) { b(u - 0.015, u + 0.015, y, y + 1.48, d - 0.015, d + 0.015, DARK, 0); b(u - 0.015, u + 0.015, y, y + 0.03, d - 0.28, d + 0.28, DARK, 0) } }
	const stack = (u, d, y) => { b(u - 0.8, u + 0.8, y + 0.72, y + 0.78, d - 0.45, d + 0.45, 0xd9d3c6, 0); for (const s of [-0.74, 0.74]) b(u + s - 0.03, u + s + 0.03, y, y + 0.72, d - 0.42, d + 0.42, DARK, 0); for (let i = 0; i < 8; i++) for (let k = 0; k < 2 + (i * 3) % 4; k++) b(u - 0.72 + (i % 4) * 0.37, u - 0.42 + (i % 4) * 0.37, y + 0.78 + k * 0.05, y + 0.825 + k * 0.05, d - 0.38 + (i >> 2) * 0.42, d - 0.06 + (i >> 2) * 0.42, CLOTH[(i * 3 + Math.round(u)) % 8], 0.06) }
	const dummy = (u, d, y) => { const c = CLOTH[Math.round(u * 3) % 8], c2 = CLOTH[Math.round(u * 5 + 2) % 8], g = [ball(0.1, 0, 1.68, 0, 0.85, 1.15, 0.95, 10), ...[-0.09, 0.09].map(x => new THREE.CapsuleGeometry(0.05, 0.75, 3, 8).translate(x, 0.45, 0)), new THREE.CylinderGeometry(0.04, 0.05, 0.12, 8).translate(0, 1.54, 0)].map(q => paint(q, 0xd9d2c6, 0)); g.push(paint(new THREE.CylinderGeometry(0.19, 0.15, 0.6, 12).scale(1, 1, 0.65).translate(0, 1.2, 0), c), paint(new THREE.CylinderGeometry(0.15, 0.25, 0.55, 12).scale(1, 1, 0.75).translate(0, 0.66, 0), c2), ...[-1, 1].map(s => paint(new THREE.CapsuleGeometry(0.045, 0.52, 3, 8).rotateZ(s * 0.14).translate(s * 0.25, 1.17, 0), c))); group(u, y + 0.16, d, 0, g) }
	{ // ---- Zara ----
		const R = ROOMS.shop, [u0, u1] = R.u, [d1, d0] = R.d, y = R.floor
		shell(R, 0xc8c2b6, WHITE, 0xefeeea); b(u1 - 0.08, u1, y, R.top, d0, d1, WHITE, 0)
		for (const [p, q, d] of R.rails) stand(p, q, d, y)
		for (let u = u0 + 0.5; u < u1 - 2.4; u += 2.6) { rail(u, u + 2.1, d0 + 0.35, y + 1.95); if (u < u0 + 9 || u > u1 - 10) rail(u, u + 2.1, d0 + 0.35, y + 1.0) } // two tiers along the back
		for (const [u, s] of [[u0 + 0.35, 1], [u1 - 0.35, -1]]) for (let d = d0 + 1.6; d < -3.4; d += 2.6) { rail(d, d + 2.1, u, y + 1.95, true); rail(d, d + 2.1, u, y + 1.0, true) }
		for (const [u, d] of R.stacks) stack(u, d, y)
		// dummies on a low stage in the windows beside the doors
		for (const [u, d] of R.dummies) dummy(u, d, y)
		for (const [p, q, d, e] of R.stages) b(p, q, y, y + 0.16, d, e, 0xf2efe8, 0)
		// the desk before a dark panel with the name, fitting rooms beside it
		const [c0, c1, k0, k1] = R.counter; b(c0, c1, y, y + 1, k0, k1, 0xf2efe8, 0); b(c0, c1, y + 1, y + 1.04, k0, k1, DARK, 0); for (const u of [c0 + 0.8, c1 - 0.8]) b(u - 0.17, u + 0.17, y + 1.1, y + 1.36, k0 + 0.3, k0 + 0.34, DARK, 0)
		b(c0 - 0.4, c1 + 0.4, y, R.top, d0 + 0.62, d0 + 0.7, 0x2c2c2f, 0); sign(F, c0, c1, y + 1.9, y + 2.95, d0 + 0.74, 'ZARA', 'bare')
		for (let u = u0 + 1.4; u < u1; u += 1.9) for (let d = d1 - 1; d > d0 + 0.6; d -= 1.9) disc(u, R.top - 0.02, d, 0.07)
	}
	{ // ---- Bershka ----
		const R = ROOMS.young, [u0, u1] = R.u, [d1, d0] = R.d, y = R.floor
		shell(R, 0xe2dfd8, 0xefede8, 0xd9d8d4); b(u1 - 0.08, u1, y, R.top, d0, d1, 0xefede8, 0)
		for (let d = d1 - 0.8; d > d0 + 0.3; d -= 0.42) b(u0 + 0.1, u1 - 0.1, R.top - 0.22, R.top - 0.08, d - 0.03, d + 0.03, 0xf4f3ef, 0) // the slatted ceiling
		for (const [p, q, d] of R.rails) stand(p, q, d, y); for (const [u, d] of R.stacks) stack(u, d, y); for (const [u, d] of R.dummies) dummy(u, d, y); for (const [p, q, d, e] of R.stages) b(p, q, y, y + 0.16, d, e, 0xffffff, 0)
		for (let d = d0 + 1.2; d < -2.8; d += 2.5) for (const u of [u0 + 0.35, u1 - 0.35]) { rail(d, d + 2, u, y + 1.95, true); rail(d, d + 2, u, y + 1.0, true) }
		// shelves of folded jeans along the back, a wooden frame beside the desk
		for (let r = 0; r < 5; r++) { const h = y + 0.4 + r * 0.42; b(7.9, u1 - 0.9, h, h + 0.03, d0 + 0.08, d0 + 0.45, 0xffffff, 0); for (let i = 0; i < 9; i++) for (let k = 0; k < 2 + (i + r) % 3; k++) b(8 + i * 0.45, 8.36 + i * 0.45, h + 0.03 + k * 0.07, h + 0.095 + k * 0.07, d0 + 0.1, d0 + 0.42, [0x2f4a6d, 0x5b7da3, 0x1e2733, 0x8ea9c4][(i * 3 + r) % 4], 0.08) }
		for (const u of [7.55, 7.7]) b(u, u + 0.08, y, y + 2.6, d0 + 0.1, d0 + 1.1, 0xa8713f, 0.06)
		const [c0, c1, k0, k1] = R.counter; b(c0, c1, y, y + 1, k0, k1, 0xffffff, 0); b(c0, c1, y + 1, y + 1.04, k0, k1, 0x8a8d90, 0); for (const u of [c0 + 0.8, c1 - 0.8]) b(u - 0.17, u + 0.17, y + 1.1, y + 1.36, k0 + 0.3, k0 + 0.34, DARK, 0)
		b(c0 - 0.2, c1, y, R.top - 0.3, d0 + 0.1, d0 + 0.2, 0x55585c, 0); sign(F, c0, c1 - 0.2, y + 2, y + 2.85, d0 + 0.24, 'Bershka', 'bare')
		for (let u = u0 + 1.2; u < u1; u += 1.8) for (let d = d1 - 1; d > d0 + 0.6; d -= 1.68) disc(u, R.top - 0.24, d, 0.07)
	}
	{ // ---- Costa Coffee's deck before the mall's entrance ----
		const C = COSTA, y = C.top, g = C.gate, M = 0x7d1f33, top = 4.68, lo = 3.78, B = (u0, u1, y0, y1, d0, d1, hex, v = 0.02) => block(F, u0, u1, y0, y1, d0, d1, hex, v), P = C.posts
		const ringOf = (u, h, r) => put(parts, F, paint(new THREE.TorusGeometry(r, 0.016, 5, 28).translate(u, h, g), M, 0))
		for (const u of P) B(u - 0.05, u + 0.05, y, top, g - 0.05, g + 0.05, M); for (const h of [lo, top - 0.06]) B(P[0], P[3], h, h + 0.08, g - 0.05, g + 0.05, M)
		for (const [p, q] of [[P[0], P[1]], [P[2], P[3]]]) { for (let k = 1; k < 5; k++) B(p + (q - p) * k / 5 - 0.012, p + (q - p) * k / 5 + 0.012, y, lo, g - 0.012, g + 0.012, M); for (let h = y + 0.4; h < lo; h += 0.42) B(p, q, h, h + 0.024, g - 0.012, g + 0.012, M); ringOf((p + q) / 2, y + 0.75, 0.42); ringOf((p + q) / 2, y + 1.75, 0.42) }
		for (let u = P[0] + 0.12; u < P[3]; u += 0.12) B(u - 0.005, u + 0.005, lo, top, g - 0.005, g + 0.005, M, 0); for (let h = lo + 0.12; h < top; h += 0.12) B(P[0], P[3], h - 0.005, h + 0.005, g - 0.005, g + 0.005, M, 0)
		sign(F, 42, 45.5 + 1, lo, top, g + 0.07, 'COSTA COFFEE', 'bare')
		put(parts, F, paint(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 28).rotateZ(Math.PI / 2).translate(P[1], 3.35, g + 0.5), 0xf0ebe2, 0)); put(parts, F, paint(new THREE.CylinderGeometry(0.31, 0.31, 0.13, 28).rotateZ(Math.PI / 2).translate(P[1], 3.35, g + 0.5), M, 0)); B(P[1] - 0.02, P[1] + 0.02, 3.33, 3.37, g, g + 0.2, M)
		for (const [u, d] of C.umbrellas) { // square, maroon over beige, with a valance
			const h = y + 2.12, w = 1.33; put(parts, F, paint(new THREE.CylinderGeometry(0.04, w * Math.SQRT2, 0.55, 4).rotateY(Math.PI / 4).translate(u, h + 0.275, d), 0x8a2138, 0.02)); B(u - w + 0.02, u + w - 0.02, h - 0.02, h - 0.005, d - w + 0.02, d + w - 0.02, 0xcbb99d)
			for (const s of [-1, 1]) { B(u - w, u + w, h - 0.22, h, d + s * w - 0.012, d + s * w + 0.012, 0x8a2138); B(u + s * w - 0.012, u + s * w + 0.012, h - 0.22, h, d - w, d + w, 0x8a2138) } B(u - 0.03, u + 0.03, y, h, d - 0.03, d + 0.03, 0xd8d8d4); B(u - 0.35, u + 0.35, y, y + 0.08, d - 0.35, d + 0.35, 0x55585c)
		}
		for (const [u, d] of C.tables) table(u, d, y, COSTA_TURN, 0xa62a3c, parts)
		for (const [p, q] of C.planters) { // boxes of pale slats in a maroon frame, ivy hanging over
			const n = Math.round((q - p) / 1), w = (q - p) / n, [d0, d1] = C.at
			for (let i = 0; i < n; i++) { const a = p + i * w + 0.03, e = a + w - 0.06; B(a + 0.04, e - 0.04, y + 0.22, y + 0.72, d0 + 0.05, d1 - 0.05, 0x8d8270); for (let u = a + 0.05; u < e - 0.06; u += 0.085) for (const [f, h] of [[d1 - 0.05, d1 - 0.02], [d0 + 0.02, d0 + 0.05]]) B(u, u + 0.06, y + 0.2, y + 0.74, f, h, 0xe8dcc4, 0.05)
				for (const u of [a, e - 0.04]) for (const d of [d0, d1 - 0.04]) B(u, u + 0.04, y, y + 0.78, d, d + 0.04, M); for (const d of [d0, d1 - 0.04]) for (const h of [y + 0.03, y + 0.75]) B(a, e, h, h + 0.03, d, d + 0.04, M)
				for (let k = 0; k < 14; k++) { const s = Math.sin(k * 5.3 + i * 2.1 + p), t = Math.cos(k * 3.7 + i); put(parts, F, paint(ball(0.13, a + (e - a) * (k + 0.5) / 14, y + 0.82 + 0.07 * s - (k % 3 ? 0 : 0.16), (d0 + d1) / 2 + (k % 3 ? 0.2 * t : 0.3), 1.1, 0.8, 1, 6), k % 4 ? 0x5c8038 : 0x86963f, 0.25)) } }
		}
	}
	// before everyone who sits (shopPeopleCore.mjs): at McDonald's a tray with a box and a paper cup, at Costa a cup on its saucer
	for (const s of SITTING) {
		const costa = s.y === COSTA.top, k = 0.19 / SIT, u = s.table[0] + (s.u - s.table[0]) * k, d = s.table[1] + (s.d - s.table[1]) * k, list = s.d < ROOMS.food.d[0] ? inner : parts
		group(u, s.y + 0.76, d, s.h, costa ? [paint(new THREE.CylinderGeometry(0.075, 0.06, 0.012, 14).translate(0, 0.006, 0), 0xf4f1ea, 0), paint(new THREE.CylinderGeometry(0.045, 0.03, 0.065, 12).translate(0, 0.045, 0), 0xf4f1ea, 0), paint(new THREE.CylinderGeometry(0.038, 0.038, 0.004, 12).translate(0, 0.078, 0), 0x6b3f22, 0)]
			: [paint(box(0.36, 0.014, 0.26), 0x5a4334, 0), paint(box(0.12, 0.07, 0.12, -0.08, 0.014, 0.01), 0xd9a21c, 0.05), paint(new THREE.CylinderGeometry(0.042, 0.03, 0.14, 12).translate(0.1, 0.084, 0.03), 0xf4f1ea, 0), paint(new THREE.CylinderGeometry(0.043, 0.043, 0.03, 12).translate(0.1, 0.1, 0.03), 0xb5402a, 0)], list)
	}
	{ // ---- McDonald's service window beside the entrance, the arch on a wooden box ----
		const D = F.L / MALL.walls[0].bays.length, a = 7 * D + 0.5, e = 8 * D - 0.5, y = TERRACE.top
		block(F, a, e, y - 0.6, 3.75, 0, 0.06, 0x2f2d2c, 0); for (let u = a + 1.16; u < e - 0.2; u += 1.16) block(F, u - 0.01, u + 0.01, y, 3.75, 0.06, 0.07, 0x1c1b1b, 0)
		const [p, q] = [a + 2.5, a + 3.5]; block(F, p, q, y + 1.05, y + 2.6, 0.06, 0.09, 0xf3ecd6, 0, inner); block(F, p, q, y + 1.05, y + 1.5, 0.09, 0.1, 0xb9bcc0, 0, inner); for (const [x0, x1, y0, y1] of [[p - 0.08, p, 0.97, 2.68], [q, q + 0.08, 0.97, 2.68], [p, q, 0.97, 1.05], [p, q, 2.6, 2.68], [(p + q) / 2 - 0.03, (p + q) / 2 + 0.03, 1.05, 2.6]]) block(F, x0, x1, y + y0, y + y1, 0.06, 0.16, 0xf2f0ea, 0)
		block(F, p - 0.15, q + 0.15, y + 0.9, y + 0.97, 0.06, 0.4, 0xb9bcc0, 0); for (let k = 0; k < 5; k++) block(F, p - 0.05, q + 0.05, y + 0.1 + k * 0.15, y + 0.2 + k * 0.15, 0.06, 0.12, 0x8a5128, 0.06)
		block(F, a + 0.4, a + 1.5, y, y + 1.15, 0.7, 1.25, 0xb0622a, 0.05); for (const s of [-1, 1]) put(parts, F, paint(arch(0), 0xf2b81c, 0).applyMatrix4(new THREE.Matrix4().makeScale(s * 0.85, 0.85, 1)).translate(a + 0.95 - s * 0.2, y + 1.15, 0.95))
	}
}
