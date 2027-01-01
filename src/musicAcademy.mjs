// Draws the Baku Music Academy, its forecourt and its Opera Studio (measures and sources: musicAcademyCore.mjs) with buildKit.mjs.
// Guesses: the attic of the west front, the yards, the roofs, the Opera Studio's far end, the rooms, the planting. The bronze reliefs are
// rough stand-ins for the masks and instruments there. The monument on the square comes from data/monuments.json.
import * as THREE from 'three'
import { raise, foliage, T, facing, ASHLAR, CUT, LEAF, METAL, PAVED, PLASTER, ROOF, TURF, WOOD } from './buildKit.mjs?v=6'
import { plan } from './cityMosques.mjs?v=4'
import { line } from './letters.mjs?v=5'
import * as K from './musicAcademyCore.mjs?v=1'

const OCHRE = 0xdaae78, WHITE = 0xe9e5db, DOOR = 0x33261d, BRONZE = 0x5d4a3a, IRON = 0x3b3d3f, SHEET = 0x9c9a95, STEPS = 0x9a8a80, EDGE = 0xcdb08c, SLAB = 0xb9aca2, PINK = 0xb98c7c, PANEL = 0xe6e8e8, DARK = 0x23282c, TIMBER = 0x8a5a38
const { FLOOR, PLAZA, MID, COLUMN, WING, STEP, AVENUE, COURT, NOTCH, OPERA, FLIGHTS, RISE, TREAD, SQUARE, MONUMENT, colX } = K, PI = Math.PI, UP = [0, 0, 1], LOW = -0.9

export function musicAcademy(spec, proj, uNight, ground = null, { small = false } = {}) {
	const { xz, y } = plan(spec, proj, ground), o = xz(0, 0), a = xz(1, 0), b = xz(0, -1), M = new THREE.Matrix4().makeBasis(new THREE.Vector3(a[0] - o[0], 0, a[1] - o[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - o[0], 0, b[1] - o[1])).setPosition(o[0], y, o[1])
	return raise(draw, { matrix: M, uNight, small, near: 190, name: 'music-academy', glass: { warm: 0.6 }, px: 4096 })
}

// after photos at night: warm light up the pylons, the attics and the columns, the Opera Studio left to the street
function flood(x, y, z, n) {
	if (Math.abs(x) < 1.7 && Math.abs(z - MONUMENT.z) < 1.9 && y > PLAZA + 0.31 && n.y < 0.75) { const k = 0.09 * (0.45 + 0.55 * Math.max(0, n.z)); return [k, 0.84 * k, 0.6 * k] } // the monument's stone
	if (z > 0.7 || n.y > 0.75) return null
	if (z < -49.05) return y < OPERA.canopy && x < OPERA.x0 + 3 ? [0.16, 0.14, 0.1] : [0.022, 0.023, 0.025]
	const fall = (from, reach, k) => k * Math.max(0, 1 - Math.max(0, y - from) / reach) ** 1.4
	let k = 0.02
	if (Math.abs(x) < MID.half + 0.7 && z > -5) k = y > MID.attic ? 0.17 + fall(MID.attic, 4, 0.36) + (y > MID.frieze ? 0.14 : 0) : y > MID.soffit ? 0.32 : Math.abs(x) > MID.open ? 0.07 + fall(FLOOR, 8, 0.5) : 0.27 + (y > 10 ? 0.08 : 0)
	else if (z > -5 || x < WING.east + 1) k = 0.035 + (y > WING.band ? 0.05 + fall(WING.band, 4.5, 0.24) : fall(4, 5, 0.12))
	else if (x > WING.west - 1) k = 0.03
	return [k, 0.84 * k, 0.5 * k]
}

function draw(G) {
	G.lit(flood)
	const N = G.fine ? 7 : 2, bare = G.fine ? 'k' : 'kltrb', white = () => G.as(PLASTER, WHITE), ochre = () => G.as(ASHLAR, OCHRE)
	// a wall in the plane z = 0 of the present place with pointed windows cut in it: C their middles, h half their width, from a, springing at s, up to t
	const arched = (x0, x1, y0, y1, C, h, [a, s, t], deep = 0.22) => {
		const f = u => s + (t - s) * (0.78 * Math.sqrt(1 - u * u) + 0.22 * (1 - u)), E = [x0, ...C.slice(1).map((c, i) => (c + C[i]) / 2), x1]
		C.forEach((c, i) => {
			const l = E[i], r = E[i + 1]; G.face([l, y0, 0], [c - h, y0, 0], [c - h, y1, 0], [l, y1, 0]); G.face([c + h, y0, 0], [r, y0, 0], [r, y1, 0], [c + h, y1, 0]); if (a > y0 + 1e-3) G.face([c - h, y0, 0], [c + h, y0, 0], [c + h, a, 0], [c - h, a, 0])
			for (const q of [-1, 1]) for (let j = 0; j < N; j++) { const u = j / N, w = (j + 1) / N, p = c + q * u * h, k = c + q * w * h, A = f(u), B = f(w), n = [q * (B - A) / Math.hypot(B - A, k - p) * Math.sign(k - p) * q, -Math.abs(k - p) / Math.hypot(B - A, k - p), 0]; G.quad([p, A, 0], [k, B, 0], [k, y1, 0], [p, y1, 0], UP); G.quad([p, A, -deep], [k, B, -deep], [k, B, 0], [p, A, 0], n) }
			G.face([c - h, a, 0], [c - h, a, -deep], [c - h, s, -deep], [c - h, s, 0]); G.face([c + h, a, -deep], [c + h, a, 0], [c + h, s, 0], [c + h, s, -deep]); G.face([c - h, a, 0], [c + h, a, 0], [c + h, a, -deep], [c - h, a, -deep])
			G.pane([c - h, a, -deep], [c + h, a, -deep], [c + h, t, -deep], [c - h, t, -deep], { veil: 0.55, seed: (c * 0.617 + 40) % 1 })
		})
		if (G.fine) { white(); for (const c of C) { G.box(c - h, c - h + 0.05, a, s + 0.1, -deep, -deep + 0.05, 'k'); G.box(c + h - 0.05, c + h, a, s + 0.1, -deep, -deep + 0.05, 'k'); G.box(c - h, c + h, s - 0.05, s + 0.02, -deep, -deep + 0.05, 'k'); G.box(c - h, c + h, a, a + 0.06, -deep, -deep + 0.05, 'k') } }
	}
	const sash = (x0, x1, y0, y1, z, cols = 2, cross = 0.68, o = {}) => { G.pane([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], { veil: 0.4, seed: Math.abs(x0 * 0.371 + y0 * 0.193) % 1, ...o }); white(); const f = 0.07, d = z + 0.07; for (const [a, b, c, e] of [[x0, x0 + f, y0, y1], [x1 - f, x1, y0, y1], [x0, x1, y0, y0 + f], [x0, x1, y1 - f, y1]]) G.box(a, b, c, e, z, d, bare); if (G.fine) { for (let i = 1; i < cols; i++) { const x = x0 + (x1 - x0) * i / cols; G.box(x - 0.035, x + 0.035, y0, y1, z, d, 'ktb') } if (cross) { const y = y0 + (y1 - y0) * cross; G.box(x0, x1, y - 0.035, y + 0.035, z, d, 'klr') } } }
	const trim = (x0, x1, y0, y1, w = 0.16, d = 0.07, z = 0) => { white(); if (!G.fine) { for (const [a, b, c, e] of [[x0 - w, x0, y0 - w, y1 + w], [x1, x1 + w, y0 - w, y1 + w], [x0, x1, y0 - w, y0], [x0, x1, y1, y1 + w]]) G.box(a, b, c, e, z, z + d, bare); return } G.frame(x0, x1, y0, y1, [[w, 0], [w, d * 0.6], [w * 0.75, d * 0.6], [w * 0.7, d], [0, d], [0, 0]], z) }
	// white diamonds laid over a panel; `flat`: long ones, as on the bands
	const lattice = (x0, x1, y0, y1, z, cols, rows) => { if (!G.fine) return; white(); G.box(x0, x0 + 0.07, y0, y1, z, z + 0.07, 'k'); G.box(x1 - 0.07, x1, y0, y1, z, z + 0.07, 'k'); G.box(x0, x1, y0, y0 + 0.07, z, z + 0.07, 'k'); G.box(x0, x1, y1 - 0.07, y1, z, z + 0.07, 'k'); const w = (x1 - x0) / cols, h = (y1 - y0) / rows; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const a = x0 + i * w, b = y0 + j * h; for (const k of [0, 0.3]) { const u = k * w / 2, v = k * h / 2, m = a + w / 2, q = b + h / 2; for (const [p, r] of [[[a + u, q], [m, b + v]], [[m, b + v], [a + w - u, q]], [[a + w - u, q], [m, b + h - v]], [[m, b + h - v], [a + u, q]]]) G.strut([...p, z], [...r, z], 0.06, 0.05, UP) } } }
	const rail = (x0, x1, y, z) => { if (!G.fine) return; G.as(METAL, IRON); for (const h of G.fine ? [0.12, 0.85] : [0.85]) G.strut([x0, y + h, z], [x1, y + h, z], 0.05, 0.05, UP); if (G.fine) for (let x = x0 + 0.1; x < x1; x += 0.16) G.strut([x, y + 0.12, z], [x, y + 0.85, z], 0.025, 0.025, UP) }
	const baluster = (x0, x1, y0, y1, z) => { white(); G.box(x0, x1, y1 - 0.12, y1, z, z + 0.2, 'k'); G.box(x0, x1, y0, y0 + 0.1, z, z + 0.16, 'k'); if (G.fine) for (let x = x0 + 0.12; x < x1 - 0.05; x += 0.2) G.box(x - 0.05, x + 0.05, y0 + 0.1, y1 - 0.12, z, z + 0.12, 'ktb'); else G.box(x0, x1, y0, y1, z, z + 0.1, 'k') }
	const text = (rows, c, z, hex, d = 0.05, kind = PLASTER) => { if (!G.fine) return; G.as(kind, hex); for (const [t, h, y] of rows) { const { strokes, w } = line(t); for (const [a, b, e, f] of strokes) G.strut([c + (a - w / 2) * h, y + b * h, z], [c + (e - w / 2) * h, y + f * h, z], h * 0.16, d, UP) } }
	// a square pier-like column with fluted sides and a capital of little niches, as all over this building
	const column = (x, z, y0, y1, r, cap = 0.95) => {
		white(); G.box(x - r * 1.3, x + r * 1.3, y0, y0 + r * 0.55, z - r * 1.3, z + r * 1.3, 'b'); G.turn(x, z, [[r * 1.24, y0 + r * 0.55], [r * 1.24, y0 + r * 0.75], [r * 1.06, y0 + r * 1.05]], 24)
		const F = 12, n = G.fine ? 48 : 8, R = (a, v) => (r * 1.02 - r * 0.13 * v) * (G.fine ? 1 - 0.07 * Math.abs(Math.sin(a * F / 2)) ** 3 : 1), t = y1 - cap; G.loft((u, v) => { const a = -u * 2 * PI, k = R(a, v); return [x + Math.cos(a) * k, y0 + r + (t - y0 - r) * v, z + Math.sin(a) * k] }, G.fine ? n : n * 3, G.fine ? 2 : 3, 1)
		G.turn(x, z, [[r * 0.88, t - 0.02], [r * 1.05, t + 0.04], [r * 1.05, t + 0.12], [r * 0.9, t + 0.16]], 20)
		for (const [k, a, b] of [[0.98, 0.16, 0.42], [1.14, 0.42, 0.68], [1.32, 0.68, 0.86], [1.46, 0.86, 1]]) { const h = r * k; G.box(x - h, x + h, t + cap * a, t + cap * b, z - h, z + h, b === 1 ? 't' : ''); if (G.fine && b < 0.9) for (const s of [-1, 0, 1]) for (const f of [0, 1, 2, 3]) G.at(facing(x, 0, z, f * PI / 2), () => G.box(s * h * 0.66 - h * 0.22, s * h * 0.66 + h * 0.22, t + cap * a + 0.03, t + cap * b - 0.02, h, h + 0.035, 'k')) }
	}
	// a half-round little column on the wall
	const shaft = (x, y0, y1, r, z = 0) => { white(); if (!G.fine) return G.box(x - r, x + r, y0, y1, z, z + r, 'ktb'); G.box(x - r * 1.35, x + r * 1.35, y0, y0 + r, z, z + r * 1.35, 'kb'); G.box(x - r * 1.35, x + r * 1.35, y1 - r * 1.3, y1, z, z + r * 1.4, 'kt'); G.turn(x, z, [[r, y0 + r], [r * 0.92, y1 - r * 1.3]], 14, 0, 0, PI) }
	const relief = (c, y, z, w) => { // instruments and a mask, in bronze
		const h = w * 0.36, s = w / 3; G.as(PLASTER, BRONZE); G.box(c - s * 1.45, c - s * 0.5, y - h * 0.45, y + h * 0.4, z, z + 0.09, 'k'); G.box(c + s * 0.62, c + s * 1.4, y - h * 0.4, y + h * 0.45, z, z + 0.09, 'k')
		const e = (x, v, d, a, b, q, r = 0) => G.geo(new THREE.SphereGeometry(1, G.fine ? 14 : 6, G.fine ? 9 : 4).scale(a, b, q).rotateZ(r).translate(c + x * s, y + v * h, z + d)); e(0.08, -0.05, 0.06, s * 0.52, h * 0.62, 0.17)
		if (!G.fine) return; G.box(c - s * 0.55, c + s * 0.35, y + h * 0.42, y + h * 0.66, z, z + 0.16, 'k'); G.as(PLASTER, 0x46382d); e(-0.14, 0.08, 0.21, s * 0.13, h * 0.05, 0.03, 0.3); e(0.3, 0.08, 0.21, s * 0.13, h * 0.05, 0.03, -0.3); e(0.08, -0.36, 0.2, s * 0.13, h * 0.09, 0.03); G.as(PLASTER, 0x6e5946); e(0.08, -0.02, 0.22, s * 0.06, h * 0.2, 0.06); e(-0.1, -0.2, 0.2, s * 0.2, h * 0.05, 0.05, 0.45); e(0.26, -0.2, 0.2, s * 0.2, h * 0.05, 0.05, -0.45); e(-1, -0.05, 0.1, s * 0.3, h * 0.3, 0.07); e(1, 0, 0.1, s * 0.1, h * 0.38, 0.06)
		for (const x of [-1.3, -1.2, -0.9, -0.8, 0.8, 0.9, 1.1, 1.2]) G.strut([c + x * s, y - h * 0.36, z + 0.09], [c + x * s, y + h * 0.34, z + 0.09], 0.03, 0.05, UP)
	}
	const book = (c, y, z) => { white(); for (const [i, k] of [[-2, 0.22], [-1, 0.12], [0, 0.03], [1, 0.12], [2, 0.22]]) G.strut([c + i * 0.09, y, z], [c + i * 0.17, y + 0.95, z], 0.13, 0.12 + 0.05 * (i & 1) + k * 0.1, UP) }
	const CORNICE = h => [[0, 0], [0.1, 0], [0.1, 0.12], [0.03, 0.16], [0.03, h * 0.5], [0.14, h * 0.55], [0.16, h * 0.68], [0.5, h * 0.72], [0.52, h * 0.84], [0.62, h * 0.94], [0.62, h], [0, h + 0.03]]
	const teeth = (S, y, h) => { if (!G.fine) return; white(); for (let i = 1; i < S.length; i++) { const [a, b] = [S[i - 1], S[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(l / 0.62); if (n < 2) continue; G.at(facing(a[0], 0, a[1], -Math.atan2(b[1] - a[1], b[0] - a[0])), () => { for (let j = 0; j < n; j++) { const x = (j + 0.5) * l / n; G.box(x - 0.1, x + 0.1, y - h, y, 0.12, 0.42, 'kt') } }) } }
	const crown = (S, y0, y1) => { white(); G.mould(S, y0, CORNICE(y1 - y0), { closed: false }); teeth(S, y0 + (y1 - y0) * 0.72, 0.2) }
	const BELT = h => [[0, 0], [0.07, 0], [0.07, h * 0.35], [0.16, h * 0.6], [0.2, h * 0.75], [0.2, h], [0, h + 0.02]]
	const belt = (S, y, h) => { white(); G.mould(S, y, BELT(h), { closed: false }) }

	// ---------- the middle block: pylons, portico, attic ----------
	const { half: H, open: O, back: B, soffit: S, attic: A, frieze: Q, top, low } = MID
	ochre(); for (const s of [-1, 1]) { G.face(...(s < 0 ? [[-H, LOW, 0], [-O, LOW, 0], [-O, S, 0], [-H, S, 0]] : [[O, LOW, 0], [H, LOW, 0], [H, S, 0], [O, S, 0]])); const X = s * H; const q = [[X, LOW, 0], [X, LOW, -MID.deep], [X, S, -MID.deep], [X, S, 0]]; s > 0 ? G.face(...q) : G.face(q[1], q[0], q[3], q[2]) }
	{ const V = [], c3 = [-1, 0, 1].map(i => i * COLUMN.pitch), c2 = [-2, 2].map(i => i * COLUMN.pitch), D = 0.88, DY = FLOOR + 3.7
		for (const c of c3) V.push([c - D, c + D, FLOOR, DY], [c - 1.15, c + 1.15, 7.45, 9.85], [c - 1.15, c + 1.15, 11.4, 13.2]); for (const c of c2) V.push([c - 0.62, c + 0.62, FLOOR + 1.2, FLOOR + 3.1], [c - 0.62, c + 0.62, 7.45, 9.85], [c - 0.62, c + 0.62, 11.4, 13.2])
		G.at(T(0, 0, B), () => {
			G.as(PLASTER, OCHRE); G.wall(-O, O, FLOOR, S, V, 0.3); for (const [a, b, c, d] of V) { if (c === FLOOR) continue; const w = b - a > 1.5; sash(a, w ? (a + b) / 2 - 0.09 : b, c, d, -0.26, w ? 1 : 2, 0.7, { light: 2 }); if (w) { sash((a + b) / 2 + 0.09, b, c, d, -0.26, 1, 0.7, { light: 2 }); G.box((a + b) / 2 - 0.09, (a + b) / 2 + 0.09, c, d, -0.26, 0.05, 'ktb') } trim(a, b, c, d, 0.13, 0.06) }
			for (const c of c3) { trim(c - D, c + D, FLOOR + 0.02, DY, 0.42, 0.14); G.box(c - D - 0.55, c + D + 0.55, DY + 0.42, DY + 0.56, 0, 0.26, 'k'); G.pane([c - D, FLOOR + 2.75, -0.24], [c + D, FLOOR + 2.75, -0.24], [c + D, DY, -0.24], [c - D, DY, -0.24], { veil: 0, light: 6, seed: 0.4 }); G.as(WOOD, DOOR); G.box(c - D, c + D, FLOOR + 2.65, FLOOR + 2.8, -0.28, -0.14, 'k'); for (const s of [-1, 1]) { const a = s < 0 ? c - D : c + 0.02, b = a + D - 0.02; G.pane([a, FLOOR + 0.1, -0.24], [b, FLOOR + 0.1, -0.24], [b, FLOOR + 2.7, -0.24], [a, FLOOR + 2.7, -0.24], { veil: 0, light: 6, seed: 0.4 }); G.as(WOOD, DOOR); for (const [p, q, y, v] of [[a, a + 0.14, 0, 2.7], [b - 0.14, b, 0, 2.7], [a, b, 0, 0.5], [a, b, 1.2, 1.32], [a, b, 1.9, 2.02]]) G.box(p, q, FLOOR + y, FLOOR + v, -0.24, -0.16, 'k') } }
			for (const c of c2) baluster(c - 0.7, c + 0.7, FLOOR + 0.35, FLOOR + 1.12, 0.02)
			belt([[-O, 0], [O, 0]], 7.1, 0.2); white(); G.box(-O, O, 10.25, 11.1, 0, 0.05, 'klr'); lattice(-O, O, 10.25, 11.1, 0.05, 20, 1); belt([[-O, 0], [O, 0]], 11.08, 0.14)
		})
		for (const s of [-1, 1]) G.at(facing(s * O, 0, B / 2, -s * PI / 2), () => { const w = -B / 2, W = [[-0.85, 0.85, FLOOR + 1.2, 9.85], [-0.85, 0.85, 11.4, 13.2]]; G.as(PLASTER, OCHRE); G.wall(-w, w, FLOOR, S, W, 0.25); sash(-0.85, 0.85, FLOOR + 1.2, 9.85, -0.2, 2, 0, { size: [1.7, 2.1] }); white(); if (G.fine) for (const y of [4.6, 5.7, 6.8, 7.9, 9]) G.box(-0.85, 0.85, y, y + 0.07, -0.2, -0.13, 'klr'); sash(...W[1], -0.2); for (const q of W) trim(...q, 0.12, 0.05); white(); G.box(-w, w, 10.25, 11.1, 0, 0.05, 'klr'); lattice(-w, w, 10.25, 11.1, 0.05, 4, 1) })
		G.as(PLASTER, OCHRE); G.face([-O, S, B], [O, S, B], [O, S, 0], [-O, S, 0]); white(); for (let i = 0; i < COLUMN.n; i++) { const x = colX(i); G.box(x - 0.3, x + 0.3, S - 0.22, S, B, 0, 'kt') } G.box(-O, O, S - 0.22, S + 0.02, -1.02, -0.02, 't')
		for (let i = 0; i < COLUMN.n; i++) column(colX(i), COLUMN.z, FLOOR, S - 0.2, COLUMN.r) }
	const RING = [[-H, -MID.deep], [-H, 0], [H, 0], [H, -MID.deep]]
	crown(RING, S, A); text([[K.NAME[0], 0.42, S + 0.2]], 0, 0.04, 0xb9a98a, 0.04); for (const s of [-1, 1]) book(s * (O + H) / 2, S - 0.85, 0.02)
	{ const z = -0.35, n = COLUMN.n - 1, y0 = A + 0.35, Y = [A + 0.55, 17.3, 18.1] // the attic: pairs of pointed windows between lattices
		G.at(T(0, 0, z), () => { const C = []; for (let i = 0; i < n; i++) for (const s of [-1, 1]) C.push((i - (n - 1) / 2) * COLUMN.pitch + s * 0.62); G.as(PLASTER, OCHRE); arched(-O, O, A, Q, C, 0.42, Y); for (let i = 0; i <= n; i++) { const x = colX(i); G.as(PLASTER, WHITE); G.box(x - 0.42, x + 0.42, y0, Q, 0, 0.06, 'kt'); lattice(x - 0.42, x + 0.42, y0, Q, 0.06, 2, 5) } for (let i = 0; i < n; i++) shaft((i - (n - 1) / 2) * COLUMN.pitch, y0, Q, 0.11); belt([[-O, 0], [O, 0]], A + 0.2, 0.17) })
		crown([[-O, -MID.deep], [-O, z], [O, z], [O, -MID.deep]], Q, top)
		for (const s of [-1, 1]) { const x0 = s < 0 ? -H + 0.35 : O, x1 = s < 0 ? -O : H - 0.35; G.as(PLASTER, OCHRE); G.face([x0, A, -0.6], [x1, A, -0.6], [x1, Q, -0.6], [x0, Q, -0.6]); relief((x0 + x1) / 2, 17.1, -0.6, 3.1); const X = s < 0 ? x0 : x1; G.as(PLASTER, OCHRE); const q = [[X, A, -0.6], [X, A, -MID.deep], [X, Q, -MID.deep], [X, Q, -0.6]]; s > 0 ? G.face(...q) : G.face(q[1], q[0], q[3], q[2]); crown(s < 0 ? [[X, -MID.deep], [X, -0.6], [-O, -0.6]] : [[O, -0.6], [X, -0.6], [X, -MID.deep]], Q, low) }
		G.as(PLASTER, OCHRE); G.face([H, WING.roof - 1, -MID.deep], [-H, WING.roof - 1, -MID.deep], [-H, A, -MID.deep], [H, A, -MID.deep]); G.face([H - 0.35, A, -MID.deep], [0.35 - H, A, -MID.deep], [0.35 - H, low, -MID.deep], [H - 0.35, low, -MID.deep]); G.face([O, low, -MID.deep], [-O, low, -MID.deep], [-O, top, -MID.deep], [O, top, -MID.deep]); G.as(ROOF, SHEET); G.face([-O, top - 0.02, z], [O, top - 0.02, z], [O, top - 0.02, -MID.deep], [-O, top - 0.02, -MID.deep], 6); for (const s of [-1, 1]) { const a = s < 0 ? 0.35 - H : O, b = s < 0 ? -O : H - 0.35; G.face([a, low - 0.02, -0.6], [b, low - 0.02, -0.6], [b, low - 0.02, -MID.deep], [a, low - 0.02, -MID.deep], 6) } }

	// ---------- the wings' upper storey: single pointed windows between small columns, a relief at the end ----------
	const row = (x0, x1, n) => { const p = (x1 - x0) / n, C = Array.from({ length: n }, (_, i) => x0 + (i + 0.5) * p); G.as(PLASTER, OCHRE); arched(x0, x1, WING.sill, WING.frieze, C, p * 0.29, WING.arch); for (let i = 0; i <= n; i++) shaft(x0 + i * p, WING.sill + 0.15, WING.frieze, 0.1) }
	const strip = (c, w = 0.68) => [[c - w, c + w, 4.1, 6.1], [c - w, c + w, 7.4, 9.4]] // two windows one above the other in a tall white frame
	const strips = (C, y0, x0, x1) => { const V = C.flatMap(c => strip(c)); ochre(); G.wall(x0, x1, y0, WING.sill, V, 0.28); for (const [a, b, c, d] of V) sash(a, b, c, d, -0.24, 2, 0.66); for (const c of C) { trim(c - 0.68, c + 0.68, 3.75, 9.4, 0.24, 0.09); white(); G.box(c - 0.68, c + 0.68, 3.75, 4.1, 0, 0.08, 'k'); if (G.fine) { G.box(c - 0.68, c + 0.68, 6.1, 6.24, 0, 0.09, 'k'); G.box(c - 0.68, c + 0.68, 7.26, 7.4, 0, 0.09, 'k') } } }
	for (const s of [-1, 1]) G.at(T(0, 0, WING.z), () => {
		const far = s < 0 ? WING.east : WING.west, x0 = Math.min(s * H, far), x1 = Math.max(s * H, far), e = far - s * WING.relief, a = Math.min(s * H, e), b = Math.max(s * H, e), w = (b - a) / WING.strips
		strips(Array.from({ length: WING.strips }, (_, i) => a + (i + 0.5) * w), LOW, x0, x1); row(a, b, WING.arches); G.as(PLASTER, OCHRE); const c0 = Math.min(e, far), c1 = Math.max(e, far); G.face([c0, WING.sill, 0], [c1, WING.sill, 0], [c1, WING.frieze, 0], [c0, WING.frieze, 0]); relief((c0 + c1) / 2, 12.05, 0, 3)
		white(); G.box(x0, x1, WING.band, WING.sill, 0, 0.05, 'klr'); lattice(x0, x1, WING.band, WING.sill, 0.05, 26, 1)
	})

	// ---------- the avenue front ----------
	const EAST = [[WING.east, WING.back]], place = (u, set = 0) => [WING.east + set, WING.z - u]
	G.at(facing(WING.east, 0, WING.z, -PI / 2), () => AVENUE.forEach(([u0, u1, set, n, from, w], k) => { // here x runs from the far end (-) to the corner on the square (0)
		G.at(T(0, 0, -set), () => {
			const X = i => -(u0 + from + i * w), V = [], L = WING.belt + 0.32, M = i => X(i) - w / 2
			for (let i = 0; i < n; i++) { const m = M(i); V.push(k === 2 && i === K.GATE ? [m - 1.35, m + 1.35, LOW + 0.5, 3.4] : [m - 0.75, m + 0.75, 1.1, 3], [m - 0.95, m + 0.95, 5.2, 7.2], [m - 0.95, m + 0.95, 7.95, 9.8]) }
			ochre(); G.wall(-u1, -u0, LOW, WING.sill, V, 0.3)
			for (const [a, b, c, d] of V) { if (c < 0) { G.as(METAL, 0x4a4038); G.box(a, b, c, d, -0.3, -0.24, 'k'); if (G.fine) for (let x = a + 0.3; x < b; x += 0.3) G.box(x - 0.02, x + 0.02, c, d, -0.24, -0.2, 'k') } else sash(a, b, c, d, -0.26, c < 3 ? 2 : 3, 0.7); if (c > 3) trim(a, b, c, d, 0.12, 0.05) }
			for (let i = 0; i < n; i++) { baluster(X(i) - w + 0.35, X(i) - 0.35, L, 5.1, 0.06); rail(X(i) - w + 0.32, X(i) - 0.32, 7.85, 0.28); white(); G.box(X(i) - w + 0.3, X(i) - 0.3, 7.72, 7.86, 0, 0.34, 'k'); if (G.fine && (i * 5 + k) % 3 === 0) { G.as(PLASTER, 0xdcdcd8); G.box(M(i) + 0.98, M(i) + 1.38, 7.9, 8.45, 0.02, 0.3, 'k') } }
			for (let i = 0; i <= n && n; i++) { const x = X(i), t = WING.band; white(); G.box(x - 0.3, x + 0.3, L, L + 0.3, 0, 0.42, 'kb'); G.turn(x, 0.02, [[0.27, L + 0.3], [0.23, t - 0.65]], 16, 0, 0, PI); for (const [h, a, b] of [[0.26, 0.65, 0.42], [0.32, 0.42, 0.2], [0.38, 0.2, 0]]) G.box(x - h, x + h, t - a, t - b, 0, h + 0.05, b ? 'k' : 'kt') }
			G.as(PLASTER, OCHRE); const Z = [-u1, -u0]; if (n) { const a = X(n), b = X(0), C = [], p = (b - a) / n; for (let i = 0; i < n; i++) for (const q of [-1, 1]) C.push(a + (i + 0.5) * p + q * 0.58); arched(a, b, WING.sill, WING.frieze, C, 0.37, WING.arch); for (let i = 0; i <= n; i++) { const x = a + i * p; white(); G.box(x - 0.36, x + 0.36, WING.sill + 0.1, WING.frieze, 0, 0.05, 'kt'); lattice(x - 0.36, x + 0.36, WING.sill + 0.1, WING.frieze, 0.05, 2, 4); if (i < n) shaft(x + p / 2, WING.sill + 0.15, WING.frieze, 0.1) } G.as(PLASTER, OCHRE); Z.splice(1, 0, a, b) } for (let i = 0; i < Z.length; i += 2) if (Z[i + 1] - Z[i] > 0.01) G.face([Z[i], WING.sill, 0], [Z[i + 1], WING.sill, 0], [Z[i + 1], WING.frieze, 0], [Z[i], WING.frieze, 0])
			if (!k) relief(-1.3, 12.05, 0, 2)
		})
	}))
	{ const [p, q] = [AVENUE[0][1], AVENUE[1][1]]; EAST.push(place(q), place(q, STEP), place(p, STEP), place(p), place(0), [-H, WING.z]); ochre(); G.face([WING.east, LOW, WING.z - q], [WING.east + STEP, LOW, WING.z - q], [WING.east + STEP, WING.frieze, WING.z - q], [WING.east, WING.frieze, WING.z - q]); G.face([WING.east + STEP, LOW, WING.z - p], [WING.east, LOW, WING.z - p], [WING.east, WING.frieze, WING.z - p], [WING.east + STEP, WING.frieze, WING.z - p]) }

	// ---------- the west front, on the side street ----------
	const WEST = [[H, WING.z], [WING.west, WING.z], [WING.west, WING.back]], deep = WING.z - WING.back
	G.at(facing(WING.west, 0, WING.z, PI / 2), () => {
		const C = [3.2, 6.6, 10, 13.4, 16.8, 28.4, 31.8, 35.2, 38.6, 42]; strips(C, WING.belt, 0, deep); const V = [[18.6, 21.6, LOW + 0.4, 3.1], [24.4, 25.8, LOW + 0.4, 2.6], [28.2, 29.6, LOW + 0.4, 2.6], ...[3.2, 6.6, 10, 13.4, 35.2, 38.6, 42].map(c => [c - 0.6, c + 0.6, 1.2, 2.8])]; ochre(); G.wall(0, deep, LOW, WING.belt, V, 0.3)
		V.forEach(([a, b, c, d], i) => { if (i > 2) sash(a, b, c, d, -0.26); else { G.as(METAL, i ? 0xcabfa6 : 0x4c564e); G.box(a, b, c, d, -0.3, -0.22, 'k'); if (G.fine) for (let y = c + 0.3; y < d; y += i ? 0.9 : 0.24) G.box(a, b, y, y + (i ? 0.03 : 0.1), -0.22, -0.18, 'k') } })
		G.as(PLASTER, 0xdcdad2); G.box(22, 26.2, 7, 7.5, 0, 0.04, 'k'); G.box(21.6, 26.6, 6.3, 6.8, 0, 0.04, 'k'); text([[K.SCHOOL[0], 0.36, 7.07], [K.SCHOOL[1], 0.36, 6.37]], 24.1, 0.04, 0x33353a); row(0, deep, 30)
	})
	for (const S of [EAST, WEST]) { crown(S, WING.frieze, WING.top); belt(S, WING.sill - 0.02, 0.17) } belt(EAST.slice(0, -1), WING.belt, 0.3); belt(WEST.slice(1), WING.belt, 0.3); belt(EAST.slice(0, -1), WING.band, 0.16)

	// ---------- the yards and the roofs ----------
	const inner = (p, q, y1 = WING.roof) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 3.6)), V = []; for (let i = 0; i < n; i++) for (const y of [1, 4.6, 8, 11.2]) if (y + 1.7 < y1) V.push([l * (i + 0.5) / n - 0.65, l * (i + 0.5) / n + 0.65, y, y + 1.7]); G.at(facing(p[0], 0, p[1], -Math.atan2(q[1] - p[1], q[0] - p[0])), () => { G.as(PLASTER, 0xd2b283); G.wall(0, l, LOW, y1 + 0.35, V, 0.25, 3); for (const v of V) sash(...v, -0.2) }) }
	const [a0, a1, a2, a3] = COURT, [n0, n1, n2, n3] = NOTCH
	inner([a0, a3], [a0, a2]); inner([a0, a2], [a1, a2]); inner([a1, a2], [a1, a3]); inner([a1, a3], [a0, a3]); inner([n0, n3], [n0, n2]); inner([n1, n3], [n0, n3]); inner([n1, n2], [n1, n3])
	G.as(PAVED, 0x9a958c); G.face([a0, 0, a3], [a0, 0, a2], [a1, 0, a2], [a1, 0, a3], 4); G.face([n0, 0, n3], [n0, 0, n2], [n1, 0, n2], [n1, 0, n3], 4)
	const E0 = WING.east + STEP, W1 = WING.west, z1 = WING.z, z0 = WING.back, flat = (x0, x1, b, f, y = WING.roof) => { G.as(ROOF, SHEET); G.face([x0, y, f], [x1, y, f], [x1, y, b], [x0, y, b], 6) }
	flat(E0, n0, z0, z1); flat(n0, n1, n3, z1); flat(n1, a0, z0, -MID.deep); flat(n1 - 0.6, H, -MID.deep, z1, WING.roof); flat(H, a0, -MID.deep, z1); flat(a0, a1, a3, z1); flat(a0, a1, z0, a2); flat(a1, W1, z0, z1)
	G.as(PLASTER, WHITE); const par = (p, q) => G.face([p[0], WING.roof, p[1]], [q[0], WING.roof, q[1]], [q[0], WING.top, q[1]], [p[0], WING.top, p[1]], 5); par([W1 - 0.25, z0], [W1 - 0.25, z1]); par([E0, z1], [E0, z0]); par([-H, z1 - 0.25], [E0, z1 - 0.25]); par([W1, z1 - 0.25], [H, z1 - 0.25]); G.as(CUT, WHITE); for (const [a, b, c, d] of [[W1 - 0.25, W1, z0, z1], [WING.east, E0, z0, z1], [E0, -H, z1 - 0.25, z1], [H, W1, z1 - 0.25, z1]]) G.face([a, WING.top + 0.01, d], [b, WING.top + 0.01, d], [b, WING.top + 0.01, c], [a, WING.top + 0.01, c], 5)
	G.as(CUT, 0xb7b3aa); if (G.fine) for (const [x, z] of [[-29, -14], [-29, -40], [30, -12], [30, -30], [5, -40], [-5, -26], [18, -14]]) { G.box(x - 0.8, x + 0.8, WING.roof, WING.roof + 1.3, z - 0.5, z + 0.5, 'b') }

	opera(G, { text, joints })
	forecourt(G)
	function joints(X, Y, x0, x1, y0, y1, z = 0) { if (!G.fine) return; G.as(PLASTER, 0xb4b9bb); for (let x = x0 + X; x < x1 - 0.2; x += X) G.face([x - 0.012, y0, z + 0.008], [x + 0.012, y0, z + 0.008], [x + 0.012, y1, z + 0.008], [x - 0.012, y1, z + 0.008], 30); for (let y = y0 + Y; y < y1 - 0.2; y += Y) G.face([x0, y - 0.012, z + 0.008], [x1, y - 0.012, z + 0.008], [x1, y + 0.012, z + 0.008], [x0, y + 0.012, z + 0.008], 80) }
}

// ---------- the Opera Studio: a white box, its glass front on the avenue set back in a slanting frame ----------
function opera(G, { text, joints }) {
	const { x0, x1, z0, z1, top, low, portal, strip, pier, slope, set, lip, head, canopy, ledge } = OPERA, w = z1 - z0, panel = () => G.as(PLASTER, PANEL)
	G.at(facing(x0, 0, z0, -PI / 2), () => { // here x runs along the avenue front from its south corner (0) to the north one (w), z out of it
		const a = pier, b = w - pier, c = a + slope, d = b - slope, D = -set
		panel(); G.wall(0, w, LOW, top, [[a, b, LOW, lip]], 0.01); for (const [p, q] of [[0, a], [b, w]]) joints(pier, 1.05, p - 0.01, q + 0.01, 0, lip); joints(1.5, 0.8, 0, w, lip, top)
		G.face([a, LOW, 0], [c, LOW, D], [c, head, D], [a, lip, 0]); G.face([d, LOW, D], [b, LOW, 0], [b, lip, 0], [d, head, D]); G.face([c, head, D], [d, head, D], [b, lip, 0], [a, lip, 0])
		if (G.fine) { G.as(PLASTER, 0xb4b9bb); for (let i = 1; i < 16; i++) { const t = i / 16; G.strut([a + (b - a) * t, lip, 0], [c + (d - c) * t, head, D], 0.024, 0.01, [0, -0.66, 0.75]) } for (let y = 1; y < head; y += 1.05) for (const [p, q] of [[a, c], [b, d]]) G.strut([p, y, 0], [q, y, D], 0.024, 0.01, [p < q ? 0.84 : -0.84, 0, 0.55]) }
		const n = 12, m = 9, gw = (d - c) / n, F = 0.35, gh = (head - canopy) / m, o = (x, y) => ({ at: [x - c, y - canopy], size: [d - c, 3.3], veil: 0, light: 3, seed: 0.62 }); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = c + i * gw, y = canopy + j * gh; G.pane([x, y, D], [x + gw, y, D], [x + gw, y + gh, D], [x, y + gh, D], o(x, y)) }
		G.as(METAL, 0x30373c); if (G.fine) { for (let i = 0; i <= n; i++) G.box(c + i * gw - 0.02, c + i * gw + 0.02, canopy, head, D, D + 0.03, 'k'); for (let j = 1; j < m; j++) G.box(c, d, canopy + j * gh - 0.02, canopy + j * gh + 0.02, D, D + 0.03, 'k') }
		// below: glass and doors, the sign, a wall of timber slats, a glass canopy on iron arms
		const u = c + 5.4, v = u + 4.2, t = d - 6.6; for (const [p, q] of [[c, u], [v, t]]) { const k = Math.round((q - p) / 1.35); for (let i = 0; i < k; i++) { const x = p + (q - p) * i / k, y = p + (q - p) * (i + 1) / k; G.pane([x, F, D], [y, F, D], [y, canopy, D], [x, canopy, D], { at: [x - p, 0], size: [q - p, canopy], veil: 0, light: 5, seed: 0.3 }); G.as(METAL, DARK); G.box(x - 0.04, x + 0.04, F, canopy, D, D + 0.07, 'k') } G.box(p, q, 2.75, 2.85, D, D + 0.07, 'k') }
		G.as(METAL, DARK); G.box(u, v, 2.75, canopy, D, D + 0.12, 'k'); for (const p of [c + 1.4, u, u + 2.1]) { G.pane([p, F, D + 0.05], [p + 2.1, F, D + 0.05], [p + 2.1, 2.75, D + 0.05], [p, 2.75, D + 0.05], { veil: 0, light: 5, seed: 0.3 }); G.as(METAL, DARK); for (const e of [0, 1.05, 2.1]) G.box(p + e - 0.06, p + e + 0.06, F, 2.75, D + 0.05, D + 0.14, 'k'); G.box(p, p + 2.1, 2.6, 2.75, D + 0.05, D + 0.14, 'k'); G.as(METAL, 0xc9ccce); if (G.fine) for (const s of [-1, 1]) G.box(p + 1.05 + s * 0.14 - 0.03, p + 1.05 + s * 0.14 + 0.03, 1.2, 1.9, D + 0.14, D + 0.2) }
		text([[K.STUDIO[0], 0.5, 3.85], [K.STUDIO[1], 0.42, 3.15]], (u + v) / 2, D + 0.12, 0xe8e8e4, 0.07); G.as(WOOD, TIMBER); G.box(t, d, F, canopy, D, D + 0.05, 'k'); if (G.fine) for (let x = t + 0.12; x < d; x += 0.26) G.box(x - 0.05, x + 0.05, F, canopy, D + 0.05, D + 0.16, 'k')
		if (G.fine) { const posters = [0xb23a34, 0x2d4a78, 0xd2b04a, 0x5a3a66]; for (let i = 0; i < 4; i++) { G.as(PLASTER, posters[i]); G.box(v + 0.3 + i * 1.5, v + 1.4 + i * 1.5, 1.2, 2.65, D + 0.07, D + 0.1, 'k') } }
		const e = 1.5; G.pane([c, canopy + 0.02, D + e], [d, canopy + 0.02, D + e], [d, canopy + 0.3, D], [c, canopy + 0.3, D], { clear: true, veil: 0 }); G.as(METAL, DARK); G.strut([c, canopy, D + e], [d, canopy, D + e], 0.06, 0.05, UP); for (let i = 0; i <= 9; i++) { const x = c + 0.3 + (d - c - 0.6) * i / 9; G.strut([x, canopy + 0.24, D], [x, canopy - 0.04, D + e], 0.05, 0.12, [0, 1, 0]); if (G.fine) G.strut([x, canopy + 1.3, D], [x, canopy + 0.05, D + e - 0.1], 0.02, 0.02, [1, 0, 0]) }
		G.as(CUT, 0xb0aba2); G.box(0.2, w - 0.2, LOW, F, D - 0.3, 0.6, 'kb'); G.box(0.2, w - 0.2, LOW, F * 0.5, 0.6, 1, 'kb')
	})
	const long = x1 - x0, P = portal, R = portal + strip, back = 0.35
	const flank = (at, len, turned, ground) => G.at(at, () => { // here x runs along the side; `turned`: the avenue lies at its far end; `ground`: whether the ground floor stands back under a ledge
		const f = x => turned ? len - x : x, span = (p, q) => [Math.min(f(p), f(q)), Math.max(f(p), f(q))]
		{ const [p, q] = span(0, P); panel(); G.face([p, LOW, 0], [q, LOW, 0], [q, top, 0], [p, top, 0]); joints(1.5, 1.05, p, q, 0, top); const X = f(P), m = !turned ? [[X, LOW, 0], [X, LOW, -back], [X, top, -back], [X, top, 0]] : [[X, LOW, -back], [X, LOW, 0], [X, top, 0], [X, top, -back]]; panel(); G.face(...m) }
		G.at(T(0, 0, -back), () => {
			const Y = ground ? ledge : LOW; for (const s of [P, len - 6 - strip]) { const [p, q] = span(s, s + strip); G.pane([p, Y, 0], [q, Y, 0], [q, low, 0], [p, low, 0], { size: [strip, 3], veil: 0, seed: 0.5 }); G.as(METAL, DARK); if (G.fine) for (let y = Y + 1.5; y < low; y += 1.5) G.box(p, q, y, y + 0.05, 0, 0.04, 'k') }
			for (const [s, e] of [[R, len - 6 - strip], [len - 6, len]]) { const [p, q] = span(s, e); panel(); G.face([p, Y, 0], [q, Y, 0], [q, low, 0], [p, low, 0]); joints(1.5, 1.05, p, q, Y, low) }
			if (!ground) return; const [p, q] = span(P, len); panel(); G.box(p, q, ledge - 0.6, ledge, 0, 0.9, 'k'); G.box(p, q, ledge - 1.15, ledge - 0.95, 0, 0.6, 'k'); G.face([p, ledge - 0.6, -2.4], [q, ledge - 0.6, -2.4], [q, ledge - 0.6, 0], [p, ledge - 0.6, 0]); const n = Math.round((q - p) / 3); for (let i = 0; i < n; i++) { const x = p + (q - p) * i / n, y = p + (q - p) * (i + 1) / n; G.pane([x, 0.5, -2.4], [y, 0.5, -2.4], [y, ledge - 0.6, -2.4], [x, ledge - 0.6, -2.4], { veil: 0.2, light: 2, seed: (i * 0.618) % 1 }); G.as(METAL, DARK); G.box(x - 0.05, x + 0.05, 0.5, ledge - 0.6, -2.4, -2.3, 'k') }
			G.as(CUT, 0xb0aba2); G.box(p, q, LOW, 0.5, -2.6, 0.3, 'kb'); panel(); G.face([p, 0.5, -2.4], [p, 0.5, 0], [p, ledge - 0.6, 0], [p, ledge - 0.6, -2.4]); G.face([q, 0.5, 0], [q, 0.5, -2.4], [q, ledge - 0.6, -2.4], [q, ledge - 0.6, 0]); for (let i = 1; i < n; i += 2) { const x = p + (q - p) * i / n; G.box(x - 0.25, x + 0.25, 0.5, ledge - 0.6, -0.6, -0.1, 'tb') }
		})
	})
	flank(facing(x1, 0, z0, PI), long, true, true); flank(facing(x0, 0, z1, 0), long, false, false)
	G.at(facing(x1, 0, z1, PI / 2), () => { panel(); G.face([0, LOW, 0], [w, LOW, 0], [w, low, 0], [0, low, 0]); joints(1.5, 1.05, 0, w, 0, low) })
	G.as(ROOF, 0xb5b7b6); G.face([x0, top, z1], [x0 + P, top, z1], [x0 + P, top, z0], [x0, top, z0], 6); G.face([x0 + P, low, z1 - back], [x1, low, z1 - back], [x1, low, z0 + back], [x0 + P, low, z0 + back], 6); panel(); G.face([x0 + P, low, z1], [x0 + P, low, z0], [x0 + P, top, z0], [x0 + P, top, z1]); G.as(CUT, 0xa9adad); G.box(8, 24, low, low + 2.2, -70, -57, 'b'); if (G.fine) for (const x of [-20, -12, -4]) G.box(x - 1.2, x + 1.2, low, low + 1.4, -66, -62, 'b')
}

// a fir: tiers of drooping boughs round a trunk
function fir(G, x, z, h, seed, y0) {
	const R = i => { const v = Math.sin(seed * 91.7 + i * 12.9898) * 43758.5453; return v - Math.floor(v) }, r = h * 0.24, tiers = G.fine ? 13 : 5; G.as(WOOD, 0x5a4a3c); G.turn(x, z, [[h * 0.018, -0.2], [h * 0.014, h * 0.3]], 7, y0); G.as(LEAF, 0x1f2f20); G.turn(x, z, [[0.05, h * 0.1], [r * 0.62, h * 0.15], [r * 0.4, h * 0.45], [0.03, h * 0.96]], 9, y0)
	for (let t = 0; t < tiers; t++) { const u = t / tiers, y = y0 + h * (0.12 + 0.86 * u), w = r * (1 - u) ** 0.85 * (0.92 + 0.16 * R(t)), n = G.fine ? Math.max(6, Math.round(17 * (1 - u * 0.7))) : 7, up = h * 0.1 * (1 - 0.4 * u)
		for (let i = 0; i < n; i++) { const a = (i + 0.6 * R(t * 31 + i) + (t & 1) / 2) * 2 * PI / n, l = w * (0.78 + 0.34 * R(t * 17 + i)), c = Math.cos(a), s = Math.sin(a), q = l * (G.fine ? 0.3 : 0.55), p = (k, side, dy) => [x + c * l * k - s * q * side, y + dy, z + s * l * k + c * q * side]; G.as(LEAF, [0x35523a, 0x2c4733, 0x3f5f42, 0x486a49][(i + t) & 3], 0.75 + 0.5 * R(i * 7 + t)); const N = [c * 0.6, 0.75, s * 0.6], top = p(0.05, 0, up), end = p(1, 0, -up * 0.35); G.tri(top, p(0.62, 1, -up * 0.3), end, N); G.tri(top, end, p(0.62, -1, -up * 0.3), N); if (G.fine) { G.tri(top, end, p(0.62, 1, -up * 0.3), [-N[0], -0.6, -N[2]]); G.tri(top, p(0.62, -1, -up * 0.3), end, [-N[0], -0.6, -N[2]]) } } }
}

// ---------- the forecourt: two flights of steps between planted terraces, the square, the steps down to the pavement ----------
function forecourt(G) {
	const step = (hw, y, z0, z1) => { G.as(CUT, STEPS); G.box(-hw, hw, y - RISE, y, z0, z1, 'kb') }
	G.as(PAVED, SLAB); G.face([-MID.open, FLOOR, 0], [MID.open, FLOOR, 0], [MID.open, FLOOR, MID.back], [-MID.open, FLOOR, MID.back], 3)
	let z = 0, y = FLOOR; for (const [hw, h, n, edge] of FLIGHTS) { G.as(PAVED, SLAB); G.face([-hw, h, edge], [hw, h, edge], [hw, h, z], [-hw, h, z], 3); y = h; z = edge; G.as(CUT, STEPS); G.face([-hw, y - RISE, z], [hw, y - RISE, z], [hw, y, z], [-hw, y, z]); for (let i = 1; i < n; i++) { step(hw, y - RISE * i, z - 0.05, z + TREAD); z += TREAD } }
	const { half: X, front: F, steps: n, bed } = SQUARE, end = z
	G.as(PAVED, SLAB); G.face([-X, PLAZA, F], [X, PLAZA, F], [X, PLAZA, end - 0.4], [-X, PLAZA, end - 0.4], 3); G.as(CUT, EDGE); for (const s of [-1, 1]) G.box(s < 0 ? -X - 0.3 : X, s < 0 ? -X : X + 0.3, LOW, PLAZA + 0.02, 12, F, 'kb')
	const r = PLAZA / n; G.as(CUT, 0xc9c1b4); G.face([-X, PLAZA - r, F], [X, PLAZA - r, F], [X, PLAZA, F], [-X, PLAZA, F]); for (let i = 1; i < n; i++) G.box(-X, X, i === n - 1 ? LOW : PLAZA - r * (i + 1), PLAZA - r * i, F - 0.05 + TREAD * (i - 1), F + TREAD * i, 'kb')
	// reddish bands laid in the square's paving
	if (G.fine) { G.as(CUT, PINK); const zc = MONUMENT.z, tie = (P, w = 0.34) => { for (let i = 1; i < P.length; i++) G.strut([P[i - 1][0], PLAZA + 0.002, P[i - 1][1]], [P[i][0], PLAZA + 0.002, P[i][1]], w, 0.008, [0, 1, 0]) }; for (const s of [-1, 1]) { tie([[s * 4.2, end + 0.3], [s * 7, zc - 3], [s * 7, zc + 3], [s * 4.2, F - 0.4]]); tie([[s * 7, zc], [s * 10, zc], [s * 10, zc - 4], [s * 14, zc - 4], [s * 14, zc + 4], [s * 18, zc + 4], [s * 18, zc - 4], [s * 23, zc - 4], [s * 23, zc + 4], [s * 26.5, zc + 4]]); tie([[s * 10, zc], [s * 10, zc + 4], [s * 14, zc + 4]]) } }
	monument(G)
	// planted terraces either side: low walls stepping down outwards, grass, shrubs, firs, lamps
	for (const s of [-1, 1]) {
		const B = [[FLIGHTS[0][0], 17.5, 2.55, -0.02, 4.6], [FLIGHTS[1][0], 20.5, 1.95, 4.6, 8.2], [17.5, bed, 1.6, WING.z + 0.6, 4.6], [20.5, bed, 1.3, 4.6, 11.4]]
		for (const [a, b, h, za, zb] of B) { const p = s < 0 ? -b : a, q = s < 0 ? -a : b, w = 0.32; G.as(CUT, EDGE); G.box(p, q, LOW, h, zb - w, zb, 'b'); G.box(p, p + w, LOW, h, za, zb - w, 'bkf'); G.box(q - w, q, LOW, h, za, zb - w, 'bkf'); G.box(p, q, LOW, h, za, za + w, 'bf'); G.as(TURF, 0x5f7b3b); G.face([p + w, h - 0.12, zb - w], [q - w, h - 0.12, zb - w], [q - w, h - 0.12, za + w], [p + w, h - 0.12, za + w], 3) }
		;[[20, 1, 9.5], [24.5, 2.2, 8.4], [29.5, 0.6, 9], [24, 8.6, 7.6], [30, 8.4, 8.2]].forEach(([x, zt, h], i) => fir(G, s * x, zt, h, 3.1 * i + s, zt > 4 ? 1.1 : 1.4))
		;[[11.8, 2.2, 0.95, 1.25, 3.2], [14.4, 1.8, 1.1, 1.4, 3.3], [17.6, 6.4, 0.7, 0.55, 2.2], [19.3, 6.3, 0.6, 0.5, 2.15]].forEach(([x, zt, rx, ry, yt], i) => foliage(G, s * x, yt, zt, rx, ry, 11 * i + s, 420, 0.2, [0x4a6236, 0x5b7540, 0x3f562f, 0x67804a]))
		for (const [x, zt, y0] of [[18.6, 10, PLAZA], [18.6, 20.4, PLAZA]]) { G.as(METAL, 0xb9bdbd); G.turn(s * x, zt, [[0.16, 0], [0.16, 0.2], [0.07, 0.35], [0.05, 3.1]], 12, y0); for (const [dx, h] of [[-0.55, 2.9], [0, 3.25], [0.55, 2.9]]) { G.as(METAL, 0xb9bdbd); if (dx) G.strut([s * x, y0 + 2.6, zt], [s * x + dx, y0 + h - 0.12, zt], 0.05, 0.05, UP); G.as(PLASTER, 0xf4f2ea); const f = G.L.length; G.geo(new THREE.SphereGeometry(0.19, G.fine ? 14 : 6, G.fine ? 10 : 4).translate(s * x + dx, y0 + h + 0.08, zt)); for (let i = f; i < G.L.length; i += 3) { G.L[i] = 1; G.L[i + 1] = 0.94; G.L[i + 2] = 0.82 } } }
	}
}

// ---------- the Hajibeyov monument's stone: a platform of two low steps, a drum of red granite with a square back, the name in gold.
// The bronze figure on it: data/models/hajibeyov_monument.glb (scripts/build_hajibeyov.mjs), put there by data/monuments.json
function monument(G) {
	const { z: Z, step, steps, h, r, zc, side, panel, back } = MONUMENT, GRANITE = 0x75564e, PALE = 0x8a7068, n = G.fine ? 28 : 8
	const cap = (S, y) => { for (let i = 0; i < S.length; i++) { const a = S[i], b = S[(i + 1) % S.length]; G.tri([0, y, Z], [a[0], y, a[1]], [b[0], y, b[1]], [0, 1, 0]) } }
	const arc = (R, c, half, k) => Array.from({ length: k + 1 }, (_, i) => { const a = -half + 2 * half * i / k; return [Math.sin(a) * R, Z + c + Math.cos(a) * R] })
	for (let i = 0; i < steps; i++) { // the lower step reaches further; corners stand out to the sides
		const o = (steps - 1 - i) * 0.34, y = PLAZA + step * i, half = 0.86, S = [[-3.75 - o, Z - 2 - o], [-3.3 - o, Z + 1.75], [-3.05 - o, Z + 2.75 + o * 0.4], ...arc(3.55 + o, 0, half, n), [3.05 + o, Z + 2.75 + o * 0.4], [3.3 + o, Z + 1.75], [3.75 + o, Z - 2 - o]]
		G.as(PLASTER, i ? GRANITE : PALE); G.mould(S, y, [[0, 0], [0, step - 0.02], [-0.02, step]]); G.as(CUT, i ? PALE : 0x9c857c); cap(S.map(([x, z]) => [x * 0.994, z]), y + step)
	}
	const y0 = PLAZA + step * steps, a = Math.asin(MONUMENT.front[0] / r), S = [...arc(r, zc, a, n), [side, Z + 0.68], [side, Z - 0.3], [panel, Z - 0.3], [panel, Z + back], [-panel, Z + back], [-panel, Z - 0.3], [-side, Z - 0.3], [-side, Z + 0.68]]
	const Q = G.fine ? [[0.3, 0], [0.3, 0.26], [0.27, 0.3], [0.295, 0.35], [0.3, 0.41], [0.28, 0.48], [0.22, 0.53], [0.16, 0.56], [0.12, 0.63], [0.09, 0.73], [0.085, 0.78], [0.115, 0.8], [0.125, 0.84], [0.115, 0.88], [0.06, 0.9], [0.02, 0.95], [0, 1.02], [0, 2.74], [-0.02, 2.77], [0.015, 2.79], [0.025, 2.83], [0.015, 2.87], [-0.04, 2.9], [-0.045, h]] : [[0.3, 0], [0.3, 0.46], [0.09, 0.75], [0, 1], [0, 2.8], [-0.045, h]]
	G.as(PLASTER, GRANITE); G.mould(S, y0, Q); cap(S.map(([x, z]) => [x * 0.965, Z + (z - Z) * 0.965]), y0 + h)
	if (!G.fine) return
	// the name follows the drum's curve
	G.as(METAL, 0xc9a24a); const on = (x, y) => [Math.sin(x / r) * (r + 0.002), y0 + y, Z + zc + Math.cos(x / r) * (r + 0.002)]
	K.CARVED.forEach((t, i) => { const size = [0.125, 0.165, 0.085][i], y = [2.2, 1.95, 1.8][i], { strokes, w } = line(t); for (const [a, b, e, f] of strokes) { const x0 = (a - w / 2) * size, x1 = (e - w / 2) * size, m = (x0 + x1) / 2 / r; G.strut(on(x0, y + b * size), on(x1, y + f * size), size * 0.13, 0.012, [Math.sin(m), 0, Math.cos(m)]) } })
}
