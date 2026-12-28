// School 6 (the Tofiq İsmayılov lyceum) on the hillside south of the Museum of Art, as rebuilt about 2011, from
// photos and aerial imagery (looked at 2026-12-28, not copied or traced), on OSM's outline.
//
// The long front looks north to the park: a grooved base, a gallery of paired columns, three storeys between pilasters and
// round dormers in a metal roof; in the middle a pavilion with four giant columns, a tall arched window, a dome with a
// lantern, and stairs down both ways from the door. Behind the east end, which has a pediment, lies a forecourt with the
// other door under a canopy; the wing across it has a glazed roof.
// Heights are scaled from a photo nearly square to the front, by the pavilion's width on the map: good to two metres. The ground
// model climbs seven metres along the front, more than the photos show, so the west end stands a little deep.
// Guesses: the backs and the west court, the stairs' length, the lighting. The forecourt's fence is left out, because the map's
// drive runs through it. The carving is only hinted at.
import { plan } from './cityMosques.mjs?v=3'
import { baseOf } from './terrain.mjs?v=17'
import { frontKit, METAL, SEAM, GLASS, PANE, DIM } from './frontKit.mjs?v=2'
import { stone, PAVE, ASHLAR, RUSTIC, CARVED, PLAIN, UNLIT } from './stoneKit.mjs?v=3'

const PALE = 0xcfc3a6, TRIM = 0xb9aa8a, BAR = 0x5b5148, SKY = 0x2b3a44

// s runs west along the park front from its east end, d into the block
export function school6(spec, proj, uNight, ground = null) {
	const pl = plan(spec, proj, ground), { xz, y, box } = pl, { m, flat, block, grow, turn, column, v, wall, window, door, rail, balcony, mansard } = frontKit(pl, TRIM, BAR)
	const { walls: W, storeys: [G, F2, F3, F4, H], top: T, pavilion: { from: a, to: b, out: D0, h: PH, dome: DH } } = spec, FOOT = y - 7, L = W[5][0], c = (a + b) / 2
	const base = ground ? baseOf(ground, spec.ring.map(p => proj(...p))) : 0, land = (s, d) => ground ? ground(...xz(s, d)) - base - y : 0 // the ground's height over the floor line
	// over the gallery the pavilion's wall stands back behind its columns
	const P = W.map(p => xz(...p)), U = W.map(([s, d]) => xz(s, d === D0 ? spec.pavilion.back : d)), band = (p, h0, h1, o, col = TRIM) => block(grow(p, o), y + h0, y + h1, col, PLAIN, METAL)
	const inside = (s, d) => { let i = false; for (let j = 0, k = W.length - 1; j < W.length; k = j++) if ((W[j][1] > d) !== (W[k][1] > d) && s < (W[k][0] - W[j][0]) * (d - W[j][1]) / (W[k][1] - W[j][1]) + W[j][0]) i = !i; return i }

	// ---------- walls, bands, roofs ----------
	block(P, FOOT, y + G, PALE, RUSTIC, METAL); m.wall(P, y + G, y + F2, PALE, RUSTIC, true); m.wall(U, y + F2, y + H, PALE, ASHLAR, true); flat(U, y + H + 0.32, METAL)
	for (const [p, h0, h1, o] of [[P, G - 0.3, G, 0.12], [P, F2 - 0.45, F2, 0.25], [U, F4 - 0.65, F4 - 0.35, 0.2], [U, H - 0.75, H - 0.45, 0.2]]) band(p, h0, h1, o)
	band(U, H - 0.1, H + 0.3, 0.6, PALE)
	const [north, joint, south] = spec.roofs; mansard(north, H + 0.3, T); mansard(south, H + 0.3, T); mansard(joint, H + 0.3, T - 0.06, 0.5, 1.5, SKY, PANE)
	{ const [s0, , d0, d1] = joint; for (let d = d0 + 4; d < d1 - 2; d += 1.25) m.strut(v(s0 + 0.48, d, H + 0.32), v(s0 + 1.98, d, T), 0.05, SEAM); m.strut(v(s0 + 1.22, d0 + 3, (H + T) / 2 + 0.17), v(s0 + 1.22, d1 - 1.3, (H + T) / 2 + 0.17), 0.05, SEAM) }
	const dormer = (w, k) => { const g = (t, o) => w.at(k + Math.cos(t * Math.PI) * 0.7, o, H + 1.65 + Math.sin(t * Math.PI) * 0.7); block(w.box(k - 0.7, k + 0.7, -2, -0.55), y + H + 0.3, y + H + 1.65, PALE, PLAIN, METAL); for (let i = 0; i < 8; i++) { const t = i / 8, e = (i + 1) / 8; m.tri(w.at(k, -0.55, H + 1.65), g(t, -0.55), g(e, -0.55), PALE, PLAIN); m.quad(g(t, -0.5), g(e, -0.5), g(e, -2), g(t, -2), SEAM, { ...DIM, face: 1 }) } w.put(k, 0.85, H + 0.75, H + 2.05, GLASS, PANE, -0.5, false); w.put(k, 0.06, H + 0.75, H + 2, BAR, UNLIT, -0.47) }
	// n bays of windows between pilasters, from k0 to k1; `low`: the sills of the rows under them
	const bays = (w, k0, k1, n, { low = [], roof = true, pil = true } = {}) => {
		const g = (k1 - k0) / n
		for (let i = 0; i < n; i++) { const k = k0 + (i + 0.5) * g; for (const h of low) window(w, k, 1.35, h, h + 2.1); window(w, k, 1.35, F2 + 0.7, F2 + 2.9, { arched: true }); window(w, k, 1.35, F3 + 0.6, F3 + 2.8); window(w, k, 1.35, F4 + 0.6, F4 + 2.3); w.put(k, 0.8, F3 - 0.6, F3 - 0.05, TRIM, CARVED, 0.07); if (roof) dormer(w, k) }
		if (pil) for (let i = 0; i <= n; i++) { const k = k0 + i * g; w.put(k, 0.6, F2, F4 - 0.65, TRIM, PLAIN, 0.12); w.put(k, 0.85, F4 - 1.25, F4 - 0.65, PALE, CARVED, 0.2); w.put(k, 0.5, F4 - 0.35, H - 0.75, TRIM, PLAIN, 0.1) }
	}

	// ---------- the park front: gallery and bays, both sides of the pavilion ----------
	for (const [s0, s1] of [[0, a], [b, L]]) {
		const w = wall([s0, 0], [s1, 0], [(s0 + s1) / 2, 5]), n = 10, e = 0.9, g = (w.l - 2 * e) / n, out = 1.8
		bays(w, e, w.l - e, n, { low: [G + 0.9] })
		block(w.box(0.3, w.l - 0.3, -0.1, out), FOOT, y + G, PALE, RUSTIC, PAVE); block(w.box(0.2, w.l - 0.2, -0.1, out + 0.1), y + F2 - 0.75, y + F2 - 0.3, TRIM, PLAIN, PAVE); block(w.box(0, w.l, -0.1, out + 0.35), y + F2 - 0.3, y + F2, PALE, PLAIN, PAVE)
		for (let i = 0; i <= n; i += 2) for (const f of [-0.38, 0.38]) column(...xz(...w.sd(Math.min(w.l - 0.75, Math.max(0.75, e + i * g)) + f, out - 0.45)), y + G, y + F2 - 0.75, 0.24)
	}

	// ---------- the pavilion ----------
	const back = spec.pavilion.back, low = box(a, b, D0, 1), high = box(a + 0.2, b - 0.2, back, 9), cap = box(a, b, D0, 9.2)
	block(low, FOOT, y + F2, PALE, RUSTIC, PAVE); block(grow(low, 0.2), y + F2 - 0.4, y + F2, TRIM, PLAIN, PAVE); block(high, y + F2, y + PH, PALE, ASHLAR, METAL)
	const top = H - 0.4; for (const [h0, h1, o, col] of [[top, top + 0.9, 0, PALE], [top + 0.9, top + 1.2, 0.2, TRIM], [top + 1.2, PH - 0.5, 0.05, PALE], [PH - 0.5, PH - 0.2, 0.4, TRIM], [PH - 0.2, PH + 0.15, 0.8, PALE]]) block(grow(cap, o), y + h0, y + h1, col, col === PALE ? ASHLAR : PLAIN, METAL)
	for (const s of [a + 1, a + 2.7, b - 2.7, b - 1]) { block(box(s - 0.72, s + 0.72, D0 + 0.15, D0 + 1.6), y + F2, y + F2 + 1.1, PALE, PLAIN, TRIM); column(...xz(s, D0 + 0.88), y + F2 + 1.1, y + top, 0.5) }
	const mid = wall([a, back], [b, back], [c, 5]), fore = wall([a, D0], [b, D0], [c, 5]), q = c - a
	mid.put(q, 5, F2, F2 + 9.1, TRIM, PLAIN, 0.06, false); mid.put(q, 4.1, F2 + 0.2, F2 + 8.5, GLASS, PANE, 0.1, false); for (const f of [-1.2, -0.4, 0.4, 1.2]) mid.put(q + f, 0.09, F2 + 0.2, F2 + (Math.abs(f) > 1 ? 7.4 : 8.2), BAR, UNLIT, 0.13); for (let h = F2 + 1.4; h < F2 + 6.5; h += 1.2) mid.put(q, 4.1, h, h + 0.09, BAR, UNLIT, 0.13)
	for (const f of [-1.95, -0.65, 0.65, 1.95]) window(mid, q + f, 0.75, F4 + 0.9, F4 + 2.3)
	rail([[a + 3.6, D0 + 0.3], [b - 3.6, D0 + 0.3]], F2, PALE, 0.1, 0.42)
	// the door, the landing and the two flights
	door(fore, q, 2.6, G + 0.1, G + 4); fore.put(q, 1.1, G + 4.4, G + 5.3, PALE, CARVED, 0.25)
	{
		const d0 = D0 - 2.3, h = G + 0.1; block(box(c - 2.4, c + 2.4, d0, D0), FOOT, y + h, PALE, RUSTIC, PAVE); rail([[c - 2.4, d0 + 0.12], [c + 2.4, d0 + 0.12]], h, PALE, 0.09, 0.42)
		for (const f of [-1, 1]) { const far = Math.min(h - 0.4, land(c + f * 7, d0 + 1)), n = Math.max(2, Math.round((h - far) / 0.17)), end = c + f * (2.4 + n * 0.32); for (let i = 0; i < n; i++) { const e = [c + f * (2.4 + i * 0.32), c + f * (2.4 + (i + 1) * 0.32)].sort((p, r) => p - r); block(box(e[0], e[1], d0, D0), FOOT, y + h - (i + 1) * 0.17, PALE, PLAIN, PAVE) } rail([[c + f * 2.4, d0 + 0.12, h], [end, d0 + 0.12, h - n * 0.17]], 0, PALE, 0.09, 0.42) }
	}
	// the dome: four-sided, bulging, with an open lantern
	{
		const C = [c, 3.2], R = 5.3, N = 7, h0 = PH + 0.15, h1 = DH, at = i => { const t = i / N * Math.PI / 2 * 0.86; return [R * Math.cos(t) ** 0.8, h0 + 0.7 + (h1 - h0 - 0.7) * Math.sin(t) / Math.sin(Math.PI / 2 * 0.86)] }, sq = r => [[C[0] - r, C[1] - r], [C[0] + r, C[1] - r], [C[0] + r, C[1] + r], [C[0] - r, C[1] + r]]
		block(sq(R + 0.15).map(p => xz(...p)), y + h0, y + h0 + 0.7, PALE, PLAIN, METAL)
		for (let i = 0; i < N; i++) { const [r0, e0] = at(i), [r1, e1] = at(i + 1), A = sq(r0), B = sq(r1); A.forEach((p, j) => { const l = (j + 1) % 4; m.quad(v(...p, e0), v(...A[l], e0), v(...B[l], e1), v(...B[j], e1), i % 2 ? SEAM : METAL, { ...DIM, face: 1 }) }) }
		const o = xz(...C), r = at(N)[0]; block(sq(r + 0.15).map(p => xz(...p)), y + h1 - 0.1, y + h1 + 0.3, TRIM, PLAIN, METAL); for (let i = 0; i < 8; i++) { const t = (i + 0.5) * Math.PI / 4; turn([o[0] + Math.cos(t) * 1.15, o[1] + Math.sin(t) * 1.15], [[0.16, y + h1 + 0.3], [0.14, y + h1 + 2]], PALE, PLAIN, 6) }
		turn(o, [[0.7, y + h1 + 0.3], [0.7, y + h1 + 2]], GLASS, PANE, 8); turn(o, [[1.45, y + h1 + 2], [1.5, y + h1 + 2.25], [1.1, y + h1 + 2.5], [0.7, y + h1 + 3], [0.1, y + h1 + 3.3], [0.04, y + h1 + 5]], METAL, DIM, 12)
	}

	// ---------- the east end: a pediment on pilasters ----------
	{
		const w = wall([0, 0], [0, W.at(-1)[1]], [5, 8]), l = w.l, h = H + 0.3; bays(w, 3.3, l - 3.3, 3, { low: [G + 0.9, 0.1], roof: false, pil: false })
		for (const k of [0.8, 2.4, l - 2.4, l - 0.8]) { block(w.box(k - 0.5, k + 0.5, 0, 0.45), y + F2, y + H - 0.75, PALE, PLAIN, TRIM); block(w.box(k - 0.65, k + 0.65, 0, 0.6), y + H - 1.6, y + H - 0.75, TRIM, CARVED, TRIM) }
		for (const o of [0.35, -1]) m.tri(w.at(0, o, h), w.at(l, o, h), w.at(l / 2, o, h + 3.4), PALE, ASHLAR); for (const f of [0, l]) { m.quad(w.at(f, 0.7, h), w.at(l / 2, 0.7, h + 3.5), w.at(l / 2, -1, h + 3.5), w.at(f, -1, h), METAL, { ...DIM, face: 1 }); m.quad(w.at(f, 0.7, h), w.at(l / 2, 0.7, h + 3.5), w.at(l / 2, 0.7, h + 3.05), w.at(f + Math.sign(l / 2 - f) * 1.1, 0.7, h), TRIM, PLAIN) }
		w.put(l / 2, 1.8, h + 0.6, h + 2.2, TRIM, CARVED, 0.4, false)
	}

	// ---------- the forecourt: two walls, the canopy and its door ----------
	const [sj, dj] = W[W.length - 2], dk = W[W.length - 3][1], yard = wall([0, dj], [sj, dj], [10, 5]), cross = wall([sj, dj], [sj, dk], [sj + 5, 25])
	bays(yard, 0.9, yard.l - 0.9, 9, { low: [G + 0.9, 0.1] }); bays(cross, 0.9, cross.l - 0.9, 8, { low: [G + 0.9], roof: false })
	{
		const k = 6.5, g = land(sj - 2, dj + k) + 0.12, h = Math.max(G + 0.3, g + 3.3); door(cross, k, 2.4, g, g + 3.1)
		block(cross.box(k - 3.6, k + 3.6, 0, 3.4), FOOT, y + g, TRIM, PLAIN, PAVE); block(cross.box(k - 3.6, k + 3.6, 0, 3.5), y + h - 0.7, y + h, PALE, PLAIN, METAL); block(cross.box(k - 3.8, k + 3.8, 0, 3.7), y + h, y + h + 0.25, TRIM, PLAIN, METAL)
		for (const f of [-3.1, -2.3, 2.3, 3.1]) column(...xz(...cross.sd(k + f, 2.9)), y + g, y + h - 0.7, 0.24)
		for (const f of [-1.9, 1.9]) window(cross, k + f * 2.9, 1.35, 0.2, 2.1)
	}
	// ---------- the backs: plain rows, above the slope ----------
	W.forEach((p, i) => { if (![5, 6, 7, 8, 9, 10, 11].includes(i)) return; const r = W[(i + 1) % W.length], M = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2], l = Math.hypot(r[0] - p[0], r[1] - p[1]), n = [-(r[1] - p[1]) / l, (r[0] - p[0]) / l], f = inside(M[0] + n[0] * 0.3, M[1] + n[1] * 0.3) ? 1 : -1; bays(wall(p, r, [M[0] + n[0] * f, M[1] + n[1] * f]), 0.7, l - 0.7, Math.max(1, Math.round((l - 1.4) / 3)), { pil: false, roof: l > 12 && i !== 7 }) })
	return m.mesh(stone(uNight))
}
