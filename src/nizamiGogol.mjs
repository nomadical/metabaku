// Draws what is not a plain front on Nizami past Gogol Street (layout: nizamiCore.mjs): the archway into the yard, the
// rounded corner of the house across, and Urfa Sofrası, which one can walk into. k: as in nizamiEast.mjs
import * as THREE from 'three'
import { paint, lathe, ball, box } from './fountainsSquare.mjs?v=2'
import * as N from './nizamiCore.mjs?v=2'

const COPPER = 0xb06a3a, CREAM = 0xe9dcc2, RED = 0x8f2a1f, TILE = [0x2f7f8f, 0xe8e2d0, 0xb5442f, 0x2c4a78]

export function buildGogol({ frame, block, arched, pier, bars, sign, cornice, put, parts, inner, heads, clear, colors }) {
	const { STONE, STONE2, TRIM, PLINTH, IRON, WOOD } = colors, h = N.GH
	for (const H of N.HOUSES) {
		// the archway: a deep dark vault behind an iron gate
		for (const w of H.walls) w.bays.forEach((b, i) => {
			if (b.t !== 'gate') return
			const F = frame(w.a, w.b), D = F.L / w.bays.length, x0 = i * D, x1 = x0 + D, c = (x0 + x1) / 2, o = 3.3; arched(F, x0, x1, h - 0.3, o, 3.85, 0, 0.34, STONE2); block(F, c - o / 2, c + o / 2, 0, 3.85, 0, 0.03, 0x15130f, 0)
			for (let k = 0; k <= 14; k++) { const x = c - o / 2 + 0.05 + (o - 0.1) * k / 14, t = Math.abs(x - c) / (o / 2), y = 3 + 0.85 * Math.sqrt(Math.max(0, 1 - t * t)); block(F, x - 0.018, x + 0.018, 0.05, y, 0.12, 0.16, IRON, 0) }
			for (const y of [0.25, 1.25, 2.4, 3]) block(F, c - o / 2, c + o / 2, y, y + 0.05, 0.11, 0.17, IRON, 0); for (const s of [-1, 1]) block(F, c + s * (o / 2 + 0.2) - 0.16, c + s * (o / 2 + 0.2) + 0.16, -0.6, 3.0, 0.34, 0.44, TRIM)
		})
		// the rounded corner: rusticated stone, a red-hooded door in the middle
		if (H.round) for (let i = 1; i < H.round.length; i++) {
			const F = frame(H.round[i - 1], H.round[i]); cornice(F, 0, F.L, h, 0.28)
			if (i !== 2) { pier(F, 0, F.L, h - 0.3); continue }
			const c = F.L / 2; arched(F, 0, F.L, h - 0.3, 1.2, 3.1, 0, 0.28, STONE2); block(F, c - 0.6, c + 0.6, 0.02, 3.1, 0, 0.06, WOOD, 0); bars(F, c - 0.6, c + 0.6, 0.05, 2.3, 0.06)
			put(parts, F, paint(new THREE.CylinderGeometry(0.75, 0.75, 0.6, 14, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).translate(c, 2.4, 0.55), RED, 0.03))
		}
	}
	{ // Urfa Sofrası
		const M = N.URFA, F = frame(M.a, M.b), B = M.bay, [x0, x1] = M.x, [z1, z0] = M.z, [d0, d1] = M.door, T = M.top, s0 = M.bays[0] * B, s1 = (M.bays[1] + 1) * B, r = (a, b, c, d, e, f, hex, v = 0.02) => block(F, a, b, c, d, e, f, hex, v, inner)
		const see = (a, b, c, d, z) => put(clear, F, new THREE.PlaneGeometry(b - a, d - c).translate((a + b) / 2, (c + d) / 2, z))
		M.bays.forEach((n, i) => { const a = n * B, e = a + B; pier(F, a, a + 0.5, h - 0.3); pier(F, e - 0.5, e, h - 0.3); block(F, a + 0.5, e - 0.5, 3.8, h - 0.3, 0, 0.28, STONE2); sign(F, a + 0.5, e - 0.5, 3.02, 3.8, 0.3, i ? 'SOFRASI' : 'URFA', 'urfa') })
		for (const [a, e] of [[s0 + 0.5, d0], [d1, s0 + B - 0.5], [s0 + B + 0.5, s1 - 0.5]]) { block(F, a, e, -0.6, 0.45, 0, 0.26, PLINTH); bars(F, a, e, 0.45, 3.05, 0.05); see(a, e, 0.48, 3.02, 0.08) }
		for (const x of [s0 + B + 1.75, s0 + B + 3.05]) block(F, x - 0.03, x + 0.03, 0.45, 3.05, 0.05, 0.12, IRON, 0)
		block(F, d0, d1, -0.6, M.floor, -0.3, 0.3, PLINTH); bars(F, d0 - 0.05, d1 + 0.05, 0, 3.05, 0.05); see(d0, d1, 2.45, 3, 0.08); block(F, d0, d1, 2.38, 2.45, 0.05, 0.12, IRON, 0)
		for (const s of [-1, 1]) { const x = s < 0 ? d0 : d1; r(x - 0.03, x + 0.03, M.floor, 2.38, -0.85, 0.04, 0x4a2d1a, 0) }
		// the shell: boards, cream walls over a tiled dado, beams
		const lo = Math.min(s0, x0), hi = Math.max(s1, x1); r(lo, hi, 0, M.floor, z0, 0, 0x7d5636); for (let x = x0 + 0.18; x < x1; x += 0.18) r(x, x + 0.008, M.floor, M.floor + 0.003, z0, 0, 0x5c3d25, 0)
		r(lo, hi, T, T + 0.1, z0, 0, CREAM); for (let z = z0 + 0.9; z < -0.4; z += 1.45) r(x0, x1, T - 0.18, T, z, z + 0.16, 0x4a2d1a, 0.05)
		r(x0 - 0.02, x0 + 0.05, 0, T, z0, 0, CREAM); r(x1 - 0.05, x1 + 0.02, 0, T, z0, 0, CREAM); r(x0, x1, 0, T, z0, z0 + 0.05, 0x9c5a3c)
		for (const [a, e] of [[lo, s0 + 0.5], [s0 + B - 0.5, s0 + B + 0.5], [s1 - 0.5, hi]]) r(a, e, 0, T, -0.3, -0.02, CREAM); r(lo, hi, 3.05, T, -0.3, -0.02, CREAM)
		for (const x of [x0 + 0.05, x1 - 0.08]) { r(x, x + 0.03, 1.12, 1.18, z0, z1, 0x4a2d1a, 0); for (let i = 0; i < 38; i++) for (let j = 0; j < 4; j++) { const z = z0 + 0.12 + i * 0.24; if (z + 0.23 < z1) r(x, x + 0.02, 0.12 + j * 0.25, 0.36 + j * 0.25, z, z + 0.23, TILE[(i + j * 3) % 7 === 0 ? 2 : (i + j) % 2 ? 1 : (i * 3 + j) % 5 ? 0 : 3], 0.05) } }
		for (const [x, s] of [[x0 + 0.05, 1], [x1 - 0.05, -1]]) for (const z of [-2.4, -4.8, -7]) { r(Math.min(x, x + s * 0.04), Math.max(x, x + s * 0.04), 1.55, 2.35, z - 0.55, z + 0.55, 0x3a2416, 0); r(Math.min(x, x + s * 0.05), Math.max(x, x + s * 0.05), 1.62, 2.28, z - 0.48, z + 0.48, [0xb98a4e, 0x7a94a0, 0xa65a3a][Math.round(-z / 2.4) % 3], 0.02) }
		{ // the counter, half of it the grill: glowing coals, skewers, a copper hood
			const [a, e, c, d] = M.counter, g = 11.9; r(a, g, M.floor, 1, c, d, 0x5a3a22); r(g, e, M.floor, 1, c, d, 0x8a4a30); r(a - 0.05, g, 1, 1.05, c - 0.05, d + 0.05, 0xcfc6b6, 0); r(a, a + 0.3, M.floor, 1, z0, c, 0x5a3a22); r(a - 0.05, a + 0.35, 1, 1.05, z0, c, 0xcfc6b6, 0); for (let i = 0; i < 11; i++) for (let j = 0; j < 4; j++) r(g + 0.05 + i * 0.25, g + 0.28 + i * 0.25, 0.1 + j * 0.22, 0.3 + j * 0.22, d, d + 0.015, TILE[(i + j) % 2 ? 1 : (i + j * 2) % 3], 0.05)
			r(g, e, 1, 1.12, c, c + 0.08, 0x6b3f2a); r(g, e, 1, 1.12, d - 0.08, d, 0x6b3f2a); r(g + 0.05, e - 0.05, 0.98, 1.02, c + 0.08, d - 0.08, 0x2a1512, 0)
			for (let i = 0; i < 26; i++) put(heads, F, ball(0.03, g + 0.15 + (i * 0.618 % 1) * (e - g - 0.3), 1.02, c + 0.14 + (i * 0.377 % 1) * 0.4, 1.4, 0.6, 1, 5))
			for (let i = 0; i < 12; i++) { const x = g + 0.2 + i * 0.21; r(x - 0.006, x + 0.006, 1.13, 1.142, c - 0.08, d + 0.02, 0xb9bcc0, 0); if (i % 5 !== 3) put(inner, F, paint(new THREE.CapsuleGeometry(0.03, 0.3, 2, 6).rotateX(Math.PI / 2).translate(x, 1.14, (c + d) / 2), [0x7a3b22, 0x8f4a2a, 0xb06a3a][i % 3], 0.1)) }
			const hood = new THREE.CylinderGeometry(0.42, 1.72, 1.15, 4, 1, true).rotateY(Math.PI / 4).scale(1.05, 1, 0.5).translate((g + e) / 2, 2.85, (c + d) / 2 - 0.1); put(inner, F, paint(hood, COPPER, 0.03)); r((g + e) / 2 - 0.3, (g + e) / 2 + 0.3, 3.35, T, c + 0.1, d - 0.2, COPPER)
			r(a + 0.3, a + 0.75, 1.05, 1.35, c + 0.15, c + 0.5, 0x2a2a2c, 0); for (let i = 0; i < 5; i++) put(inner, F, paint(lathe([[0.02, 0], [0.13, 0.02], [0.17, 0.06], [0.15, 0.06], [0.02, 0.03]], 12).translate(a + 1.15 + i * 0.36, 1.05, d - 0.25), 0xf2efe8)) // the till, plates
			for (let i = 0; i < 4; i++) put(inner, F, paint(ball(0.1, a + 1.15 + i * 0.36, 1.12, d - 0.25, 1, 0.5, 1, 6), [0x8f4a2a, 0xe0c890, 0x5f8a3a, 0xb8432f][i], 0.1))
			for (const y of [1.6, 2.1]) { r(a, g - 0.2, y, y + 0.04, z0 + 0.05, z0 + 0.32, 0x4a2d1a); for (let i = 0; i < 9; i++) put(inner, F, paint(i % 3 ? new THREE.CylinderGeometry(0.05, 0.06, 0.26, 8).translate(a + 0.2 + i * 0.28, y + 0.17, z0 + 0.18) : lathe([[0.02, 0], [0.09, 0], [0.12, 0.1], [0.05, 0.2], [0.07, 0.28], [0.02, 0.28]], 10).translate(a + 0.2 + i * 0.28, y + 0.04, z0 + 0.18), i % 3 ? [0xb8432f, 0xd8b12e, 0x5f7a3a][i % 4 % 3] : COPPER, 0.05)) }
		}
		M.tables.forEach(([x, z], i) => { // a red cloth, plates, bread; two chairs; a lamp over it
			const g = [paint(box(0.74, 0.04, 0.74, 0, 0.72), 0x5a3a22), paint(box(0.76, 0.012, 0.42, 0, 0.76), RED, 0.03), paint(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 7).translate(0, 0.36, 0), IRON), paint(box(0.42, 0.03, 0.42), IRON), paint(ball(0.09, 0.2, 0.79, 0.1, 1.5, 0.35, 1, 7), 0xd9a55c, 0.08), paint(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8).translate(-0.2, 0.83, 0.12), 0xb8d0d8)]
			for (const s of [-1, 1]) { g.push(paint(new THREE.CylinderGeometry(0.12, 0.08, 0.02, 12).translate(0, 0.78, s * 0.22), 0xf2efe8), paint(ball(0.06, 0, 0.8, s * 0.22, 1.2, 0.5, 1, 6), [0x8f4a2a, 0x5f8a3a, 0xe0c890][(i + s + 1) % 3])); for (const q of [box(0.42, 0.05, 0.42, 0, 0.43, s * 0.68), box(0.42, 0.45, 0.04, 0, 0.5, s * 0.88)]) g.push(paint(q, 0x6b3f24)); for (const [a, b] of [[-0.18, 0.5], [0.18, 0.5], [-0.18, 0.86], [0.18, 0.86]]) g.push(paint(box(0.04, 0.43, 0.04, a, 0, s * b), 0x4a2d1a)) }
			for (const q of g) put(inner, F, q.rotateY(M.turn(i)).translate(x, M.floor, z))
			put(inner, F, paint(new THREE.CylinderGeometry(0.008, 0.008, 1.15, 4).translate(x, 2.97, z), IRON)); put(inner, F, paint(lathe([[0.22, 2.16], [0.18, 2.3], [0.06, 2.4], [0.02, 2.4]], 14).translate(x, 0, z), COPPER)); put(heads, F, ball(0.07, x, 2.2, z, 1, 1, 1, 8))
		})
	}
}
