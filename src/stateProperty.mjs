// Draws the State Property Committee's tower (measures and sources: statePropertyCore.mjs) with buildKit.mjs.
// Guesses: the east and north sides, the roof's plant, the rooms, how it is lit at night.
import * as THREE from 'three'
import { raise, foliage, cypress, T, facing, CUT, LEAF, METAL, PAVED, PLASTER, ROOF, TURF } from './buildKit.mjs?v=3'
import { plan } from './cityMosques.mjs?v=3'
import { line } from './letters.mjs?v=2'
import * as K from './statePropertyCore.mjs?v=1'

const PALE = 0xc3c8ca, JOINT = 0x6f7576, BLACK = 0x15191d, FRAME = 0x262c31, STONE = 0xc2c5c4, GRANITE = 0x4a4b4d, SHEET = 0x9fb4bd, RIB = 0xc7d3d6, WHITE = 0xe8eaea, FLOOR = 0xaaa59d, STEEL = 0xb9bec0, BLIND = 0x7d959f
const { HALF, DEEP, BASE, ROWS, ROW, SILL, STRIP, CAP, SLOPE, DECK, PIER, REAR, BOX, POD, BAYS, DOOR, SIDE, CANOPY, STEPS, TREAD, LAND, HEDGE } = K, LOW = -0.9, UP = [0, 1, 0], OUT = [0, 0, 1], PI = Math.PI, DIM = 0.0186 // a seed whose room is never lit

export function stateProperty(spec, proj, uNight, ground = null, { small = false } = {}) {
	const { xz, y } = plan(spec, proj, ground), o = xz(0, 0), a = xz(1, 0), b = xz(0, -1), M = new THREE.Matrix4().makeBasis(new THREE.Vector3(a[0] - o[0], 0, a[1] - o[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - o[0], 0, b[1] - o[1])).setPosition(o[0], y, o[1])
	return raise(draw, { matrix: M, uNight, small, near: 190, name: 'state-property', glass: { tint: 0x15222a, warm: 0.45 }, px: 4096 })
}

// lamps at the foot of the piers, under the canopy and along the podium's cornice
function flood(x, y, z, n) {
	if (z > 13 || n.y > 0.8 && y > 2) return null
	if (Math.abs(x) < CANOPY.half + 0.3 && z > 5 && y < CANOPY.crown + 0.1) return [0.34, 0.29, 0.2]
	if (y < POD.top) { const k = 0.09 + 0.07 * y / POD.top; return [k, 0.88 * k, 0.68 * k] }
	const k = y < PIER.top + 0.1 ? 0.05 + 0.26 * Math.max(0, 1 - (y - BASE) / 13) ** 1.5 : 0.045; return [k, 0.93 * k, 0.82 * k]
}

function draw(G) {
	G.lit(flood); const fine = G.fine
	// a flat many-sided piece, its corners in order, turned to the side n points to
	const flat = (P, n) => { for (let i = 1; i + 1 < P.length; i++) { const a = P[0], b = P[i], d = P[i + 1], u = b.map((v, k) => v - a[k]), w = d.map((v, k) => v - a[k]), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...c) || 1, s = c[0] * n[0] + c[1] * n[1] + c[2] * n[2] < 0 ? -1 : 1, N = c.map(v => v * s / l); s < 0 ? G.tri(a, d, b, N) : G.tri(a, b, d, N) } }
	// smooth pale sheets on a wall in the plane z, open joints between them
	const sheets = (x0, x1, y0, y1, z, w = 1.7, h = ROW / 2, foot = y0) => {
		G.as(METAL, PALE); G.face([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]); if (!fine) return
		G.as(METAL, JOINT); const n = Math.max(1, Math.round((x1 - x0) / w)); for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; G.box(x - 0.012, x + 0.012, y0, y1, z, z + 0.004, 'ktblr') }
		for (let y = foot + h; y < y1 - 0.1; y += h) if (y > y0 + 0.1) G.box(x0, x1, y - 0.012, y + 0.012, z, z + 0.004, 'ktblr')
	}
	// dark glass in the plane z: strips of windows with blinds, black glass between, a grid of slim bars
	const curtain = (x0, x1, y0, y1, z, seed) => {
		const n = Math.max(1, Math.round((x1 - x0) / 1.17)), w = (x1 - x0) / n, R = i => { const v = Math.sin(i * 12.9898 + seed * 78.2) * 43758.5453; return v - Math.floor(v) }
		const row = (a, b, win, k) => { a = Math.max(a, y0); b = Math.min(b, y1); if (b - a < 0.02) return
			if (!win) { const step = fine ? 4 : n; for (let i = 0; i < n; i += step) { const p = x0 + i * w, q = Math.min(x1, p + step * w); G.pane([p, a, z], [q, a, z], [q, b, z], [p, b, z], { size: [q - p, b - a], veil: 0, light: 0.02, seed: DIM }) } return }
			for (let i = 0; i < n; i++) { const room = i / 3 | 0, r = R(room * 7 + k * 131), v = R(room * 3 + k * 57 + 9), drop = v < 0.42 ? 1 : v < 0.75 ? 0.45 + 0.4 * R(i * 5 + k * 31) : 0, p = x0 + i * w, q = p + w, m = b - (b - a) * drop // roller blinds, down, half down or up
				if (drop < 1) G.pane([p, a, z], [q, a, z], [q, m, z], [p, m, z], { size: [w * 3, STRIP], at: [(i % 3) * w, 0], veil: 0, light: 1.7, seed: r }); if (drop) { G.as(METAL, BLIND, 0.92 + 0.16 * R(i * 11 + k * 17)); G.quad([p, m, z], [q, m, z], [q, b, z], [p, b, z], OUT) } } }
		for (let k = -1; k <= ROWS; k++) { const s = SILL + k * ROW; row(s, s + STRIP, k >= 0 && k < ROWS, k); row(s + STRIP, s + ROW, false, k) }
		if (!fine) return
		G.as(METAL, FRAME); for (let i = 0; i <= n; i++) { const x = x0 + i * w; G.box(x - 0.022, x + 0.022, y0, y1, z, z + 0.035, 'ktb') }
		for (let k = -1; k <= ROWS; k++) for (const y of [SILL + k * ROW, SILL + k * ROW + STRIP, SILL + k * ROW + (ROW + STRIP) / 2]) if (y > y0 + 0.05 && y < y1 - 0.05) G.box(x0, x1, y - 0.02, y + 0.02, z, z + 0.028, 'klr')
	}

	// ---------- the tower ----------
	const top = CAP[0], W = HALF, sides = [[0, 0, 0, W, 'front'], [W, -DEEP / 2, PI / 2, DEEP / 2, 'south'], [0, -DEEP, PI, W, 'east'], [-W, -DEEP / 2, -PI / 2, DEEP / 2, 'north']]
	for (const [x, z, a, h, name] of sides) G.at(facing(x, 0, z, a), () => { // in each side's own place: x to the right, z out
		const at = { front: 1, south: 2, east: 3, north: 4 }[name]
		if (name === 'front') {
			curtain(-h, h, BASE, BOX.y0, 0, 0.11); for (const s of [-1, 1]) { const q = [s * BOX.half, s * h].sort((p, r) => p - r); curtain(q[0], q[1], BOX.y0, top, 0, 0.3 + s * 0.1) }
			curtain(-BOX.half, BOX.half, BOX.y0 + 0.06, CAP[1], BOX.out, 0.57); G.as(METAL, BLACK); for (const s of [-1, 1]) G.face(...(s < 0 ? [[-BOX.half, BOX.y0, -0.1], [-BOX.half, BOX.y0, BOX.out], [-BOX.half, CAP[1], BOX.out], [-BOX.half, CAP[1], -0.1]] : [[BOX.half, BOX.y0, BOX.out], [BOX.half, BOX.y0, -0.1], [BOX.half, CAP[1], -0.1], [BOX.half, CAP[1], BOX.out]])); G.face([-BOX.half, BOX.y0, 0], [BOX.half, BOX.y0, 0], [BOX.half, BOX.y0, BOX.out], [-BOX.half, BOX.y0, BOX.out])
			G.box(-BOX.half, BOX.half, BOX.y0, BOX.y0 + 0.08, BOX.out, BOX.out + 0.05, 'k')
			for (const s of [-1, 1]) { const x0 = s < 0 ? -h - PIER.out : h - PIER.front, x1 = s < 0 ? -h + PIER.front : h + PIER.out; sheets(x0, x1, BASE, PIER.top, PIER.out); G.as(METAL, PALE); const e = s < 0 ? x1 : x0; G.quad([e, BASE, 0], [e, BASE, PIER.out], [e, PIER.top, PIER.out], [e, PIER.top, 0], [-s, 0, 0]); G.quad([x0, PIER.top, 0], [x1, PIER.top, 0], [x1, PIER.top, PIER.out], [x0, PIER.top, PIER.out], UP) }
			return
		}
		// where the street end and the back end lie on this side
		const back = name === 'east' ? [-h, h] : name === 'south' ? [h] : [-h], front = name === 'south' ? -h : name === 'north' ? h : null
		const g0 = back.includes(-h) ? -h + REAR : -h, g1 = back.includes(h) ? h - REAR : h
		curtain(g0, g1, BASE, top, 0, at * 0.21)
		for (const e of back) { const x0 = e < 0 ? e - 0.12 : e - REAR, x1 = e < 0 ? e + REAR : e + 0.12; sheets(x0, x1, BASE, top, 0.12, 2.4); G.as(METAL, PALE); const i = e < 0 ? x1 : x0; G.quad([i, BASE, 0], [i, BASE, 0.12], [i, top, 0.12], [i, top, 0], [e < 0 ? 1 : -1, 0, 0]) }
		if (front !== null) { const s = Math.sign(front), x0 = s < 0 ? front - PIER.out : front - PIER.side, x1 = s < 0 ? front + PIER.side : front + PIER.out; sheets(x0, x1, BASE, PIER.top, PIER.out); G.as(METAL, PALE); const e = s < 0 ? x1 : x0; G.quad([e, BASE, 0], [e, BASE, PIER.out], [e, PIER.top, PIER.out], [e, PIER.top, 0], [-s, 0, 0]); G.quad([x0, PIER.top, 0], [x1, PIER.top, 0], [x1, PIER.top, PIER.out], [x0, PIER.top, PIER.out], UP) }
	})
	// the pale band round the top, open where the glass box rises through it
	G.as(METAL, PALE); const cap = [[BOX.half, 0], [W, 0], [W, -DEEP], [-W, -DEEP], [-W, 0], [-BOX.half, 0]]
	G.mould(cap, CAP[0], [[0, 0], [0.18, 0], [0.18, CAP[1] - CAP[0]], [0, CAP[1] - CAP[0]]], { closed: false })
	if (fine) { G.as(METAL, JOINT); for (const [x, z, a, h, name] of sides) G.at(facing(x, 0, z, a), () => { for (let i = 1; i < 12; i++) { const q = -h + i * h / 6; if (name === 'front' && Math.abs(q) < BOX.half + 0.1) continue; G.box(q - 0.012, q + 0.012, CAP[0], CAP[1], 0.18, 0.184, 'ktblr') } }) }

	// ---------- the glazed eaves, the shallow roof behind them, the sunken deck ----------
	const e = 0.18, r0 = SLOPE.run, r1 = SLOPE.inner, y0 = CAP[1], y1 = CAP[1] + SLOPE.rise, y2 = SLOPE.top, ring = (d, y) => [[-W + d, y, -d], [W - d, y, -d], [W - d, y, -DEEP + d], [-W + d, y, -DEEP + d]], A = ring(-e, y0), B = ring(r0, y1), C = ring(r1, y2), D = ring(r1, DECK), N = [[0, 0.5, 1], [1, 0.5, 0], [0, 0.5, -1], [-1, 0.5, 0]]
	const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t)
	for (let i = 0; i < 4; i++) {
		const j = (i + 1) % 4; G.as(METAL, SHEET); flat([A[i], A[j], B[j], B[i]], N[i]); flat([B[i], B[j], C[j], C[i]], UP); G.as(METAL, PALE); flat([D[i], D[j], C[j], C[i]], [-N[i][0], 0, -N[i][2]])
		if (!fine) continue
		const nn = i % 2 ? [N[i][0] * 0.78, 0.62, 0] : [0, 0.62, N[i][2] * 0.78], m = 22, L = 2 * W + 2 * e
		G.as(METAL, RIB); for (let k = 0; k <= m; k++) { const t = k / m, p = mix(A[i], A[j], t), w = Math.min(t, 1 - t) * L - e; /* bars run square to the edge and stop at the hips */ const go = d => { const f = (d + e) / L; return f }; if (w <= 0.05) continue; const d1 = Math.min(r0, w), d2 = Math.min(r1, w), q = d => { const y = d <= r0 ? y0 + (y1 - y0) * (d + e) / (r0 + e) : y1 + (y2 - y1) * (d - r0) / (r1 - r0), dir = [-N[i][0], 0, -N[i][2]]; return [p[0] + dir[0] * (d + e), y, p[2] + dir[2] * (d + e)] }
			G.strut(q(-e), q(d1), 0.07, 0.07, nn); if (d2 > r0) G.strut(q(r0), q(d2), 0.06, 0.05, UP) }
		G.strut(mix(A[i], B[i], 0), B[i], 0.11, 0.09, [Math.sign(A[i][0]) * 0.5, 0.7, i === 0 || i === 1 ? 0.5 : -0.5]); G.strut(B[i], C[i], 0.1, 0.07, UP); G.strut(B[i], B[j], 0.12, 0.08, UP); for (const t of [0.33, 0.66]) G.strut(mix(B[i], C[i], t), mix(B[j], C[j], t), 0.05, 0.04, UP); G.strut(C[i], C[j], 0.22, 0.12, UP)
		G.as(METAL, 0x3c4246); for (let k = 1; k < 5; k++) { const p = mix(mix(B[i], B[j], k / 5), mix(C[i], C[j], k / 5), 0.45); G.turn(p[0], p[2], [[0.16, 0], [0.16, 0.35], [0.26, 0.38], [0.26, 0.46], [0.02, 0.55]], 10, p[1] - 0.02) } // vents, seen as dots from above
	}
	G.as(ROOF, 0x8a8682); flat(D, UP)
	if (fine) { // the lift house and cooling plant, down in the deck
		G.as(PLASTER, 0xb9b6ae); G.box(-3, 1.6, DECK, DECK + 2.3, -16.4, -13, 'b'); G.as(METAL, 0x596064); G.box(1.6, 1.64, DECK, DECK + 1.9, -15.2, -14.3, 'k')
		for (let i = 0; i < 4; i++) { const x = -4 + i * 2.5; G.as(METAL, 0xc6cac9); G.box(x - 0.85, x + 0.85, DECK + 0.15, DECK + 1.5, -9.2, -8.2, 'b'); G.as(METAL, 0x2e3336); G.box(x - 0.7, x + 0.7, DECK + 0.3, DECK + 1.2, -8.2, -8.18, 'k'); G.turn(x, -8.7, [[0.36, 0], [0.36, 0.07], [0.06, 0.08]], 14, DECK + 1.5) }
		G.as(METAL, STEEL); G.turn(4.2, -16, [[0.05, 0], [0.03, 4.6]], 8, DECK)
	}

	// ---------- the podium ----------
	const P = POD, zi = P.z1 - P.back, plinth = [[P.x1, P.z0], [P.x1, P.z1], [DOOR, P.z1]].reverse(), left = [[-DOOR, P.z1], [P.x0, P.z1], [P.x0, P.z0]].reverse()
	const round = [[P.x0, P.z0], [P.x0, P.z1], [P.x1, P.z1], [P.x1, P.z0]]
	const base = S => { G.as(CUT, GRANITE); G.mould(S, LOW, [[0.16, 0], [0.16, P.floor - LOW - 0.12], [0.02, P.floor - LOW], [-P.back, P.floor - LOW]], { closed: false, step: 1.6 }) }
	base(left); base(plinth)
	// one side's bays: piers from floor to lintel, glass set back behind them; in the side's own place
	const bay = (a, b, seed, z = -P.back) => { // a big window: dark bars, five lights wide, a rail two thirds up
		const n = Math.max(1, Math.round((b - a) / 1.15)), w = (b - a) / n, y = P.lintel; G.as(CUT, STONE); G.box(a, b, P.floor, P.sill, z - 0.1, -0.12, 'kb')
		for (let i = 0; i < n; i++) G.pane([a + i * w, P.sill, z], [a + (i + 1) * w, P.sill, z], [a + (i + 1) * w, y, z], [a + i * w, y, z], { size: [b - a, y - P.sill], at: [i * w, 0], veil: 0, light: 1.3, seed })
		if (fine) { G.as(METAL, FRAME); for (let i = 0; i <= n; i++) G.box(a + i * w - 0.03, a + i * w + 0.03, P.sill, y, z, z + 0.07, 'ktb'); for (const h of [P.sill + 0.03, P.sill + (y - P.sill) * 0.64, y - 0.03]) G.box(a, b, h - 0.03, h + 0.03, z, z + 0.06, 'klr') }
	}
	const pier = (a, b) => { G.as(CUT, STONE); G.box(a, b, P.floor, P.lintel, -P.back - 0.05, 0, 'ktb'); if (fine) { G.box(a - 0.05, b + 0.05, P.floor, P.floor + 0.22, -P.back, 0.06, 'kb'); G.box(a - 0.04, b + 0.04, P.lintel - 0.16, P.lintel, -P.back, 0.05, 'k') } }
	const lamp = x => { if (!fine) return; G.as(METAL, 0x33383b); G.box(x - 0.09, x + 0.09, P.floor + 0.02, P.floor + 0.2, 0.16, 0.36, 'k') } // the small floodlights on the plinth
	G.at(T(0, 0, P.z1), () => {
		const X = [P.x0, ...BAYS.flat(), P.x1]; BAYS.forEach(([a, b], i) => bay(a, b, [0.13, 0.23, 0.231, 0.47, 0.81][i]))
		for (const [a, b] of [[P.x0, BAYS[0][0]], [BAYS[0][1], BAYS[1][0]], [BAYS[1][1], -DOOR], [DOOR, BAYS[2][0]], [BAYS[2][1], BAYS[3][0]], [BAYS[3][1], BAYS[4][0]], [BAYS[4][1], P.x1]]) { pier(a, b); lamp((a + b) / 2) }
	})
	const len = P.z1 - P.z0, wide = (len - 2 * SIDE.end - (SIDE.n - 1) * SIDE.pier) / SIDE.n
	G.at(facing(P.x1, 0, P.z1, PI / 2), () => { // the south side: x runs back from the street
		pier(0, SIDE.end); pier(len - SIDE.end, len); for (let i = 0; i < SIDE.n; i++) { const a = SIDE.end + i * (wide + SIDE.pier), b = a + wide; if (i) pier(a - SIDE.pier, a); if (i !== SIDE.door) { bay(a, b, 0.4 + i * 0.09); lamp(a - 0.3); continue }
			const c = (a + b) / 2; bay(a, c - 0.75, 0.71); bay(c + 0.75, b, 0.72); way(c, 1.5, -P.back); G.as(CUT, GRANITE); steps(c - 1.3, c + 1.3, 0.16, STEPS - 1); rail(c - 1.25, 0.2, STEPS - 1); rail(c + 1.25, 0.2, STEPS - 1) }
	})
	// a door: white frames, dark leaves
	function way(c, w, z, n = 2) { const l = w / n, y0 = P.floor, y1 = y0 + 2.45; for (let i = 0; i < n; i++) { const a = c - w / 2 + i * l; G.pane([a, y0, z], [a + l, y0, z], [a + l, y1, z], [a, y1, z], { size: [w, 2.45], at: [i * l, 0], veil: 0, light: 1.2, seed: 0.23 }); G.as(METAL, WHITE); G.box(a, a + 0.09, y0, y1, z, z + 0.09, 'k'); G.box(a + l - 0.09, a + l, y0, y1, z, z + 0.09, 'k'); G.box(a, a + l, y0, y0 + 0.2, z, z + 0.08, 'k'); G.box(a, a + l, y1 - 0.1, y1, z, z + 0.09, 'k'); if (fine) { const k = i & 1 ? a + 0.17 : a + l - 0.17; G.as(METAL, STEEL); G.strut([k, y0 + 0.8, z + 0.12], [k, y0 + 1.5, z + 0.12], 0.035, 0.04, OUT) } }
		G.pane([c - w / 2, y1, z], [c + w / 2, y1, z], [c + w / 2, P.lintel, z], [c - w / 2, P.lintel, z], { size: [w, P.lintel - y1], veil: 0, light: 1, seed: 0.23 }) }
	function steps(a, b, z, n) { const r = P.floor / STEPS; for (let i = 0; i < n; i++) { const y = P.floor - (i + 1) * r; G.as(CUT, i & 1 ? 0x8f8c88 : 0x97948f); G.box(a, b, LOW, y, z + i * TREAD, z + (i + 1) * TREAD, 'kb'); if (fine) { G.as(CUT, 0x55534f); G.box(a, b, y, y + 0.003, z + (i + 1) * TREAD - 0.07, z + (i + 1) * TREAD - 0.02, 'kblrf') } } }
	function rail(x, z, n) { if (!fine) return; const r = P.floor / STEPS, y = i => P.floor - i * r; G.as(METAL, STEEL); G.geo(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(x, y(0) + 0.92, z), new THREE.Vector3(x, y(n) + 0.92, z + n * TREAD)), 1, 0.025, 7)); for (const i of [0, n / 2, n]) G.turn(x, z + i * TREAD, [[0.02, -0.15], [0.02, 0.92]], 7, y(i)) }
	// the side by the neighbour and the back: plain walls
	G.as(CUT, STONE); G.face([P.x0, LOW, P.z0], [P.x0, LOW, P.z1], [P.x0, P.lintel, P.z1], [P.x0, P.lintel, P.z0]); G.face([P.x1, LOW, P.z0], [P.x0, LOW, P.z0], [P.x0, P.lintel, P.z0], [P.x1, P.lintel, P.z0])
	if (fine) G.at(facing(P.x0, 0, P.z0, -PI / 2), () => { for (let i = 0; i < 5; i++) { const x = 4.4 + i * 5.6; G.pane([x, 2.4, 0.03], [x + 2.2, 2.4, 0.03], [x + 2.2, 4, 0.03], [x, 4, 0.03], { size: [2.2, 1.6], seed: i * 0.19, light: 0.8 }); G.as(METAL, FRAME); G.frame(x, x + 2.2, 2.4, 4, [[0, 0], [0, 0.07], [0.07, 0.07], [0.07, 0]]) } })
	// lintel band, cornice and parapet, carried all round; the soffit over the recess
	G.as(CUT, STONE); G.mould(round, P.lintel, [[-P.back - 0.05, 0], [0, 0], [0, P.band - P.lintel], [0.08, P.band - P.lintel + 0.02], [0.12, P.band - P.lintel + 0.14], [0.3, P.band - P.lintel + 0.3], [0.42, P.band - P.lintel + 0.34], [0.42, P.eaves - P.lintel - 0.06], [0.34, P.eaves - P.lintel], [0.03, P.eaves - P.lintel + 0.03], [0.03, P.top - P.lintel - 0.12], [0.1, P.top - P.lintel - 0.1], [0.1, P.top - P.lintel], [-0.35, P.top - P.lintel], [-0.35, BASE - P.lintel - 0.45]], { step: 2 })
	G.as(PAVED, FLOOR); const yR = BASE - 0.45; flat([[P.x0, yR, P.z0], [P.x1, yR, P.z0], [P.x1, yR, P.z1], [P.x0, yR, P.z1]], UP); G.as(METAL, PALE); G.box(-W, W, yR, BASE, -DEEP, 0, 'tb')
	{ // the name, in bronze letters on the band left of the canopy
		const { strokes, w } = line('ƏMLAK MƏSƏLƏLƏRİ DÖVLƏT KOMİTƏSİ'), h = Math.min(0.36, 8.9 / w), x0 = -13.7, y = P.lintel + 0.12; G.as(METAL, 0x5d5346); if (fine) for (const [a, b, c, d] of strokes) G.strut([x0 + a * h, y + b * h, P.z1], [x0 + c * h, y + d * h, P.z1], h * 0.11, 0.03, OUT)
	}

	// ---------- the way in: a porch, steps, an arched canopy slung from two pylons ----------
	{
		const q = CANOPY, [px, pz, ph] = q.pylon, zb = zi - 0.9; G.as(PAVED, 0x8b8782); flat([[-DOOR, P.floor, zb], [DOOR, P.floor, zb], [DOOR, P.floor, LAND], [-DOOR, P.floor, LAND]], UP)
		G.as(CUT, STONE); for (const s of [-1, 1]) G.quad([s * DOOR, P.floor, zb], [s * DOOR, P.floor, P.z1], [s * DOOR, P.lintel, P.z1], [s * DOOR, P.lintel, zb], [-s, 0, 0]); G.as(PLASTER, 0xdedbd2); flat([[-DOOR, P.lintel, zb], [DOOR, P.lintel, zb], [DOOR, P.lintel, P.z1], [-DOOR, P.lintel, P.z1]], [0, -1, 0])
		way(-1.25, 1.9, zb); way(1.25, 1.9, zb); for (const [a, b] of [[-DOOR, -2.2], [-0.3, 0.3], [2.2, DOOR]]) { G.pane([a, P.floor, zb], [b, P.floor, zb], [b, P.lintel, zb], [a, P.lintel, zb], { size: [b - a, P.lintel - P.floor], veil: 0, light: 1.2, seed: 0.23 }); if (fine) { G.as(METAL, FRAME); for (const x of [a + 0.03, (a + b) / 2, b - 0.03]) G.box(x - 0.03, x + 0.03, P.floor, P.lintel, zb, zb + 0.06, 'ktb') } }
		G.as(CUT, GRANITE); for (const s of [-1, 1]) G.box(s < 0 ? -DOOR : px - 0.3, s < 0 ? -px + 0.3 : DOOR, LOW, P.floor, P.z1 - 0.1, LAND + 0.02, 'kb'); G.box(-px, px, LOW, P.floor, LAND - 0.3, LAND, 'ktb')
		steps(-px + 0.3, px - 0.3, LAND, STEPS - 1); for (const s of [-1, 1]) { G.as(CUT, STONE); G.box(s * px - 0.28, s * px + 0.28, LOW, ph, pz - 0.28, pz + 0.28, 'b'); if (fine) { G.box(s * px - 0.34, s * px + 0.34, LOW, 0.5, pz - 0.34, pz + 0.34, 'b'); G.box(s * px - 0.33, s * px + 0.33, ph, ph + 0.1, pz - 0.33, pz + 0.33, 'b'); G.as(METAL, JOINT); for (const y of [2.1, 3.7, 5.9]) G.box(s * px - 0.285, s * px + 0.285, y - 0.01, y + 0.01, pz - 0.285, pz + 0.285, 'tb') } rail(s * (px - 0.42), LAND, STEPS - 1) }
		const rise = q.crown - q.spring, R = (q.half ** 2 + rise ** 2) / (2 * rise), y = x => q.crown - R + Math.sqrt(R * R - x * x), z0 = P.z1 - 0.1, n = fine ? 14 : 6
		const arch = (za, zb, h, out) => { for (let i = 0; i < n; i++) { const a = -q.half + 2 * q.half * i / n, b = a + 2 * q.half / n; flat([[a, y(a) - h, zb], [b, y(b) - h, zb], [b, y(b), zb], [a, y(a), zb]], [0, 0, 1]); flat([[a, y(a) - h, za], [b, y(b) - h, za], [b, y(b), za], [a, y(a), za]], [0, 0, -1]); flat([[a, y(a), za], [b, y(b), za], [b, y(b), zb], [a, y(a), zb]], UP); flat([[a, y(a) - h, za], [b, y(b) - h, za], [b, y(b) - h, zb], [a, y(a) - h, zb]], [0, -1, 0]) } }
		G.as(METAL, WHITE); arch(q.z1 - 0.22, q.z1, 0.36); if (fine) for (const z of [8.7, 9.9, 11.2]) arch(z - 0.05, z + 0.05, 0.14); for (const s of [-1, 1]) G.box(s * q.half - 0.1, s * q.half + 0.1, q.spring - 0.34, q.spring + 0.03, z0, q.z1, 'k')
		G.as(METAL, 0xa9c3cd); for (let i = 0; i < n; i++) { const a = -q.half + 2 * q.half * i / n, b = a + 2 * q.half / n, f = (x, z, d) => [x, y(x) + d, z]; flat([f(a, z0, 0.01), f(b, z0, 0.01), f(b, q.z1 - 0.2, 0.01), f(a, q.z1 - 0.2, 0.01)], UP); flat([f(a, z0, -0.01), f(b, z0, -0.01), f(b, q.z1 - 0.2, -0.01), f(a, q.z1 - 0.2, -0.01)], [0, -1, 0]) }
		if (fine) { G.as(METAL, WHITE); for (let i = 1; i < 7; i++) { const x = -q.half + 2 * q.half * i / 7; G.strut([x, y(x) + 0.01, z0], [x, y(x) + 0.01, q.z1], 0.05, 0.035, UP) }
			G.as(METAL, STEEL); const rod = (a, b) => G.geo(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b)), 1, 0.03, 7)); for (const s of [-1, 1]) { const t = [s * px, ph - 0.25, pz]; rod(t, [s * 1.1, y(1.1) + 0.03, q.z1 - 0.15]); rod(t, [s * 1.1, y(1.1) + 0.03, pz - 0.9]); rod(t, [s * px, P.top - 0.4, P.z1]) }
			G.as(PLASTER, 0xfff2d8); for (const x of [-2.4, 0, 2.4]) { const f = G.L.length; G.box(x - 0.16, x + 0.16, P.lintel - 0.03, P.lintel - 0.004, 6.8, 7.1, 't'); for (let j = f; j < G.L.length; j += 3) { G.L[j] = 2.4; G.L[j + 1] = 2; G.L[j + 2] = 1.4 } } }
	}

	// ---------- the paved forecourt, along the street and round the south side ----------
	G.as(PAVED, 0xb3aca2); for (const [x0, x1, z0, z1, skip] of K.COURT) G.box(x0, x1, LOW, 0.05, z0, z1, 'b' + skip)
	if (fine) { G.as(CUT, 0x8f8a83); const [[x0, x1, , z1], [, x2, z2]] = K.COURT; G.mould([[x0, z1], [x1, z1], [x2, z1], [x2, z2]], 0.05, [[0.03, -0.8], [0.03, 0.02], [-0.18, 0.02], [-0.18, 0]], { closed: false }) }

	// ---------- before it: clipped hedges, two firs, bowls with round shrubs ----------
	for (const [i, [a, b]] of HEDGE.x.entries()) { const [z0, z1] = HEDGE.z; G.as(CUT, 0x9b9892); G.box(a - 0.15, b + 0.15, LOW, 0.16, z0 - 0.15, z1 + 0.15, 'b'); G.as(TURF, 0x3c4b2a); G.box(a, b, 0.1, 0.72, z0 + 0.08, z1 - 0.08, 'b'); if (!fine) continue
		const m = Math.round((b - a) * 150), R = k => { const v = Math.sin(k * 12.9898 + i * 37.7) * 43758.5453; return v - Math.floor(v) }; for (let k = 0; k < m; k++) { const f = R(k), x = a + (b - a) * R(k + 0.37), s = 0.05 + 0.045 * R(k + 0.7), t = R(k + 0.9) * 6.28, up = f < 0.5, zz = up ? z0 + (z1 - z0) * R(k + 0.11) : f < 0.78 ? z1 - 0.06 : z0 + 0.06, yy = up ? 0.74 + 0.07 * R(k + 0.5) : 0.18 + 0.58 * R(k + 0.23), n = up ? [0.3 * Math.cos(t), 0.9, 0.3 * Math.sin(t)] : [0, 0.35, f < 0.78 ? 0.9 : -0.9]; G.as(LEAF, [0x5a7a35, 0x6c8c3e, 0x4b692e, 0x7c9a48][k & 3]); const c = Math.cos(t) * s, d = Math.sin(t) * s, p = up ? [[x + c, yy, zz + d], [x - d, yy + 0.03, zz + c], [x - c, yy - 0.01, zz - d]] : [[x + c, yy + d, zz], [x - d, yy + c, zz + Math.sign(n[2]) * 0.04], [x - c, yy - d, zz]]; G.tri(p[0], p[1], p[2], n); G.tri(p[0], p[2], p[1], n) } }
	cypress(G, 5.4, 11.6, 2.9, 3); cypress(G, 19.8, 11.4, 3.2, 8); cypress(G, -5.6, 11.6, 2.8, 5)
	for (const [i, z] of [4.5, -3.5, -17.5].entries()) { const x = 23.6; G.as(CUT, 0xa79f92); G.turn(x, z, [[0.36, -0.5], [0.4, 0.02], [0.62, 0.42], [0.66, 0.5], [0.58, 0.5], [0.56, 0.42], [0.02, 0.42]], 20); foliage(G, x, 0.86, z, 0.52, 0.5, i + 4, 420, 0.085, [0x587638, 0x4a6630, 0x688646, 0x3f5a29]) }
}
