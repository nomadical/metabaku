// Draws Baku Palace by the Gagarin bridge (measures and sources: bakuPalaceCore.mjs) with buildKit.mjs.
// Guesses: the courtyard sides, the roofs, what stands behind the open top storeys, the evening light. The sculptures before it are left out.
import * as THREE from 'three'
import { raise, facing, CUT, CLAD, METAL, PAVED, PLASTER, ROOF } from './buildKit.mjs?v=6'
import { plan } from './cityMosques.mjs?v=4'
import { line } from './letters.mjs?v=4'
import * as K from './bakuPalaceCore.mjs?v=1'

const { LEG, DEEP, LONG, TIP, FLOOR, FIRST, ROWS, SLAB, BAY, GROUND, BELT, RIBBON, PIER, LOGGIA, WINDOWS, SMALL, LAST, WIN, LOW, SLIT, STRIP, CORNER, STEPS, POSTS, CAP, SPIRE, SIGN, MUSEUM, floor, sill } = K
const STONE = 0xcdb8a0, SLABS = 0xb7a592, DARK = 0x3d3733, INK = 0x2b2725, FRAME = 0x2e2c30, STEEL = 0x8e8c8a, WHITE = 0xd9dad8, SHADE = 0xa79c90, FOOT = -2
const OUT = [0, 0, 1], UP = [0, 1, 0], rows = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), chance = i => { const v = Math.sin(i * 12.9898 + 3.1) * 43758.5453; return v - Math.floor(v) }

export function bakuPalace(spec, proj, uNight, ground = null, { small = false } = {}) {
	const { xz, y } = plan(spec, proj, ground), o = xz(0, 0), a = xz(1, 0), b = xz(0, -1)
	const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(a[0] - o[0], 0, a[1] - o[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - o[0], 0, b[1] - o[1])).setPosition(o[0], y, o[1])
	return raise(draw, { matrix: M, uNight, small, near: 190, name: 'baku-palace', glass: { tint: 0x4f626a, warm: 0.42 }, px: 4096 })
}

// a guess: the foot has some light from the museum, the corner's cap a little
function flood(x, y, z, n) {
	if (n.y > 0.8 && y > 1) return null; const k = y < FIRST ? 0.1 * Math.max(0, 1 - y / 12) : x > -LEG - 4 && z > -LEG - 4 && y > CAP[0] ? 0.16 : 0.012; return [k, 0.86 * k, 0.68 * k]
}

function draw(G) {
	G.lit(flood); const fine = G.fine, TOP = STEPS[0][1]
	// one front; g: 1 the east one, s to the right, -1 the south one, s to the left. Everything in it is given by s, whichever way it runs
	const front = g => {
		const X = (a, b) => g > 0 ? [a, b] : [-b, -a]
		const box = (a, b, y0, y1, z0, z1, skip = '') => G.box(...X(a, b), y0, y1, z0, z1, g > 0 ? skip : skip.replace(/[lr]/g, c => c === 'l' ? 'r' : 'l'))
		const wall = (a, b, y0, y1, H = [], deep = 0.3, s = 3) => G.wall(...X(a, b), y0, y1, H.map(([p, q, c, d]) => [...X(p, q), c, d]), deep, s)
		const put = (z, f) => G.at(new THREE.Matrix4().makeTranslation(0, 0, z), f)
		const side = (s, y0, y1, z0, z1, to) => { const d = to * g; G.quad([g * s, y0, z0], [g * s, y0, z1], [g * s, y1, z1], [g * s, y1, z0], [d, 0, 0]) }
		const bar = (a, ya, b, yb, z, w = 0.07, d = 0.07) => G.strut([g * a, ya, z], [g * b, yb, z], w, d, OUT)
		const pane = (a, b, y0, y1, z, o = {}) => { const [p, q] = X(a, b); G.pane([p, y0, z], [q, y0, z], [q, y1, z], [p, y1, z], { size: [q - p, y1 - y0], ...o }) }
		const glass = (a, b, y0, y1, z, cuts, seed, o = {}) => { pane(a, b, y0, y1, z, { seed, veil: 0.55, ...o }); if (!fine) return; G.as(METAL, FRAME); for (const s of [a + 0.04, b - 0.04, ...cuts]) bar(s, y0, s, y1, z); for (const y of [y0 + 0.04, y1 - 0.04]) bar(a, y, b, y, z) }
		const rail = (a, b, y, z) => { G.as(METAL, STEEL); const n = Math.max(1, Math.round((b - a) / 1.3)); for (let i = 0; i <= n; i++) bar(a + (b - a) * i / n, y, a + (b - a) * i / n, y + 1, z, 0.045, 0.045); for (let i = 1; i <= (fine ? 6 : 2); i++) bar(a, y + i / (fine ? 6 : 2), b, y + i / (fine ? 6 : 2), z, i === 6 ? 0.05 : 0.028, 0.03) }
		// a grille of slats held out over the windows against the sun
		const shade = (a, b, y, z, d) => { G.as(METAL, SHADE); const n = fine ? 7 : 3; for (let i = 0; i < n; i++) { const e = z + d * (i + 0.7) / n; if (fine) box(a, b, y - 0.02, y + 0.03, e - 0.03, e + 0.03, 'lr'); else G.quad(...[[a, e - 0.07], [b, e - 0.07], [b, e + 0.07], [a, e + 0.07]].map(([s, t]) => [g * s, y, t]), UP), G.quad(...[[a, e - 0.07], [b, e - 0.07], [b, e + 0.07], [a, e + 0.07]].map(([s, t]) => [g * s, y - 0.02, t]), [0, -1, 0]) } const m = Math.max(1, Math.round((b - a) / 2.6)); for (let i = 0; i <= m; i++) { const s = a + 0.1 + (b - a - 0.2) * i / m; box(s - 0.05, s + 0.05, y - 0.16, y - 0.02, z - 0.3, z + d + 0.1) } }
		const slab = (a, b, n, out, hex, back = 0, skip = '') => { G.as(CUT, hex); box(a, b, floor(n) - SLAB.thick, floor(n), -back, out, 'k' + skip) }
		const shaded = g < 0 ? 1 : 7

		// the foot: glass and dark bands, the museum under them
		const mid = [...WINDOWS, ...SMALL].length && rows(0, 30).map(i => LOGGIA[0] + 0.2 + i * 1.62).filter(s => s < LONG - 0.4)
		RIBBON.forEach(([y0, y1], k) => { for (const [a, b] of [[PIER, STRIP.fins[0][0]], [STRIP.fins[1][1], LONG]]) { glass(a, b, y0, y1, 0, mid.filter(s => s > a + 0.3 && s < b - 0.3), 3 + k + g, { veil: 0.2, light: 1.2 }); if (fine) for (const t of [0.34, 0.68]) bar(a, y0 + t * (y1 - y0), b, y0 + t * (y1 - y0), 0, 0.045, 0.06) } const [p, q] = [STRIP.fins[0][1], STRIP.fins[1][0]]; glass(p, q, y0, y1, -0.6, [p + 1.5, p + 3], 9 + k, { veil: 0.2 }) })
		G.as(CLAD, DARK); for (const [y0, y1] of BELT) { for (const [a, b] of [[PIER, STRIP.fins[0][0]], [STRIP.fins[1][1], LONG + 0.5]]) box(a, b, y0, y1, -0.3, 0.45, 'k'); box(STRIP.fins[0][1], STRIP.fins[1][0], y0, y1, -1, -0.45, 'klr') }
		G.as(PLASTER, SLABS); for (const [a, b] of [[PIER, STRIP.fins[0][0]], [STRIP.fins[1][1], LONG]]) wall(a, b, RIBBON[1][1], FIRST)
		const e = -0.35, cross = (a, b, seed, top = GROUND) => { glass(a, b, 0.12, top, e, [], seed, { veil: 0.1, light: 1.3 }); if (!fine) return; G.as(METAL, WHITE); const w = b - a, n = Math.round(w * 1.8), P = (i, u) => a + 0.1 + (w - 0.2) * chance(seed * 7 + i * 3.7 + u); for (let i = 0; i < n; i++) { const p = P(i, 0.1), q = Math.max(a + 0.1, Math.min(b - 0.1, p + (chance(seed + i * 5.1) - 0.5) * 4.4)); if (i % 3) bar(p, 0.12, q, top, e + 0.05, 0.09, 0.05); else { const u = 0.5 + 2.6 * chance(seed + i); bar(a, u, b, Math.min(top, u + (chance(seed + i * 2.3) - 0.3) * 2), e + 0.05, 0.08, 0.05) } } for (const s of [a + 0.06, b - 0.06]) bar(s, 0.1, s, top, e + 0.05, 0.12, 0.07) }
		G.as(CLAD, INK); wall(PIER, STRIP.fins[0][0], FOOT, 0.12); wall(STRIP.fins[1][1], LONG, FOOT, 0.12); G.as(PLASTER, SLABS); for (const [a, b] of [[PIER, STRIP.fins[0][0]], [STRIP.fins[1][1], LONG]]) G.quad([g * a, 0.12, e - 0.05], [g * b, 0.12, e - 0.05], [g * b, 0.12, 0.01], [g * a, 0.12, 0.01], UP)
		const [b0, b1] = MUSEUM.bank; glass(b0, b1, 0.12, GROUND, e, rows(1, 4).map(i => b0 + (b1 - b0) * i / 5), 21 + g, { veil: 0.1, light: 1.3 }); if (fine) { for (const y of [0.9, 1.65, 2.4, 3.15]) bar(b0, y, b1, y, e, 0.05, 0.08); G.as(METAL, WHITE); for (const s of [8.1, 9.05, 10]) bar(s, 0.12, s, 2.3, e + 0.06, 0.07, 0.06); bar(8.1, 2.3, 10, 2.3, e + 0.06, 0.09, 0.06) }
		G.as(PLASTER, WHITE); const E = MUSEUM.crossed.flat(), gaps = [[b1, MUSEUM.poster[0]], [MUSEUM.poster[1], E[0]], [E[1], E[2]], [E[3], E[4]], [E[5], STRIP.fins[0][0]], [STRIP.fins[1][1], E[6]], [E[7], E[8]], [E[9], LONG]]; for (const [a, b] of gaps) if (b - a > 0.02) box(a, b, 0.12, GROUND, -0.9, -0.1, 'ktb')
		const [p0, p1] = MUSEUM.poster; if (g > 0) { G.as(CUT, 0x2b1316); put(-0.3, () => wall(p0, p1, 0.12, GROUND)); if (fine) [[0, 0.24, 0x571a1c], [0.27, 0.33, 0x8a7f74], [0.36, 0.63, 0x6b2322], [0.66, 0.8, 0x3c2c2d], [0.83, 1, 0x4a1719]].forEach(([u, v, hex], i) => { G.as(CUT, hex); const w = p1 - p0 - 0.5; put(-0.29, () => wall(p0 + 0.25 + u * w, p0 + 0.25 + v * w, 0.5 + 0.25 * (i % 2), GROUND - 0.35 - 0.3 * (i % 3))) }) } else cross(p0, p1, 77)
		MUSEUM.crossed.forEach(([a, b], i) => cross(a, b, 31 + i * 4 + g))
		if (g > 0) { // the museum's door under a canopy of thrown-together beams
			const [a, b] = MUSEUM.door, m = (a + b) / 2; pane(a, b, 0.05, MUSEUM.high, e + 0.12, { seed: 5, veil: 0, light: 1.5 }); G.as(METAL, WHITE); for (const s of [a, m - 0.04, m + 0.04, b]) bar(s, 0, s, MUSEUM.high, e + 0.14, 0.13, 0.08); for (const y of [0.1, MUSEUM.high]) bar(a, y, b, y, e + 0.14, 0.14, 0.08)
			if (fine) { G.as(METAL, STEEL); const B = [[21.2, 0, 2.4, 25.2, 3.3, 1.5, 0.16], [22.6, 2.1, 2.6, 29.6, 3.75, 1.3, 0.2], [29.4, 4.9, 1.2, 30.3, 0.3, 2.1, 0.22], [30.1, 0, 2.5, 27.3, 3.5, 1.4, 0.14], [23.5, 2.9, 2.1, 23.2, 0, 2.3, 0.14], [28.1, 0, 2.2, 31.4, 2.3, 1.2, 0.12], [24.1, 2.9, 2.3, 29.2, 3.4, 2.2, 0.12]]; for (const [s0, y0, z0, s1, y1, z1, w] of B) for (const n of [OUT, UP, [0, 0, -1], [0, -1, 0]]) G.strut([g * s0, y0, z0], [g * s1, y1, z1], w, w / 2, n); for (let i = 0; i <= 14; i++) { const u = i / 14, s = 24 + 5.2 * u; G.strut([g * s, 2.9 + 0.5 * u, 0.1], [g * (s + 0.3), 3.0 + 0.45 * u, 2.2], 0.04, 0.03, UP) } for (let i = 0; i < 6; i++) G.strut([g * 24, 2.92, 0.3 + i * 0.36], [g * 29.2, 3.42, 0.3 + i * 0.36], 0.03, 0.03, UP) }
		}

		// the walls over it: windows, a slit beside each fin
		const held = r => r <= 10, at = (s, n, low) => low ? [...s, sill(n) + LOW.up, sill(n) + LOW.up + LOW.high] : [...s, sill(n), sill(n) + WIN]
		const light = (s, n, low, k) => { const [a, b, y0, y1] = at(s, n, low); glass(a, b, y0, y1, -0.24, low ? [] : [a + (b - a) * 0.56], n * 13 + k * 3 + g) }
		G.as(CLAD, STONE); wall(LOGGIA[1], STRIP.fins[0][0], FIRST, floor(ROWS + 1), rows(1, ROWS).flatMap(n => [...WINDOWS.map(s => at(s, n)), at(SMALL[0], n, 1), [...SLIT, floor(n) + 0.25, floor(n) + 2.3]]))
		for (const n of rows(1, ROWS)) { WINDOWS.forEach((s, k) => light(s, n, 0, k)); light(SMALL[0], n, 1, 6); pane(...SLIT, floor(n) + 0.25, floor(n) + 2.3, -0.28, { seed: n + 60, veil: 0.2, light: 0.6 }) }
		G.as(CLAD, STONE); wall(STRIP.fins[1][1], CORNER, FIRST, floor(11), rows(1, 10).flatMap(n => [at(SMALL[1], n, 1), at(LAST, n)])); for (const n of rows(1, 10)) { light(SMALL[1], n, 1, 8); light(LAST, n, 0, 9) }
		// the balconies beside the corner pier, their wall set back
		const [l0, l1] = LOGGIA; side(l1, FIRST, floor(13), -BAY.back, 0, -1); G.as(CLAD, STONE); put(-BAY.back, () => wall(l0, l1, FIRST, floor(13), rows(1, ROWS).flatMap(n => [[4.03, 7.45, floor(n) + 0.15, floor(n) + 2.3], [7.53, 10.86, floor(n) + 0.02, floor(n) + 2.3]])))
		for (const n of rows(1, ROWS)) { glass(4.03, 7.45, floor(n) + 0.15, floor(n) + 2.3, -BAY.back - 0.2, [5.17, 6.31], n * 5 + 200 + g); glass(7.53, 10.86, floor(n) + 0.02, floor(n) + 2.3, -BAY.back - 0.2, [8.4, 9.2, 10], n * 5 + 300 + g); rail(PIER - 0.2, l1 - 0.1, floor(n), BAY.out - 0.14) }
		for (const n of rows(1, ROWS + 1)) slab(PIER - 0.3, l1, n, BAY.out, g > 0 ? DARK : 0x7d7268, BAY.back)
		// the slabs along the front, and the grilles against the sun on them
		for (const n of rows(1, TOP)) { const end = n > 15 ? STEPS[0][0] : n > 13 ? STEPS[1][0] : STRIP.fins[0][0]; const roof = n > 14; slab(n > 13 ? PIER - 0.3 : l1, end, n, roof ? 1.3 : n > 13 ? 0.7 : SLAB.out, SLABS); if (roof || (n >= shaded && n < 14)) shade(n === 15 ? STEPS[0][0] + 0.1 : roof ? PIER - 0.2 : l1 + 0.1, end, floor(n) - 0.2, roof ? 1.3 : SLAB.out, roof ? 1.6 : 0.85) }
		for (const n of rows(1, 11)) { slab(STRIP.fins[1][1], CORNER, n, SLAB.out, SLABS); if (n >= shaded) shade(STRIP.fins[1][1], CORNER, floor(n) - 0.2, SLAB.out, 0.85) }
		slab(STRIP.fins[1][1], TIP, 13, 1.5, SLABS, 0); shade(STRIP.fins[1][1], TIP, floor(13) - 0.2, 1.5, 1.5)
		// the strip of dark loggias between its fins
		const [f0, f1] = STRIP.fins, h = floor(14); G.as(CLAD, DARK); for (const [a, b] of [f0, f1]) box(a, b, FOOT, h, -STRIP.back, STRIP.out, 'bk'); put(-STRIP.back, () => wall(f0[1], f1[0], FIRST - 0.1, h, rows(1, ROWS).map(n => [f0[1] + 0.5, f1[0] - 0.5, floor(n) + 0.05, floor(n) + 2.45]))); G.as(CLAD, INK); put(-0.6, () => { wall(f0[1], f1[0], FOOT, GROUND); wall(f0[1], f1[0], RIBBON[1][1], FIRST - 0.1) })
		for (const n of rows(1, ROWS + 2)) { G.as(CUT, n > 13 ? SLABS : 0x6d645e); box(f0[1], f1[0], floor(n) - SLAB.thick, floor(n), -STRIP.back, 0.75, 'klr'); if (n > ROWS) continue; glass(f0[1] + 0.5, f1[0] - 0.5, floor(n) + 0.05, floor(n) + 2.45, -STRIP.back - 0.15, [37.8, 38.7, 39.6], n * 7 + 400 + g); rail(f0[1], f1[0], floor(n), 0.6) }
		// the open storeys at the top: posts and beams before a dark terrace
		const open = (a, b, n, y1 = floor(n + 1)) => { const P = POSTS.filter(p => p[1] > a && p[0] < b), c = []; let s = a; for (const [p, q] of P) { if (p > s + 0.3) c.push([s + (s === a ? 0.3 : 0), p]); s = q } if (b > s + 0.3) c.push([s, b - 0.3]); G.as(CLAD, STONE); wall(a, b, floor(n), y1, c.map(([p, q]) => [p, q, floor(n) + 0.12, floor(n) + 2.35]), 0.7); G.as(PLASTER, 0x85796c); put(-3.4, () => wall(a, b, floor(n), y1)); G.as(PAVED, 0x8d8378); G.quad([g * a, floor(n) + 0.02, -3.4], [g * b, floor(n) + 0.02, -3.4], [g * b, floor(n) + 0.02, -0.7], [g * a, floor(n) + 0.02, -0.7], UP); G.as(PLASTER, 0x75695e); const t = floor(n) + 2.35; G.quad([g * a, t, -3.4], [g * b, t, -3.4], [g * b, t, -0.7], [g * a, t, -0.7], [0, -1, 0]) }
		open(PIER, STRIP.fins[0][0], 13); open(PIER, STEPS[1][0], 14); open(PIER, STEPS[0][0], 15); G.as(PLASTER, 0x85796c); side(STRIP.fins[0][0] - 0.1, floor(13), floor(14), -3.4, -0.7, -1); side(STEPS[1][0] - 0.1, floor(14), floor(15), -3.4, -0.7, -1); side(STEPS[0][0] - 0.1, floor(15), floor(16), -3.4, -0.7, -1)
		G.as(CLAD, STONE); side(STEPS[0][0], floor(15), floor(16), -DEEP, 0, 1); side(STEPS[1][0], floor(13), floor(15), -DEEP, 0, 1); box(STRIP.fins[1][0], STEPS[1][0], floor(13), h, -1, 0, 'kb')
		// the end storey is twice as high, half open
		const t0 = floor(11), t1 = floor(13) - SLAB.thick, cut = [[43.2, 44.9], [46.1, 47.4], [48.3, 52]]; G.as(CLAD, STONE); wall(f1[1], LONG, t0, t1, cut.map(([a, b]) => [a, b, t0 + 0.4, t1 - 0.5]), 0.8); G.as(PLASTER, 0x85796c); put(-8.4, () => wall(f1[1], LONG, t0, t1)); side(f1[1] + 0.1, t0, t1, -8.4, -0.8, 1); G.as(CLAD, STONE); box(50.1, 50.8, t0, t1, -0.75, -0.05, 'tb')
		G.as(PAVED, 0x8d8378); G.quad([g * f1[1], t0 + 0.02, -DEEP + 7], [g * LONG, t0 + 0.02, -DEEP + 7], [g * LONG, t0 + 0.02, -0.8], [g * f1[1], t0 + 0.02, -0.8], UP); G.as(PLASTER, 0x75695e); G.quad([g * f1[1], t1 - 0.5, -8.5], [g * LONG, t1 - 0.5, -8.5], [g * LONG, t1 - 0.5, -0.8], [g * f1[1], t1 - 0.5, -0.8], [0, -1, 0])

		// the end: balconies running round from the front, then a flush pier with a row of windows
		const half = 8.9, L = LONG; G.as(CLAD, STONE); put(-BAY.back, () => wall(CORNER, L, FIRST, t0, rows(1, 10).map(n => [48.2, 50.2, floor(n) + 0.02, floor(n) + 2.3]))); side(CORNER, FIRST, t0, -BAY.back, 0, 1)
		for (const n of rows(1, 11)) { if (n < 11) { glass(48.2, 50.2, floor(n) + 0.02, floor(n) + 2.3, -BAY.back - 0.2, [49.2], n * 9 + 500 + g); rail(CORNER + 0.1, TIP - 0.12, floor(n), BAY.out - 0.14) } G.as(CUT, SLABS); box(CORNER, TIP, floor(n) - SLAB.thick, floor(n), -half, BAY.out) }
		G.at(facing(g * L, 0, 0, g * Math.PI / 2), () => { // now z is out of the end wall; u: metres from the front, back into the plot
			const U = (a, b) => g > 0 ? [a, b] : [-b, -a], W = (a, b, y0, y1, H = [], deep = 0.3) => G.wall(...U(a, b), y0, y1, H.map(([p, q, c, d]) => [...U(p, q), c, d]), deep, 3), gl = (a, b, y0, y1, z, seed, n = 2) => { const [p, q] = U(a, b); G.pane([p, y0, z], [q, y0, z], [q, y1, z], [p, y1, z], { size: [q - p, y1 - y0], seed, veil: 0.55 }); if (fine) { G.as(METAL, FRAME); for (let i = 0; i <= n; i++) G.strut([p + (q - p) * i / n, y0, z], [p + (q - p) * i / n, y1, z], 0.08, 0.07, OUT); for (const y of [y0 + 0.04, y1 - 0.04]) G.strut([p, y, z], [q, y, z], 0.08, 0.07, OUT) } }
			G.as(CLAD, STONE); W(BAY.back, half, FIRST, t0, rows(1, 10).map(n => [4.3, 5.7, floor(n) + 0.02, floor(n) + 2.3])); W(0, half, t0, t1, [[0.7, 2.9, t0 + 0.4, t1 - 0.5], [3.9, 7.9, t0 + 0.4, t1 - 0.5]], 0.7)
			for (const n of rows(1, 10)) { gl(4.3, 5.7, floor(n) + 0.02, floor(n) + 2.3, -0.2, n * 11 + 600 + g); G.as(METAL, STEEL); const z = TIP - LONG - 0.12; for (let i = 1; i <= (fine ? 6 : 2); i++) { const y = floor(n) + i / (fine ? 6 : 2), [p, q] = U(-BAY.out + 0.12, half); G.strut([p, y, z], [q, y, z], 0.03, 0.03, OUT) } for (let i = 0; i <= 8; i++) { const u = g * (-BAY.out + 0.14 + (half + BAY.out - 0.2) * i / 8); G.strut([u, floor(n), z], [u, floor(n) + 1, z], 0.045, 0.045, OUT) } }
			const q0 = half, out = 1.2; G.as(CLAD, STONE); G.at(new THREE.Matrix4().makeTranslation(0, 0, out), () => W(q0, DEEP, FIRST, t1, [...rows(1, 10).map(n => [11.2, 12.8, sill(n), sill(n) + WIN]), [10, 14.4, t0 + 0.5, t1 - 0.6]])); for (const n of rows(1, 10)) gl(11.2, 12.8, sill(n), sill(n) + WIN, out - 0.24, n * 3 + 700 + g); gl(10, 14.4, t0 + 0.5, t1 - 0.6, out - 0.24, 790 + g, 4); if (fine) { G.as(METAL, FRAME); for (const y of rows(1, 5)) { const [p, q] = U(10, 14.4); G.strut([p, t0 + 0.5 + y * 1, out - 0.24], [q, t0 + 0.5 + y * 1, out - 0.24], 0.06, 0.07, OUT) } }
			G.as(CLAD, STONE); for (const [u, d] of [[q0, -1], [DEEP, 1]]) G.quad([g * u, FIRST - 0.4, 0], [g * u, FIRST - 0.4, out], [g * u, t1, out], [g * u, t1, 0], [g * d, 0, 0]); G.as(CUT, SLABS); { const [p, q] = U(q0, DEEP); G.quad([p, FIRST - 0.4, 0], [q, FIRST - 0.4, 0], [q, FIRST - 0.4, out], [p, FIRST - 0.4, out], [0, -1, 0]) } G.as(CLAD, STONE); W(0, DEEP, FOOT, FIRST - 0.4, [[1, 7, RIBBON[0][0], RIBBON[0][1]], [1, 7, RIBBON[1][0], RIBBON[1][1]]]); for (const [y0, y1] of RIBBON) gl(1, 7, y0, y1, -0.2, 800 + g + y0, 4)
			G.as(CLAD, DARK); { const [p, q] = U(-0.4, 7.6); for (const [y0, y1] of BELT) G.box(p, q, y0, y1, -0.2, 0.45, 'k') }
			G.as(CUT, SLABS); { const [p, q] = U(-1.5, DEEP + 0.8); G.box(p, q, floor(13) - SLAB.thick, floor(13), 0, TIP - LONG + 0.6) }
		})
		// the courtyard side: windows in rows, slabs, a few balconies at the end
		const back = LONG; G.at(facing(0, 0, -DEEP, Math.PI), () => {
			const V = (a, b) => g > 0 ? [-b, -a] : [a, b], c0 = DEEP - LEG, zone = (a, b, top) => { const C = rows(0, 12).map(i => c0 + 2.2 + i * 3.4).filter(s => s > a + 0.3 && s < b - 2), H = rows(1, top - 1).flatMap(n => C.map((s, i) => [...V(s, s + (i % 3 === 1 ? 0.9 : 1.7)), sill(n) + (i % 3 === 1 ? 0.5 : 0), sill(n) + WIN])); G.as(CLAD, STONE); G.wall(...V(a, b), FOOT, floor(top), H, 0.25, 4); H.forEach(([p, q, y0, y1], i) => { G.pane([p, y0, -0.2], [q, y0, -0.2], [q, y1, -0.2], [p, y1, -0.2], { size: [q - p, y1 - y0], seed: i * 1.7 + g, veil: 0.55 }); if (fine) { G.as(METAL, FRAME); for (const x of [p + 0.04, (p + q) / 2, q - 0.04]) G.strut([x, y0, -0.2], [x, y1, -0.2], 0.07, 0.07, OUT) } }) }
			zone(c0, STEPS[0][0], STEPS[0][1]); zone(STEPS[0][0], STEPS[1][0], STEPS[1][1]); zone(STEPS[1][0], back, STEPS[2][1])
			for (const n of rows(1, TOP)) { const end = n > 15 ? STEPS[0][0] : n > 13 ? STEPS[1][0] : back - 4.6; G.as(CUT, SLABS); G.box(...V(c0, end), floor(n) - SLAB.thick, floor(n), 0, 0.5, 'k'); if (n < 12) { G.box(...V(back - 4.6, TIP - 0.5), floor(n) - SLAB.thick, floor(n), 0, 1.6, 'k'); if (n < 11) { G.as(METAL, STEEL); const [p, q] = V(back - 4.5, TIP - 0.6); for (let i = 1; i <= (fine ? 6 : 2); i++) G.strut([p, floor(n) + i / (fine ? 6 : 2), 1.5], [q, floor(n) + i / (fine ? 6 : 2), 1.5], 0.03, 0.03, OUT); for (let i = 0; i <= 4; i++) G.strut([p + (q - p) * i / 4, floor(n), 1.5], [p + (q - p) * i / 4, floor(n) + 1, 1.5], 0.045, 0.045, OUT) } } }
		})
		// the dark pier at the cut corner
		G.as(CLAD, DARK); box(0, PIER, FOOT, CAP[0], -1.2, 0.35, 'kb'); G.as(CUT, 0x5a5755); box(0, PIER, CAP[0], CAP[1], -1.2, 0.35, 'kb')
		G.as(CUT, 0x5a5755); for (const z of [0.35, -0.1]) { const T = [[0, CAP[1], z], [g * PIER, CAP[1], z], [g * 0.5, SPIRE, z]], n = [0, 0, z > 0 ? 1 : -1]; if ((g > 0) === (z > 0)) G.tri(...T, n); else G.tri(T[0], T[2], T[1], n) } for (const [p, q] of [[[0, CAP[1]], [0.5, SPIRE]], [[0.5, SPIRE], [PIER, CAP[1]]]]) { const d = [(p[1] - q[1]) * -1, p[0] - q[0]], k = p[0] ? 1 : -1; G.quad([g * p[0], p[1], -0.1], [g * q[0], q[1], -0.1], [g * q[0], q[1], 0.35], [g * p[0], p[1], 0.35], [g * k * Math.abs(d[0]), Math.abs(d[1]), 0]) }
		// roofs
		G.as(ROOF, 0xa39a90); const c = -LEG - 0.01; for (const [[s0], [s1, n]] of [[[c + 2], STEPS[0]], [STEPS[0], STEPS[1]], [STEPS[1], STEPS[2]]]) G.quad([g * s0, floor(n) + 0.01, -DEEP], [g * s1, floor(n) + 0.01, -DEEP], [g * s1, floor(n) + 0.01, 0], [g * s0, floor(n) + 0.01, 0], UP)
		G.as(CLAD, SLABS); box(6, 13, floor(16), floor(16) + 2.6, -11, -5.5, 'b'); box(29, 35, floor(15), floor(15) + 2.4, -11, -5.5, 'b')
		// the pavement, down to a kerb: the bare ground is drawn half a metre under the streets
		const z1 = 5, Y = z => 0.02 - 0.08 * z; G.as(PAVED, 0xb3aea6); G.quad([0, Y(0), 0], [g * TIP, Y(0), 0], [g * TIP, Y(z1), z1], [0, Y(z1), z1], UP); G.quad([0, FOOT, z1], [g * TIP, FOOT, z1], [g * TIP, Y(z1), z1], [0, Y(z1), z1], OUT); side(TIP, FOOT, Y(z1), 0, z1, 1)
		if (g > 0) { const z2 = 9.6, y = Y(z1); G.quad([0, y, z1], [TIP, y, z1], [TIP, y, z2], [0, y, z2], UP); G.quad([0, FOOT, z2], [TIP, FOOT, z2], [TIP, y, z2], [0, y, z2], OUT); side(TIP, FOOT, y, z1, z2, 1) } // on to the street's own pavement
	}
	G.at(facing(0, 0, -LEG, Math.PI / 2), () => front(1)); G.at(new THREE.Matrix4().makeTranslation(-LEG, 0, 0), () => front(-1))

	{ // the pavement round the cut corner
		const e = 5, k = e * Math.SQRT2 - LEG, y = 0.02, d = y - 0.08 * e, A = [-LEG, y, 0], B = [0, y, -LEG], C = [e, d, -LEG], D = [e, d, k - e], E = [k - e, d, e], F = [-LEG, d, e]; G.as(PAVED, 0xb3aea6); G.quad(A, F, E, E, UP); G.quad(A, E, D, B, UP); G.quad(B, D, C, C, UP); const C2 = [9.6, d, -LEG], D2 = [8.6, d, -2.6], E2 = [-0.6, d, 6.2]; G.quad(C, D, D2, C2, UP); G.quad(D, E, E2, D2, UP)
		for (const [p, q, n] of [[F, E, OUT], [E2, D2, [1, 0, 1]], [D2, C2, [1, 0, 0]]]) G.quad([p[0], FOOT, p[2]], [q[0], FOOT, q[2]], q, p, n)
	}

	// the cut corner: one tall sheet of glass between the piers, the cap with its sign, the name at the foot
	const w = LEG * Math.SQRT2 / 2, r = Math.PI / 4; G.at(facing(-LEG / 2, 0, -LEG / 2, r), () => {
		const z = -0.35, a = w - 0.1; G.as(CLAD, INK); G.wall(-w, w, FOOT, 2.2); const n = 17, y0 = 2.2, H = (CAP[0] - 0.5 - y0) / n; for (let i = 0; i < n; i++) for (const [p, q] of [[-a, 0], [0, a]]) { G.pane([p, y0 + i * H, z], [q, y0 + i * H, z], [q, y0 + (i + 1) * H, z], [p, y0 + (i + 1) * H, z], { size: [a, H], seed: i * 2.3 + q + 0.37, veil: -1, light: 0.5 }) }
		if (fine) { G.as(METAL, 0x6c7880); for (let i = 0; i <= n * 2; i++) G.strut([-a, y0 + i * H / 2, z], [a, y0 + i * H / 2, z], 0.035, 0.03, OUT); G.strut([0, y0, z], [0, y0 + n * H, z], 0.06, 0.05, OUT) }
		G.as(METAL, 0xa9abab); for (const s of [-1, 1]) G.quad([s * a, 2.2, z], [s * a, 2.2, 0.2], [s * a, CAP[0], 0.2], [s * a, CAP[0], z], [-s, 0, 0]); G.as(CLAD, INK); G.quad([-w, 2.2, 0], [w, 2.2, 0], [w, 2.2, z], [-w, 2.2, z], UP)
		G.as(CUT, 0x5a5755); G.box(-w - 0.1, w + 0.1, CAP[0] - 0.5, CAP[1], -0.8, 0.12); if (fine) { const sign = (t, y, h, x = 0) => { const { strokes, w: l } = line(t); for (const [p, q, d, e] of strokes) G.strut([x + (p - l / 2) * h, y + q * h, 0.02], [x + (d - l / 2) * h, y + e * h, 0.02], h * 0.17, 0.05, OUT) }; G.as(METAL, 0xe6e6e4, 1.2); sign('BAKU PALACE', SIGN[0], SIGN[1] - SIGN[0]) }
	})
}
