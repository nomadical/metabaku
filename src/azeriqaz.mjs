// Draws Azəriqaz' glass office and the stone house beside it (measures and sources: azeriqazCore.mjs) with buildKit.mjs.
// Guesses: the back towards the yard, which no street shows, the house's yard sides, the rooms.
import * as THREE from 'three'
import { raise, cypress, foliage, BANDED, CUT, METAL, PAVED, PLASTER, ROOF, TURF, WOOD } from './buildKit.mjs?v=6'
import { plan } from './cityMosques.mjs?v=5'
import * as K from './azeriqazCore.mjs?v=2'

const { HALF, DEEP, LAND, LEVELS, SILL, TOP, PILLARS, NORTH, SOUTH, GLASS, SIGN, DOOR, CANOPY, STAIR, HOUSE } = K
const SLAB = 0xcdbea3, GAP = 0x9c9180, PINK = 0xc9a19b, MULL = 0x2b3034, STEEL = 0xc3c8ca, BLUE = 0x1f86d6, MARBLE = 0xb8a08b, RED = 0x8a4a3e, STONE = 0xd3c5a5, TRIM = 0xcdbf9f, WHITE = 0xe9e8e3, LOW = -1.2
const OUT = [0, 0, 1], UP = [0, 1, 0], chance = i => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v) }

export function azeriqaz(spec, proj, uNight, ground = null, { small = false } = {}) {
	const { xz, y } = plan(spec, proj, ground), o = xz(0, 0), a = xz(1, 0), b = xz(0, -1)
	const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(a[0] - o[0], 0, a[1] - o[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - o[0], 0, b[1] - o[1])).setPosition(o[0], y, o[1])
	return raise(draw, { matrix: M, uNight, small, near: 200, name: 'azeriqaz', glass: { tint: 0x4f4a43, warm: 0.1, clear: 0xa9c4c0, dense: 0.3 } })
}

// the name shines blue, a lamp stands over the door, the street lamps reach the pillars
function flood(x, y, z, n) {
	if (z > 0.06 && z < 0.4 && y > SIGN.y0 - 0.3 && y < SIGN.y1 + 0.3 && x > SIGN.x0 && x < SIGN.x1) return z > 0.155 ? [0.2, 0.26, 0.3] : [0.5, 0.75, 0.8]
	if (z > -0.6 && z < 5 && y < CANOPY.y && x > STAIR.x0 && x < STAIR.x1) { const k = 0.34 * Math.max(0, 1 - Math.hypot(x - DOOR.x, z) / 8); return [k, k, 1.05 * k] }
	if (x > SOUTH.x0 && x < SOUTH.x1 && z > -1 && z < 0.3 && y > LAND + 2.7 && y < LAND + 3.5) return [0.6, 0.7, 1]
	return y < 26 && z > -2 && n.y < 0.5 ? [0.05, 0.04, 0.028] : null
}

// the name's letters, in units of a small letter's height: lines of points
const arc = (cx, cy, rx, ry, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] })
const A = [[...arc(0.4, 0.62, 0.27, 0.26, 160, 0, 8), [0.67, 0]], arc(0.37, 0.31, 0.29, 0.2, 0, 360)], LETTERS = {
	a: [0.92, A], z: [0.84, [[[0.08, 0.88], [0.66, 0.88], [0.1, 0.12], [0.7, 0.12]]]], ə: [0.92, [[[0.1, 0.52], [0.68, 0.52]], arc(0.4, 0.5, 0.29, 0.38, 180, 500)]],
	r: [0.66, [[[0.13, 0], [0.13, 0.98]], arc(0.45, 0.52, 0.32, 0.36, 180, 75, 6)]], i: [0.36, [[[0.15, 0], [0.15, 0.95]], [[0.15, 1.14], [0.15, 1.36]]]], q: [0.94, [arc(0.37, 0.5, 0.28, 0.38, 0, 360), [[0.68, 0.98], [0.68, -0.38]]]],
}
function name(G, x, y, h, z, hex) { // from x on, its flame before it; gives back its width
	const lift = (P, d, e) => { const c = P.reduce((t, p) => [t[0] + p[0] / P.length, t[1] + p[1] / P.length], [0, 0]); P.forEach((p, i) => { const q = P[(i + 1) % P.length]; G.tri([...c, d], [...p, d], [...q, d], OUT); if (e) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; G.quad([...p, d - e], [...q, d - e], [...q, d], [...p, d], [(q[1] - p[1]) / l, (p[0] - q[0]) / l, 0]) } }) }
	// the flame: a drop with a bent tip, a small pale one within
	const drop = (cx, cy, r, k) => Array.from({ length: 22 }, (_, i) => { const a = -Math.PI / 2 + i / 22 * 2 * Math.PI, u = Math.max(0, Math.sin(a)); return [cx + r * Math.cos(a) * (1 - 0.6 * u ** 2) + k * r * u ** 4, cy + r * Math.sin(a) * (1 + 0.75 * u ** 3)] })
	G.as(PLASTER, hex); lift(drop(x + 0.5 * h, y + 0.48 * h, 0.5 * h, 0.25), z + 0.1, 0.1); G.as(PLASTER, WHITE); lift(drop(x + 0.55 * h, y + 0.3 * h, 0.23 * h, -0.2), z + 0.11, 0)
	let p = x + 1.2 * h; G.as(PLASTER, hex)
	for (const c of 'azəriqaz') { const [w, S] = LETTERS[c]; for (const L of S) for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [0, 1].map(k => (b[k] - a[k]) / l * 0.045), q = (v, s) => [p + (v[0] + s * e[0]) * h, y + (v[1] + s * e[1]) * h, z]; G.strut(q(a, -1), q(b, 1), 0.23 * h, 0.1, OUT) } p += w * h }
	return p - x
}

function draw(G) {
	G.lit(flood); const fine = G.fine
	const flat = (P, n) => { for (let i = 1; i + 1 < P.length; i++) G.tri(P[0], P[i], P[i + 1], n) }, tilt = (a, b, c, d) => G.face(a, b, c, d, 3)
	const rod = (a, b, r, n = 8) => G.geo(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b)), 1, r, fine ? n : 4))
	const facing = (x, z, a) => new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z)

	// a wall of slabs in the plane z = 0 of the present place, with their joints
	const slabs = (x0, x1, y0, y1, holes = [], deep = 0.3, [w, h] = [1.3, 1.05]) => {
		G.as(PLASTER, SLAB); G.wall(x0, x1, y0, y1, holes, deep, 3); if (!fine) return; G.as(CUT, GAP)
		const free = (c, lo, hi, k) => { let P = [[lo, hi]]; for (const q of holes) if (c > q[k] && c < q[k + 1]) P = P.flatMap(([a, b]) => [[a, Math.min(b, q[2 - k])], [Math.max(a, q[3 - k]), b]]).filter(([a, b]) => b - a > 0.02); return P }
		const nx = Math.max(1, Math.round((x1 - x0) / w)), ny = Math.max(1, Math.round((y1 - Math.max(0, y0)) / h)), b = Math.max(0, y0)
		for (let i = 1; i < nx; i++) { const x = x0 + (x1 - x0) * i / nx; for (const [a, c] of free(x, b, y1, 0)) G.strut([x, a, 0], [x, c, 0], 0.018, 0.003, OUT) }
		for (let i = 1; i < ny; i++) { const y = b + (y1 - b) * i / ny; for (const [a, c] of free(y, x0, x1, 2)) G.strut([a, y, 0], [c, y, 0], 0.018, 0.003, OUT) }
	}
	// a wall of glass there: panes about PANE wide, two rows to a storey, thin dark frames
	const rows = top => { const Y = []; LEVELS.forEach((y, i) => { Y.push(y); if (i) Y.push(y + SILL) }); return [...Y.filter(y => y < top - 0.3), top] }
	const glazed = (x0, x1, top, seed, { from = 0, skip = null } = {}) => {
		const n = Math.max(1, Math.round((x1 - x0) / K.PANE)), w = (x1 - x0) / n, Y = rows(top), at = i => x0 + i * w
		for (let j = from; j + 1 < Y.length; j++) {
			const step = fine ? 1 : n
			for (let i = 0; i < n; i += step) { if (skip && fine && skip(at(i) + w / 2, j)) continue; const s = chance(seed + (i / 3 | 0) + j * 31), open = fine && j > 2 && chance(seed * 3 + i * 7 + j * 13) < 0.012 ? 0.28 : 0; G.pane([at(i), Y[j], open], [at(i + step), Y[j], open], [at(i + step), Y[j + 1], 0], [at(i), Y[j + 1], 0], { size: [step > 1 ? w * step : w * 3, Y[j + 1] - Y[j]], at: [step > 1 ? 0 : (i % 3) * w, 0], seed: s, veil: 0, light: 0.5 }); if (open) { G.as(METAL, 0x15181a); G.quad([at(i), Y[j], 0], [at(i + 1), Y[j], 0], [at(i + 1), Y[j + 1], -0.02], [at(i), Y[j + 1], -0.02], OUT) } }
			if (fine && j > from) { G.as(METAL, MULL); G.strut([x0, Y[j], 0], [x1, Y[j], 0], 0.05, 0.025, OUT) }
		}
		if (fine) { G.as(METAL, MULL); for (let i = 0; i <= n; i++) G.strut([at(i), Y[from], 0], [at(i), top, 0], 0.045, 0.025, OUT) }
	}
	const on = (x, z, a, f) => G.at(facing(x, z, a), f)

	// ---------- the front: five pillars, the wing between the two ends ----------
	const PB = GLASS.wing - 0.4
	for (const [a, b] of PILLARS) { on(0, 0, 0, () => slabs(a, b, LOW, TOP.tower)); G.as(PLASTER, SLAB); G.box(a, b, LOW, TOP.tower, PB, 0, 'fk'); if (fine) { G.as(CUT, GAP); for (let i = 1; i < 25; i++) { const y = TOP.tower * i / 25; for (const [x, s] of [[a, -1], [b, 1]]) if (Math.abs(x) < HALF) G.strut([x, y, PB], [x, y, 0], 0.018, 0.003, [s, 0, 0]) } } }
	const cap = TOP.tower - 0.75, bays = [[PILLARS[1][1], PILLARS[0][0]], [PILLARS[2][1], PILLARS[1][0]], [PILLARS[4][1], PILLARS[3][0]]]
	for (const [a, b] of bays) { on(0, 0, 0, () => slabs(a, b, cap, TOP.tower)); G.as(PLASTER, SLAB); G.face([a, cap, GLASS.tower], [b, cap, GLASS.tower], [b, cap, 0], [a, cap, 0]) }
	const lobby = (x, j) => !j && Math.abs(x - DOOR.x) < K.PANE
	on(0, GLASS.tower, 0, () => { glazed(...bays[0], cap, 11); glazed(...bays[1], cap, 23, { skip: lobby }); glazed(...bays[2], cap, 37, { from: 1 }) })
	const [wa, wb] = [SOUTH.x1, NORTH.x0], lid = TOP.wing - 0.55
	on(0, GLASS.wing, 0, () => glazed(wa, wb, lid, 51)); G.as(PLASTER, SLAB); G.box(wa, wb, lid, TOP.wing, GLASS.wing - 0.4, GLASS.wing + 0.4, 'lrk')
	if (fine) { G.as(CUT, GAP); for (let i = 1; i < 32; i++) { const x = wa + (wb - wa) * i / 32; G.strut([x, lid, GLASS.wing + 0.4], [x, TOP.wing, GLASS.wing + 0.4], 0.018, 0.003, OUT) } }
	G.as(PLASTER, SLAB); G.box(wa, wb, LOW, LAND, GLASS.wing - 0.4, GLASS.wing + 0.06, 'lrkb'); for (const [a, b] of bays) G.box(a, b, LOW, LAND, GLASS.tower - 0.3, GLASS.tower + 0.06, 'lrkb')
	// the pink bars
	G.as(METAL, PINK); for (const [y, a, b] of K.BARS) G.box(b, a, y - 0.14, y + 0.14, GLASS.wing, GLASS.wing + 0.12, 'k')
	for (const [x, a, b] of K.RODS) G.box(x - 0.1, x + 0.1, a, b, GLASS.tower, GLASS.tower + 0.12, 'k'); { const x = (bays[2][0] + bays[2][1]) / 2; G.box(x - 0.1, x + 0.1, LAND + 4.4, LAND + 20.6, GLASS.tower, GLASS.tower + 0.12, 'k') }

	// ---------- the name across the tower ----------
	G.as(PLASTER, 0xdcd6c8); G.box(SIGN.x0, SIGN.x1, SIGN.y0, SIGN.y1, GLASS.tower, 0.05, 'lrk')
	{ const [a, b] = SIGN.text, u = 1.2 + [...'azəriqaz'].reduce((t, c) => t + LETTERS[c][0], 0); if (fine) name(G, a, SIGN.y0 + 0.36, (b - a) / u, 0.05, BLUE); else { G.as(PLASTER, BLUE); G.box(a, b, SIGN.y0 + 0.4, SIGN.y1 - 0.35, 0.05, 0.13, 'k') } }

	// ---------- the way in: steps, rails, sliding doors, a glass canopy ----------
	{
		const { x0, x1, land } = STAIR, r = LAND / K.STEPS; G.as(CUT, MARBLE); G.box(x0, x1, LOW, LAND, GLASS.tower, land, 'kb')
		for (let i = 1; i <= K.STEPS; i++) { const z = land + i * K.TREAD; G.as(CUT, i % 2 ? MARBLE : 0xb39a84); G.box(x0, x1, LOW, LAND - i * r + 0.001, z - K.TREAD, z, 'kb'); if (fine) { G.as(CUT, 0x7d6858); G.strut([x0, LAND - i * r + r - 0.05, z - K.TREAD], [x1, LAND - i * r + r - 0.05, z - K.TREAD], 0.02, 0.004, OUT) } }
		if (fine) for (const x of [x0 + 0.08, x1 - 0.08]) {
			const y = z => z < land ? LAND : LAND - (z - land) / (K.STEPS * K.TREAD) * (LAND - r), P = [0.2, land, K.stairEnd]; G.as(METAL, STEEL)
			for (const h of [0.95, 0.72, 0.5, 0.28]) for (let i = 1; i < 3; i++) rod([x, y(P[i - 1]) + h, P[i - 1]], [x, y(P[i]) + h, P[i]], h > 0.9 ? 0.032 : 0.014)
			for (const z of [0.2, 0.95, land, land + 0.9, land + 1.8, K.stairEnd]) rod([x, y(z) - 0.1, z], [x, y(z) + 0.95, z], 0.024)
		}
		const z = GLASS.tower + 0.04, a = DOOR.x - DOOR.w / 2, b = DOOR.x + DOOR.w / 2, y = LAND + DOOR.h
		if (fine) {
			G.pane([a, LAND, z], [DOOR.x, LAND, z], [DOOR.x, y, z], [a, y, z], { size: [DOOR.w, DOOR.h], seed: 0.031, veil: 0, light: 2 }); G.pane([DOOR.x, LAND, z], [b, LAND, z], [b, y, z], [DOOR.x, y, z], { size: [DOOR.w, DOOR.h], at: [DOOR.w / 2, 0], seed: 0.031, veil: 0, light: 2 })
			G.pane([a - 0.9, LAND, z - 0.05], [b + 0.9, LAND, z - 0.05], [b + 0.9, LEVELS[1], z - 0.05], [a - 0.9, LEVELS[1], z - 0.05], { seed: 0.4, veil: 0, light: 0.5 })
			G.as(METAL, WHITE); for (const x of [a, DOOR.x - 0.06, DOOR.x + 0.06, b]) G.box(x - 0.05, x + 0.05, LAND, y, z, z + 0.1, 'kb'); G.box(a - 0.05, b + 0.05, y - 0.02, y + 0.2, z, z + 0.16, 'k'); G.box(a, b, LAND + 0.01, LAND + 0.09, z, z + 0.08, 'k')
			for (const s of [-1, 1]) name(G, DOOR.x + s * 2.35 - 0.55, LAND + 1.55, 0.13, GLASS.tower + 0.01, 0x4d7f9f)
		}
		// the canopy hangs a little downwards to the wall, on steel arms
		const { y: c, out } = CANOPY, p = PILLARS[2][1] - 0.6, q = PILLARS[1][0] + 0.5, n = 8, e = c + 0.16
		for (let i = 0; i < n; i++) { const a = p + (q - p) * i / n + 0.02, b = p + (q - p) * (i + 1) / n - 0.02; G.pane([a, e, out], [b, e, out], [b, c, 0.02], [a, c, 0.02], { clear: true }) }
		G.as(METAL, 0xaeb7b8); G.box(p, q, e - 0.05, e + 0.02, out - 0.03, out + 0.02); if (fine) for (let i = 0; i <= n; i++) { const x = p + (q - p) * i / n; G.strut([x, c - 0.12, 0], [x, e - 0.06, out - 0.05], 0.06, 0.1, UP); rod([x, c + 0.75, GLASS.tower], [x, e, out - 0.35], 0.015, 6); for (const t of [0.4, 1.3]) G.turn(x, t, [[0.05, c], [0.05, c + 0.2], [0.01, c + 0.21]], 8) }
		G.as(METAL, 0xf4f7ff); G.box(DOOR.x - 0.16, DOOR.x + 0.16, c - 0.2, c - 0.05, 0.1, 0.35)
	}
	// the bank's machine at the south end: a door under a blue board, five steps
	{
		const [a, b] = bays[2], z = GLASS.tower; on(0, z, 0, () => { const m = (a + b) / 2; for (const [p, q] of [[a, m - 0.7], [m - 0.7, m + 0.7], [m + 0.7, b]]) { G.pane([p, LAND, 0], [q, LAND, 0], [q, LEVELS[1], 0], [p, LEVELS[1], 0], { seed: 0.77, veil: 0, light: 1.4 }); if (fine) { G.as(METAL, WHITE); G.strut([p, LAND, 0], [p, LEVELS[1], 0], 0.07, 0.06, OUT) } } })
		G.as(PLASTER, 0x2347a8); G.box(a, b, LAND + 2.75, LAND + 3.4, z, z + 0.16, 'k'); G.as(CUT, MARBLE); G.box(a, b, LOW, LAND, z, 1.2, 'kb'); for (let i = 1; i <= 8; i++) G.box(a, b, LOW, LAND - i * LAND / 8 + 0.001, 1.2 + (i - 1) * 0.32, 1.2 + i * 0.32, 'kb')
		if (fine) { G.as(METAL, STEEL); for (const x of [a + 0.05, b - 0.05]) { rod([x, LAND + 0.9, 1.2], [x, 0.95, 3.7], 0.03); for (const t of [0, 0.5, 1]) rod([x, LAND * (1 - t), 1.2 + 2.5 * t], [x, LAND * (1 - t) + 0.92, 1.2 + 2.5 * t], 0.024) } }
	}

	// ---------- the ends: slabs with two dark strips of glass from top to bottom ----------
	const strip = [[2.7, 4], [9.6, 11.6]] // metres back from the front
	for (const [x, a, s] of [[HALF, Math.PI / 2, 1], [-HALF, -Math.PI / 2, -1]]) on(x, 0, a, () => {
		// seen from outside, the front is to the left at the north end and to the right at the south one
		const S = strip.map(([p, q]) => s > 0 ? [p, q] : [-q, -p]), L = s > 0 ? [0, DEEP] : [-DEEP, 0]
		slabs(...L, LOW, TOP.tower, S.map(([p, q]) => [p, q, LAND + 0.4, TOP.tower - 1.5]), 0.25)
		for (const [p, q] of S) { const Y = rows(TOP.tower - 1.5); for (let j = 0; j + 1 < Y.length; j++) { const y = j ? Y[j] : LAND + 0.4; G.pane([p, y, -0.24], [q, y, -0.24], [q, Y[j + 1], -0.24], [p, Y[j + 1], -0.24], { seed: chance(j + p * 9), veil: 0.2, light: 0.6 }); if (fine) { G.as(METAL, MULL); G.strut([p, Y[j + 1], -0.24], [q, Y[j + 1], -0.24], 0.06, 0.03, OUT) } } if (fine) { G.as(METAL, MULL); G.strut([(p + q) / 2, LAND + 0.4, -0.24], [(p + q) / 2, TOP.tower - 1.5, -0.24], 0.05, 0.03, OUT) } }
	})
	// ---------- the back: slabs with a band of windows to each storey ----------
	{
		const win = (a, b, top) => { const n = Math.round((b - a) / 3.3), w = (b - a) / n, H = []; for (let i = 0; i < n; i++) for (const y of LEVELS) if (y + 2.6 < top) H.push([a + i * w + 0.45, a + (i + 1) * w - 0.45, y + (y === LAND ? 0.7 : 1), Math.min(y + (y === LAND ? 2.7 : 3.2), top - 0.9)]); return H }
		const wall = (z, a, b, top) => on(0, z, Math.PI, () => { const H = win(-b, -a, top); slabs(-b, -a, LOW, top, H, 0.25); for (const [p, q, y, t] of H) { G.pane([p, y, -0.24], [q, y, -0.24], [q, t, -0.24], [p, t, -0.24], { seed: chance(p * 3 + y), veil: 0.4 }); if (fine) { G.as(METAL, WHITE); G.strut([(p + q) / 2, y, -0.24], [(p + q) / 2, t, -0.24], 0.06, 0.05, OUT); G.strut([p, y + 0.03, -0.24], [q, y + 0.03, -0.24], 0.06, 0.05, OUT) } } })
		wall(-DEEP, SOUTH.x0, SOUTH.x1, TOP.tower); wall(-DEEP, NORTH.core, NORTH.x1, TOP.tower); wall(-DEEP + 1, SOUTH.x1, NORTH.core, TOP.wing)
		G.as(PLASTER, SLAB); for (const [x, s] of [[SOUTH.x1, 1], [NORTH.core, -1]]) G.quad([x, LOW, -DEEP], [x, LOW, -DEEP + 1.3], [x, TOP.tower, -DEEP + 1.3], [x, TOP.tower, -DEEP], [s, 0, 0])
	}

	// ---------- the roofs: red sheet behind the parapets ----------
	{
		const hip = (x0, x1, z0, z1, y, rise, ends = [1, 1]) => { const m = (z0 + z1) / 2, d = (z1 - z0) / 2, a = x0 + d * ends[0], b = x1 - d * ends[1], r = y + rise; G.as(ROOF, RED); tilt([x0, y, z1], [x1, y, z1], [b, r, m], [a, r, m]); tilt([x1, y, z0], [x0, y, z0], [a, r, m], [b, r, m]); if (ends[0]) flat([[x0, y, z0], [x0, y, z1], [a, r, m]], [-rise, d, 0].map(v => v / Math.hypot(rise, d))); if (ends[1]) flat([[x1, y, z0], [x1, y, z1], [b, r, m]], [rise, d, 0].map(v => v / Math.hypot(rise, d))); return { m, d, r } }
		const [z0, z1] = [-DEEP + 1, GLASS.wing - 0.4], y = TOP.wing - 0.7, { m, d } = hip(SOUTH.x1, NORTH.core, z0 + 0.3, z1, y, 2.6, [0, 0])
		// little three-cornered dormers, five to a side
		for (let i = 0; i < 6; i++) for (const s of [1, -1]) { const x = SOUTH.x1 + 4 + i * 6.3 + (s > 0 ? 0 : 1.2); if (x > NORTH.x0 - 1 && s > 0) continue; const t = 0.42, z = m + s * d * (1 - t), b = y + 2.6 * t, h = 1, k = m + s * d * (1 - t - h / 2.6); G.as(ROOF, 0x8d4034); for (const e of [1, -1]) { const v = [e * h, 0.9, 0].map(q => q / Math.hypot(h, 0.9)); G.tri([x + e * 0.9, b, z], [x, b + h, z], [x, b + h, k], v) } G.as(METAL, 0x33302e); G.tri([x - 0.9, b, z], [x + 0.9, b, z], [x, b + h, z], [0, 0, s]) }
		const t = TOP.tower - 0.8, rim = (x0, x1, z0, z1) => { G.as(PLASTER, SLAB); const w = 0.35; G.box(x0, x1, t - 0.6, TOP.tower, z1 - w, z1, 'fb'); G.box(x0, x1, t - 0.6, TOP.tower, z0, z0 + w, 'b'); G.box(x0, x0 + w, t - 0.6, TOP.tower, z0, z1, 'b'); G.box(x1 - w, x1, t - 0.6, TOP.tower, z0, z1, 'b'); hip(x0 + w, x1 - w, z0 + w, z1 - w, t, 1.1, [0, 0]) }
		rim(SOUTH.x0 + 0.01, SOUTH.x1, -DEEP + 0.01, 0); rim(NORTH.core, NORTH.x1 - 0.01, -DEEP + 0.01, 0); rim(NORTH.x0, NORTH.core + 0.35, NORTH.back, 0)
		// where the ends stand over the wing
		const over = (a, b) => { G.as(PLASTER, SLAB); G.face([a[0], y - 0.5, a[1]], [b[0], y - 0.5, b[1]], [b[0], t, b[1]], [a[0], t, a[1]]) }
		over([SOUTH.x1, 0], [SOUTH.x1, -DEEP]); over([NORTH.core, -DEEP], [NORTH.core, NORTH.back]); over([NORTH.x0, NORTH.back], [NORTH.x0, 0]); over([NORTH.core, NORTH.back], [NORTH.x0, NORTH.back])
		if (fine) { G.as(METAL, 0xc7cbca); for (const x of [-20, -8, 5]) { G.turn(x, m, [[0.22, y + 2.4], [0.22, y + 3.3], [0.4, y + 3.35], [0.05, y + 3.7]], 12) } }
	}

	// ---------- grey paving from the steps to the avenue ----------
	const pave = (x0, x1, z0, z1, up) => { // it follows the ground, which falls to the south and to the avenue
		const y = (x, z) => K.ground(x, z) + up, n = Math.ceil((x1 - x0) / 6); G.as(PAVED, 0xbab4a8)
		for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; G.quad([a, y(a, z1), z1], [b, y(b, z1), z1], [b, y(b, z0), z0], [a, y(a, z0), z0], UP); G.quad([a, LOW, z1], [b, LOW, z1], [b, y(b, z1), z1], [a, y(a, z1), z1], OUT) }
		G.quad([x0, LOW, z0], [x0, LOW, z1], [x0, y(x0, z1), z1], [x0, y(x0, z0), z0], [-1, 0, 0])
	}
	pave(STAIR.x0 + 1.6, HOUSE.x0 - 0.1, 1.2, K.APRON, 0.08); pave(SOUTH.x1 + 1.2, STAIR.x0 + 1.6, 5.5, K.APRON, 0.16); pave(STAIR.x0 - 0.65, STAIR.x0 + 1.6, 1.2, 5.5, 0.16)

	house(G, { flat, rod, on, tilt })

	// ---------- the strip before it: shrubs and conifers, benches, the board with the name ----------
	{
		const x0 = SOUTH.x1 + 1.5, x1 = STAIR.x0 - 0.8; G.as(TURF, 0x5b7a3a); G.box(x0, x1, LOW, 0.12, GLASS.wing + 0.1, 5.4, 'kb'); G.as(CUT, 0xa9a59d); G.box(x0 - 0.15, x1 + 0.15, LOW, 0.16, 5.4, 5.55, 'kb')
		for (let i = 0; i < 8; i++) cypress(G, x0 + 2 + i * 4.3 + chance(i), 3.9 + 0.7 * chance(i + 20), 3.4 + 1.5 * chance(i + 40), i + 3, 0.1)
		for (let i = 0; i < 9; i++) foliage(G, x0 + 1.6 + i * 3.9, 2.4 + chance(i + 60), 1.1 + chance(i + 9), 1.5 + 0.5 * chance(i + 70), 2 + 0.9 * chance(i + 80), i + 90, 380, 0.24, i % 3 ? undefined : [0x7d8f6a, 0x6b7d5c, 0x8a9a78, 0x5f7352])
		foliage(G, STAIR.x1 + 1.5, 1.7, 2.6, 1.25, 1.7, 71, 380); foliage(G, STAIR.x1 + 2.6, 1, 5.2, 1.1, 1.05, 72, 320)
		const b = x1 - 2.6, z = 6.4; G.as(CUT, 0x8f8a80); G.box(b - 0.9, b + 0.9, LOW, 0.14, z - 0.35, z + 0.35, 'b'); G.as(PLASTER, WHITE); G.box(b - 0.6, b + 0.6, 0.14, 0.6, z - 0.12, z + 0.12); G.box(b - 1, b + 1, 0.6, 1.8, z - 0.15, z + 0.15); if (fine) name(G, b - 0.88, 0.85, 0.24, z + 0.15 - 0.07, BLUE)
		for (const x of [b - 6, b - 8.4, b - 20]) { G.as(WOOD, 0xb9a88e); for (let i = 0; i < 4; i++) G.box(x - 0.9, x + 0.9, 0.42, 0.46, 6.05 + i * 0.12, 6.14 + i * 0.12); for (const h of [0.6, 0.76]) G.box(x - 0.9, x + 0.9, h, h + 0.11, 6, 6.04); G.as(METAL, 0x4a4d50); for (const e of [-0.75, 0.75]) { G.box(x + e - 0.03, x + e + 0.03, LOW, 0.42, 6.05, 6.5, 'b'); G.box(x + e - 0.03, x + e + 0.03, 0.42, 0.87, 5.97, 6.01) } }
	}
}

// the stone house: two storeys, grooved courses, quoins, a moulded band and cornice, windows in twos
function house(G, { flat, rod, on, tilt }) {
	const H = HOUSE, fine = G.fine, W = [1.55, 1.75], ys = [H.plinth + 0.95, H.band + 1]
	const front = (len, list, ups = ys) => { // the wall in the plane z = 0 of the present place, from 0 to len
		const O = []; for (const [x, n, lv = [0, 1], w = W[0], h = W[1]] of list) for (const k of lv) for (let i = 0; i < n; i++) O.push([x + i * (w + 0.35), x + i * (w + 0.35) + w, ups[k], ups[k] + h, n, i, w])
		G.as(CUT, 0xa3906c); G.box(0, len, LOW, H.plinth, -0.1, 0.09, 'lrkb'); G.as(BANDED, STONE); G.wall(0, len, H.plinth, H.top - 0.6, O.map(o => o.slice(0, 4)), 0.32, 3)
		for (const [a, b, y, t, n, i, w] of O) {
			G.pane([a, y, -0.3], [b, y, -0.3], [b, t, -0.3], [a, t, -0.3], { seed: chance(a * 7 + y), veil: 0.75 }); G.as(METAL, WHITE); if (fine) { for (const x of [a + 0.04, (a + b) / 2, b - 0.04]) G.strut([x, y, -0.3], [x, t, -0.3], 0.08, 0.07, OUT); for (const v of [y + 0.04, y + (t - y) * 0.68, t - 0.04]) G.strut([a, v, -0.3], [b, v, -0.3], 0.08, 0.07, OUT) }
			if (i || !fine) continue; const e = a + (n - 1) * (w + 0.35) + w; G.as(CUT, TRIM); G.frame(a, e, y, t, [[0.02, 0], [0.02, 0.07], [0.22, 0.07], [0.26, 0]]); if (n > 1) for (let k = 1; k < n; k++) G.box(a + k * (w + 0.35) - 0.35, a + k * (w + 0.35), y, t, -0.02, 0.05, 'kbt'); G.box(a - 0.32, e + 0.32, y - 0.3, y - 0.18, 0, 0.16, 'k'); const m = (a + e) / 2; G.box(m - 0.13, m + 0.13, t + 0.1, t + 0.46, 0, 0.16, 'k')
		}
		if (fine) for (let i = 0; i < 17; i++) { const y = H.plinth + i * 0.5; if (y + 0.46 > H.top - 0.65) break; const w = i % 2 ? 0.75 : 0.5; G.as(CUT, TRIM); G.box(0, w, y + 0.02, y + 0.46, 0, 0.07, 'k'); G.box(len - w, len, y + 0.02, y + 0.46, 0, 0.07, 'k') }
	}
	const S = [[H.x0, H.z1], [H.x1, H.z1], [H.x1, H.z0], [H.wing, H.z0], [H.wing, H.back], [H.x0, H.back]]
	on(H.x0, H.z1, 0, () => { const len = H.x1 - H.x0; front(len, [[1.9, 2], [H.bay - H.x0 + 2.4, 2, [1], 0.95, 1.15]]); if (fine) { G.as(CUT, TRIM); G.box(H.bay - H.x0, H.bay - H.x0 + 0.5, H.plinth, H.top - 0.6, 0, 0.1, 'k'); const x = 15.5; G.box(x - 0.45, x + 0.45, 6.4, 6.55, 0, 0.26, 'k'); G.turn(x, 0, [[0.05, 5.95], [0.3, 6.4]], 12); G.turn(x, 0, [[0.34, 6.55], [0.36, 6.75], [0.2, 7.1], [0.12, 7.5], [0.02, 7.75]], 12) } }) // a little carved lamp on the blank wall
	on(H.x1, H.z1, Math.PI / 2, () => front(H.z1 - H.z0, [[2, 1], [6, 1], [10, 1], [14, 1]]))
	on(H.x1, H.z0, Math.PI, () => front(H.x1 - H.wing, [[2, 1], [5.6, 1], [9, 1]])); on(H.wing, H.z0, Math.PI / 2, () => front(H.z0 - H.back, Array.from({ length: 8 }, (_, i) => [2 + i * 3.8, 1])))
	on(H.wing, H.back, Math.PI, () => front(H.wing - H.x0, Array.from({ length: 5 }, (_, i) => [1.6 + i * 3.7, 1])))
	on(H.x0, H.back, -Math.PI / 2, () => front(H.z1 - H.back, [[2, 1], [6, 1], [10, 1], [14, 1], [18, 1], [H.z1 - H.back - 4.2, 1]]))
	// the band between the storeys and the cornice, carried round; ropes of small blocks under both
	const line = (y, Q) => { G.as(CUT, TRIM); G.mould(S, y, Q) }
	line(H.band, [[0, -0.1], [0.08, -0.06], [0.1, 0.12], [0.2, 0.18], [0.22, 0.32], [0, 0.4]]); line(H.top, [[0, -0.6], [0.06, -0.56], [0.08, -0.36], [0.2, -0.28], [0.34, -0.12], [0.38, 0], [-0.3, 0.04]])
	if (fine) { G.as(CUT, TRIM); const F = [[H.x0, H.z1, 0, H.x1 - H.x0], [H.x1, H.z1, Math.PI / 2, H.z1 - H.z0], [H.x0, 0.3, -Math.PI / 2, H.z1 - 0.3]]; for (const [x, z, a, l] of F) on(x, z, a, () => { for (let i = 0; i < l / 0.24 - 1; i++) for (const y of [H.band - 0.24, H.top - 0.36]) G.box(0.1 + i * 0.24, 0.22 + i * 0.24, y, y + 0.12, 0, 0.12, 'kt') }) }
	// low hipped roofs of pale sheet
	const y = H.top + 0.03, r = 2.2, o = 0.15, x0 = H.x0 - o, x1 = H.x1 + o, z0 = H.z0 - o, z1 = H.z1 + o, w = H.wing + o, k = H.back - o, m = (z0 + z1) / 2, d = (z1 - z0) / 2, c = (x0 + w) / 2, e = (w - x0) / 2; G.as(ROOF, 0xb7bdbf)
	tilt([x0, y, z1], [x1, y, z1], [x1 - d, y + r, m], [x0 + d, y + r, m]); flat([[x1, y, z1], [x1, y, z0], [x1 - d, y + r, m]], [r / Math.hypot(r, d), d / Math.hypot(r, d), 0]); flat([[x0, y, z0 - 4], [x0, y, z1], [x0 + d, y + r, m]], [-r / Math.hypot(r, d), d / Math.hypot(r, d), 0]); tilt([x1, y, z0], [x0, y, z0], [x0 + d, y + r, m], [x1 - d, y + r, m])
	tilt([w, y, z0 + d], [w, y, k], [c, y + r, k + e], [c, y + r, m]); tilt([x0, y, k], [x0, y, z0 + d], [c, y + r, m], [c, y + r, k + e]); flat([[x0, y, k], [w, y, k], [c, y + r, k + e]], [0, e / Math.hypot(r, e), -r / Math.hypot(r, e)])
	if (fine) { G.as(METAL, WHITE); rod([H.x0 - 0.1, 0.2, H.z1 - 0.35], [H.x0 - 0.1, H.top - 0.2, H.z1 - 0.35], 0.06, 8) } // the rain pipe by the entrance
}
