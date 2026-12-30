// Draws the two houses over the arcade on Nizami (layout and sources: arcadeHousesCore.mjs) with the parts of reliefKit.mjs:
// banded piers and arches, pediments, a frieze of discs, and what sets them apart from Nizami 50: wide timber balconies
// behind wire lattice, with vines grown up from the street over iron hoops.
import * as THREE from 'three'
import * as K from './arcadeHousesCore.mjs?v=1'
import { SKIN } from './reliefKitCore.mjs?v=1'
import { builder, finish, curve, tube, pediment, cooler, joinery, sill, plants, foliage, pierce, shopHole, shopFront, barredHole, barred, doorHole, doorway, COURSE, SURROUND, STONE, TRIMS, BASE, IRON, WALL, CARVED, PAINTED, METAL } from './reliefKit.mjs?v=3'

const TINT = { [STONE]: 0xc3aa84, [TRIMS]: 0xcdb592, [BASE]: 0x978168 } // warmer and browner than Nizami 50 (photos)
const TIMBER = 0x6b4226, TIMBER2 = 0x4c2f1d, S = SKIN, T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z)
const rnd = (a, b) => { const v = Math.sin(a * 91.7 + b * 12.9898) * 43758.5453; return v - Math.floor(v) }

// bays: the shops down Rəsul Rza (nizamiCore.mjs); shop, sign: their glass and lettering (nizami.mjs). -> reliefKit.mjs' finish()
export function buildArcadeHouses({ at, y, shop, sign, bays }) {
	const near = builder(K.STRIP), far = builder(K.STRIP, false), panes = []
	near.tint = far.tint = TINT; draw(near, panes, shop, sign, bays); draw(far, [], () => {}, () => {}, bays)
	const house = finish(K.STRIP, { near, far, panes, at, y }); house.group.name = 'arcade-houses'; return house
}
function timberBalcony(G, x0, x1, y, seed, vine) { // joists under boards, a lattice of wire in a timber frame; y: its floor
	const d = 1.2, z = S + d, w = x1 - x0
	G.as(PAINTED, TIMBER2); for (let x = x0 + 0.15; x < x1; x += G.fine ? 0.62 : 1.3) G.box(x - 0.05, x + 0.05, y - 0.3, y - 0.12, 0.1, z - 0.06)
	const n = G.fine ? 9 : 1; for (let i = 0; i < n; i++) { G.as(PAINTED, TIMBER, 0.8 + 0.4 * rnd(seed, i)); G.box(x0, x1, y - 0.12, y - 0.06, S + d * i / n + 0.004, S + d * (i + 1) / n - 0.004) }
	for (const [e, y0, y1, k] of [[0.02, -0.34, -0.22, 0.75], [0.05, -0.22, -0.02, 0.9], [0.085, -0.02, 0.02, 0.8]]) { G.as(PAINTED, TIMBER, k); G.box(x0 - e, x1 + e, y + y0, y + y1, z - 0.04, z + e); for (const [a, b] of [[x0 - e, x0 + 0.04], [x1 - 0.04, x1 + e]]) G.box(a, b, y + y0, y + y1, S - 0.02, z - 0.04) } // the skirt
	const top = y + 0.96, rail = (a, b, h, e) => { G.box(a, b, h - e, h + e, z - 0.05, z + 0.05); for (const x of [a + 0.05, b - 0.05]) G.box(x - 0.05, x + 0.05, h - e, h + e, S, z) }
	G.as(PAINTED, seed % 2 ? 0x7a3b22 : TIMBER); rail(x0, x1, top, 0.035); rail(x0, x1, y + 0.06, 0.03)
	G.as(METAL, IRON); const posts = Math.max(1, Math.round(w / 1.3)); for (let i = 0; i <= posts; i++) { const x = x0 + 0.05 + (w - 0.1) * i / posts; G.box(x - 0.018, x + 0.018, y, top, z - 0.018, z + 0.018) }
	// the lattice: thin crossed wires, both faces
	const wire = (a, b, c, e) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), u = [(b[1] - a[1]) / L * c, -Math.hypot(b[0] - a[0], b[2] - a[2]) / L * c], h = Math.hypot(b[0] - a[0], b[2] - a[2]), X = [(b[0] - a[0]) / h * u[0], u[1], (b[2] - a[2]) / h * u[0]], P = [a.map((v, i) => v - X[i]), b.map((v, i) => v - X[i]), b.map((v, i) => v + X[i]), a.map((v, i) => v + X[i])]; G.quad(...P, e); G.quad(...P, e.map(v => -v)) }
	const step = G.fine ? 0.13 : 0.4, H = 0.86, r = G.fine ? 0.0045 : 0.012
	for (const s of [1, -1]) {
		for (let k = -H; k < w; k += step) { const a = Math.max(0, k), b = Math.min(w, k + H); if (b > a) { const h = q => y + 0.09 + (s > 0 ? q - k : H - q + k); wire([x0 + a, h(a), z], [x0 + b, h(b), z], r, [0, 0, 1]) } }
		if (G.fine) for (const x of [x0 + 0.05, x1 - 0.05]) for (let k = -H; k < d; k += step) { const a = Math.max(0, k), b = Math.min(d, k + H); if (b > a) { const h = q => y + 0.09 + (s > 0 ? q - k : H - q + k); wire([x, h(a), S + a], [x, h(b), S + b], r, [1, 0, 0]) } }
	}
	if (seed % 2 === 0) plants(G, x0 + 0.3, x1 - 0.3, y + 0.62, z + 0.06, seed)
	if (!vine) return
	// iron hoops over the balcony, a vine led over them from a trunk on the pavement
	G.as(METAL, 0x3a3027); const hoops = Math.max(2, Math.round(w / 1.25)), arc = t => [y + 0.96 + 1.75 * Math.sin(Math.min(1, t * 1.25) * Math.PI / 2), z - (d - 0.05) * Math.max(0, (t - 0.35) / 0.65) ** 1.3]
	const line = (P, r, n) => G.geo(tube(P, r, n, 4)); for (let i = 0; i <= hoops; i++) { const x = x0 + 0.06 + (w - 0.12) * i / hoops; line([0, 0.2, 0.4, 0.6, 0.8, 1].map(t => [x, ...arc(t)]), 0.012, G.fine ? 14 : 5) }
	for (const t of [0.45, 0.72, 0.95]) { const [h, q] = arc(t); G.box(x0 + 0.06, x1 - 0.06, h - 0.008, h + 0.008, q - 0.008, q + 0.008) }
	const tx = x0 + w * (0.3 + 0.4 * rnd(seed, 3)), trunk = [[tx + 0.5, -0.1, S + 0.22], [tx + 0.42, 1, S + 0.16], [tx + 0.56, 2.1, S + 0.2], [tx + 0.3, 3.2, S + 0.24], [tx + 0.12, y - 0.6, S + 0.5], [tx, y - 0.1, z + 0.14], [tx - 0.1, y + 1, z + 0.08], [tx - 0.25, y + 2.2, z - 0.2]]
	G.as(CARVED, 0x5a4632); G.geo(tube(trunk, 0.045, G.fine ? 34 : 14, G.fine ? 7 : 4)); if (G.fine) G.geo(tube(trunk.map(([a, b, c], i) => [a + 0.07 * Math.sin(i * 2.1), b, c + 0.05 * Math.cos(i * 1.7)]), 0.024, 30, 5))
	for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, r = i * 0.13; line([[tx - 0.15, y + 1.2 + r, z], [tx + s * w * 0.2, y + 2.1 + r, z - 0.15 - r], [tx + s * w * 0.42, y + 2.2 + r * 1.2, z - 0.35 - r]].map(p => [Math.max(x0, Math.min(x1, p[0])), p[1], p[2]]), 0.014, 8) }
	foliage(G, Math.round(w * 210), seed, (a, b, c) => { const t = 0.32 + 0.68 * a, [h, q] = arc(t), drop = c > 0.72 ? (c - 0.72) * 3.4 : 0; return drop ? [x0 + w * b, y + 1.5 - drop * 1.5 * (0.5 + 0.5 * Math.sin(b * w * 2.3) ** 2), z + 0.1 + 0.08 * a] : [x0 + w * b, h + 0.12 * (c - 0.4), q + 0.14 * (c - 0.3)] }, 0.075)
}
function draw(G, panes, shop, sign, bays) {
	const F = K.FLOOR, arches = K.arches(), wins = K.windows(), W0 = K.on(1, 0) / bays.length, holes = [], shops = []
	bays.forEach((b, i) => { const x = (i + 0.5) * W0; if (b.t === 'shop') { shops.push([b, x]); holes.push(shopHole(x)) } else if (b.t === 'portal') holes.push(doorHole(x)); else if (b.t === 'void') holes.push({ x0: x - W0 / 2, x1: x + W0 / 2, y0: -0.6, y1: F, kind: 'real' }); else holes.push(barredHole(x)) })
	for (const a of arches) holes.push({ x0: a.x - a.w / 2, x1: a.x + a.w / 2, y0: -0.6, y1: a.y1, arch: 1, rise: a.rise, back: K.LIP, kind: 'arcade' })
	const open = wins.map((w, i) => ({ x0: w.x - w.w / 2, x1: w.x + w.w / 2, y0: w.door ? F + 0.5 : F + 1.25, y1: F + 3.45, kind: rnd(i, 7) < 0.25 ? 'wood' : 'pvc', f: 1, door: w.door, w }))
	holes.push(...open); pierce(G, K, holes, 8.8)
	{ const h = K.HOUSES[1]; G.as(WALL, STONE); G.box(h.x0, h.x1, 8.8, h.cornice + 0.1, 0, S) }
	for (const [b, x] of shops) shopFront(G, b, x, shop, sign)
	for (const h of holes) { if (h.kind === 'barred') barred(G, panes, h); if (h.kind === 'portal') doorway(G, panes, h) }
	// ---- the arcade: banded piers, keystones; what is behind them: arcadeInside.mjs ----
	const edges = arches.map(a => [a.x - a.w / 2, a.x + a.w / 2])
	for (let i = 0; i < edges.length; i++) { // rustication on the piers: bands with deep joints; the imposts the arches rest on
		const l = edges[i][1], r = edges[i + 1]?.[0]; if (r === undefined || r - l < 0.5) continue; const c = (l + r) / 2, w = Math.min(1.0, r - l - 0.3)
		if (r - l > 2.2) continue
		G.as(CARVED, BASE); G.box(c - w / 2 - 0.05, c + w / 2 + 0.05, -0.6, 0.5, S - 0.02, S + 0.15)
		for (let y = 0.5, k = 0; y < 3.9; y += 0.38, k++) { G.as(CARVED, STONE, 0.94 + 0.1 * rnd(i, k)); G.mould(c - w / 2 + 0.03, c + w / 2 - 0.03, y + 0.02, [[0, 0], [0.09, 0.02], [0.11, 0.05], [0.11, 0.29], [0.09, 0.32], [0, 0.34]]) }
	}
	for (const a of arches) { G.as(CARVED, TRIMS); G.at(T(a.x, a.y1 - 0.12, S), () => { for (const s of [-1, 1]) G.quad([s * 0.13, 0, 0], [s * 0.13, 0, 0.17], [s * 0.21, 0.52, 0.2], [s * 0.21, 0.52, 0], [s, -0.1, 0]); G.quad([-0.13, 0, 0.17], [0.13, 0, 0.17], [0.21, 0.52, 0.2], [-0.21, 0.52, 0.2], [0, 0, 1]); G.quad([-0.13, 0, 0], [0.13, 0, 0], [0.13, 0, 0.17], [-0.13, 0, 0.17], [0, -1, 0]) }) }
	// ---- the bands between the storeys ----
	G.as(CARVED, TRIMS); G.mould(0, K.END, F - 0.28, COURSE, false); G.mould(0, K.END, F + 1.0, [[0, 0], [0.04, 0.02], [0.07, 0.06], [0.12, 0.08], [0.12, 0.15], [0, 0.19]], false)
	{ let x = 0; for (const o of [...open.filter(o => o.door), { x0: K.END, x1: K.END }]) { if (o.x0 - x > 1) { G.as(CARVED, STONE); for (let a = x + 0.35, n = Math.max(1, Math.round((o.x0 - x) / 2.6)), w = (o.x0 - x - 0.7) / n, i = 0; i < n; i++) G.box(a + i * w + 0.08, a + (i + 1) * w - 0.08, F + 0.25, F + 0.86, S - 0.02, S + 0.035) } x = o.x1 } }
	// ---- the upper storey ----
	open.forEach((o, i) => {
		const c = (o.x0 + o.x1) / 2, w = o.x1 - o.x0, h = K.houseAt(c), gable = o.w.wall === 1 ? 1 : (o.w.i % 4 === (o.w.wall === 3 ? 9 : 2)); joinery(G, panes, o, i + 41)
		G.as(CARVED, TRIMS); G.frame(o.x0, o.x1, o.y0, o.y1, SURROUND); if (!o.door) sill(G, c, o.y0, w)
		if (gable) { G.box(c - w / 2 - 0.2, c + w / 2 + 0.2, o.y1 + 0.23, o.y1 + 0.33, S - 0.02, S + 0.06); pediment(G, c, o.y1 + 0.33, w + 0.6, 0.36, 0.24) }
		else G.mould(c - w / 2 - 0.22, c + w / 2 + 0.22, o.y1 + 0.24, [[0, 0], [0.05, 0.02], [0.08, 0.06], [0.16, 0.09], [0.16, 0.15], [0, 0.18]])
		if (gable || o.w.i % 4 === 0) { // the frieze over it: discs in a sunk panel
			const y = h.cornice + 0.55, n = 5, p = Math.min(0.42, (o.w.bay - 0.5) / n); G.as(CARVED, TRIMS); G.frame(c - n * p / 2, c + n * p / 2, y - 0.2, y + 0.2, [[0.07, 0], [0.06, 0.03], [0.01, 0.03], [0, 0]], false, S + 0.02)
			for (let k = 0; k < n; k++) { const x = c + (k - 2) * p; if (!G.fine) { G.box(x - 0.1, x + 0.1, y - 0.12, y + 0.12, S, S + 0.05); continue } G.geo(new THREE.TorusGeometry(0.125, 0.022, 5, 16).translate(x, y, S + 0.025)); G.geo(new THREE.SphereGeometry(0.085, 10, 5, 0, Math.PI).scale(1, 1, 0.45).translate(x, y, S + 0.015)) }
		}
	})
	// banded strips where a bay group ends, up to the cornice
	for (const [i, w] of wins.entries()) {
		const at = w.wall === 1 || w.wall === 3 ? [] : w.i % 4 === 0 && w.i ? [w.x - w.bay / 2] : w.i === 0 ? [w.x - w.bay / 2 + 0.45] : w.last ? [w.x + w.bay / 2 - 0.45] : [], h = K.houseAt(w.x), gap = w.bay - w.w
		for (const x of at) { const hw = Math.min(0.32, gap / 2 - 0.27); if (hw < 0.12) continue; for (let y = F + 1.22, k = 0; y < h.cornice - 0.35; y += 0.3, k++) { G.as(CARVED, STONE, 0.95 + 0.1 * rnd(i, k)); G.box(x - hw, x + hw, y, Math.min(y + 0.265, h.cornice - 0.02), S - 0.02, S + 0.085) } G.as(CARVED, TRIMS); G.mould(x - hw - 0.02, x + hw + 0.02, h.cornice - 0.3, [[0.08, 0], [0.12, 0.03], [0.17, 0.12], [0.17, 0.2], [0, 0.24]]) }
	}
	// ---- cornice and parapet, a step where one house meets the other ----
	for (const h of K.HOUSES) {
		const step = h === K.HOUSES[1]
		G.as(CARVED, TRIMS); G.mould(h.x0, h.x1, h.cornice, [[0, 0], [0.06, 0.01], [0.06, 0.12], [0.1, 0.15], [0.02, 0.18]], false); G.mould(h.x0, h.x1, h.cornice + 0.86, [[0, 0], [0.06, 0.02], ...curve(0.08, 0.04, 0.2, 0.14, -1, 4), [0.2, 0.18], [0.44, 0.2], [0.44, 0.29], ...curve(0.45, 0.31, 0.54, 0.41, 1, 4), [0.54, 0.45], [0, 0.52]], false)
		for (let x = h.x0 + 0.12; x < h.x1 - 0.1; x += G.fine ? 0.19 : 0.38) G.box(x, x + 0.11, h.cornice + 0.9, h.cornice + 1.03, S + 0.05, S + 0.2)
		G.as(WALL, STONE); G.box(h.x0, h.x1, step ? h.cornice + 0.05 : 8.8, h.top - 0.12, -0.25, S - 0.02); G.as(CARVED, TRIMS); G.mould(h.x0, h.x1, h.top - 0.14, [[0, 0], [0.05, 0.03], [0.08, 0.07], [0.08, 0.13], [-0.5, 0.16]], false, S - 0.02)
	}
	{ // raised pieces of parapet, the one near the far end curved like a gable (photo)
		const h = K.HOUSES[1], up = (c, w, t) => { G.as(WALL, STONE); G.box(c - w / 2, c + w / 2, h.top, h.top + t, -0.2, S + 0.02); G.as(CARVED, TRIMS); G.mould(c - w / 2, c + w / 2, h.top + t - 0.02, [[0, 0], [0.06, 0.03], [0.1, 0.09], [0.1, 0.15], [-0.4, 0.18]], true, S + 0.02) }
		up(K.JOIN + 5, 7.5, 0.55); const c = K.JOIN + (K.CORNER - K.JOIN) * 0.72; up(c, 5.6, 0.45); up(c, 3.2, 1.15); G.as(CARVED, TRIMS); G.geo(new THREE.CylinderGeometry(1.25, 1.25, 0.5, 24, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).translate(c, h.top + 1.3, S - 0.2)); for (const s of [-1, 1]) G.geo(new THREE.TorusGeometry(0.2, 0.075, 6, 16).translate(c + s * 2.1, h.top + 0.85, S)); G.geo(new THREE.TorusGeometry(0.42, 0.06, 6, 22).translate(c, h.top + 0.95, S + 0.03))
	}
	// ---- what hangs on it ----
	K.balconies().forEach((b, i) => timberBalcony(G, b.x0, b.x1, F + 0.46, i, b.vine))
	wins.forEach((w, i) => { if (w.door || rnd(i, 21) > 0.42 || w.bay - w.w < 1.2) return; const x = w.x + w.bay / 2; if (wins[i + 1]?.door || w.last || (w.i + 1) % 4 === 0) return; cooler(G, x, F + 1.5, i); if (rnd(i, 5) < 0.4) cooler(G, x, F + 2.35, i + 1) })
	for (const x of [K.on(0, 0.35), K.on(2, 0.5), K.JOIN - 0.05, K.JOIN + 21.2, K.JOIN + 42.6, K.CORNER - 0.6]) { const t = K.houseAt(x).cornice + 0.7; G.as(PAINTED, 0xc3b696); G.geo(tube([[x, t, S + 0.12], [x, F + 0.35, S + 0.12], [x, F + 0.2, S + 0.15], [x, F, S + 0.3], [x, F - 0.35, S + 0.3], [x + 0.02, F - 0.55, S + 0.2], [x, F - 0.75, S + 0.22], [x, 0.4, S + 0.22], [x, 0.15, S + 0.34]], 0.055, G.fine ? 60 : 24, G.fine ? 9 : 5)); G.geo(new THREE.CylinderGeometry(0.15, 0.06, 0.28, 10).translate(x, t, S + 0.13)) }
	if (!G.fine) return
	G.as(METAL, 0x2a2927); for (let x = K.on(2, 1); x < K.CORNER - 9; x += 8.1) { const P = []; for (let i = 0; i <= 10; i++) P.push([x + i * 0.8, K.houseAt(x).cornice - 0.12 - 0.13 * Math.abs(Math.sin(i / 10 * Math.PI * 2)), S + 0.13]); G.geo(tube(P, 0.009, 40, 4)) }
}
