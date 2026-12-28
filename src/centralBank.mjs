// The former Central Bank building on Rashid Behbudov avenue, from photos, a panorama and aerial imagery (looked at
// 2026-12-28, not copied or traced).
//
// A square set corner-on to the avenue: walls of golden glass, folded inwards at the front, a tower of black stone with one
// golden strip at each side corner, and a black canopy that comes to a point over dark steps and a golden door.
// OSM's outline follows the roof as aerial imagery shows it, leaning some 15 m towards the avenue, and takes in the walled
// yard behind. The plan here is the roof's, moved back to where the walls meet the ground, good to two or three metres.
// Heights are scaled from a photo square to the front: 45.5 m for the glass (OSM says 46.3), 51 m for the towers, good to
// about three metres. Guesses: the low building in the yard, the yard's wall, the lighting. The lettering is left out.
import { plan } from './cityMosques.mjs?v=3'
import { frontKit, PANE, DIM, LIT } from './frontKit.mjs?v=2'
import { stone, PAVE, ASHLAR, PLAIN, UNLIT, IRON } from './stoneKit.mjs?v=3'

const GOLD = [0xb67a30, 0xb97d33, 0xb1742d, 0xbb8037, 0xb37731], PALE = 0xc79a50, FRAME = 0x7d5a30, BLACK = 0x3d3a37, SEAM = 0x2a2826, STEP = 0x54514d, ROOF = 0x8d8b86, SAND = 0xc2b8a4, DOOR = 0xc9a04c
const SHEEN = { em: [0.1, 0.06, 0.02] }

// s runs south along the avenue from the front's middle, d in from it; the building is the same on both sides of d
export function centralBank(spec, proj, uNight, ground = null) {
	const pl = plan(spec, proj, ground), { xz, y, box } = pl, { m, flat, block, v, wall, rail } = frontKit(pl, FRAME, SEAM)
	const { half: [fold, corner, wing], front: [out, back], apex, side, tower: [ts, td, tw], glass: G, top: T, canopy: [cs, cd, c0, c1] } = spec, FOOT = y - 3, mid = [0, 9], P = L => L.map(p => xz(...p))
	const mirror = L => [...L, ...L.filter(p => p[0]).reverse().map(([s, d]) => [-s, d])]
	let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647

	// ---------- the glass: panes of slightly different gold in a thin frame ----------
	const body = [[-fold, 0], [-corner, -out], [-wing, -back], [-ts, td], [-side[0], side[1]], [0, apex], [side[0], side[1]], [ts, td], [wing, -back], [corner, -out], [fold, 0]]
	block(P(body), FOOT, y + 0.75, BLACK, PLAIN, ROOF); block(P(body), y + 0.75, y + G, FRAME, PLAIN, ROOF)
	const R = Math.round((G - 0.8) / 1.9), F = (G - 0.8) / R
	const panes = (p, q, a = 0, b = R) => { const w = wall(p, q, mid), n = Math.max(1, Math.round(w.l / 1.35)), c = w.l / n; for (let j = a; j < b; j++) for (let i = 0; i < n; i++) { const e = rnd(), h = 0.8 + j * F; w.put((i + 0.5) * c, c - 0.12, h + 0.05, h + F - 0.07, e < 0.03 ? PALE : GOLD[Math.floor(rnd() * GOLD.length)], j < 3 ? LIT : rnd() < 0.09 ? PANE : SHEEN, 0.06) } }
	const n = body.length; for (let i = 0; i < n; i++) if (![2, 3, 6, 7].includes(i)) panes(body[i], body[(i + 1) % n])
	for (const f of [-1, 1]) panes([f * side[0], side[1]], [0, apex])
	for (const f of [-1, 1]) { const w = wall([f * wing, -back], [f * ts, td], mid); w.put(w.l / 2, w.l, 0, G, BLACK, PLAIN, 0.05) }
	// the rim, and the golden lantern that shows over the front's fold
	for (let i = 0; i < n; i++) { const w = wall(body[i], body[(i + 1) % n], mid); block(w.box(0, w.l, -0.35, 0.08), y + G - 0.05, y + G + 0.7, FRAME, PLAIN, SAND) }
	{ const L = mirror([[7.6, 1.6], [5.6, 7.6]]), h = G + 2.4; block(P(L), y + G - 0.1, y + h, FRAME, PLAIN, ROOF); L.forEach((p, i) => { const w = wall(p, L[(i + 1) % 4], [0, 4.5]), k = Math.round(w.l / 1.35), c = w.l / k; for (let j = 0; j < k; j++) w.put((j + 0.5) * c, c - 0.12, G + 0.2, h - 0.1, GOLD[Math.floor(rnd() * 5)], SHEEN, 0.06) }); for (let i = -3; i <= 3; i++) m.strut(v(i * 1.5, 2.4, h + 0.15), v(i * 1.35, 7, h + 0.15), 0.12, FRAME) }
	block(box(-4, 1, 11, 15), y + G, y + G + 2.6, SAND, PLAIN, ROOF); block(box(2.4, 5, 10, 12.4), y + G, y + G + 1.6, ROOF, PLAIN, ROOF)

	// ---------- the black towers: a main shaft, a lower one towards the glass, a groove between, a golden strip outside ----------
	for (const f of [-1, 1]) {
		const r = Math.SQRT1_2, at = (a, b) => [f * (ts + (a - b) * r), td + (a + b) * r], sq = (a0, a1, b0, b1) => P([at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)]), k = tw * 0.64
		block(sq(0, tw, 0, k), FOOT, y + T, BLACK, ASHLAR, ROOF); block(sq(0.5, tw - 0.5, k, k + 0.5), FOOT, y + T - 1.6, SEAM, PLAIN, SEAM); block(sq(0.25, tw - 0.25, k + 0.5, tw), FOOT, y + T - 1.3, BLACK, ASHLAR, ROOF); block(sq(-0.08, tw + 0.08, -0.08, k + 0.08), y + T - 0.3, y + T + 0.1, SEAM, PLAIN, ROOF)
		for (const [p, q] of [[at(0, 0), at(tw, 0)], [at(tw, 0), at(tw, k)]]) { const w = wall(p, q, at(tw / 2, tw / 2)), e = w.l / 2; w.put(e, 1.1, 1, T - 0.5, SEAM, PLAIN, 0.05); for (let h = 1.2; h < T - 2; h += F) w.put(e, 0.8, h, h + F - 0.12, GOLD[Math.floor(rnd() * 5)], rnd() < 0.2 ? PANE : SHEEN, 0.09) }
		const c = at(tw * 0.5, k * 0.5); m.strut(v(...c, T), v(...c, T + 3.4), 0.07, IRON); block(sq(1.2, 2.6, k + 0.9, k + 2), y + T - 1.3, y + T + 1, SEAM, PLAIN, SEAM)
	}

	// ---------- the steps, the pointed canopy, the door ----------
	const g = 1.05, prow = (o, b = 0) => mirror([[0, -cd - o * 1.1], [cs + o, -out + 0.4 - o * 0.55], [cs + o, b], [fold - 0.1, b]].slice(0, 3)), porch = (o, y0, y1, col, top) => block(P(prow(o, -out + 1)), y0, y1, col, PLAIN, top)
	block(P(mirror([[0, -out], [corner - 0.2, -out], [fold, 0]])), FOOT, y + g, STEP, PLAIN, PAVE)
	for (let i = 6; i >= 0; i--) porch(0.5 + i * 0.36, FOOT, y + g - i * 0.15, STEP, i ? STEP : PAVE)
	porch(0, y + c0, y + c1, BLACK, ROOF); porch(0.1, y + c1 - 0.18, y + c1 + 0.05, SEAM, ROOF); porch(0.06, y + c0, y + c0 + 0.12, SEAM, SEAM)
	block(P(mirror([[0, -out], [corner - 0.3, -out + 0.1], [fold, 0]])), y + c0, y + c1, BLACK, PLAIN, ROOF); flat(P(prow(-0.3, -out + 1)), y + c0 - 0.03, SAND, LIT)
	for (const f of [-1, 1]) for (const [s, d] of [[3.1, -cd + 2.1], [cs - 0.9, -out - 0.5]]) { block(box(f * s - 0.42, f * s + 0.42, d - 0.42, d + 0.42), y + g, y + c0, BLACK, PLAIN, BLACK) }
	block(box(-2.4, 2.4, -1.5, 0.2), y + g, y + 5.4, BLACK, PLAIN, SEAM)
	{ const w = wall([-2.4, -1.5], [2.4, -1.5], mid); w.put(2.4, 3, g, 4.5, SEAM, PLAIN, 0.05); w.put(2.4, 2.5, g, 4.2, DOOR, LIT, 0.09); w.put(2.4, 0.08, g, 4.2, FRAME, UNLIT, 0.13); for (const e of [-0.62, 0.62]) for (const [a, b] of [[g + 0.25, 1.9], [2.05, 3], [3.15, 4]]) { w.put(2.4 + e, 0.95, a, b, FRAME, UNLIT, 0.12); w.put(2.4 + e, 0.8, a + 0.08, b - 0.08, DOOR, LIT, 0.14) } }
	for (const f of [-1, 1]) rail([[f * 2.2, -cd - 0.1, g], [f * 2.2, -cd - 2.6, 0.1]], 0)

	// ---------- the yard: a low building against the south tower, the wall along the street behind ----------
	const { shed: [a0, a1, b0, b1], yard: [w0, w1, wd] } = spec
	block(box(a0, a1, b0, b1), FOOT, y + 4, SAND, ASHLAR, ROOF); block(box(a0 - 0.15, a1 + 0.15, b0 - 0.15, b1 + 0.15), y + 3.75, y + 4.2, FRAME, PLAIN, ROOF)
	{ const w = wall([a0, b1], [a0, b0], [a1, b1]); for (let k = 2.5; k < w.l - 9; k += 3.4) { w.put(k, 1.9, 1.1, 3, FRAME, PLAIN, 0.05); w.put(k, 1.6, 1.25, 2.85, 0x34424b, PANE, 0.08) } }
	block(box(w0, w1, wd - 0.3, wd), FOOT, y + 1.9, SAND, ASHLAR, SAND); block(box(w0, w1, wd - 0.4, wd + 0.1), y + 1.9, y + 2.1, FRAME, PLAIN, FRAME)
	return m.mesh(stone(uNight))
}
