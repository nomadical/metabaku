// The cars of the Zhiguli years, close up: the VAZ-2106 saloon, the 2102 estate and the Niva, panel by panel, with their
// gaps, chrome, glass, wheels and an inside to sit in. Measures from the makers' figures (length, width, height, wheelbase,
// track, tyre); the lines between are drawn by eye after photographs of such cars, not surveyed. No maker's badge is on them.
// A car looks along +z; its left side, where the driver sits, is +x; y 0 is the road.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
// a line through [at, value] pairs, rounded at the corners
const line = P => v => { if (v <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (v <= P[i][0]) return mix(P[i - 1][1], P[i][1], ease(0, 1, (v - P[i - 1][0]) / (P[i][0] - P[i - 1][0])) * 0.35 + (v - P[i - 1][0]) / (P[i][0] - P[i - 1][0]) * 0.65); return P.at(-1)[1] }

// nose, tail: the body's ends; axle: [front, rear]; belt: the line under the windows; screen, back: foot and head of the glass, z
const SHAPES = [
	{ hw: 0.805, nose: 1.95, tail: -2.03, axle: [1.21, -1.214], R: 0.293, arch: 0.352, track: [0.6825, 0.66], sill: 0.27, crease: 0.665, belt: line([[-2.03, 0.885], [-1.3, 0.915], [0.8, 0.905], [1.95, 0.835]]), screen: [0.84, 0.3], back: [-1.3, -0.93], roof: 1.425, top: 0.565, doors: [0.66, -0.27, -1.0], lamps: 4, boot: true },
	{ hw: 0.805, nose: 1.95, tail: -2.03, axle: [1.21, -1.214], R: 0.293, arch: 0.352, track: [0.6825, 0.66], sill: 0.27, crease: 0.665, belt: line([[-2.03, 0.905], [-1.3, 0.915], [0.8, 0.905], [1.95, 0.835]]), screen: [0.84, 0.3], back: [-1.97, -1.7], roof: 1.445, top: 0.575, doors: [0.66, -0.27, -1.0], lamps: 2, boot: false },
	{ hw: 0.835, nose: 1.78, tail: -1.8, axle: [1.1, -1.1], R: 0.343, arch: 0.43, track: [0.715, 0.7], sill: 0.4, crease: 0.79, belt: line([[-1.8, 1.045], [0.7, 1.035], [1.78, 0.965]]), screen: [0.76, 0.3], back: [-1.74, -1.5], roof: 1.63, top: 0.6, doors: [0.6, -0.5], lamps: 2, boot: false },
]

// a box with rounded edges: a finely cut cube whose corners are drawn in to a ball of radius r
function roundedBox(w, h, d, r) {
	const g = new THREE.BoxGeometry(1, 1, 1, 5, 5, 5), P = g.attributes.position, N = g.attributes.normal, H = [w / 2 - r, h / 2 - r, d / 2 - r], cut = [-1, -0.62, 0, 0, 0.62, 1]
	const core = [-1, -1, -1, 1, 1, 1], v = new THREE.Vector3()
	for (let i = 0; i < P.count; i++) {
		const q = [P.getX(i), P.getY(i), P.getZ(i)].map(c => Math.round((c + 0.5) * 5))
		v.set(...q.map(k => cut[k])).normalize()
		// the middle cut lines stand at the ends of the flat part, so that the face between them stays flat
		if (q.filter(k => k === 0 || k === 5).length === 1) { const a = q.findIndex(k => k === 0 || k === 5); q.forEach((k, j) => { if (j !== a && (k === 2 || k === 3)) v.setComponent(j, 0) }); v.normalize() }
		P.setXYZ(i, ...[0, 1, 2].map(j => core[q[j]] * H[j] + v.getComponent(j) * r)); N.setXYZ(i, v.x, v.y, v.z)
	}
	return g
}

// q: how fine, 1 for the player's car, less for those in the streets
class Panels {
	constructor(q = 1) { this.slots = {}; this.q = q }
	put(slot, g, rgb = [1, 1, 1]) {
		if (g.index) g = g.toNonIndexed(); else g = g.clone()
		for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k)
		const n = g.attributes.position.count, c = new Float32Array(n * 3)
		for (let i = 0; i < n; i++) c.set(rgb, i * 3)
		g.setAttribute('color', new THREE.BufferAttribute(c, 3));
		(this.slots[slot] ||= []).push(g)
	}
	// a skin of nu x nv patches over f(u, v) -> [x, y, z]; smooth across itself
	skin(slot, nu, nv, f, rgb, whole = false) {
		if (this.q < 1 && !whole) { nu = Math.max(1, Math.round(nu * this.q)); nv = Math.max(1, Math.round(nv * this.q)) }
		const g = new THREE.BufferGeometry(), P = [], I = []
		for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(...f(i / nu, j / nv))
		for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; I.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1) }
		g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals()
		this.put(slot, g, rgb)
	}
	box(slot, w, h, d, x, y, z, rgb, r = 0.012, rx = 0, ry = 0, rz = 0) { this.put(slot, (this.q < 1 ? new THREE.BoxGeometry(w, h, d) : roundedBox(w, h, d, Math.min(r, w / 2.01, h / 2.01, d / 2.01))).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), rgb) }
	lathe(slot, prof, n, place, rgb) { const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(...p)), Math.max(8, Math.round(n * Math.min(1, this.q * 1.3)))); place(g); this.put(slot, g, rgb) }
	tube(slot, pts, r, rgb, n = 24, closed = false) { if (this.q < 1) n = Math.max(2, Math.round(n * this.q)); this.put(slot, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed, 'centripetal'), n, r, this.q < 1 ? 3 : 6, closed), rgb) }
	merged(slot) { const L = this.slots[slot]; if (!L) return null; const g = mergeGeometries(L); g.computeBoundingSphere(); return g }
}
const WHITE = [1, 1, 1], BLACK = [0.025, 0.025, 0.027], DARK = [0.06, 0.058, 0.055], CHROME = [0.82, 0.82, 0.8], HIDE = [0.24, 0.13, 0.075], WOOD = [0.3, 0.14, 0.06]

function bodywork(kind, q = 1) {
	const S = SHAPES[kind], B = new Panels(q), niva = kind === 2, yMid = S.crease
	// half the width at z, y: widest at the crease, drawn in to the sill and the windows, rounded in at both ends
	const across = (z, y) => {
		const up = y > yMid ? 0.036 * ((y - yMid) / 0.25) ** 1.4 : 0.045 * ((yMid - y) / 0.4) ** 1.7, end = Math.min(S.nose - z, z - S.tail)
		const round = end < 0.09 ? 0.055 * (1 - Math.sqrt(Math.max(0, 1 - (1 - Math.max(0, end) / 0.09) ** 2))) : 0
		return S.hw - up - round - 0.028 * ease(1.1, 2.0, Math.abs(z)) - (y > yMid + 0.006 ? 0.004 : 0)
	}
	const foot = z => { // the lower edge: the sill, over the wheels their arches (the saloon's rear one cut lower)
		let y = S.sill + 0.09 * ease(S.nose - 0.35, S.nose, z) + 0.1 * ease(S.tail + 0.5, S.tail, z)
		S.axle.forEach((a, i) => { const d = Math.abs(z - a) / S.arch; if (d < 1) y = Math.max(y, S.R + S.arch * (i && !niva ? 0.86 : 1) * (1 - d ** (niva ? 3 : i ? 2.6 : 2.1)) ** (niva ? 0.4 : 0.5)) })
		return y
	}
	const Z = [] // stations along the side, close together at the arches and the ends
	for (let z = S.tail; z < S.nose - 1e-6;) { Z.push(z); const near = Math.min(...S.axle.map(a => Math.abs(Math.abs(z - a) - S.arch))), end = Math.min(S.nose - z, z - S.tail); z += q < 1 ? (end < 0.1 ? 0.05 : near < 0.09 ? 0.035 : 0.16) : end < 0.1 ? 0.0125 : near < 0.09 ? 0.012 : 0.045 }
	Z.push(S.nose)
	const edge = z => S.belt(z)
	for (const s of [1, -1]) {
		B.skin('paint', Z.length - 1, q < 1 ? 4 : 14, (u, v) => { const z = Z[Math.round(u * (Z.length - 1))], y0 = foot(z), y1 = edge(z), cut = clamp((yMid - y0) / (y1 - y0), 0.1, 0.9), y = v < 0.5 ? mix(y0, y0 + cut * (y1 - y0), v * 2) : mix(y0 + cut * (y1 - y0), y1, v * 2 - 1); return [s * across(z, y), y, z] }, WHITE, true)
		// the arches' lips and the dark wells behind them
		for (const a of S.axle) {
			const A = k => { const t = Math.PI * k, z = a - Math.cos(t) * S.arch * 0.998; return [z, Math.max(foot(z), S.sill)] }
			B.skin('paint', 40, 2, (u, v) => { const [z, y] = A(u); return [s * (across(z, y) + 0.006 - v * 0.03), y - 0.004 * v, z] }, WHITE)
			B.skin('black', 40, 1, (u, v) => { const [z, y] = A(u); return [s * (across(z, y) - 0.02 - v * 0.32), y + 0.01, z] }, BLACK)
		}
		// along the waist: a moulding, chrome on a Zhiguli
		B.skin(niva ? 'black' : 'chrome', 60, 3, (u, v) => { const z = mix(S.tail + 0.06, S.nose - 0.1, u), y = yMid - 0.002 + (v - 0.5) * 0.022; return [s * (across(z, y) + 0.001 + 0.007 * Math.sin(v * Math.PI)), y, z] }, niva ? DARK : CHROME)
		// gaps: doors, wings. A dark line 5 mm wide that lies a hair over the panel
		const gap = (P, w = 0.0025) => { for (let i = 1; i < P.length; i++) { const [z0, y0] = P[i - 1], [z1, y1] = P[i], l = Math.hypot(z1 - z0, y1 - y0) || 1, nz = -(y1 - y0) / l * w, ny = (z1 - z0) / l * w; B.skin('black', 6, 1, (u, v) => { const z = mix(z0, z1, u) + nz * (v * 2 - 1), y = mix(y0, y1, u) + ny * (v * 2 - 1); return [s * (across(z, y) + 0.0012), y, z] }, BLACK) } }
		const low = S.sill + 0.055, D = S.doors
		D.forEach((z, i) => { if (i < 2 || foot(z) < low + 0.1) gap([[z, low], [z - (i ? 0 : 0.012), edge(z)]]); else gap([[z - 0.02, foot(z - 0.02)], [z, edge(z)]]) })
		gap([[D[0], low], [D.length > 2 ? S.axle[1] + S.arch * 0.96 : D[1], low]])
		gap([[S.screen[0] + 0.06, edge(S.screen[0]) - 0.01], [S.nose - 0.07, edge(S.nose) - 0.012]])
		// handles, a lock, the driver's mirror, side lamps
		for (const z of D.slice(1)) { const y = yMid + 0.1; if (z === D[2] && !(z > S.axle[1])) continue; B.box('chrome', 0.022, 0.018, 0.125, s * (across(z, y) + 0.026), y, z + 0.12, CHROME, 0.008); for (const k of [0.07, 0.17]) B.box('chrome', 0.03, 0.026, 0.024, s * (across(z, y) + 0.01), y, z + k, CHROME, 0.007) }
		B.box('lampO', 0.014, 0.03, 0.06, s * (across(S.nose - 0.25, yMid + 0.03) + 0.004), yMid + 0.045, S.nose - 0.26, [1, 0.42, 0.06], 0.006)
	}
	for (const s of [1, -1]) { const x = s * (across(0.52, 0.94) + 0.07), y = edge(0.52) + 0.09; B.tube('chrome', [[s * across(0.5, 0.9), edge(0.5), 0.5], [s * (across(0.5, 0.9) + 0.05), edge(0.5) + 0.03, 0.51], [x, y - 0.035, 0.52]], 0.007, CHROME, 10); B.box('chrome', 0.15, 0.1, 0.035, x + s * 0.02, y, 0.525, CHROME, 0.016); B.box('mirror', 0.134, 0.084, 0.004, x + s * 0.02, y, 0.506, [0.6, 0.66, 0.7], 0.001); if (kind === 1) break }

	// lids: bonnet and boot, a little crowned, with their creases
	const lid = (z0, z1, crown, ridge) => B.skin('paint', 24, 26, (u, v) => { const z = mix(z0, z1, v), w = across(z, edge(z)), x = (u * 2 - 1) * w, k = Math.abs(u * 2 - 1); return [x, edge(z) + crown * (1 - k ** 2.6) - (k > 0.93 ? 0.004 * (k - 0.93) / 0.07 : 0) + ridge * (ease(0.58, 0.54, k) - 0.5 * ease(0.3, 0.2, k)), z] }, WHITE)
	lid(S.screen[0] - 0.03, S.nose - 0.0, 0.03, 0.007)
	if (S.boot) { lid(S.tail, S.back[0] + 0.03, 0.022, 0.003); for (const s of [1, -1]) B.skin('black', 20, 1, (u, v) => { const z = mix(S.tail + 0.01, S.back[0] - 0.08, u), x = s * (across(z, edge(z)) - 0.075 + v * 0.005); return [x, edge(z) + 0.0095, z] }, BLACK) }
	for (const s of [1, -1]) B.skin('black', 30, 1, (u, v) => { const z = mix(S.screen[0] + 0.1, S.nose - 0.015, u), w = across(z, edge(z)), x = w - 0.055 + v * 0.005, k = x / w; return [s * x, edge(z) + 0.03 * (1 - k ** 2.6) + 0.0022, z] }, BLACK)
	B.skin('black', 30, 1, (u, v) => { const w = across(S.screen[0] + 0.1, 0.9) - 0.055, x = mix(-w, w, u), z = S.screen[0] + 0.1 + v * 0.005; return [x, edge(z) + 0.03 * (1 - Math.abs(x / 0.77) ** 2.6) + 0.004, z] }, BLACK)
	for (let i = 0; i < 9; i++) for (const s of [1, -1]) B.box('black', 0.045, 0.004, 0.012, s * (0.16 + i * 0.054), edge(S.screen[0] + 0.05) + 0.031, S.screen[0] + 0.055, BLACK, 0.001) // air for the cabin

	// the nose: grille, lamps in their chrome, valance; the tail with its lights
	const nose = S.nose, yb = edge(nose), wn = across(nose - 0.02, yMid)
	const face = (z, y0, y1, w, slot, rgb, bulge = 0, crown = 0) => B.skin(slot, 20, 6, (u, v) => { const x = (u * 2 - 1) * w; return [x, mix(y0, y1 + crown * (1 - Math.abs(u * 2 - 1) ** 2.6), v), z + Math.sign(z) * bulge * (1 - (x / w) ** 2)] }, rgb)
	const g0 = yMid - (niva ? 0.13 : 0.085), g1 = yb - 0.028
	face(nose - 0.001, S.sill + 0.09, g0, wn - 0.012, 'paint', WHITE, 0.006); face(nose, g1, yb, wn - 0.012, 'paint', WHITE, 0.0, 0.03)
	B.box('black', wn * 2 - 0.05, g1 - g0 + 0.01, 0.05, 0, (g0 + g1) / 2, nose - 0.035, BLACK, 0.004)
	for (const s of [1, -1]) B.box('paint', 0.03, g1 - g0 + 0.02, 0.05, s * (wn - 0.02), (g0 + g1) / 2, nose - 0.022, WHITE, 0.012)
	const lampX = S.lamps === 4 ? [wn - 0.12, wn - 0.285] : [wn - 0.14], cy = (g0 + g1) / 2, lr = S.lamps === 4 ? 0.068 : 0.088, inner = Math.min(...lampX) - lr - 0.018
	const bars = niva ? 15 : 9
	if (niva) for (let i = 0; i < bars; i++) B.box('trim', 0.012, g1 - g0 - 0.02, 0.018, mix(-inner + 0.01, inner - 0.01, i / (bars - 1)), cy, nose - 0.006, DARK, 0.003)
	else { for (let i = 0; i < bars; i++) B.box('trim', inner * 2, 0.0065, 0.02, 0, mix(g0 + 0.018, g1 - 0.018, i / (bars - 1)), nose - 0.004, DARK, 0.002); for (let i = 0; i < 27; i++) B.box('trim', 0.004, g1 - g0 - 0.03, 0.012, mix(-inner + 0.01, inner - 0.01, i / 26), cy, nose - 0.012, DARK, 0.001) }
	const front = z => g => g.rotateX(Math.PI / 2).translate(0, 0, z)
	if (!niva) for (const [y, h] of [[g0, 0.013], [g1, 0.013]]) B.box('chrome', wn * 2 - 0.03, h, 0.03, 0, y, nose + 0.003, CHROME, 0.005)
	for (const x of lampX) for (const s of [1, -1]) {
		const put = g => front(nose)(g).translate(s * x, cy, 0)
		B.lathe('chrome', [[lr + 0.013, -0.02], [lr + 0.016, 0.004], [lr + 0.008, 0.014], [lr, 0.008], [lr - 0.004, -0.012]], 40, put, CHROME)
		B.lathe('chrome', [[lr - 0.002, -0.005], [lr * 0.7, -0.032], [lr * 0.2, -0.045], [0.0001, -0.046]], 32, put, [0.9, 0.9, 0.88])
		B.lathe('lampF', [[lr - 0.002, 0.004], [lr * 0.8, 0.0125], [lr * 0.4, 0.018], [0.0001, 0.02]], 32, put, [1, 0.98, 0.92])
	}
	for (const s of [1, -1]) B.box('lampO', niva ? 0.14 : 0.15, 0.042, 0.02, s * (wn - 0.14), niva ? g1 + 0.03 : g0 - 0.045, nose + 0.006, [1, 0.46, 0.08], 0.007)
	const tail = S.tail, yt = edge(tail), wt = across(tail + 0.02, yMid), t0 = yMid - 0.075, t1 = yt - 0.035
	face(tail, S.sill + 0.12, yt, wt - 0.012, 'paint', WHITE, 0.0, S.boot ? 0.022 : 0)
	for (const s of [1, -1]) {
		if (kind === 0) { // three fields side by side in a chrome frame
			B.box('chrome', 0.43, t1 - t0 + 0.018, 0.02, s * (wt - 0.235), (t0 + t1) / 2, tail - 0.006, CHROME, 0.007)
			;[['lampO', 0.13, [1, 0.4, 0.05]], ['lampR', 0.15, [0.75, 0.03, 0.025]], ['lampW', 0.115, [0.9, 0.9, 0.88]]].reduce((x, [slot, w, c]) => { B.box(slot, w - 0.004, t1 - t0 - 0.004, 0.022, s * (x - w / 2), (t0 + t1) / 2, tail - 0.012, c, 0.006); return x - w }, wt - 0.036)
		} else { const h = 0.21; B.box('chrome', 0.098, h + 0.014, 0.02, s * (wt - 0.075), yMid + 0.02, tail - 0.006, CHROME, 0.007); [['lampO', [1, 0.4, 0.05]], ['lampR', [0.75, 0.03, 0.025]], ['lampW', [0.9, 0.9, 0.88]]].forEach(([slot, c], i) => B.box(slot, 0.084, h / 3 - 0.004, 0.022, s * (wt - 0.075), yMid + 0.02 + (1 - i) * h / 3, tail - 0.012, c, 0.006)) }
	}
	if (S.boot) { B.box('black', wt * 2 - 0.96, t1 - t0, 0.012, 0, (t0 + t1) / 2, tail - 0.003, DARK, 0.004); B.box('chrome', 0.05, 0.03, 0.02, 0, t1 + 0.012, tail - 0.008, CHROME, 0.008) }
	// bumpers: a chrome blade with a rubber strip and end caps
	const by = niva ? 0.56 : 0.455
	for (const [z, d] of [[nose, 1], [tail, -1]]) {
		const w = across(z - d * 0.03, 0.5) + 0.012, prof = [[-0.05, 0.0], [-0.052, 0.03], [-0.03, 0.052], [0.03, 0.052], [0.052, 0.03], [0.05, 0.0]]
		B.skin(niva ? 'trim' : 'chrome', q < 1 ? 14 : 46, prof.length - 1, (u, v) => { const t = u * 2 - 1, k = Math.abs(t), [py, pz] = prof[Math.round(v * (prof.length - 1))], turn = ease(0.86, 1, k); return [Math.sign(t) * Math.min(k / 0.93, 1) * (w - 0.0) + Math.sign(t) * turn * pz * 0.35, by + py, z + d * (0.045 + pz * (1 - turn * 0.6) - 0.012 * k * k - ease(0.93, 1, k) * 0.24)] }, niva ? [0.5, 0.5, 0.5] : CHROME, true)
		B.box('trim', w * 1.8, 0.026, 0.012, 0, by, z + d * 0.094, BLACK, 0.004)
		for (const s of [1, -1]) B.box('trim', 0.05, 0.13, 0.05, s * 0.42, by, z + d * 0.08, BLACK, 0.018)
		B.box('plate', 0.52, 0.112, 0.006, 0, d > 0 ? by - 0.115 : S.boot ? yMid - 0.005 : by + 0.12, z + d * (d > 0 ? 0.045 : 0.016), WHITE, 0.002)
	}
	B.tube('chrome', [[-0.42, S.sill + 0.02, tail + 0.7], [-0.42, S.sill - 0.005, tail - 0.02]], 0.02, [0.3, 0.29, 0.28], 4)
	B.box('black', S.hw * 1.5, 0.03, nose - tail - 0.25, 0, S.sill + 0.03, (nose + tail) / 2, BLACK, 0.01)

	// the roof and its posts. ring(t): half the width and the height up the side of the cabin, 0 at the belt, 1 at the gutter
	const [s0, s1] = S.screen, [b0, b1] = S.back, gut = S.roof - 0.055
	const sideAt = (z, t) => { const y = mix(edge(z), gut, t); return [mix(across(z, edge(z)) - 0.022, S.top + 0.028, t ** 0.92), y] }
	B.skin('paint', 30, 40, (u, v) => { const t = u * 2 - 1, k = Math.abs(t), z0 = b1 - 0.012, z1 = s1 + 0.012, z = mix(z0, z1, v), e = Math.min(z - z0, z1 - z), endDrop = e < 0.12 ? 0.022 * (1 - e / 0.12) ** 2 : 0; return [Math.sign(t) * (S.top + 0.03) * Math.sin(k * Math.PI / 2) ** 0.92, gut + 0.055 * Math.cos(k * Math.PI / 2) ** 0.62 - endDrop * (1 - 0.6 * k), z] }, WHITE)
	const zAt = (foot, head, t) => mix(foot, head, t)
	// a post between two slanted lines, on the side's surface
	const post = (s, za, zb, slot = 'paint', out = 0, rgb = WHITE) => B.skin(slot, 5, 10, (u, v) => { const z = mix(za(v), zb(v), u), [x, y] = sideAt(z, v); return [s * (x + out + 0.004 * Math.sin(u * Math.PI)), y, z] }, rgb)
	const pane = (s, za, zb, t0 = 0.045, t1 = 0.93) => {
		B.skin('glass', 10, 8, (u, v) => { const t = mix(t0, t1, v), z = mix(za(t), zb(t), u), [x, y] = sideAt(z, t); return [s * (x - 0.008), y, z] }, WHITE)
		const rim = []; for (const [u, v] of [[0, 0], [0.5, 0], [1, 0], [1, 0.5], [1, 1], [0.5, 1], [0, 1], [0, 0.5]]) { const t = mix(t0, t1, v), z = mix(za(t), zb(t), u), [x, y] = sideAt(z, t); rim.push([s * (x + 0.001), y, z]) }
		for (let i = 0; i < 8; i += 2) B.tube('chrome', [rim[i], rim[i + 1], rim[(i + 2) % 8]], 0.0065, CHROME, 6)
	}
	const A0 = t => zAt(s0, s1, t), A1 = t => zAt(s0 - 0.075, s1 - 0.035, t), C0 = t => zAt(b0, b1, t)
	const mid = S.doors[1], M0 = () => mid + 0.028, M1 = () => mid - 0.028
	const quarter = niva ? t => zAt(b0 + 0.13, b1 + 0.1, t) : kind === 1 ? t => zAt(b0 + 0.1, b1 + 0.09, t) : t => zAt(b0 + 0.27, b1 + 0.2, t)
	for (const s of [1, -1]) {
		post(s, A0, A1); post(s, M0, M1); post(s, quarter, C0)
		pane(s, A1, M0)
		if (kind === 1) { const q = () => S.doors[2] - 0.12; pane(s, M1, q); post(s, q, () => q() - 0.05); pane(s, () => q() - 0.05, quarter) } else pane(s, M1, quarter)
		B.tube('chrome', Array.from({ length: 9 }, (_, i) => { const z = mix(b1 - 0.01, s1 + 0.01, i / 8); return [s * (S.top + 0.034), gut + 0.003, z] }), 0.0075, CHROME, 16)
		B.skin('trim', 30, 2, (u, v) => { const z = mix(b0 + 0.04, s0 - 0.04, u); return [s * (across(z, edge(z)) - 0.012 - v * 0.012), edge(z) + 0.004 + 0.006 * Math.sin(v * 3.14), z] }, BLACK)
		B.skin('paint', 30, 2, (u, v) => { const t = 0.93 + v * 0.07, z = mix(C0(t), A0(t), u), [x, y] = sideAt(z, t); return [s * (x + 0.002), y, z] }, WHITE)
	}
	if (kind === 0) for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const t = 0.36 + i * 0.05, z = mix(quarter(t), C0(t), 0.5), [x, y] = sideAt(z, t); B.box('black', 0.006, 0.006, 0.1, s * (x + 0.005), y, z, BLACK, 0.002) } // the air's way out
	// windscreen and rear window, bowed
	const end = (z0, z1, bow, slot, t0, t1, k0 = 0.965) => (u, v) => { const t = mix(t0, t1, v), x = (u * 2 - 1), z = mix(z0, z1, t), [w, y] = sideAt(z, t); return [x * w * k0, y, z + bow * (1 - x * x)] }
	const dirF = 0.055, dirB = -0.04
	B.skin('screen', 20, 10, end(s0, s1, dirF, 'glass', 0.04, 0.95), WHITE); B.skin('glass', 20, 10, end(b0, b1, dirB, 'glass', 0.06, 0.93), WHITE)
	for (const [z0, z1, bow] of [[s0, s1, dirF], [b0, b1, dirB]]) for (const t of [0.03, 0.955]) { const f = end(z0, z1, bow * 1.05, '', t, t); B.tube('trim', Array.from({ length: 11 }, (_, i) => f(i / 10, 0)), 0.011, BLACK, 24) }
	B.skin('paint', 24, 3, (u, v) => { const a = end(s0, s1, dirF, '', 0.95, 0.95)(u, 0), k = Math.abs(u * 2 - 1), b = [a[0], gut + 0.055 * Math.cos(k * 1.5) ** 0.62 - 0.02, s1 + 0.012]; return a.map((q, i) => mix(q, b[i], v)) }, WHITE)
	B.skin('paint', 24, 3, (u, v) => { const a = end(b0, b1, dirB, '', 0.93, 0.93)(u, 0), k = Math.abs(u * 2 - 1), b = [a[0], gut + 0.055 * Math.cos(k * 1.5) ** 0.62 - 0.02, b1 - 0.012]; return a.map((q, i) => mix(q, b[i], v)) }, WHITE)
	if (!S.boot) B.skin('paint', 20, 4, (u, v) => { const x = (u * 2 - 1) * (across(tail, yt) - 0.012), y = mix(yt, edge(b0) + 0.03, v); return [x, y, mix(tail, b0 + dirB * (1 - (u * 2 - 1) ** 2), v)] }, WHITE)
	// wipers
	for (const x of [0.42, -0.12]) { const f = end(s0, s1, dirF + 0.012, '', 0.06, 0.1); const p = f((x / 0.72 + 1) / 2, 0), q = f(((x - 0.36) / 0.72 + 1) / 2, 1); B.tube('trim', [p, q], 0.005, BLACK, 3); const r = f(((x - 0.42) / 0.72 + 1) / 2, 0.2); B.tube('trim', [f(((x - 0.02) / 0.72 + 1) / 2, 0.8), r], 0.004, BLACK, 6) }
	return { B, S, across, edge, sideAt }
}

function inside(kind, { B, S, across, edge }) {
	const y0 = S.sill + 0.06, niva = kind === 2, up = niva ? 0.15 : 0, z0 = S.screen[0]
	B.box('cloth', 1.4, 0.02, 2.2, 0, y0, -0.35, [0.05, 0.045, 0.042], 0.004)
	// the dashboard: a padded top, a wood-look strip, the round dials before the driver
	const dy = edge(z0) - 0.03
	B.box('trim', 1.42, 0.075, 0.36, 0, dy, z0 - 0.11, [0.035, 0.034, 0.034], 0.03); B.box('trim', 1.4, 0.24, 0.16, 0, dy - 0.13, z0 - 0.13, DARK, 0.02)
	B.box(niva ? 'trim' : 'wood', 1.3, 0.098, 0.012, 0, dy - 0.075, z0 - 0.215, niva ? DARK : WOOD, 0.004, 0.12)
	B.box('trim', 0.46, 0.13, 0.15, 0.36, dy + 0.012, z0 - 0.2, [0.03, 0.03, 0.03], 0.03)
	for (const x of [0.12, -0.02]) B.box('chrome', 0.1, 0.035, 0.012, x - 0.14, dy - 0.07, z0 - 0.224, [0.2, 0.2, 0.2], 0.006)
	B.box('trim', 0.22, 0.2, 0.2, 0, dy - 0.27, z0 - 0.16, DARK, 0.02); B.box('chrome', 0.17, 0.05, 0.008, 0, dy - 0.24, z0 - 0.264, [0.35, 0.34, 0.32], 0.004) // the radio
	// seats
	const seat = (x, z, w) => { B.box('hide', w, 0.15, 0.5, x, y0 + 0.17 + up, z, HIDE, 0.06, -0.09); B.box('hide', w * 0.96, 0.56, 0.13, x, y0 + 0.47 + up, z - 0.29, HIDE, 0.055, -0.2); for (let i = 1; i < 6; i++) B.box('hide', 0.006, 0.47, 0.012, x - w / 2 + w * i / 6, y0 + 0.47 + up, z - 0.222, HIDE.map(c => c * 0.5), 0.002, -0.2) }
	seat(0.36, 0.0, 0.5); seat(-0.36, 0.0, 0.5); seat(0, niva ? -0.72 : -0.82, 1.24)
	for (const s of [1, -1]) { B.box('hide', 0.02, 0.42, 1.3 - up, s * (across(-0.2, 0.7) - 0.055), S.crease - 0.06, 0.01 + up / 3, HIDE.map(c => c * 0.8), 0.006); B.box('trim', 0.05, 0.05, 0.3, s * (across(-0.2, 0.7) - 0.085), S.crease + 0.03, 0.12, DARK, 0.02); B.tube('chrome', [[s * 0.685, S.crease + 0.0, 0.32], [s * 0.66, S.crease - 0.05, 0.36]], 0.006, CHROME, 4) }
	B.skin('cloth', 10, 10, (u, v) => { const t = u * 2 - 1; return [t * (S.top + 0.01), S.roof - 0.045 - 0.03 * t * t, mix(S.back[1], S.screen[1], v)] }, [0.62, 0.58, 0.5])
	B.tube('trim', [[0, y0 + 0.02, 0.42], [0, y0 + 0.2, 0.34], [0, y0 + 0.31, 0.27]], 0.008, [0.4, 0.4, 0.4], 8); B.put('hide', new THREE.SphereGeometry(0.026, 16, 12).translate(0, y0 + 0.33, 0.262), BLACK)
	const my = S.roof - 0.15, mz = S.screen[1] + 0.1
	B.box('trim', 0.21, 0.06, 0.02, 0, my, mz, BLACK, 0.012); B.box('mirror', 0.196, 0.046, 0.003, 0, my, mz - 0.011, [0.6, 0.66, 0.7], 0.001); B.tube('chrome', [[0, my + 0.02, mz], [0, my + 0.08, mz + 0.0]], 0.005, CHROME, 3)
	return { dash: [0.36, dy + 0.012, z0 - 0.281], wheel: [0.36, dy - 0.075, z0 - 0.44], charm: [0, my - 0.035, mz] }
}

function wheelParts(kind, q = 1) {
	const S = SHAPES[kind], R = S.R, W = new Panels(q), rim = R - (kind === 2 ? 0.125 : 0.128), side = g => g.rotateZ(-Math.PI / 2) // out along +x
	W.lathe('rubber', [[rim, -0.066], [rim + 0.03, -0.082], [R - 0.03, -0.084], [R - 0.006, -0.071], [R, -0.052], [R, 0.052], [R - 0.006, 0.071], [R - 0.03, 0.084], [rim + 0.03, 0.082], [rim, 0.066]], 56, side, [0.035, 0.034, 0.033])
	if (q === 1) for (const x of [-0.034, -0.012, 0.012, 0.034]) W.lathe('rubber', [[R + 0.0005, x - 0.003], [R - 0.004, x], [R + 0.0005, x + 0.003]], 48, side, [0.012, 0.012, 0.012])
	if (q === 1) for (let i = 0; i < 44; i++) for (const s of [1, -1]) W.put('rubber', new THREE.BoxGeometry(0.026, 0.006, 0.016).translate(s * 0.062, R - 0.003, 0), [0.03, 0.03, 0.03]), W.slots.rubber.at(-1).rotateX(i / 44 * Math.PI * 2 + (s > 0 ? 0.07 : 0))
	W.lathe('steel', [[rim + 0.012, 0.07], [rim + 0.004, 0.078], [rim - 0.008, 0.066], [rim - 0.02, 0.03], [rim - 0.045, 0.022], [rim - 0.075, 0.043], [0.055, 0.048], [0.0001, 0.05]], 48, side, [0.62, 0.62, 0.6])
	for (let i = 0; i < (kind === 2 ? 16 : 12); i++) { W.box('black', 0.006, 0.026, 0.036, 0.0335, rim - 0.048, 0, BLACK, 0.003); W.slots.black.at(-1).rotateX(i / (kind === 2 ? 16 : 12) * Math.PI * 2) }
	if (kind === 2) for (let i = 0; i < 5; i++) { W.box('chrome', 0.014, 0.018, 0.018, 0.054, 0.05, 0, CHROME, 0.005); W.slots.chrome.at(-1).rotateX(i / 5 * Math.PI * 2) }
	W.lathe('chrome', kind === 2 ? [[0.036, 0.046], [0.034, 0.075], [0.0001, 0.08]] : [[0.078, 0.046], [0.074, 0.06], [0.05, 0.073], [0.02, 0.079], [0.0001, 0.08]], 32, side, CHROME)
	W.lathe('black', [[rim, -0.06], [rim * 0.4, -0.03], [0.0001, -0.03]], 24, side, BLACK)
	return W
}

// ---- what the streets' cars look like close by: one shape with the attributes parkedCars.mjs' material wants (colour, paint)
export function streetCar(kind, q = 0.34) {
	const { B, S } = bodywork(kind, q), W = wheelParts(kind, q), out = []
	const add = (g, slot) => {
		const n = g.attributes.position.count, p = new Float32Array(n), c = g.attributes.color
		if (slot === 'paint') p.fill(1)
		if (slot === 'glass' || slot === 'screen') for (let i = 0; i < n; i++) c.setXYZ(i, 0.045, 0.055, 0.06)
		g.setAttribute('paint', new THREE.BufferAttribute(p, 1)); out.push(g)
	}
	for (const slot of Object.keys(B.slots)) add(B.merged(slot), slot)
	const w = mergeGeometries(Object.keys(W.slots).map(s => W.merged(s)))
	S.axle.forEach((z, i) => { for (const s of [1, -1]) { const g = w.clone(); if (s < 0) g.rotateY(Math.PI); g.translate(s * (S.track[i] + 0.0), S.R, z); add(g, 'wheel') } })
	const g = mergeGeometries(out); g.computeBoundingSphere()
	return g
}

const plateMap = text => {
	const c = document.createElement('canvas'); c.width = 512; c.height = 112
	const x = c.getContext('2d'); x.fillStyle = '#f1f1ec'; x.fillRect(0, 0, 512, 112); x.strokeStyle = '#111'; x.lineWidth = 5; x.strokeRect(5, 5, 502, 102)
	for (const [i, col] of ['#00a3dd', '#e4002b', '#009a44'].entries()) { x.fillStyle = col; x.fillRect(16, 24 + i * 11, 44, 11) }
	x.fillStyle = '#111'; x.font = '700 22px Arial'; x.fillText('AZ', 22, 86); x.font = '700 82px "Arial Narrow", Arial'; x.textAlign = 'center'; x.fillText(text, 288, 86, 420)
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
	return t
}
const dialMap = () => {
	const c = document.createElement('canvas'); c.width = 1024; c.height = 256
	const x = c.getContext('2d'); x.fillStyle = '#0b0b0c'; x.fillRect(0, 0, 1024, 256); x.textAlign = 'center'; x.textBaseline = 'middle'
	const dial = (cx, r, n, label, unit, red = 99) => { x.strokeStyle = '#8b8a84'; x.lineWidth = 5; x.beginPath(); x.arc(cx, 128, r, 0, 7); x.stroke(); for (let i = 0; i <= n * 2; i++) { const a = Math.PI * (0.75 + 1.5 * i / (n * 2)), l = i % 2 ? 9 : 17; x.strokeStyle = i / 2 >= red ? '#e23b22' : '#f0efe6'; x.lineWidth = i % 2 ? 2 : 4; x.beginPath(); x.moveTo(cx + Math.cos(a) * (r - 6), 128 + Math.sin(a) * (r - 6)); x.lineTo(cx + Math.cos(a) * (r - 6 - l), 128 + Math.sin(a) * (r - 6 - l)); x.stroke(); if (!(i % 2)) { x.fillStyle = '#f0efe6'; x.font = `600 ${r > 90 ? 19 : 15}px Arial`; x.fillText(label(i / 2), cx + Math.cos(a) * (r - 40), 128 + Math.sin(a) * (r - 40)) } } x.font = '500 15px Arial'; x.fillStyle = '#c9c8c0'; x.fillText(unit, cx, 128 + r * 0.45) }
	dial(300, 112, 9, i => String(i * 20), 'km/h'); dial(700, 112, 8, i => String(i), 'x1000', 6); dial(500, 62, 2, i => ['40', '80', '120'][i], '°C'); dial(920, 62, 2, i => ['0', '½', '1'][i], 'benzin'); dial(94, 62, 2, i => ['0', '4', '8'][i], 'bar')
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
	return t
}
// ripples of dust and wear on the paint: seen by height over the road and by a little noise
const worn = (mat, amount) => { mat.onBeforeCompile = sh => {
	sh.uniforms.uDirt = amount
	sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCar;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCar = position;')
	sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vCar; uniform float uDirt;
float cH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float cN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(cH(i), cH(i + vec3(1,0,0)), f.x), mix(cH(i + vec3(0,1,0)), cH(i + vec3(1,1,0)), f.x), f.y), mix(mix(cH(i + vec3(0,0,1)), cH(i + vec3(1,0,1)), f.x), mix(cH(i + vec3(0,1,1)), cH(i + vec3(1,1,1)), f.x), f.y), f.z); }
float carDust;`)
		.replace('#include <color_fragment>', `#include <color_fragment>
carDust = uDirt * clamp((1.0 - smoothstep(0.25, 0.78, vCar.y)) * (0.45 + 0.9 * cN(vCar * 7.0)) + 0.16 * cN(vCar * 2.3) + 0.12 * smoothstep(0.55, 0.9, cN(vCar * vec3(30.0, 5.0, 30.0))), 0.0, 1.0);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.31, 0.245), carDust * 0.75);`)
		.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.95, carDust);')
		.replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>')
		.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= 1.0 - carDust;\n#endif')
}; mat.customProgramCacheKey = () => 'zhiguli-paint'; return mat }

// ---- the player's car: { root, body, eye, set(state) }. root stands on the road; body rocks on its springs
export function buildCar(kind, colour, { plate = '10-BK-106' } = {}) {
	const root = new THREE.Group(), body = new THREE.Group(), made = bodywork(kind), { B, S } = made, at = inside(kind, made), W = wheelParts(kind)
	root.name = 'zhiguli'; root.add(body)
	const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, ...o }), dirt = { value: 0.55 }
	const M = {
		paint: worn(new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, color: colour, roughness: 0.42, metalness: 0, clearcoat: 0.85, clearcoatRoughness: 0.12, envMapIntensity: 0.9 }), dirt),
		chrome: std({ roughness: 0.16, metalness: 1, envMapIntensity: 1.25 }), steel: std({ roughness: 0.4, metalness: 0.75 }), black: std({ roughness: 0.85 }), trim: std({ roughness: 0.55 }), wood: std({ roughness: 0.35 }), hide: std({ roughness: 0.5 }), cloth: std({ roughness: 0.95 }), rubber: std({ roughness: 0.88 }),
		mirror: std({ roughness: 0.05, metalness: 1, envMapIntensity: 1.3 }),
		glass: std({ color: 0x24302f, transparent: true, opacity: 0.34, roughness: 0.04, metalness: 0.1, envMapIntensity: 1.6, depthWrite: false }), screen: std({ color: 0x2c3a38, transparent: true, opacity: 0.16, roughness: 0.03, metalness: 0.1, envMapIntensity: 1.6, depthWrite: false }),
		lampF: std({ transparent: true, opacity: 0.55, roughness: 0.08, emissive: 0xffe2a8, emissiveIntensity: 0, depthWrite: false }), lampO: std({ roughness: 0.2, emissive: 0xff7a10, emissiveIntensity: 0 }), lampR: std({ roughness: 0.2, emissive: 0xff1208, emissiveIntensity: 0 }), lampW: std({ roughness: 0.2, emissive: 0xfff4dd, emissiveIntensity: 0 }),
	}
	const clear = new Set(['glass', 'screen', 'lampF'])
	const mesh = (g, slot, to) => { const m = new THREE.Mesh(g, M[slot]); m.castShadow = !clear.has(slot); m.receiveShadow = true; m.name = slot; if (clear.has(slot)) m.renderOrder = 3; to.add(m); return m }
	for (const slot of Object.keys(B.slots)) if (slot !== 'plate') mesh(B.merged(slot), slot, body)
	// the plates: each a small sheet with its number
	const pm = new THREE.MeshStandardMaterial({ map: plateMap(plate), roughness: 0.5 })
	for (const g of B.slots.plate) { g.computeBoundingBox(); const b = g.boundingBox, z = (b.min.z + b.max.z) / 2, p = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.112), pm); p.position.set(0, (b.min.y + b.max.y) / 2, z + Math.sign(z) * 0.0045); if (z < 0) p.rotation.y = Math.PI; body.add(p) }
	// the dials and their needles
	const dash = new THREE.Group(); dash.position.set(...at.dash); dash.rotation.y = Math.PI; dash.rotation.x = 0.04; body.add(dash)
	const lit = new THREE.MeshStandardMaterial({ map: dialMap(), roughness: 0.35, emissive: 0x9fd8a8, emissiveIntensity: 0 }); lit.emissiveMap = lit.map
	dash.add(new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.105), lit))
	const needle = (x, l) => { const g = new THREE.Group(); g.position.set(x, 0, 0.004); const n = new THREE.Mesh(new THREE.BoxGeometry(l, 0.0022, 0.001).translate(l * 0.42, 0, 0), new THREE.MeshStandardMaterial({ color: 0xff5a1f, emissive: 0xff4a10, emissiveIntensity: 0.4 })); g.add(n, new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.002, 12).rotateX(Math.PI / 2), M.black)); dash.add(g); return g }
	const px = v => (v / 1024 - 0.5) * 0.42, nSpeed = needle(px(300), 0.036), nRev = needle(px(700), 0.036), nHeat = needle(px(500), 0.019), nFuel = needle(px(920), 0.019)
	const turnTo = (n, share) => { n.rotation.z = -Math.PI * (0.75 + 1.5 * clamp(share, 0, 1.02)) }
	// the steering wheel: thin, two spokes, a horn ring
	const helm = new THREE.Group(), hub = new THREE.Group(); helm.position.set(...at.wheel); helm.rotation.x = 0.46; helm.add(hub); body.add(helm)
	{ const P = new Panels(); P.put('trim', new THREE.TorusGeometry(0.192, 0.0115, 12, 64), BLACK); P.box('trim', 0.37, 0.034, 0.014, 0, -0.01, 0.018, BLACK, 0.007); P.lathe('trim', [[0.058, 0.0], [0.055, 0.022], [0.03, 0.034], [0.0001, 0.036]], 32, g => g.rotateX(-Math.PI / 2).translate(0, 0, 0.012), DARK); P.lathe('chrome', [[0.022, 0.034], [0.018, 0.04], [0.0001, 0.041]], 24, g => g.rotateX(-Math.PI / 2).translate(0, 0, 0.012), CHROME); for (const s of Object.keys(P.slots)) mesh(P.merged(s), s, hub) }
	{ const P = new Panels(); P.put('black', new THREE.CylinderGeometry(0.02, 0.024, 0.24, 16).rotateX(Math.PI / 2).translate(0, 0, 0.13), BLACK); mesh(P.merged('black'), 'black', helm) }
	// under the mirror: a blue bead against the evil eye, on a cord that swings
	const charm = new THREE.Group(); charm.position.set(...at.charm); body.add(charm)
	{ const bead = [[0.017, 0x0b3fa8], [0.0125, 0xf4f4f0], [0.0085, 0x62b6e8], [0.0045, 0x0a0a0c]]; charm.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0009, 0.085, 5).translate(0, -0.042, 0), M.black)); bead.forEach(([r, c], i) => { const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.007 + i * 0.0008, 28).rotateX(Math.PI / 2).translate(0, -0.1, 0), new THREE.MeshStandardMaterial({ color: c, roughness: 0.12 })); charm.add(d) }) }
	// wheels: front left and right, rear left and right, as carBody.mjs counts them
	const wheels = []
	for (const [i, s] of [[0, 1], [0, -1], [1, 1], [1, -1]]) {
		const steer = new THREE.Group(), spin = new THREE.Group(); steer.position.set(s * S.track[i], S.R, S.axle[i]); steer.add(spin)
		const side = new THREE.Group(); if (s < 0) side.rotation.y = Math.PI; spin.add(side)
		for (const slot of Object.keys(W.slots)) mesh(W.merged(slot), slot, side)
		root.add(steer); wheels.push({ steer, spin })
	}
	root.traverse(o => { if (o.isMesh) o.frustumCulled = false })
	return {
		root, body, kind, materials: M, wheels, dirt,
		eye: new THREE.Vector3(0.36, S.roof - 0.27, 0.0), // the driver's eyes, in the body
		lamps: [new THREE.Vector3(0.62, S.crease, S.nose), new THREE.Vector3(-0.62, S.crease, S.nose)],
		// speed km/h, rev 0..1, steer: of the front wheels, radians; night, brake, back (reversing), blink: -1 left, 1 right, 2 both; swing: [x, z] of the charm
		set({ speed = 0, rev = 0, steer = 0, night = 0, lights = false, brake = 0, reverse = false, blink = 0, swing = [0, 0], heat = 0.5 }) {
			turnTo(nSpeed, speed / 180); turnTo(nRev, rev); turnTo(nHeat, heat); turnTo(nFuel, 0.62); hub.rotation.z = steer * 9
			charm.rotation.set(swing[1], 0, swing[0])
			M.lampF.emissiveIntensity = lights ? 4 : 0; M.lampR.emissiveIntensity = Math.max(lights ? 0.9 : 0, brake > 0.05 ? 3.2 : 0); M.lampW.emissiveIntensity = reverse ? 2 : 0; M.lampO.emissiveIntensity = blink ? 2.4 : 0; lit.emissiveIntensity = lights ? 0.7 : 0.12 * (1 - night)
		},
	}
}
export const shapeOf = kind => SHAPES[kind]
