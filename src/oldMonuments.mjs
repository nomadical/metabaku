// The Old City's monuments by the Maiden Tower, modelled: the Bukhara and Multani caravanserais, the market square with
// its arcade and carved gravestones, the Haji Gayib bath-house, the footings of St Bartholomew's chapel.
// Layout: oldMonumentsCore.mjs. One mesh at absolute heights (terrainMode 'off'), each on the ground at its `on`.
import * as THREE from 'three'
import { Mesher } from './stadiumMall.mjs?v=12'
import { terrainMode } from './terrain.mjs?v=12'
import * as K from './oldMonumentsCore.mjs?v=2'
import { stoneKit, stone, dist, arch, STONE, PALE, TRIM, ROOF, PAVE, WOOD, DARK, IRON, WATER, RUBBLE, ASHLAR, LATTICE, SLABS, CARVED, PLAIN, UNLIT } from './stoneKit.mjs?v=1'

const GRAVEL = 0xb4ad9d, GREY = 0x9a9488, TILE = 0xa8a291, LEAF = 0x6f8f4a, BARK = 0x6b5a45
const DIM = { em: [0.03, 0.024, 0.015] } // no floodlight of its own, a little from the walls round it

export function oldMonuments(proj, ground, uNight) {
	const m = new Mesher(), O = proj(49.85, 40.375), up = o => ground(o[0] + O[0], o[1] + O[1])
	const { flat, block, beam, pierced, panel, turn, domeProfile, column, windows } = stoneKit(m)
	const { along } = K
	// a flat ring between two outlines
	const deck = (P, hole, y, col, o) => {
		const V = p => p.map(q => new THREE.Vector2(...q)), A = [...P, ...hole]
		for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V(P), [V(hole)])) m.tri([A[a][0], y, A[a][1]], [A[b][0], y, A[b][1]], [A[c][0], y, A[c][1]], col, { ...o, uv: [A[a], A[b], A[c]], face: 1 })
	}
	const wall = (y, { a, b, t, y0, y1, holes }, col = STONE) => pierced(a, b, t, y + y0, y + y1, holes.map(([s, w, h, sill]) => [s, w, y + h, y + (sill ?? y0)]), col)
	const railing = (P, y, h = 0.9) => P.slice(1).forEach((b, i) => {
		const a = P[i], l = dist(a, b), n = Math.max(1, Math.round(l / 1.6))
		for (const k of [0.12, h]) beam(a, b, 0.05, y + k - 0.05, y + k, IRON, UNLIT)
		for (let j = 0; j <= n; j++) { const [x, z] = along(a, b, l * j / n); m.prism([[x - 0.04, z - 0.04], [x + 0.04, z - 0.04], [x + 0.04, z + 0.04], [x - 0.04, z + 0.04]], y, y + h + 0.08, IRON) }
	})

	// ---------- the caravanserais ----------
	for (const I of K.INNS) {
		const M = K.inn(I), y = up(I.on), top = y + M.top
		for (const w of M.walls) wall(y, w)
		for (const P of M.floors) flat(P, y + M.F, PAVE, SLABS)
		// the roof's deck, a parapet over it on both sides; the gate block's own
		deck(K.grow(I.P, -0.3), M.O, top - 0.35, ROOF, PLAIN)
		M.O.forEach((a, i) => beam(a, M.O[(i + 1) % 8], 0.6, top - 0.35, top, TRIM, PLAIN))
		I.P.forEach((a, i) => beam(a, I.P[(i + 1) % 4], 0.2, top - 0.16, top + 0.04, TRIM, PLAIN))
		flat(M.gateRoof, y + M.gateH - 0.02, ROOF, PLAIN)
		M.gateRoof.forEach((a, i) => { const b = M.gateRoof[(i + 1) % 4]; beam(a, b, 0.2, y + M.gateH - 0.2, y + M.gateH + 0.02, TRIM, PLAIN) })
		{ const [a, b] = [M.gateRoof[2], M.gateRoof[3]]; beam(a, b, 0.2, top - 0.35, y + M.gateH, STONE, ASHLAR); for (const [p, q] of [[1, 2], [3, 0]]) beam(M.gateRoof[p], M.gateRoof[q], 0.2, top - 0.35, y + M.gateH, STONE, ASHLAR) }
		if (I.pool) { const [x, z, r] = I.pool, f = y + M.F; turn([x, z], [[r, f], [r, f + 0.45], [r - 0.25, f + 0.45], [r - 0.25, f + 0.3]], TRIM, PLAIN, 8); flat(Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * Math.PI / 4) * (r - 0.1), z + Math.sin(i * Math.PI / 4) * (r - 0.1)]), f + 0.32, WATER, UNLIT) }
		if (I.tree) { const [x, z, h] = I.tree, f = y + M.F; turn([x, z], [[0.16, f], [0.1, f + h * 0.6]], BARK, UNLIT, 6); for (const [dx, dz, s, r] of [[0, 0, 0.42, 1.7], [0.9, 0.5, 0.5, 1.2], [-0.8, 0.6, 0.55, 1.1]]) turn([x + dx, z + dz], [[0.05, f + h * s], [r * 0.85, f + h * (s + 0.12)], [r, f + h * (s + 0.24)], [r * 0.6, f + h * (s + 0.38)], [0.05, f + h * (s + 0.45)]], LEAF, UNLIT, 7, dx) }
		for (const d of M.doors) panelBoth(d.a, d.b, d.s, d.w, y + d.y0, y + d.y1, d.in)
		// slits either side of the gate
		const s = I.gate.side, a = I.P[s], b = I.P[(s + 1) % 4], at = dist(a, M.foot)
		for (const k of [-5.2, 5.2, 9]) if (!I.plain && at + k > 1 && at + k < dist(a, b) - 1) for (const e of [-1, 1]) panel(a, b, at + k, 0.18, y + 2.1, y + 3.1, e * 0.05, DARK, UNLIT)
	}
	// a plank door with a pointed head, on both faces of a line
	function panelBoth(a, b, s, w, y0, y1, d) {
		const l = dist(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], N = 6
		for (const e of [-d, d]) {
			const p = (k, y) => [a[0] + u[0] * (s + k * w / 2) + u[1] * e, y, a[1] + u[1] * (s + k * w / 2) - u[0] * e], h = t => y1 - w * 0.5 * (1 - arch(t))
			for (let i = 0; i < N; i++) { const t0 = -1 + 2 * i / N, t1 = -1 + 2 * (i + 1) / N; m.quad(p(t0, y0), p(t1, y0), p(t1, h(t1)), p(t0, h(t0)), WOOD) }
		}
	}

	// ---------- the market square ----------
	{
		const S = K.SQUARE, y = up(S.on), { front, back } = K.arcade(), spring = S.sill + 1.75
		flat([...front, S.wall[1]], y + S.floor, GRAVEL, DIM)
		// paved walks across the gravel
		for (const [a, b, w] of [[[-1111.8, 958], [-1121.6, 942.2], 1.1], [[-1113, 937.4], [-1111.6, 950.6], 1.1]]) beam(a, b, w, y + 0.1, y + S.floor + 0.03, PAVE, SLABS)
		{ const [x, z] = S.stones.at(-1); flat(Array.from({ length: 20 }, (_, i) => [x + Math.cos(i * Math.PI / 10) * 1.9, z + Math.sin(i * Math.PI / 10) * 1.9]), y + S.floor + 0.05, PAVE, SLABS) } // a paved round under the big stone
		front.slice(1).forEach((b, i) => {
			const a = front[i], l = dist(a, b), n = S.arches[i], w = l / n, P = [a, b, back[i + 1], back[i]]
			block(P, y - 1, y + S.sill, STONE, ASHLAR, PAVE)
			flat(P, y + S.h - 0.4, STONE, PLAIN); flat(P, y + S.h, ROOF, PLAIN)
			pierced(back[i], back[i + 1], 0.5, y - 1, y + S.h, [], RUBBLE)
			pierced(a, b, 0.36, y + spring, y + S.h, Array.from({ length: n }, (_, k) => [(k + 0.5) * w, w - 0.34, y + S.h - 0.55]))
			for (let k = i ? 1 : 0; k <= n; k++) column(...along(a, b, w * k), y + S.sill, y + spring, 0.14)
			beam(a, b, 0.56, y + S.h, y + S.h + 0.2, TRIM, PLAIN); beam(back[i], back[i + 1], 0.6, y + S.h, y + S.h + 0.2, TRIM, PLAIN)
		})
		for (const k of [0, 3]) pierced(front[k], back[k], 0.36, y - 1, y + S.h + 0.2, k ? [] : [[K.SQUARE.depth / 2, 1.5, y + S.h - 0.7, y + S.sill]])
		{ const [a, b] = S.wall; beam(a, b, 0.5, y - 1, y + 1.45, STONE, ASHLAR); beam(a, b, 0.66, y + 1.45, y + 1.6, TRIM, PLAIN); beam(back[3], a, 0.5, y - 1, y + 1.45, STONE, ASHLAR) }
		// gravestones: chests with a stepped foot, carved; idols and rams' rough shapes round them
		const [ux, uz] = [0.85, 0.52]
		S.graves.forEach(([x, z], i) => {
			const L = 0.75 - (i % 3) * 0.08, h = 0.55 + (i * 7 % 4) * 0.09, line = s => [[x - ux * s, z - uz * s], [x + ux * s, z + uz * s]]
			beam(...line(L + 0.1), 0.66, y + 0.05, y + 0.32, GREY, PLAIN); beam(...line(L), 0.46, y + 0.32, y + 0.2 + h, GREY, CARVED)
			beam(...line(L), i % 2 ? 0.2 : 0.46, y + 0.2 + h, y + 0.3 + h, GREY, PLAIN)
		})
		for (const [x, z, r, h] of S.stones) turn([x, z], [[r * 0.8, y], [r, y + h * 0.3], [r * 0.7, y + h * 0.68], [r * 0.52, y + h * 0.76], [r * 0.6, y + h * 0.9], [0.05, y + h]], RUBBLE, PLAIN, 7, x)
	}

	// ---------- the bath-house ----------
	{
		const B = K.BATH, y = up(B.on), P = B.P, p = K.bathPortal(), t = y + B.h
		block(P, y - 1.5, t - 0.2, STONE, ASHLAR, TILE); P.forEach((a, i) => beam(a, P[(i + 1) % P.length], 0.44, t - 0.2, t + 0.05, TRIM, PLAIN))
		// its portal: a round-shouldered arch over a small plank door, plainer than the palace's
		pierced(p.q(-p.W / 2, p.D / 2), p.q(p.W / 2, p.D / 2), p.D, y - 1.5, y + p.H - 0.2, [[p.W / 2, p.aw, y + p.ah, y - 0.1]])
		block([p.q(-p.W / 2, p.D), p.q(p.W / 2, p.D), p.q(p.W / 2, p.D + 0.6), p.q(-p.W / 2, p.D + 0.6)], t - 0.3, y + p.H - 0.2, STONE, ASHLAR)
		block([p.q(-p.W / 2 - 0.1, -0.1), p.q(p.W / 2 + 0.1, -0.1), p.q(p.W / 2 + 0.1, p.D + 0.7), p.q(-p.W / 2 - 0.1, p.D + 0.7)], y + p.H - 0.2, y + p.H, TRIM, PLAIN)
		{ const a = p.q(-1, p.D - 0.12), b = p.q(1, p.D - 0.12); beam(p.q(-0.85, p.D - 0.1), p.q(0.85, p.D - 0.1), 0.12, y, y + 2.75, TRIM, PLAIN); panelBoth(a, b, 1, 1.1, y + 0.05, y + 2.3, 0.1) }
		// the carved screen on the front, slits, a railing round the roof's open sides
		windows(P, 0, y, [[0.62, 1.7, 0.75, 1.5]])
		const E = K.grow(P, -0.35)
		railing([along(E[0], E[1], 5.8), E[1], E[2]], t)
		for (const [x, z, r, h] of B.domes) {
			turn([x, z], domeProfile(r, t - 0.2, 0.25, h, 8), PALE, ASHLAR, r > 2 ? 32 : 18)
			// the little lantern that lets light in and steam out
			const k = Math.max(0.16, r * 0.16), s = t + h
			turn([x, z], [[k * 1.35, s - 0.12], [k * 1.25, s + k * 0.8], [k * 0.75, s + k * 1.7], [0.01, s + k * 2.1]], TRIM, PLAIN, 10)
			for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * Math.PI, c = [x + Math.cos(a) * k * 1.34, z + Math.sin(a) * k * 1.34], q = [-Math.sin(a) * k * 0.3, Math.cos(a) * k * 0.3]; m.quad([c[0] - q[0], s + k * 0.1, c[1] - q[1]], [c[0] + q[0], s + k * 0.1, c[1] + q[1]], [c[0] + q[0], s + k * 0.7, c[1] + q[1]], [c[0] - q[0], s + k * 0.7, c[1] - q[1]], DARK) }
		}
	}

	// ---------- the chapel's footings ----------
	{
		const R = K.RUINS, y = up(R.on)
		R.walls.forEach(([a, b, h], i) => { // rubble broken off at uneven heights
			const l = dist(a, b), n = Math.max(2, Math.round(l / 0.9))
			for (let k = 0; k < n; k++) beam(along(a, b, l * k / n), along(a, b, l * (k + 1) / n), 0.8, y - 1, y + h * (0.62 + 0.38 * Math.abs(Math.sin(i * 2.7 + k * 1.9))), RUBBLE, { ...ASHLAR, ...DIM })
		})
		for (const [i, a] of R.rail.entries()) railing([a, R.rail[(i + 1) % 4]], y, 1)
	}

	const mesh = m.mesh(stone(uNight))
	mesh.position.set(O[0], 0, O[1])
	mesh.name = 'old-monuments'
	mesh.userData.noLift = true
	terrainMode(mesh, 'off')
	return mesh
}
