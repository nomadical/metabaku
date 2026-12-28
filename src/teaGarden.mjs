// Çay Bağı 145 by the Haji Gayib bath-house, modelled: the house with cut corners and pilasters, its glass top floor and
// sign, and the low glazed hall open to the domes, with its rugs, tables and samovar. Layout: teaGardenCore.mjs. The stone
// is one mesh at absolute heights (terrainMode 'off'), the sign another.
import * as THREE from 'three'
import { Mesher } from './stadiumMall.mjs?v=18'
import { terrainMode } from './terrain.mjs?v=16'
import { HOUSE, HALL } from './teaGardenCore.mjs?v=1'
import { stoneKit, stone, dist, PALE, TRIM, DARK, ASHLAR, CARVED, RUSTIC, PLAIN, UNLIT } from './stoneKit.mjs?v=3'

const WALL = 0xd9bf8f, TIMBER = 0x6b4527, BROWN = 0x3a2a20, PANE = 0x66808a, GLASS = 0x44545c, CLOTH = 0xe8e0cc, BRASS = 0xb98a35, RUGS = [0x8e2a22, 0x7a2230, 0x9c4a24]
const SOFT = { em: [0.13, 0.095, 0.05] }, GLOW = { em: [1, 0.68, 0.32] }, WARM = { em: [0.55, 0.36, 0.17] }

export function teaGarden(proj, ground, uNight) {
	const m = new Mesher(), O = proj(49.85, 40.375), up = o => ground(o[0] + O[0], o[1] + O[1]), group = new THREE.Group()
	const { flat, block, beam, turn, grow } = stoneKit(m)
	const at = (a, b) => { const l = dist(a, b), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return (s, y, d) => [a[0] + t[0] * s + t[1] * d, y, a[1] + t[1] * s - t[0] * d] }
	// a flat block standing out from the wall a-b, d0 to d on its left
	const bar = (a, b, s, w, ya, yb, d, col, o = SOFT, d0 = 0) => {
		const p = at(a, b), [l, r] = [s - w / 2, s + w / 2]
		m.quad(p(l, ya, d), p(r, ya, d), p(r, yb, d), p(l, yb, d), col, { ...o, uv: [[l, ya], [r, ya], [r, yb], [l, yb]] })
		for (const k of [l, r]) m.quad(p(k, ya, d0), p(k, ya, d), p(k, yb, d), p(k, yb, d0), col, o === GLOW ? UNLIT : { em: o.em })
		for (const h of [ya, yb]) m.quad(p(l, h, d0), p(r, h, d0), p(r, h, d), p(l, h, d), col, o === GLOW ? UNLIT : { em: o.em })
	}
	const area = P => P.reduce((s, p, i) => { const r = P[(i + 1) % P.length]; return s + p[0] * r[1] - r[0] * p[1] }, 0)
	// side i of a ring, turned so that its left is outside
	const side = (P, i) => { const a = P[i], b = P[(i + 1) % P.length]; return area(P) > 0 ? [a, b] : [b, a] }

	// ---------- the house ----------
	{
		const P = HOUSE.P, y = up(HOUSE.on), F = HOUSE.floors, top = y + HOUSE.h
		block(P, y - 2, y + F[3], WALL, { ...RUSTIC, em: SOFT.em })
		block(grow(P, 0.14), y + F[3], y + F[3] + 0.3, TRIM, SOFT); block(grow(P, 0.36), y + F[3] + 0.3, top, TRIM, SOFT)
		for (const f of HOUSE.fronts) {
			const [a, b] = side(P, f.side), l = dist(a, b), bay = l / f.bays, n = f.pairs ? 2 : 1, w = f.pairs ? 0.86 : Math.min(1.15, bay * 0.4)
			bar(a, b, l / 2, l, y - 2, y + 0.7, 0.12, TRIM, { ...ASHLAR, em: SOFT.em })
			for (const h of [F[1] - 0.28, F[2] - 0.22]) { bar(a, b, l / 2, l + 0.1, y + h, y + h + 0.24, 0.16, TRIM); bar(a, b, l / 2, l, y + h - 0.16, y + h, 0.08, PALE) }
			// a pilaster at each end and between the bays, its head a little wider
			for (let k = 0; k <= f.bays; k++) { const s = Math.min(l - 0.27, Math.max(0.27, k * bay)); for (const [h0, h1] of [[F[1], F[2] - 0.38], [F[2], F[3]]]) { bar(a, b, s, 0.5, y + h0, y + h1, 0.13, PALE); bar(a, b, s, 0.62, y + h1 - 0.34, y + h1, 0.19, TRIM); bar(a, b, s, 0.62, y + h0, y + h0 + 0.25, 0.17, TRIM) } }
			for (let k = 0; k < f.bays; k++) for (let j = 0; j < n; j++) for (let e = 0; e < 3; e++) {
				const s = (k + 0.5) * bay + (n > 1 ? (j - 0.5) * 1.35 : 0), lit = (f.side * 7 + k * 5 + j * 3 + e * 11) % 5 < 2 ? GLOW : UNLIT, low = y + F[e] + (e ? 0.95 : 1.05), high = y + F[e] + (e ? 2.85 : 2.75), door = !e && f.door === k
				if (door) { bar(a, b, s, 1.7, y + 0.05, y + 2.95, 0.1, TRIM); bar(a, b, s, 1.3, y + 0.15, y + 2.65, 0.13, 0x6a2018, UNLIT); for (const q of [-1, 1]) bar(a, b, s + q * 0.32, 0.42, y + 0.4, y + 2.4, 0.16, 0x7d2a1f, UNLIT); for (let i = 0; i < 4; i++) bar(a, b, s, 2.6 + (3 - i) * 0.6, y - 1.6, y + 0.12 - i * 0.18, 0.55 + i * 0.32, TRIM); continue }
				bar(a, b, s, w + 0.34, low - 0.06, high + 0.17, 0.09, PALE); bar(a, b, s, w, low, high, 0.1, GLASS, lit)
				bar(a, b, s, 0.05, low, high, 0.13, TIMBER, UNLIT); bar(a, b, s, w, high - 0.62, high - 0.56, 0.13, TIMBER, UNLIT)
				bar(a, b, s, w + 0.5, low - 0.2, low - 0.06, 0.2, TRIM); if (e) bar(a, b, s, w + 0.2, low - 0.78, low - 0.32, 0.06, PALE); else { // round heads at the street
					const p = at(a, b), N = 8, arc = (r, d, col, o) => { for (let i = 0; i < N; i++) { const u = i / N * Math.PI, v = (i + 1) / N * Math.PI; m.tri(p(s, high, d), p(s - Math.cos(u) * r, high + Math.sin(u) * r, d), p(s - Math.cos(v) * r, high + Math.sin(v) * r, d), col, o) } }
					arc(w / 2 + 0.17, 0.09, PALE, SOFT); arc(w / 2, 0.1, GLASS, lit)
				}
			}
		}
		// the glass floor: timber posts, a row of tall panes that fold away, a shallow roof of cloth between beams
		const G = grow(P, -0.25), t = top + HOUSE.glass, C = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0])
		flat(G, top + 0.02, 0x8b7a63, SOFT)
		G.forEach((_, i) => {
			const [a, b] = side(G, i), l = dist(a, b), n = Math.max(2, Math.round(l / 0.95))
			bar(a, b, l / 2, l, top, top + 0.55, 0.04, TIMBER, UNLIT, -0.04); bar(a, b, l / 2, l, top + 0.55, t - 0.3, 0, PANE, WARM); bar(a, b, l / 2, l + 0.1, t - 0.3, t, 0.08, TIMBER, SOFT, -0.08)
			for (let k = 0; k <= n; k++) bar(a, b, l * k / n, k % n ? 0.05 : 0.24, top + 0.55, t - 0.3, k % n ? 0.03 : 0.08, k % n ? BROWN : TIMBER, UNLIT)
		})
		const E = grow(G, 0.28), rise = 0.7
		E.forEach((a, i) => {
			const b = E[(i + 1) % E.length], n = Math.max(1, Math.round(dist(a, b) / 2)), L = (p, r, k) => [p[0] + (r[0] - p[0]) * k, p[1] + (r[1] - p[1]) * k], h = [a, b].map(() => t + 0.02)
			for (let k = 0; k < n; k++) { const p = L(a, b, k / n), r = L(a, b, (k + 1) / n); m.tri([p[0], h[0], p[1]], [r[0], h[1], r[1]], [C[0], t + rise, C[1]], k % 2 ? CLOTH : 0xd9cfb8, { ...WARM, face: 1 }) }
			beam(a, b, 0.12, t - 0.06, t + 0.08, BROWN, UNLIT)
		})
		// the sign over the door's front
		const f = HOUSE.fronts.find(e => e.sign), [a, b] = side(P, f.side), l = dist(a, b), cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256
		const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'
		g.strokeStyle = '#3d2a1a'; g.lineJoin = 'round'; g.lineWidth = 16
		const put = (...a) => { g.strokeText(...a); g.fillText(...a) }
		g.font = 'italic 700 170px "Snell Roundhand", "Segoe Script", "Brush Script MT", cursive'; put('Çay Bağı 145', 512, 150, 980)
		g.font = '900 52px "Arial Black", Arial, sans-serif'; g.lineWidth = 10; put('KAFE & RESTORAN', 512, 232, 560)
		const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8
		const W = l * 0.92, sign = new THREE.Mesh(new THREE.PlaneGeometry(W, W / 4), new THREE.MeshBasicMaterial({ map: tx, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, color: 0xf6f0e2 })), p = at(a, b)(l / 2, top - 0.35, 0.42)
		sign.position.set(O[0] + p[0], p[1], O[1] + p[2]); sign.rotation.y = Math.atan2(b[1] - a[1], -(b[0] - a[0])); sign.name = 'tea-garden-sign'; sign.userData.noLift = true
		terrainMode(sign, 'off'); group.add(sign)
	}

	// ---------- the hall by the domes ----------
	{
		const P = HALL.P, y = up(HALL.on) + HALL.floor, t = y + HALL.h
		block(P, y - 4, y, WALL, { ...ASHLAR, em: SOFT.em }, 0x7d5b3c)
		P.forEach((_, i) => {
			const [a, b] = side(P, i), l = dist(a, b), n = Math.max(2, Math.round(l / 2.6)), open = i === 0
			for (let k = 0; k <= n; k++) bar(a, b, Math.min(l - 0.1, Math.max(0.1, l * k / n)), 0.2, y, t, 0.1, TIMBER, SOFT, -0.1)
			bar(a, b, l / 2, l, t - 0.25, t, 0.1, TIMBER, SOFT, -0.1)
			if (open) { // the panes folded back against the posts
				for (let k = 1; k <= n; k++) for (let j = 0; j < 4; j++) { const p = at(a, b), s = l * k / n - 0.16 - j * 0.09; m.quad(p(s, y + 0.05, 0.05), p(s, y + 0.05, 0.62), p(s, t - 0.3, 0.62), p(s, t - 0.3, 0.05), PANE, { em: [0.12, 0.09, 0.05] }) }
			} else { bar(a, b, l / 2, l, y, y + 0.5, 0.05, TIMBER, UNLIT, -0.05); bar(a, b, l / 2, l, y + 0.5, t - 0.25, 0, PANE, WARM); for (let k = 1; k < n * 3; k++) if (k % 3) bar(a, b, l * k / n / 3, 0.05, y + 0.5, t - 0.25, 0.03, BROWN, UNLIT) }
		})
		// a roof of cloth strips over the beams, rising to its middle
		const E = grow(P, 0.35), L = (p, r, k) => [p[0] + (r[0] - p[0]) * k, p[1] + (r[1] - p[1]) * k], n = 8
		for (let k = 0; k < n; k++) { const [a0, a1, b0, b1] = [L(E[0], E[1], k / n), L(E[0], E[1], (k + 1) / n), L(E[3], E[2], k / n), L(E[3], E[2], (k + 1) / n)], c0 = L(a0, b0, 0.5), c1 = L(a1, b1, 0.5), col = k % 2 ? CLOTH : 0xd9cfb8, V = (p, h) => [p[0], t + h, p[1]]; m.quad(V(a0, 0), V(a1, 0), V(c1, 0.5), V(c0, 0.5), col, WARM); m.quad(V(c0, 0.5), V(c1, 0.5), V(b1, 0), V(b0, 0), col, WARM); if (k) { beam(a0, c0, 0.09, t - 0.02, t + 0.12, TIMBER, SOFT) } }
		for (const [a, b] of [[E[0], E[3]], [E[1], E[2]]]) { const c = L(a, b, 0.5); m.tri([a[0], t, a[1]], [b[0], t, b[1]], [c[0], t + 0.5, c[1]], CLOTH, WARM) }
		// inside: rugs, tables with four chairs, a lamp on each, the samovar at the door
		const I = grow(P, -0.5), spot = (u, v) => L(L(I[0], I[1], u), L(I[3], I[2], u), v), d = [(I[1][0] - I[0][0]), (I[1][1] - I[0][1])], dl = Math.hypot(...d), e = [d[0] / dl, d[1] / dl], nrm = [e[1], -e[0]]
		const quad = ([x, z], hw, hd) => [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([i, j]) => [x + e[0] * i + nrm[0] * j, z + e[1] * i + nrm[1] * j])
		for (let k = 0; k < 4; k++) {
			const c = spot((k + 0.5) / 4, 0.5); flat(quad(c, 1.55, 1.75), y + 0.03, RUGS[k % 3], { k: 4, em: [0.3, 0.2, 0.1] })
			for (const v of [0.24, 0.76]) {
				const p = spot((k + 0.5) / 4, v); m.prism(quad(p, 0.06, 0.06), y, y + 0.72, DARK); m.prism(quad(p, 0.5, 0.42), y + 0.72, y + 0.77, 0x5a3420, { em: [0.35, 0.24, 0.12] })
				turn(p, [[0.09, y + 0.77], [0.03, y + 0.95], [0.12, y + 0.95], [0.08, y + 1.12]], CLOTH, { em: [1.4, 1, 0.5] }, 8)
				for (const s of [-1, 1]) for (const q of [-0.26, 0.26]) { const c = [p[0] + e[0] * s * 0.78 + nrm[0] * q, p[1] + e[1] * s * 0.78 + nrm[1] * q], bk = [c[0] + e[0] * s * 0.2, c[1] + e[1] * s * 0.2]; m.prism(quad(c, 0.2, 0.2), y + 0.1, y + 0.46, CLOTH, SOFT); m.prism(quad(bk, 0.04, 0.2), y + 0.46, y + 0.88, RUGS[(k + 1) % 3], { k: 4, em: SOFT.em }) }
			}
		}
		const s = [HALL.P[0][0] + 1.1, HALL.P[0][1] + 2.6]; turn(s, [[0.16, y], [0.16, y + 0.05], [0.07, y + 0.12], [0.2, y + 0.3], [0.21, y + 0.52], [0.13, y + 0.6], [0.08, y + 0.68], [0.12, y + 0.76], [0.01, y + 0.78]], BRASS, SOFT, 12)
	}

	const mesh = m.mesh(stone(uNight))
	mesh.position.set(O[0], 0, O[1]); mesh.name = 'tea-garden'; mesh.userData.noLift = true
	terrainMode(mesh, 'off'); group.add(mesh); group.name = 'tea-garden-145'
	return group
}
