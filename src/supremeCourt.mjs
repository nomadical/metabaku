// Draws the Supreme Court (measures and sources: supremeCourtCore.mjs) with buildKit.mjs. Guesses: the back, the roofs behind the
// parapets, the rooms, the carving's finer lines.
import * as THREE from 'three'
import { raise, curve, T, facing, tube, ASHLAR, CUT, BANDED, WOOD, METAL, LEAF, PAVED, ROOF, PLASTER } from './buildKit.mjs?v=1'
import { plan } from './cityMosques.mjs?v=3'
import * as K from './supremeCourtCore.mjs?v=1'

const STONE = 0xd9c39c, TRIM = 0xe1cfac, BASE = 0xcfb98f, FRAME = 0x4b4f50, DOOR = 0x5e2c18, BRASS = 0x9a7a3c, SHEET = 0xa9a9a2, PAVING = 0xb9b2a4, LAMP = 0x26302c
const { PORTICO: Q, SIDE, REAR, SILL, COLUMN, CORNICE, HALF, DEEP, ATTIC, UPPER, TOP, TOWER, PYRAMID, HALL, BAYS } = K, PI = Math.PI

export function supremeCourt(spec, proj, uNight, ground = null, { small = false } = {}) {
	const { xz, y } = plan(spec, proj, ground), o = xz(0, 0), a = xz(1, 0), b = xz(0, -1), M = new THREE.Matrix4().makeBasis(new THREE.Vector3(a[0] - o[0], 0, a[1] - o[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - o[0], 0, b[1] - o[1])).setPosition(o[0], y, o[1])
	return raise(draw, { matrix: M, uNight, small, near: 190, name: 'supreme-court', glass: { warm: 0.3 }, px: 4096 })
}

// after the photos at night: gold on the portico's columns, cool white up the wings' half columns, a low amber on the base
function flood(x, y, z, n) {
	const side = Math.abs(x) > K.HALF - 1 || z < -K.DEEP + 1, up = (from, h) => Math.max(0, 1 - Math.max(0, y - from) / h), s = Math.max(0.25, 1 - Math.max(0, n.y))
	if (z > 0.6 && Math.abs(x) < Q.half + 0.6 && y > Q.floor) { if (y > Q.cornice - 0.1 && z < Q.out) return [0.5, 0.56, 0.5]; const k = s * (y < Q.top ? 0.14 + 0.86 * up(Q.floor, 10) ** 2 : 0.24); return [k, 0.72 * k, 0.3 * k] }
	if (z > -Q.recess - 0.5 && z <= 0.6 && Math.abs(x) < Q.half && y > Q.floor && y < Q.cornice) { const k = 0.3 * s; return [k, 0.86 * k, 0.62 * k] }
	if (y < SILL - 0.3) return [0.13 * s, 0.062 * s, 0.024 * s]
	if (y < CORNICE + 0.4) { const k = s * (0.12 + 0.6 * up(SILL, 8) ** 2) * (side ? 0.75 : 1); return [0.86 * k, k, 0.92 * k] }
	const k = s * 0.3 * up(y < ATTIC.top ? CORNICE : ATTIC.top, 6); return [0.86 * k, k, 0.92 * k]
}

const ATTIC_BASE = r => [[r * 1.38, 0], [r * 1.38, 0.16], ...curve(r * 1.38, 0.17, r * 1.16, 0.33, -1, 6), [r * 1.13, 0.35], ...curve(r * 1.13, 0.36, r * 1.05, 0.47, -1, 4), [r * 1.2, 0.49], [r * 1.23, 0.56], [r * 1.16, 0.62], [r * 1.02, 0.64], [r, 0.74]]
function leaf(G, r, y, h, out, w, a) { // one acanthus leaf of a capital, bending out at its tip
	const n = 6, at = u => [r + 0.02 + out * u ** 5 + 0.03 * Math.sin(u * PI), y + h * Math.sin(Math.min(1, u) * 1.72)], R = (s, z, y) => [Math.cos(a) * z - Math.sin(a) * s, y, Math.sin(a) * z + Math.cos(a) * s]
	for (let k = 0; k < n; k++) { const [z0, y0] = at(k / n), [z1, y1] = at((k + 1) / n), l0 = 0.86 + 0.14 * Math.cos(k * PI), l1 = 0.86 - 0.14 * Math.cos(k * PI), w0 = w * Math.sqrt(1 - k / (n + 0.6)) * l0, w1 = w * Math.sqrt(1 - (k + 1) / (n + 0.6)) * l1; for (const s of [-1, 1]) G.quad(R(0, z0 + 0.035, y0), R(s * w0, z0, y0), R(s * w1, z1, y1), R(0, z1 + 0.035, y1), [Math.cos(a) - s * 0.55 * Math.sin(a), 0.25, Math.sin(a) + s * 0.55 * Math.cos(a)]) }
}
function capital(G, x, z, y, r, h) { // Corinthian: y its foot, h its height
	G.as(CUT, TRIM); G.turn(x, z, [[r * 0.98, -0.12], [r * 1.07, -0.08], [r * 1.07, -0.02], [r * 0.96, 0.02], [r * 0.93, h * 0.4], [r * 1.05, h * 0.7], [r * 1.28, h * 0.86]], 24, y)
	G.at(T(x, 0, z), () => {
		if (G.fine) {
			for (const [f, n, H, out, w] of [[0, 8, 0.4, 0.3, 0.27], [0.5, 8, 0.66, 0.36, 0.25]]) for (let i = 0; i < n; i++) leaf(G, r * 0.96, y + 0.02, h * H, r * out, r * w, (i + f) / n * 2 * PI + PI / 8)
			for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; for (const s of [-1, 1]) G.geo(new THREE.TorusGeometry(r * 0.17, r * 0.075, 6, 14).rotateY(-a + PI / 2 + s * 0.75).translate(Math.cos(a + s * 0.09) * r * 1.42, y + h * 0.77, Math.sin(a + s * 0.09) * r * 1.42)); G.geo(new THREE.SphereGeometry(r * 0.12, 8, 6).translate(Math.cos(a - PI / 4) * r * 1.27, y + h * 0.93, Math.sin(a - PI / 4) * r * 1.27)) }
		}
		const s = r * 1.36, S = []; for (let i = 0; i < 4; i++) { const c = [[-1, 1], [1, 1], [1, -1], [-1, -1]][i], d = [[1, 1], [1, -1], [-1, -1], [-1, 1]][i]; for (const t of [0, 0.25, 0.5, 0.75]) { const q = 1 - 0.13 * Math.sin(t * PI); S.push([(c[0] + (d[0] - c[0]) * t) * s * (Math.abs(c[0] - d[0]) ? 1 : q), (c[1] + (d[1] - c[1]) * t) * s * (Math.abs(c[1] - d[1]) ? 1 : q)]) } }
		G.mould(S, y + h * 0.88, [[-0.1, 0], [0, 0.01], [0.05, 0.05], [0.05, h * 0.12], [-s, h * 0.12]])
	})
}
function column(G, x, z, y0, y1, r) {
	const h = r * 2.25; G.as(CUT, TRIM); G.box(x - r * 1.42, x + r * 1.42, y0, y0 + 0.2, z - r * 1.42, z + r * 1.42, 'b'); G.turn(x, z, ATTIC_BASE(r), 32, y0 + 0.2)
	const f = y0 + 0.94, top = y1 - h, n = G.fine ? 9 : 2; G.as(ASHLAR, TRIM); G.turn(x, z, Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [r * (1 - 0.14 * u ** 1.9), f + (top - f) * u] }), 32); capital(G, x, z, top, r * 0.88, h)
}
function pilaster(G, x, z, y0, y1, w, d = 0.22) { // on the wall in the plane z, facing out
	G.as(CUT, TRIM); G.box(x - w / 2 - 0.08, x + w / 2 + 0.08, y0, y0 + 0.5, z, z + d + 0.08, 'kb'); G.mould([[x - w / 2 - 0.02, z], [x - w / 2 - 0.02, z + d + 0.02], [x + w / 2 + 0.02, z + d + 0.02], [x + w / 2 + 0.02, z]], y0 + 0.5, [[0.06, 0], [0.08, 0.05], [0.04, 0.12], [0, 0.18]], { closed: false, caps: false })
	G.as(ASHLAR, TRIM); G.box(x - w / 2, x + w / 2, y0 + 0.5, y1 - 1.2, z, z + d, 'kbt'); const y = y1 - 1.2; G.as(CUT, TRIM); G.mould([[x - w / 2, z], [x - w / 2, z + d], [x + w / 2, z + d], [x + w / 2, z]], y, [[0, 0], [0.05, 0.02], [0.05, 0.09], [0, 0.12], [0.02, 0.9], [0.2, 1.04], [0.2, 1.2], [-0.2, 1.2]], { closed: false, caps: false })
	if (G.fine) for (const [f, n, H] of [[0, 4, 0.42], [0.5, 3, 0.75]]) for (let i = 0; i < n; i++) G.at(T(x - w / 2 + (i + 0.5 + f) * w / 4, 0, z + d - 0.05), () => leaf(G, 0, y + 0.1, H, 0.16, w * 0.13, PI / 2))
}
const roundel = (G, x, y, z, r) => { // a disc in a ring with a star of eight
	if (!G.fine) { G.geo(new THREE.CircleGeometry(r, 10).translate(x, y, z + 0.03)); return }
	G.geo(new THREE.TorusGeometry(r, r * 0.13, 6, 28).translate(x, y, z + 0.02)); G.geo(new THREE.TorusGeometry(r * 0.76, r * 0.05, 4, 24).translate(x, y, z + 0.02)); for (let i = 0; i < 8; i++) { const a = i * PI / 4, p = (k, a, d) => [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, z + d]; for (const s of [-1, 1]) G.quad(p(0, a, 0.1), p(0.3, a + s * PI / 8, 0.03), p(0.64, a, 0.03), p(0.3, a, 0.075), [-Math.sin(a) * s * 0.5, Math.cos(a) * s * 0.5, 0.85]) }
}
// bronze-dark window bars in an opening, panes to the glass; bars: heights of the level ones, as parts; z: how far back
function sash(G, x0, x1, y0, y1, z, levels, uprights = [], veil = 0.6, seed = 0) {
	const f = 0.07; G.as(METAL, FRAME); const B = (a, b, c, d, e = 0.09) => G.box(a, b, c, d, z, z + e, 'k'); B(x0, x0 + f, y0, y1); B(x1 - f, x1, y0, y1); B(x0, x1, y0, y0 + f); B(x0, x1, y1 - f, y1)
	if (G.fine) { for (const u of levels) B(x0 + f, x1 - f, y0 + (y1 - y0) * u - 0.03, y0 + (y1 - y0) * u + 0.03, 0.075); for (const u of uprights) B(x0 + (x1 - x0) * u - 0.03, x0 + (x1 - x0) * u + 0.03, y0 + f, y1 - f, 0.07) }
	const V = [0, ...levels, 1], p = z + 0.035; for (let i = 1; i < V.length; i++) { const a = y0 + (y1 - y0) * V[i - 1], b = y0 + (y1 - y0) * V[i]; G.pane([x0 + 0.02, a, p], [x1 - 0.02, a, p], [x1 - 0.02, b, p], [x0 + 0.02, b, p], { at: [0, i > 2 ? a - y0 - (y1 - y0) * 0.5 : a - y0], size: [x1 - x0, (y1 - y0) * 0.5], veil, seed: (Math.abs(seed) * 0.618 + (i > 2 ? 0.37 : 0)) % 1 }) }
}
const ENTAB = [[0, 0], [0.05, 0], [0.05, 0.24], [0.09, 0.25], [0.09, 0.52], ...curve(0.1, 0.54, 0.2, 0.64, 1, 3), [0.2, 0.7], [0.04, 0.72], [0.04, 1.46], ...curve(0.06, 1.48, 0.16, 1.56, -1, 3), [0.16, 1.76], [0.72, 1.8], [0.75, 1.82], [0.75, 2.02], ...curve(0.77, 2.05, 0.98, 2.24, 1, 5), [0.98, 2.32], [-0.6, 2.42]]
const teeth = (G, S, y, w, h, d, out, gap) => { if (!G.fine) return; for (let i = 0; i + 1 < S.length; i++) { const [a, b] = [S[i], S[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / gap); G.at(facing(a[0], 0, a[1], -Math.atan2(b[1] - a[1], b[0] - a[0])), () => { for (let k = 0; k < n; k++) { const x = (k + 0.5) * l / n; G.box(x - w / 2, x + w / 2, y, y + h, out, out + d, 'kt') } }) } }

// a stretch of the great windows' row: the wall in the plane z = 0, x 0..l, n windows between half columns; pier: the plain stone at its two ends
function row(G, l, n, pier = [1.5, 0.4], seed = 0) {
	const w = (l - pier[0] - pier[1]) / n, X = i => pier[0] + i * w, tall = [], low = []
	for (let i = 0; i < n; i++) { const c = X(i + 0.5), h = Math.min(0.82, w / 2 - 0.5); tall.push([c - h, c + h, SILL + 0.12, COLUMN - 0.42]); low.push([c - 0.5, c + 0.5, 0.95, 1.85]) }
	G.as(BANDED, BASE); G.wall(0, l, -1.2, 4.3, low, 0.5); G.as(ASHLAR, STONE); G.wall(0, l, SILL, COLUMN, tall, 0.5)
	low.forEach(([a, b, c, d], i) => { G.as(CUT, TRIM); G.frame(a, b, c, d, [[0.16, 0], [0.16, 0.05], [0.02, 0.05], [0, 0]]); sash(G, a, b, c, d, -0.4, [], [0.5], 0.2, seed + i) })
	tall.forEach(([a, b, c, d], i) => { G.as(CUT, TRIM); G.frame(a, b, c, d, [[0.13, 0], [0.13, 0.04], [0.05, 0.06], [0.03, 0.02], [0, 0.02], [0, 0]]); sash(G, a, b, c, d, -0.38, [0.18, 0.38, 0.58, 0.79], [], 0.75, seed + i + 20) })
	for (let i = 0; i <= n; i++) { // the half columns on their pedestals
		const x = X(i), r = 0.34; G.as(CUT, TRIM); G.box(x - 0.47, x + 0.47, SILL, SILL + 1.25, 0, 0.55, 'kb'); G.mould([[x - 0.47, 0], [x - 0.47, 0.55], [x + 0.47, 0.55], [x + 0.47, 0]], SILL + 1.22, [[0, 0], [0.05, 0.03], [0.08, 0.09], [0.08, 0.14], [-0.4, 0.15]], { closed: false, caps: false }); if (G.fine) G.frame(x - 0.28, x + 0.28, SILL + 0.3, SILL + 1, [[0.05, 0], [0.03, 0.03], [0, 0.03], [-0.04, 0]], 0.55)
		G.turn(x, 0.1, ATTIC_BASE(r).map(([a, b]) => [a, b * 0.6]), 20, SILL + 1.37, 0, PI); const f = SILL + 1.81, t = COLUMN - 0.42; G.as(ASHLAR, TRIM); G.turn(x, 0.1, [0, 0.35, 0.7, 1].map(u => [r * (1 - 0.13 * u * u), f + (t - f) * u]), 20, 0, 0, PI)
		G.as(CUT, TRIM); G.turn(x, 0.1, [[r * 0.88, 0], [r, 0.03], [r, 0.08], [r * 0.9, 0.1], [r * 0.9, 0.2], ...curve(r * 0.92, 0.21, r * 1.22, 0.3, 1, 4), [r * 1.22, 0.31]], 20, t, 0, PI); G.box(x - r * 1.35, x + r * 1.35, t + 0.3, COLUMN, 0, 0.1 + r * 1.35, 'k')
	}
	G.as(CUT, TRIM); for (let i = 0; i < n; i++) { const c = X(i + 0.5), h = w / 2 - 0.42; if (G.fine) G.frame(c - h, c + h, COLUMN + 0.86, COLUMN + 1.32, [[0.05, 0], [0.04, 0.03], [0, 0.03], [-0.03, 0]], 0.04); roundel(G, c, COLUMN + 1.09, 0.04, 0.2) } // the frieze
	for (let i = 0; i <= n; i++) G.box(X(i) - 0.3, X(i) + 0.3, COLUMN + 0.74, COLUMN + 1.45, 0.04, 0.1, 'k')
}
// a row of square windows with a little gable over each, in the plane z = 0
function upper(G, l, y0, y1, n, side = 2, seed = 0) {
	const w = (l - 2 * side) / n, H = Array.from({ length: n }, (_, i) => { const c = side + (i + 0.5) * w; return [c - 0.62, c + 0.62, y0 + 1.35, y0 + 3.25] }); G.as(BANDED, STONE); G.wall(0, l, y0, y1, H, 0.32)
	H.forEach(([a, b, c, d], i) => { const m = (a + b) / 2; G.as(CUT, TRIM); G.frame(a, b, c, d, [[0.16, 0], [0.16, 0.05], [0.06, 0.07], [0, 0.03], [0, 0]]); G.box(a - 0.26, b + 0.26, c - 0.3, c - 0.16, 0, 0.16, 'k'); G.box(a - 0.24, b + 0.24, d + 0.22, d + 0.34, 0, 0.2, 'k'); for (const s of [-1, 1]) { G.quad([m, d + 0.72, 0.2], [m + s * 0.9, d + 0.34, 0.2], [m + s * 0.9, d + 0.34, 0], [m, d + 0.72, 0], [s * 0.38, 0.9, 0]) } G.tri([m - 0.9, d + 0.34, 0.2], [m + 0.9, d + 0.34, 0.2], [m, d + 0.72, 0.2], [0, 0, 1]); sash(G, a, b, c, d, -0.24, [0.68], [0.5], 0.5, seed + i + 60) })
}
const PARAPET = [[0, 0], [0.05, 0.02], [0.1, 0.1], [0.12, 0.24], [0.34, 0.3], [0.38, 0.32], [0.38, 0.5], ...curve(0.4, 0.52, 0.52, 0.64, 1, 3), [0.52, 0.72], [-0.7, 0.78]]
const ringBox = (a, b, z0, z1) => [[a, z0], [b, z0], [b, z1], [a, z1]] // z0: the front

function draw(G) {
	G.lit(flood)
	const wallOf = i => { const [a, b] = [K.WALLS[i], K.WALLS[i + 1]]; return [facing(a[0], 0, a[1], -Math.atan2(b[1] - a[1], b[0] - a[0])), Math.hypot(b[0] - a[0], b[1] - a[1])] }
	const on = (i, f) => { const [m, l] = wallOf(i); G.at(m, () => f(l)) }
	// ---------- the great windows' row all round ----------
	on(0, l => row(G, l, BAYS.front, [1.1, 1.5])); on(16, l => row(G, l, BAYS.front, [1.5, 1.1], 10))
	on(1, l => row(G, l, BAYS.sideFront, [1.5, 0.9], 30)); on(5, l => row(G, l, BAYS.sideBack, [0.9, 1.5], 40)); on(11, l => row(G, l, BAYS.sideBack, [1.5, 0.9], 50)); on(15, l => row(G, l, BAYS.sideFront, [0.9, 1.5], 60))
	on(6, l => row(G, l, 4, [1.5, 0.5], 70)); on(10, l => row(G, l, 6, [0.5, 1.5], 74)); on(8, l => row(G, l, BAYS.rear, [1.2, 1.2], 80))
	for (const i of [7, 9]) on(i, l => { G.as(BANDED, BASE); G.wall(0, l, -1.2, 4.3); G.as(ASHLAR, STONE); G.wall(0, l, SILL, COLUMN) })
	const S = K.WALLS, foot = S.filter(p => Math.abs(p[0]) < HALF + 1); G.as(CUT, TRIM); G.mould(foot, 4.3, [[0, 0], [0.05, 0], [0.1, 0.12], [0.1, 0.24], ...curve(0.13, 0.26, 0.32, 0.4, 1, 3), [0.32, 0.5], [0.28, 0.55], [0, 0.6]], { closed: false }); G.mould(foot, -1.2, [[0.24, 0], [0.24, 1.62], [0.2, 1.7], [0.06, 1.82], [0, 1.84]], { closed: false })
	G.mould(S, COLUMN, ENTAB, { closed: false }); teeth(G, S, COLUMN + 1.56, 0.15, 0.2, 0.13, 0.16, 0.3)
	G.as(ROOF, SHEET); G.face([-HALF, CORNICE, 0], [HALF, CORNICE, 0], [HALF, CORNICE, -DEEP], [-HALF, CORNICE, -DEEP], 12); G.face([REAR.from, CORNICE, -DEEP], [REAR.to, CORNICE, -DEEP], [REAR.to, CORNICE, -DEEP - REAR.out], [REAR.from, CORNICE, -DEEP - REAR.out], 12)

	// ---------- the storeys above, stepping back ----------
	{ const a = HALF - ATTIC.in, R = ringBox(-a, a, -ATTIC.in, -DEEP + ATTIC.in), T0 = CORNICE, T1 = ATTIC.top - 0.7
		R.forEach((p, i) => { const q = R[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.floor((l - 3) / 2.5); G.at(facing(p[0], 0, p[1], -Math.atan2(q[1] - p[1], q[0] - p[0])), () => { const H = Array.from({ length: n }, (_, k) => { const c = l / 2 + (k - (n - 1) / 2) * 2.5; return [c - 0.72, c + 0.72, T0 + 0.75, T0 + 1.6] }); G.as(ASHLAR, STONE); G.wall(0, l, T0, T1, H, 0.3); H.forEach(([b, c, d, e], k) => { if (i === 0 && Math.abs((b + c) / 2 - l / 2) < Q.half - 1) { G.as(ASHLAR, STONE); G.face([b, d, 0], [c, d, 0], [c, e, 0], [b, e, 0]); return } G.as(CUT, TRIM); G.frame(b, c, d, e, [[0.12, 0], [0.12, 0.04], [0.02, 0.05], [0, 0]]); sash(G, b, c, d, e, -0.22, [], [0.5], 0.3, k + i * 30) }) }) })
		G.as(CUT, TRIM); G.mould(R, T1, PARAPET); G.as(ROOF, SHEET); G.face([-a, ATTIC.top, -ATTIC.in], [a, ATTIC.top, -ATTIC.in], [a, ATTIC.top, -DEEP + ATTIC.in], [-a, ATTIC.top, -DEEP + ATTIC.in], 12) }
	{ const a = HALF - UPPER.in, R = ringBox(-a, a, -UPPER.in, -DEEP + UPPER.in); R.forEach((p, i) => { const q = R[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]), wide = i % 2 ? [SIDE.from + UPPER.in, SIDE.to + UPPER.in] : [-Q.half, Q.half]; G.at(facing(p[0], 0, p[1], -Math.atan2(q[1] - p[1], q[0] - p[0])), () => {
			// windows on either side of what stands in the middle: the pediment, a tower
			const m0 = i === 0 ? l / 2 + wide[0] : i === 2 ? l / 2 : i === 1 ? -SIDE.from - UPPER.in : l + SIDE.to + UPPER.in, m1 = i === 0 ? l / 2 + wide[1] : i === 2 ? l / 2 : i === 1 ? -SIDE.to - UPPER.in : l + SIDE.from + UPPER.in; upper(G, m0, ATTIC.top, UPPER.top - 0.7, 6, 1.4, i * 20); G.at(T(m1, 0, 0), () => upper(G, l - m1, ATTIC.top, UPPER.top - 0.7, 6, 1.4, i * 20 + 9)); if (m1 > m0) { G.as(BANDED, STONE); G.wall(m0, m1, ATTIC.top, UPPER.top - 0.7) }
		}) })
		G.as(CUT, TRIM); G.mould(R, ATTIC.top, [[0.12, 0], [0.12, 0.35], [0, 0.45]]); G.mould(R, UPPER.top - 0.7, PARAPET); G.as(ROOF, SHEET); G.face([-a, UPPER.top, -UPPER.in], [a, UPPER.top, -UPPER.in], [a, UPPER.top, -DEEP + UPPER.in], [-a, UPPER.top, -DEEP + UPPER.in], 12) }
	{ const t = TOP; G.as(BANDED, STONE); G.box(-t.half, t.half, UPPER.top, t.top - 0.6, t.to, t.from, 'b'); G.as(CUT, TRIM); G.mould(ringBox(-t.half, t.half, t.from, t.to), t.top - 0.7, PARAPET); G.as(ROOF, SHEET); G.face([-t.half, t.top, t.from], [t.half, t.top, t.from], [t.half, t.top, t.to], [-t.half, t.top, t.to], 12) }

	// ---------- the glass pyramid over the court's hall, and the roof behind it ----------
	{ const { z, half: h, foot, top } = PYRAMID; G.as(CUT, TRIM); G.box(-h - 0.4, h + 0.4, TOP.top, foot, z - h - 0.4, z + h + 0.4, 'b'); const n = G.fine ? 8 : 1
		for (let k = 0; k < 4; k++) G.at(facing(0, 0, z, k * PI / 2), () => { const p = (u, v) => [h * (1 - v) * u, foot + (top - foot) * v, h * (1 - v)]
			for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n, b = -1 + 2 * (i + 1) / n; G.pane(p(a, j / n), p(b, j / n), p(b, (j + 1) / n), p(a, (j + 1) / n), { veil: 0, size: [6, 6], at: [2, 2] }) }
			G.as(METAL, 0xd9dcda); if (G.fine) { for (let j = 0; j < n; j++) G.geo(tube([p(-1, j / n), p(1, j / n)], 0.055, 1, 5)); for (let i = 0; i < n; i++) G.geo(tube([p(-1 + 2 * i / n, 0), p(0, 1)], 0.05, 1, 5)) } G.geo(tube([p(-1, 0), p(0, 1)], 0.12, 1, 6)) })
		const q = HALL, r = q.top; G.as(ASHLAR, STONE); G.box(-q.half, q.half, TOP.top, r - 1.4, q.to, q.from, 'bt'); G.as(ROOF, 0xc4c6c0); for (const s of [-1, 1]) G.face(...(s > 0 ? [[q.half + 0.4, r - 1.45, q.from + 0.4], [q.half + 0.4, r - 1.45, q.to - 0.4], [0, r, q.to - 0.4], [0, r, q.from + 0.4]] : [[-q.half - 0.4, r - 1.45, q.to - 0.4], [-q.half - 0.4, r - 1.45, q.from + 0.4], [0, r, q.from + 0.4], [0, r, q.to - 0.4]]), 6); G.as(ASHLAR, STONE); G.tri([-q.half, r - 1.4, q.from], [q.half, r - 1.4, q.from], [0, r, q.from], [0, 0, 1]); G.tri([-q.half, r - 1.4, q.to], [q.half, r - 1.4, q.to], [0, r, q.to], [0, 0, -1]) }

	// ---------- the side streets' porches and the towers over them ----------
	for (const s of [1, -1]) G.at(facing(s * HALF, 0, (SIDE.from + SIDE.to) / 2, s * PI / 2), () => {
		const l = SIDE.from - SIDE.to, h = l / 2, f = SIDE.floor, n = SIDE.columns, gap = (l - 2.4) / (n - 1), X = i => -h + 1.2 + i * gap, holes = [[-1.05, 1.05, f, f + 3.6], [-0.85, 0.85, f + 4.6, COLUMN - 0.7]]; for (const c of [-2, -1, 1, 2]) holes.push([c * gap - 0.85, c * gap + 0.85, f + 1.2, COLUMN - 0.7])
		G.as(BANDED, STONE); G.wall(-h, h, -1.2, COLUMN, holes, 0.5); holes.forEach(([a, b, c, d], i) => { G.as(CUT, TRIM); G.frame(a, b, c, d, [[0.2, 0], [0.2, 0.06], [0.08, 0.1], [0, 0.04], [0, 0]]); if (i) sash(G, a, b, c, d, -0.38, i > 1 ? [0.2, 0.4, 0.6, 0.8] : [0.33, 0.66], [], 0.6, i + 90); else doors(G, a, b, c, d) })
		G.as(PAVED, PAVING); G.box(-h, h, -1.2, f, 0, SIDE.out + 0.3, 'kb'); for (const e of [-1, 1]) { G.as(CUT, BASE); G.box(e > 0 ? 3 : -h - 0.2, e > 0 ? h + 0.2 : -3, -1.2, f + 0.35, SIDE.out - 0.9, SIDE.out + 0.6, 'b') }
		G.as(CUT, 0xc9bda4); for (let i = 0; i < 9; i++) G.box(-3, 3, -1.2, f * (1 - (i + 1) / 10), SIDE.out + 0.3 + i * 0.33, SIDE.out + 0.3 + (i + 1) * 0.33, 'kb')
		for (let i = 0; i < n; i++) { const x = X(i), r = 0.46, z = SIDE.out - 0.62, y = f + 0.35; G.as(CUT, TRIM); G.turn(x, z, ATTIC_BASE(r), 24, y); G.as(ASHLAR, TRIM); G.turn(x, z, [0, 0.35, 0.7, 1].map(u => [r * (1 - 0.14 * u * u), y + 0.74 + (COLUMN - 0.45 - y - 0.74) * u]), 24); G.as(CUT, TRIM); G.turn(x, z, [[r * 0.86, 0], [r, 0.03], [r, 0.08], [r * 0.9, 0.1], [r * 0.9, 0.2], ...curve(r * 0.92, 0.21, r * 1.25, 0.32, 1, 4)], 24, COLUMN - 0.45); G.box(x - r * 1.35, x + r * 1.35, COLUMN - 0.13, COLUMN, z - r * 1.35, z + r * 1.35) }
		G.as(PLASTER, 0xe4d9c0); G.face([-h, COLUMN, SIDE.out], [-h, COLUMN, 0], [h, COLUMN, 0], [h, COLUMN, SIDE.out]); G.as(ROOF, SHEET); G.face([-h, CORNICE, SIDE.out], [h, CORNICE, SIDE.out], [h, CORNICE, 0], [-h, CORNICE, 0], 6)
		// the tower: three tall windows, sunk panels between
		const t = HALF - TOWER.x, y0 = CORNICE, y1 = TOWER.top - 0.7, W = [-7, 0, 7].map(c => [c - 0.8, c + 0.8, y0 + 2.6, y0 + 7.3]); G.as(BANDED, STONE); G.at(T(0, 0, -0.4), () => { G.wall(-h, h, y0, y1, W, 0.4); W.forEach(([a, b, c, d], i) => { G.as(CUT, TRIM); G.frame(a, b, c, d, [[0.18, 0], [0.18, 0.06], [0.06, 0.09], [0, 0.04], [0, 0]]); G.box(a - 0.3, b + 0.3, c - 0.32, c - 0.18, 0, 0.18, 'k'); sash(G, a, b, c, d, -0.3, [0.25, 0.5, 0.75], [], 0.4, i + 120) }); G.as(CUT, TRIM); for (const c of [-3.5, 3.5]) G.frame(c - 1, c + 1, y0 + 2.6, y0 + 7.3, [[0.1, 0], [0.1, 0.05], [0, 0.05], [-0.06, 0]]); G.box(-h, h, y0 + 1.5, y0 + 1.75, 0, 0.14, 'k'); G.box(-h, h, y0 + 8.2, y0 + 8.45, 0, 0.16, 'k') })
		G.as(BANDED, STONE); G.box(-h, h, y0, y1, -t, -0.4, 'fb'); G.as(CUT, TRIM); G.mould(ringBox(-h, h, -0.4, -t), y1, PARAPET); G.as(ROOF, SHEET); G.face([-h, TOWER.top, -0.4], [h, TOWER.top, -0.4], [h, TOWER.top, -t], [-h, TOWER.top, -t], 8)
	})
	portico(G); grounds(G)
}

function doors(G, x0, x1, y0, y1) { // two panelled leaves in a heavy frame
	const c = (x0 + x1) / 2, z = -0.36; G.as(WOOD, DOOR); G.box(x0, x1, y0, y1, z - 0.1, z, 'kb'); if (!G.fine) return
	for (const s of [-1, 1]) { const m = c + s * (x1 - x0) / 4, h = (x1 - x0) / 4 - 0.13; for (const [a, b] of [[0.05, 0.24], [0.28, 0.62], [0.66, 0.94]]) { const p = y0 + (y1 - y0) * a, q = y0 + (y1 - y0) * b; G.as(WOOD, 0x6d3520); G.frame(m - h, m + h, p, q, [[0.07, 0], [0.06, 0.05], [0.01, 0.05], [-0.05, 0]], z); G.box(m - h + 0.12, m + h - 0.12, p + 0.12, q - 0.12, z, z + 0.04, 'kb') } G.as(METAL, BRASS); G.geo(tube([[c + s * 0.1, y0 + 1, z], [c + s * 0.1, y0 + 1.05, z + 0.09], [c + s * 0.1, y0 + 1.55, z + 0.09], [c + s * 0.1, y0 + 1.6, z]], 0.018, 10, 6)) }
	G.as(WOOD, 0x3f1d10); G.box(c - 0.025, c + 0.025, y0, y1, z, z + 0.03, 'k')
}

function portico(G) {
	const f = Q.floor, h = Q.half, zc = Q.out - 0.95, r = Q.r, bz = -Q.recess, gap = K.columnX(1) - K.columnX(0)
	// the floor, the steps between their cheeks, the urns on them
	G.as(CUT, 0xcfc3aa); G.box(-h, h, -1.2, f, bz, Q.out + 0.2, 'kb'); G.as(PAVED, 0xcdc2ab); G.face([-h, f + 0.004, Q.out + 0.2], [h, f + 0.004, Q.out + 0.2], [h, f + 0.004, bz], [-h, f + 0.004, bz])
	const w = h - 0.6, n = K.STEPS, t = 0.34; for (let i = 0; i < n; i++) { const y = f * (1 - (i + 1) / (n + 1)), z = Q.out + 0.2 + i * t; G.as(CUT, i % 2 ? 0xcabfa8 : 0xd0c5ae); G.box(-w, w, -1.2, y - 0.03, z, z + t - 0.03, 'kb'); G.box(-w, w, y - 0.03, y, z, z + t, 'k') }
	for (const s of [-1, 1]) {
		const x0 = s > 0 ? w : -w - 2.5, x1 = x0 + 2.5, z1 = Q.out + 0.2 + n * t + 0.3, c = (x0 + x1) / 2; G.as(ASHLAR, BASE); G.box(x0, x1, -1.2, f - 0.35, Q.out + 0.2 - 1.4, z1, 'b'); G.as(CUT, TRIM); G.mould(ringBox(x0, x1, z1, Q.out - 1.2), f - 0.35, [[0, 0], [0.05, 0.03], [0.1, 0.12], [0.1, 0.24], [-1.2, 0.28]]); G.mould(ringBox(x0, x1, z1, Q.out - 1.2), -1.2, [[0.12, 0], [0.12, 1.45], [0, 1.55]]); G.frame(c - 0.75, c + 0.75, 0.6, f - 0.65, [[0.08, 0], [0.06, 0.04], [0, 0.04], [-0.05, 0]], z1)
		for (const e of G.fine ? [-1, 1] : []) for (let i = 0; i < 4; i++) G.geo(new THREE.TorusGeometry(0.12 - i * 0.02, 0.03, 5, 12, PI * 1.5).rotateZ(e > 0 ? 0.4 : 2.2).translate(c + e * (0.12 + i * 0.16), 1.2 + 0.05 * i, z1 + 0.02))
		urn(G, c, f - 0.07, z1 - 1.25)
	}
	// the columns, the antae behind them, the wall with its three doors
	for (let i = 0; i < Q.columns; i++) column(G, K.columnX(i), zc, f, Q.top, r)
	const side = (x, s) => { G.as(ASHLAR, STONE); G.box(x - 0.55, x + 0.55, f, Q.top, bz, 0.9, 'kbt'); G.at(facing(x, 0, 0, 0), () => pilaster(G, 0, 0.9, f, Q.top, 1.1)) }; side(-h + 0.55, -1); side(h - 0.55, 1)
	const D = [-1, 0, 1].map(i => i * gap * 2), W = 0.95, H = [...D.map(c => [c - W, c + W, f, f + 3.7]), ...D.map(c => [c - W, c + W, f + 5.5, f + 9.6])]; G.at(T(0, 0, bz), () => {
		G.as(ASHLAR, STONE); G.wall(-h + 1.1, h - 1.1, f, Q.top, H, 0.55, 1.1); H.forEach(([a, b, c, d], i) => { G.as(CUT, TRIM); G.frame(a, b, c, d, [[0.3, 0], [0.3, 0.06], [0.2, 0.1], [0.08, 0.1], [0.05, 0.05], [0, 0.05], [0, 0]]); if (i < 3) { doors(G, a, b, c, d); G.as(CUT, TRIM); G.box(a - 0.45, b + 0.45, d + 0.42, d + 0.62, 0, 0.32, 'k'); G.mould([[a - 0.42, 0], [a - 0.42, 0.26], [b + 0.42, 0.26], [b + 0.42, 0]], d + 0.6, [[0, 0], [0.12, 0.08], [0.14, 0.16], [-0.3, 0.2]], { closed: false }) } else sash(G, a, b, c, d, -0.42, [0.3, 0.62], [0.5], 0.7, i + 5) })
		for (let i = 0; i < 6; i++) { const x = (i - 2.5) * gap; if (Math.abs(x) < h - 1.5) pilaster(G, x + (i < 3 ? -0.0 : 0), 0, f, Q.top, 0.85) }
		G.as(CUT, TRIM); for (const c of [-2, -1, 1, 2].map(k => k * gap).filter(c => !D.some(d => Math.abs(d - c) < 1))) for (const [a, b] of [[f + 0.9, f + 3.9], [f + 5.5, f + 9.6]]) { G.frame(c - 0.72, c + 0.72, a, b, [[0.1, 0], [0.1, 0.05], [0, 0.05], [-0.07, 0]]); if (a < f + 2) roundel(G, c, (a + b) / 2, 0, 0.36) }
		for (const c of D) { G.frame(c - W, c + W, f + 4.55, f + 5.1, [[0.06, 0], [0.05, 0.04], [0, 0.04], [-0.04, 0]]) }
		G.as(CUT, BASE); G.box(-h + 1.1, D[0] - W - 0.3, f, f + 0.55, 0, 0.1, 'k'); G.box(D[2] + W + 0.3, h - 1.1, f, f + 0.55, 0, 0.1, 'k'); for (const k of [0, 1]) G.box(D[k] + W + 0.3, D[k + 1] - W - 0.3, f, f + 0.55, 0, 0.1, 'k')
	})
	// the coffered ceiling
	G.as(PLASTER, 0xe2d7bd); G.face([-h, Q.top + 0.25, Q.out - 0.3], [-h, Q.top + 0.25, bz], [h, Q.top + 0.25, bz], [h, Q.top + 0.25, Q.out - 0.3]); for (let i = 0; i < Q.columns; i++) G.box(K.columnX(i) - 0.32, K.columnX(i) + 0.32, Q.top, Q.top + 0.25, bz, zc, 't'); for (const z of [bz + 0.2, (bz + zc) / 2, zc - 0.5]) G.box(-h, h, Q.top + 0.02, Q.top + 0.25, z - 0.2, z + 0.2, 't')
	// entablature: architrave, frieze with its reliefs and the name, cornice on blocks
	const e = 0.25, S = [[-h + e, bz + Q.recess], [-h + e, Q.out - e], [h - e, Q.out - e], [h - e, bz + Q.recess]], y = Q.top, d = Q.cornice - Q.top
	G.as(CUT, TRIM); G.box(-h + e, h - e, y, y + 1.4, zc - 0.62, Q.out - e - 0.001, 't'); for (const s of [-1, 1]) G.box(s > 0 ? h - e - 1.2 : -h + e, s > 0 ? h - e : -h + e + 1.2, y, y + 1.4, 0, zc, 't')
	G.mould(S, y, [[0, 0], [0.02, 0], [0.02, 0.3], [0.06, 0.31], [0.06, 0.66], ...curve(0.07, 0.68, 0.18, 0.8, 1, 3), [0.18, 0.88], [0.03, 0.9], [0.03, 1.85], ...curve(0.05, 1.87, 0.18, 1.97, -1, 3), [0.18, 2.22], [0.85, 2.27], [0.88, 2.3], [0.88, 2.55], ...curve(0.9, 2.58, 1.12, 2.86, 1, 5), [1.12, d], [-0.5, d + 0.03]], { closed: false })
	teeth(G, S, y + 1.98, 0.17, 0.23, 0.14, 0.18, 0.34); teeth(G, S, y + 2.24, 0.26, 0.16, 0.5, 0.32, 0.82)
	const front = Q.out - e + 0.03, L = K.lettering(), size = 0.62, lx = -L.w * size / 2, yy = y + 1.07; G.as(METAL, 0x6e5d3d); for (const [a, b, c, g] of L.strokes) { const p = [lx + a * size, yy + b * size], q = [lx + c * size, yy + g * size], l = Math.hypot(q[0] - p[0], q[1] - p[1]); G.at(T(p[0], p[1], front).multiply(new THREE.Matrix4().makeRotationZ(Math.atan2(q[1] - p[1], q[0] - p[0]))), () => G.box(-0.035, l + 0.035, -0.045, 0.045, 0, 0.05, 'k')) }
	G.as(CUT, TRIM); for (const s of [-1, 1]) for (const [k, x] of [4.9, 6.6, 8.3, 10, 11.5].entries()) { const c = s * x; if (k % 2) roundel(G, c, y + 1.38, front, 0.3); else { G.frame(c - 0.32, c + 0.32, y + 1.08, y + 1.68, [[0.05, 0], [0.05, 0.04], [0, 0.04], [-0.04, 0]], front); if (G.fine) for (const a of [0, PI / 2]) G.geo(new THREE.TorusGeometry(0.14, 0.035, 5, 14).scale(1, 0.55, 1).rotateZ(a + PI / 4).translate(c, y + 1.38, front + 0.03)); else roundel(G, c, y + 1.38, front, 0.2) } }
	// the pediment
	const c = Q.cornice, ap = Q.apex, hw = h - e + 1.05, zf = Q.out - e, back = -Q.back, rise = ap - c, ang = Math.atan2(rise, hw), len = Math.hypot(rise, hw)
	G.as(ASHLAR, STONE); const seg = G.fine ? 14 : 2; for (const s of [-1, 1]) for (let i = 0; i < seg; i++) { const a = i / seg, b = (i + 1) / seg, X = s * hw, R = rise + 0.3; G.quad([X * a, c, zf - 0.35], [X * b, c, zf - 0.35], [X * b, c + R * (1 - b), zf - 0.35], [X * a, c + R * (1 - a), zf - 0.35], [0, 0, 1]) }
	const RAKE = [[0, -0.62], [0.12, -0.6], [0.14, -0.42], [0.72, -0.38], [0.76, -0.36], [0.76, -0.14], ...curve(0.78, -0.12, 0.98, 0.08, 1, 4), [0.98, 0.14], [-0.4, 0.16]]
	for (const s of [-1, 1]) G.at(T(s * hw, c, 0).multiply(new THREE.Matrix4().makeRotationZ(s * -ang)), () => { G.as(CUT, TRIM); G.mould(s > 0 ? [[-len - 0.2, zf - 0.1], [0, zf - 0.1]] : [[0, zf - 0.1], [len + 0.2, zf - 0.1]], 0.42, RAKE, { closed: false }); if (G.fine) { const n = Math.floor(len / 0.82); for (let i = 1; i < n; i++) { const x = -s * i * 0.82; G.box(x - 0.13, x + 0.13, -0.13, 0.03, zf, zf + 0.5, 'kt') } for (let i = 2; i < len / 0.34 - 1; i++) { const x = -s * i * 0.34; G.box(x - 0.085, x + 0.085, -0.33, -0.17, zf - 0.1, zf + 0.12, 'k') } }
		G.as(ROOF, SHEET); if (s > 0) G.face([0, 0.57, zf + 0.3], [0, 0.57, back], [-len - 0.2, 0.57, back], [-len - 0.2, 0.57, zf + 0.3], 5); else G.face([0, 0.57, back], [0, 0.57, zf + 0.3], [len + 0.2, 0.57, zf + 0.3], [len + 0.2, 0.57, back], 5) })
	G.as(ASHLAR, STONE); for (const s of [-1, 1]) G.face(...(s > 0 ? [[h - e, c, 0], [h - e, c, back], [h - e, c + 0.4, back], [h - e, c + 0.4, 0]] : [[-h + e, c, back], [-h + e, c, 0], [-h + e, c + 0.4, 0], [-h + e, c + 0.4, back]]))
	// rays from the emblem over the field, a star of eight in a wreath
	const zt = zf - 0.35, my = c + 1.75; G.as(CUT, TRIM); for (const a of [0.16, 0.42, 0.75, PI - 0.75, PI - 0.42, PI - 0.16]) { const r = 1.35, dx = Math.cos(a), dy = Math.sin(a) * 0.9 - 0.12, l = Math.min(Math.abs(dx) > 0.01 ? (rise - 0.75 - 1.75 + 0.0) / Math.max(0.02, dy + Math.abs(dx) * rise / hw) : 2, 8.5) - r; if (l < 0.4) continue; const p = [dx * r, my + dy * r], q = [dx * (r + l), my + dy * (r + l)]; G.geo(tube([[p[0], p[1], zt], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.08, zt + 0.02], [q[0], q[1], zt]], 0.075, G.fine ? 10 : 1, 6)) }
	G.geo(new THREE.CylinderGeometry(1.12, 1.2, 0.14, 40).rotateX(PI / 2).translate(0, my, zt + 0.05)); G.geo(new THREE.TorusGeometry(1.08, 0.1, 7, 40).translate(0, my, zt + 0.12)); for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8, p = (k, a, d) => [Math.cos(a) * k, my + Math.sin(a) * k, zt + d]; for (const s of [-1, 1]) G.quad(p(0, a, 0.3), p(0.42, a + s * PI / 8, 0.16), p(0.92, a, 0.14), p(0.45, a, 0.24), [-Math.sin(a) * s * 0.5, Math.cos(a) * s * 0.5, 0.85]) } if (G.fine) for (let i = 0; i < 32; i++) { const a = i / 32 * 2 * PI; G.geo(new THREE.SphereGeometry(0.075, 6, 5).scale(1.6, 0.7, 0.6).rotateZ(a + 0.9).translate(Math.cos(a) * 1.08, my + Math.sin(a) * 1.08, zt + 0.22)) }
	// the flag over the gable
	G.lit(null); G.as(METAL, 0xd8d8d4); G.turn(0, 1, [[0.09, 0], [0.05, 9.2], [0.05, 9.25]], 10, ap + 0.3); G.geo(new THREE.SphereGeometry(0.11, 10, 8).translate(0, ap + 9.6, 1)); const fy = ap + 7, fw = 3.4, fh = 1.75, nx = G.fine ? 16 : 4, at = (u, v) => [0.05 + u * fw * 0.86, fy + v * fh - 0.55 * u * u, 1 + 0.32 * Math.sin(u * 7) * u ** 0.5 + 0.08 * Math.sin(v * 5 + u * 9)]
	for (const [j, col] of [0x3f8f4a, 0xc9303c, 0x3f97c4].entries()) { G.as(PLASTER, col); for (let i = 0; i < nx; i++) for (const s of [1, -1]) { const p = at(i / nx, j / 3), q = at((i + 1) / nx, j / 3), sl = (q[2] - p[2]) / (q[0] - p[0]), o = p => [p[0], p[1], p[2] + s * 0.006]; G.quad(o(p), o(q), o(at((i + 1) / nx, (j + 1) / 3)), o(at(i / nx, (j + 1) / 3)), [-sl * s, 0, s]) } }
	G.lit(flood)
}
function urn(G, x, y, z) { G.as(CUT, TRIM); G.box(x - 0.42, x + 0.42, y, y + 0.22, z - 0.42, z + 0.42, 'b'); G.turn(x, z, [[0.36, 0.22], [0.36, 0.28], [0.2, 0.36], [0.15, 0.48], [0.22, 0.56], [0.2, 0.6], ...curve(0.24, 0.62, 0.6, 1.02, 1, 6), [0.62, 1.22], [0.52, 1.34], [0.46, 1.42], [0.56, 1.52], [0.6, 1.56], [0.6, 1.62], [0.44, 1.64], [0.4, 1.5]], 24, y); if (G.fine) for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; G.geo(new THREE.SphereGeometry(0.075, 6, 5).scale(0.7, 1.9, 0.7).translate(x + Math.cos(a) * 0.45, y + 0.84, z + Math.sin(a) * 0.45)) } }

function lamp(G, x, z) { // a cast post with two globes on arms
	G.as(METAL, LAMP); G.turn(x, z, [[0.24, 0], [0.24, 0.1], [0.17, 0.18], [0.14, 0.7], [0.19, 0.76], [0.09, 0.9], [0.06, 1.2], [0.045, 3.5], [0.08, 3.56], [0.05, 3.64], [0.03, 3.9]], 14)
	for (const s of [-1, 1]) { G.as(METAL, LAMP); G.geo(tube([[x, 3.45, z], [x + s * 0.22, 3.36, z], [x + s * 0.44, 3.46, z], [x + s * 0.46, 3.6, z]], 0.02, 10, 5)); G.turn(x + s * 0.46, z, [[0.05, 3.58], [0.1, 3.66]], 10); G.as(PLASTER, 0xf4efe0); G.lit(() => [1, 0.9, 0.7]); G.geo(new THREE.SphereGeometry(0.17, G.fine ? 14 : 6, G.fine ? 10 : 4).translate(x + s * 0.46, 3.8, z)); G.lit(null) }
}
function cypress(G, x, z, h, seed) { // a clipped cone of green: sprays laid close over a dark body
	const R = i => { const v = Math.sin(seed * 91.7 + i * 12.9898) * 43758.5453; return v - Math.floor(v) }, r = h * 0.3; G.as(LEAF, 0x1d2b17); G.turn(x, z, [[0.02, 0.1], [r * 0.8, 0.22], [r * 0.86, 0.5], [r * 0.45, h * 0.6], [0.02, h * 0.97]], 12); const n = G.fine ? 420 : 0
	for (let i = 0; i < n; i++) { const u = 1 - Math.sqrt(1 - R(i) * 0.98), a = R(i + 500) * 2 * PI, w = r * (1 - u) * (0.9 + 0.2 * R(i + 900)) * Math.min(1, 0.72 + u * 5), y = 0.15 + u * h * 0.98, l = 0.17 + 0.12 * R(i + 300), p = [x + Math.cos(a) * w, y, z + Math.sin(a) * w], t = [-Math.sin(a), 0, Math.cos(a)], q = 0.05 + 0.04 * R(i + 70); G.as(LEAF, [0x35522a, 0x2b4623, 0x42622f, 0x3a5a33][i % 4], 0.75 + 0.55 * R(i + 40)); G.tri([p[0] - t[0] * q, p[1], p[2] - t[2] * q], [p[0] + t[0] * q, p[1], p[2] + t[2] * q], [p[0] + Math.cos(a) * 0.07, p[1] + l, p[2] + Math.sin(a) * 0.07], [Math.cos(a), 0.35, Math.sin(a)]) }
}
function grounds(G) { // the beds along the foot of the walls, their cones of cypress and lamps
	G.lit(null); for (const s of [-1, 1]) {
		G.as(CUT, 0xbdb5a5); const a = s > 0 ? 16.2 : -HALF, b = s > 0 ? HALF : -16.2; G.box(a, b, -0.6, 0.2, 2.6, 2.8, 'b'); G.box(a, b, -0.6, 0.2, 0.5, 0.6, 'b'); G.box(a, a + 0.2, -0.6, 0.2, 0.5, 2.8, 'b'); G.box(b - 0.2, b, -0.6, 0.2, 0.5, 2.8, 'b'); G.as(LEAF, 0x3c4a28); G.face([a, 0.13, 2.6], [b, 0.13, 2.6], [b, 0.13, 0.6], [a, 0.13, 0.6]); for (let i = 0; i < 4; i++) cypress(G, s * (18.5 + i * 4.2), 1.6, 2.1 + 0.25 * ((i * 7) % 3), i + s * 9); for (const x of [16, 25.3, 33.5]) lamp(G, s * x, 4.4)
	}
	for (const s of [-1, 1]) for (const z of [-4, -9, -14, -19, -53, -58, -63]) cypress(G, s * (HALF + 1.5), z, 2, z * s)
}
