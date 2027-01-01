// The Old City's other listed monuments, modelled (layout: oldLandmarksCore.mjs): the Khan caravanserai's fronts and tent,
// Gasim bey's, the Khans' Palace, the Underground and Gasimbey baths, the Beyler, Khidir, Chin, Ashur, Molla Ahmed and Mirza Ahmed mosques.
// One mesh at absolute heights (its material draws both sides of a face) (terrainMode 'off'), each on the ground at its `on`.
import { Mesher } from './stadiumMall.mjs?v=19'
import { terrainMode } from './terrain.mjs?v=18'
import { grow, along } from './oldMonumentsCore.mjs?v=3'
import * as L from './oldLandmarksCore.mjs?v=4'
import { stoneKit, oldStone, dist, arch, STONE, PALE, TRIM, ROOF, PAVE, WOOD, DARK, IRON, RUBBLE, ASHLAR, LATTICE, CARVED, PLAIN, UNLIT } from './stoneKit.mjs?v=4'

const CANVAS = 0xeeebe2, GLASS = 0x5f8796, PLASTER = 0xcbc3ae

export function oldLandmarks(proj, ground, uNight) {
	const m = new Mesher(), O = proj(49.85, 40.375), up = o => ground(o[0] + O[0], o[1] + O[1])
	const { flat, block, beam, pierced, turn, domeProfile } = stoneKit(m), side = L.side
	// a flat opening against a side: pointed or square, in a frame
	const pane = (e, s, w, y0, y1, col, { point = false, out = 0.05, frame = 0.14, o = UNLIT } = {}) => {
		const N = point ? 8 : 1, shape = (w, y0, y1, d, col, o) => {
			const h = t => (point ? y1 - w * 0.5 * (1 - arch(t)) : y1), p = (t, y) => { const [x, z] = e.q(s + t * w / 2, d); return [x, y, z] }
			for (let i = 0; i < N; i++) { const t0 = -1 + 2 * i / N, t1 = -1 + 2 * (i + 1) / N; m.quad(p(t0, y0), p(t1, y0), p(t1, h(t1)), p(t0, h(t0)), col, { ...o, uv: [[t0 * w / 2, y0], [t1 * w / 2, y0], [t1 * w / 2, h(t1)], [t0 * w / 2, h(t0)]] }) }
		}
		if (frame) shape(w + frame * 2, y0 - frame, y1 + frame, out, TRIM, PLAIN)
		shape(w, y0, y1, out + 0.04, col, o)
	}
	const cap = (P, t, w = 0.44, col = TRIM) => P.forEach((a, i) => beam(a, P[(i + 1) % P.length], w, t - 0.2, t + 0.05, col, PLAIN))
	const mass = (P, y, h, low, col = STONE) => { block(P, y - low, y + h - 0.2, col, ASHLAR, ROOF); cap(P, y + h) }
	const railing = (P, y, h = 0.95) => P.slice(1).forEach((b, i) => {
		const a = P[i], l = dist(a, b), n = Math.max(1, Math.round(l / 1.6)), g = s => { const p = along(a, b, s); return Math.max(y - 9, up(p)) }
		for (let j = 0; j < n; j++) { // follows the ground from post to post
			const s0 = l * j / n, s1 = l * (j + 1) / n, p = along(a, b, s0), q = along(a, b, s1), f = Math.max(g(s0), g(s1))
			for (const k of [0.15, h]) beam(p, q, 0.05, f + k - 0.05, f + k, IRON, UNLIT)
			const [x, z] = p; m.prism([[x - 0.045, z - 0.045], [x + 0.045, z - 0.045], [x + 0.045, z + 0.045], [x - 0.045, z + 0.045]], Math.min(g(s0), f) - 0.1, f + h + 0.1, IRON)
		}
	})
	// a portal standing out from a side: a pointed arch round a recessed door
	const portal = (P, { side: i, at, W, out }, y0, y1, door, low) => {
		const e = side(P, i), q = e.q, w = W - 1.7, a = q(at - W / 2, out / 2), b = q(at + W / 2, out / 2)
		pierced(a, b, out, y0 - low, y1, [[W / 2, w, y0 + door, y0]], STONE)
		flat([q(at - W / 2, 0), q(at + W / 2, 0), q(at + W / 2, out), q(at - W / 2, out)], y1, ROOF, PLAIN); beam(a, b, out + 0.16, y1, y1 + 0.16, TRIM, PLAIN)
		pane(e, at, w * 0.62, y0, y0 + door * 0.74, WOOD, { point: true, out: 0.03 })
	}
	const lantern = (x, z, s, k, col) => { turn([x, z], [[k, s - 0.1], [k * 1.15, s + k * 0.7], [k * 0.8, s + k * 1.5], [0.01, s + k * 1.9]], col, PLAIN, 10); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, c = [Math.cos(a), Math.sin(a)], r = k * 1.17, t = k * 0.2, p = (u, v) => [x + c[0] * r - c[1] * u * t, s + k * 0.7 + v * t, z + c[1] * r + c[0] * u * t]; m.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), DARK, UNLIT) } }

	// ---------- Khan: glazed arches on the lane, the high front down the slope, the tent ----------
	{
		const K = L.KHAN, y = up(K.on), top = y + K.h, e = side(K.P, 0), b = K.back
		for (const [s, w, h] of K.front) pane(e, dist(K.P[0], K.on) + s, w, y - 0.35, y + h, 0x54483a, { point: true, frame: 0.2 })
		portal(K.P, b, y + b.sill, top + 0.35, 3.4, 3.4)
		{ const f = side(K.P, b.side) // steps down from the portal, windows and slits
			for (let k = 0; k < 7; k++) block([f.q(b.at - 1.5, b.out + 0.02 + k * 0.32), f.q(b.at + 1.5, b.out + 0.02 + k * 0.32), f.q(b.at + 1.5, b.out + 0.02 + (k + 1) * 0.32), f.q(b.at - 1.5, b.out + 0.02 + (k + 1) * 0.32)], y - 4.4, y + b.sill - k * 0.24, STONE, ASHLAR, PAVE)
			for (const s of [3, 6.6, 10.4, 13.4, 21.6, 25]) pane(f, s, 0.7, y + 0.6, y + 1.6, DARK)
			for (let s = 1.4; s < 14.5; s += 1.7) pane(f, s, 0.16, top - 0.95, top - 0.45, DARK, { frame: 0 }) }
		const [px, pz, H] = K.tent, E = grow(K.P, -0.5), R = E.flatMap((a, i) => [0, 1, 2, 3, 4, 5].map(k => along(a, E[(i + 1) % 4], dist(a, E[(i + 1) % 4]) * k / 6)))
		const S = [[0, 0.12], [0.3, 0.9], [0.55, 2], [0.76, 3.5], [0.9, 5], [0.965, H]], at = (p, [t, h], i) => [p[0] + (px - p[0]) * t, top + h + (t ? 0 : 0.7 * Math.sin(Math.PI * (i % 6) / 6)), p[1] + (pz - p[1]) * t]
		R.forEach((p, i) => { const n = (i + 1) % R.length; for (let k = 0; k + 1 < S.length; k++) m.quad(at(p, S[k], i), at(R[n], S[k], n), at(R[n], S[k + 1], n), at(p, S[k + 1], i), CANVAS, { em: [0.06, 0.05, 0.035] }) })
		m.prism([[px - 0.12, pz - 0.12], [px + 0.12, pz - 0.12], [px + 0.12, pz + 0.12], [px - 0.12, pz + 0.12]], y, top + H + 0.7, IRON)
	}

	// ---------- Gasim bey ----------
	{
		const G = L.GASIM, y = up(G.on), top = y + G.h, C = G.glass, N = 6
		mass(G.P, y, G.h, 2.5)
		{ // the front: the portal's block with a plain pointed door through it, small lattices, the pavement along it
			const p = G.portal, e = side(G.P, 0), q = e.q, a = q(p.at - p.W / 2, p.out / 2), b = q(p.at + p.W / 2, p.out / 2), [d, h] = G.pave
			pierced(a, b, p.out, y - 2.5, y + p.H, [[p.W / 2, p.aw, y + h + p.ah, y + h]], STONE)
			flat([q(p.at - p.W / 2, 0), q(p.at + p.W / 2, 0), q(p.at + p.W / 2, p.out), q(p.at - p.W / 2, p.out)], y + p.H, ROOF, PLAIN); beam(a, b, p.out + 0.14, y + p.H, y + p.H + 0.14, TRIM, PLAIN)
			pane(e, p.at, p.aw - 0.06, y + h + 0.02, y + h + p.ah - 0.04, DARK, { point: true, frame: 0, out: 0.03 })
			for (const s of G.lattice) { pane(e, s, 0.62, y + h + 0.75, y + h + 2.05, PALE, { point: true, frame: 0.1, o: LATTICE }) }
			block([q(0.1, 0.02), q(p.at - p.W / 2 - 0.02, 0.02), q(p.at - p.W / 2 - 0.02, p.out + 0.02), q(p.at + p.W / 2 + 0.02, p.out + 0.02), q(p.at + p.W / 2 + 0.02, 0.02), q(e.l - 0.1, 0.02), q(e.l - 0.1, d), q(0.1, d)], y - 2.5, y + h, PALE, ASHLAR, PAVE)
			flat([q(p.at - p.aw / 2, 0.02), q(p.at + p.aw / 2, 0.02), q(p.at + p.aw / 2, p.out), q(p.at - p.aw / 2, p.out)], y + h + 0.005, PAVE, PLAIN)
		}
		G.P.forEach((_, i) => { if (!i) return; const e = side(G.P, i); for (let s = 3; s < e.l - 1.6; s += 4) pane(e, s, 0.5, y + 1.3, y + 2.4, PALE, { point: true, frame: 0.1, o: LATTICE }) })
		C.forEach((a, i) => beam(a, C[(i + 1) % 4], 0.3, top - 0.2, top + 0.6, TRIM, PLAIN))
		for (let k = 0; k < N; k++) { // glazed ridges from side to side
			const on = (f, g) => { const p = along(C[0], C[3], dist(C[0], C[3]) * f), q = along(C[1], C[2], dist(C[1], C[2]) * f); return g ? q : p }, P = (f, g, h) => { const v = on(f, g); return [v[0], top + h, v[1]] }
			const a = k / N, b = (k + 0.5) / N, c = (k + 1) / N
			m.quad(P(a, 0, 0.6), P(a, 1, 0.6), P(b, 1, 1.15), P(b, 0, 1.15), GLASS, UNLIT); m.quad(P(b, 0, 1.15), P(b, 1, 1.15), P(c, 1, 0.6), P(c, 0, 0.6), GLASS, UNLIT)
			for (const g of [0, 1]) { m.tri(P(a, g, 0.6), P(c, g, 0.6), P(b, g, 1.15), TRIM) }
			beam(on(b, 0), on(b, 1), 0.12, top + 1.1, top + 1.2, PALE, PLAIN)
		}
		for (const [x, z, r, h] of G.domes) turn([x, z], domeProfile(r, top - 0.2, 0.2, h, 7), PALE, ASHLAR, 20)
	}

	// ---------- the Khans' Palace ----------
	{
		const K = L.KHANS
		for (const w of K.wings) {
			const y = up(w.on); mass(w.P, y, K.h, 2.5, RUBBLE)
			for (const i of w.windowed) { const e = side(w.P, i), n = Math.max(1, Math.floor(e.l / 3.3)); for (let k = 0; k < n; k++) { const s = (k + 0.5) * e.l / n; pane(e, s, 1.05, y + 2.9, y + 4.8, 0x3a2f28); if (!i) pane(e, s, 0.95, y + 0.45, y + 1.05, DARK) } }
		}
		const T = K.tower, y = up(K.on), [w0, w1] = T.lancets
		for (const w of L.towerWalls()) pierced(w.a, w.b, w.t, y + w.y0, y + w.y1 - 0.2, w.holes.map(([s, w, h, sill]) => [s, w, y + h, y + sill]), STONE)
		flat(T.P, y + T.H - 0.2, ROOF, PLAIN); cap(T.P, y + T.H, 0.5)
		{ const C = grow(T.P, -0.6), h = y + T.arch[1] + 0.5; C.reverse(); const c = C.map(([x, z]) => [x, h, z]); m.quad(c[0], c[1], c[2], c[3], STONE, PLAIN) }
		for (const i of [0, 2]) { const e = side(T.P, i); for (const k of [-1, 0, 1]) pane(e, e.l / 2 + k * 1.15, 0.75, y + w0, y + w1, 0x3a2f28, { point: true }) }
	}

	// ---------- the baths ----------
	for (const B of L.BATHS) {
		const y = up(B.on), t = y + B.h, col = B.plaster ? PLASTER : PALE
		block(B.P, y - B.low, t, RUBBLE, ASHLAR, B.plaster ? PLASTER : ROOF); B.P.forEach((a, i) => beam(a, B.P[(i + 1) % B.P.length], 0.6, t - 0.1, t + 0.3, RUBBLE, ASHLAR))
		for (const [x, z, r, h] of B.domes) { turn([x, z], domeProfile(r, t - 0.1, 0.2, h, 9), col, B.plaster ? PLAIN : ASHLAR, r > 1.8 ? 28 : 18); if (h > 0.6) lantern(x, z, t + h + 0.05, Math.max(0.2, r * 0.2), col) }
		if (B.glass) { const [a, b, c, d] = B.glass, v = ([x, z], h) => [x, t + h, z]; B.glass.forEach((p, i) => beam(p, B.glass[(i + 1) % 4], 0.3, t, t + 0.35, RUBBLE, ASHLAR)); m.quad(v(a, 0.4), v(b, 0.4), v(c, 0.4), v(d, 0.4), GLASS, UNLIT); for (let k = 1; k < 8; k++) beam(along(a, d, dist(a, d) * k / 8), along(b, c, dist(b, c) * k / 8), 0.08, t + 0.38, t + 0.46, IRON, UNLIT) }
	}

	// ---------- the quarter mosques ----------
	for (const M of L.MOSQUES) {
		const y = up(M.on), t = y + M.h
		mass(M.P, y, M.h, M.low, M.rough ? RUBBLE : STONE)
		for (const [i, s, y0, w, h, point, dark] of M.windows || []) pane(side(M.P, i), s, w, y + y0, y + y0 + h, dark ? DARK : PALE, { point, o: dark ? UNLIT : LATTICE, frame: 0.22 })
		for (const [i, s, y0, w, h] of M.carved || []) pane(side(M.P, i), s, w, y + y0, y + y0 + h, PALE, { o: CARVED, frame: 0.08 })
		if (M.kerb) { const [i, d, h] = M.kerb, e = side(M.P, i); beam(e.q(0, d), e.q(e.l, d), 0.35, y - M.low, y + h, TRIM, ASHLAR) }
		if (M.annex) { const { P, h, door: [i, s, y0, w, k, point] } = M.annex; mass(P, y, h, M.low, RUBBLE); pane(side(P, i), s, w, y + y0, y + y0 + k, WOOD, { point }) }
		if (M.door) { const [i, s, y0, w, h, point] = M.door; pane(side(M.P, i), s, w, y + y0, y + y0 + h, WOOD, { point, frame: 0.2 }) }
		if (M.steps) for (const s of L.stairs(M)) block(s.P, y - M.low, y + s.y, STONE, ASHLAR, PAVE)
		if (M.crest) M.P.forEach((_, i) => { const e = side(M.P, i), n = Math.max(1, Math.round(e.l / 0.75)), w = e.l / n; for (let k = 0; k < n; k++) for (const [f, h] of [[0.86, 0.2], [0.6, 0.36], [0.3, 0.45]]) beam(e.q((k + 0.5 - f / 2) * w, -0.1), e.q((k + 0.5 + f / 2) * w, -0.1), 0.24 - h * 0.05, t + 0.04, t + 0.04 + h, STONE, PLAIN) })
		if (M.dome) { const [x, z, r, h] = M.dome; turn([x, z], [[r + 0.15, t - 0.2], [r + 0.15, t + 0.6], [r, t + 0.65]], STONE, ASHLAR, 16); turn([x, z], domeProfile(r, t + 0.6, 0.1, h, 10), PALE, PLAIN, 12)
			for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, D = domeProfile(r + 0.05, t + 0.6, 0.1, h + 0.05, 10); for (let k = 0; k + 1 < D.length; k++) { const p = ([q, v], u) => [x + Math.cos(a) * q - Math.sin(a) * u, v, z + Math.sin(a) * q + Math.cos(a) * u]; m.quad(p(D[k], -0.07), p(D[k], 0.07), p(D[k + 1], 0.05), p(D[k + 1], -0.05), TRIM, PLAIN) } } }
		if (M.minaret) {
			const { at, r, base, balcony, top } = M.minaret, b = y + balcony
			turn(at, [[base, y - M.low], [base, t + 0.4], [r * 1.02, t + 1.3]], STONE, ASHLAR, 8, Math.PI / 8)
			turn(at, [[r, t + 1.1], [r * 0.93, b - 0.7], [r * 1.12, b - 0.45], [r * 1.3, b - 0.2], [r * 1.42, b], [r * 0.8, b + 0.01], [r * 0.78, y + top - 0.35], [r * 0.86, y + top - 0.2], [r * 0.55, y + top], [0.01, y + top + 0.12]], STONE, ASHLAR, 20)
			const R = Array.from({ length: 13 }, (_, i) => [at[0] + Math.cos(i * Math.PI / 6) * r * 1.36, at[1] + Math.sin(i * Math.PI / 6) * r * 1.36])
			R.slice(1).forEach((q, i) => { for (const k of [0.45, 0.9]) beam(R[i], q, 0.04, b + k - 0.04, b + k, IRON, UNLIT); const [x, z] = q; m.prism([[x - 0.03, z - 0.03], [x + 0.03, z - 0.03], [x + 0.03, z + 0.03], [x - 0.03, z + 0.03]], b, b + 0.9, IRON) })
		}
		if (M.rail) railing(L.railLine(M), y)
	}

	const mesh = m.mesh(oldStone(uNight))
	mesh.position.set(O[0], 0, O[1])
	mesh.name = 'old-landmarks'
	mesh.userData.noLift = true
	terrainMode(mesh, 'off')
	return mesh
}
