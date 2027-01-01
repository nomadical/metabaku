// What the grooved stone houses round the lane to Fountains Square share (wingedHouse.mjs, laneHouses.mjs): the ground floor
// with its panels of rings, the two storeys over it, crossed iron rails, stone rails, the café terrace behind open arches,
// and the pipes and lamps that have come since. K is a layout: { STRIP's END and on, LEN: its walls' lengths, ground: its arches }.
import * as THREE from './three.mjs?v=1'
import { SKIN } from './reliefKitCore.mjs?v=2'
import { curve, tube, scroll, bands, round, joinery, foliage, STONE, TRIMS, BASE, IRON, WALL, CARVED, PAINTED, GLOWING, METAL } from './reliefKit.mjs?v=6'
import { sheet, lathe } from './xaqani.mjs?v=5'

export const Y = { arch: 4.1, frieze: 4.5, ledge: 5.12, f2: 5.6, f3: 9.8, cornice: 13.55, top: 14.9 }, TINT = { [STONE]: 0xcdac84, [TRIMS]: 0xd4b691, [BASE]: 0xb49270 }, DARK = 0x2a2019
const S = SKIN, PIPE = 0xd8c8a4, T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z)
export const rnd = (a, b = 0) => { const v = Math.sin(a * 91.7 + b * 12.9898) * 43758.5453; return v - Math.floor(v) }

// an iron rail of crossed bars with a flower in the middle of each length
export function lattice(G, x0, x1, y, z) {
	const H = 0.95, bar = (a, b, r) => G.geo(tube([a, b], r, 1, G.fine ? 4 : 3)); G.as(METAL, IRON)
	const run = (a, b, L) => { // from a to b, both [x, z]
		const p = (t, h) => [a[0] + (b[0] - a[0]) * t, y + h, a[1] + (b[1] - a[1]) * t], n = Math.max(2, Math.round(L / (G.fine ? 0.17 : 0.42))), up = 0.66, lo = 0.1, k = up / (L / n)
		bar(p(0, H), p(1, H), 0.024); bar(p(0, H - 0.1), p(1, H - 0.1), 0.012); bar(p(0, 0.08), p(1, 0.08), 0.014)
		const span = Math.max(1, Math.round(k)) // one bar climbs over so many fields
		for (let i = -span; i < n; i++) for (const s of [0, 1]) { const u0 = Math.max(0, -i / span), u1 = Math.min(1, (n - i) / span); if (u1 - u0 < 0.05) continue; const h = u => lo + up * (s ? 1 - u : u) + 0.03; bar(p((i + u0 * span) / n, h(u0)), p((i + u1 * span) / n, h(u1)), G.fine ? 0.008 : 0.013) }
		const posts = Math.max(1, Math.round(L / 1.5)); for (let i = 0; i <= posts; i++) bar(p(i / posts, 0), p(i / posts, H + 0.02), 0.019)
		if (G.fine) for (let i = 0; i < posts; i++) { const c = p((i + 0.5) / posts, 0.46), turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); G.at(T(...c).multiply(new THREE.Matrix4().makeRotationY(turn)), () => { G.geo(new THREE.SphereGeometry(0.035, 7, 5)); for (let j = 0; j < 7; j++) { const q = j / 7 * Math.PI * 2; G.geo(new THREE.SphereGeometry(1, 6, 4).scale(0.038, 0.022, 0.014).rotateZ(q).translate(Math.cos(q) * 0.062, Math.sin(q) * 0.062, 0)) } }) }
	}
	run([x0, z], [x1, z], x1 - x0); run([x0, S], [x0, z], z - S); run([x1, S], [x1, z], z - S)
}
export function slab(G, x0, x1, y, o, rail = true) { // a thick stone shelf, moulded at its edge
	G.as(CARVED, TRIMS); round(G, x0 + 0.12, x1 - 0.12, y - 0.34, [[0, 0], [o - 0.2, 0], [o - 0.18, 0.05], ...curve(o - 0.16, 0.07, o - 0.05, 0.17, -1, 4), [o - 0.02, 0.18], [o, 0.21], [o, 0.31], [o - 0.02, 0.34], [0, 0.34]], o - 0.14); if (rail) lattice(G, x0 + 0.03, x1 - 0.03, y, S + o - 0.1)
}
export function stoneRail(G, x0, x1, z) { // turned balusters between a foot and a coping
	G.as(CARVED, TRIMS); G.box(x0, x1, 0.06, 0.2, z - 0.12, z + 0.12); G.box(x0, x1, 0.82, 0.88, z - 0.1, z + 0.1); G.box(x0, x1, 0.88, 0.96, z - 0.14, z + 0.14)
	const n = Math.round((x1 - x0) / 0.24); for (let i = 0; i < n; i++) G.geo(lathe([[0.075, 0.2], [0.075, 0.25], [0.04, 0.28], [0.085, 0.4], [0.075, 0.5], [0.038, 0.66], [0.036, 0.73], [0.07, 0.77], [0.07, 0.82]], G.fine ? 12 : 5).translate(x0 + (x1 - x0) * (i + 0.5) / n, 0, z))
}
const sides = K => K.LEN.map((_, k) => k ? K.on(k, 0) : 0)
const free = (K, H, y0, y1, pad) => { // the wall between the openings, side by side
	const edge = [...sides(K), K.END], out = []
	for (let k = 0; k < K.LEN.length; k++) { let x = edge[k] + (k ? 0.02 : 0); for (const h of [...H.filter(h => h.y0 - pad < y1 && h.y1 + pad > y0 && h.x > edge[k] && h.x < edge[k + 1]), { x0: edge[k + 1] - 0.02 + pad, x1: 0 }]) { if (h.x0 - pad - x > 0.1) out.push([x, h.x0 - pad]); x = h.x1 + pad } }
	return out
}
export function courses(G, K, H, y0, y1, n, out, pad) { // stone laid in bands with a groove between two
	const h = (y1 - y0) / n; for (let k = 0; k < n; k++) for (const [a, b] of free(K, H, y0 + k * h, y0 + (k + 1) * h, pad)) { G.as(CARVED, STONE, 0.95 + 0.1 * rnd(k, Math.round(a * 3))); const y = y0 + k * h; G.mould(a, b, y, [[0, 0.015], [out * 0.8, 0.02], [out, 0.04], [out, h - 0.04], [out * 0.8, h - 0.02], [0, h - 0.015]], false) }
}

export function groundFloor(G, K, low) {
	const E = K.END
	for (const [a, b] of free(K, low, 0, 0.5, 0.02)) { G.as(CARVED, BASE); G.mould(a, b, -1.2, [[0.14, 0], [0.14, 1.62], [0.1, 1.7], [0, 1.72]], false) }
	for (let k = 1; k < K.LEN.length; k++) { G.as(CARVED, BASE); G.mould(K.on(k - 1, K.LEN[k - 1]) - 0.06, K.on(k, 0) + 0.08, -1.2, [[0.14, 0], [0.14, 1.62], [0.1, 1.7], [0, 1.72]], false) } // round the corners
	courses(G, K, low, 0.55, 3.98, 7, 0.07, 0.27)
	for (const h of low) { G.as(CARVED, TRIMS); bands(G, h, h.y1 - h.rise, [[0.2, 0.27, 0.11]]); scroll(G, h.x, h.y1 + 0.38, 0.22, 0.42, 0.2); for (const s of [-1, 1]) G.mould(...(s < 0 ? [h.x0 - 0.26, h.x0] : [h.x1, h.x1 + 0.26]), h.y1 - h.rise - 0.1, [[0.05, 0], [0.12, 0.03], [0.12, 0.09], [0.07, 0.12]]) }
	G.as(CARVED, TRIMS); G.mould(0, E, Y.frieze - 0.12, [[0, 0], [0.05, 0.02], [0.05, 0.07], [0.02, 0.1], [0, 0.1]], false)
	for (const h of low) if (K.LEN[h.side] > 6) { // a panel of linked rings over each arch
		const w = h.x1 - h.x0 + 0.1, a = h.x - w / 2, b = h.x + w / 2; G.as(CARVED, TRIMS); G.frame(a, b, Y.frieze + 0.07, Y.ledge - 0.09, [[0.05, 0], [0.05, 0.035], [0, 0.035], [-0.02, 0]], false); const n = Math.round(w / 0.17); if (G.fine) for (let i = 0; i < n; i++) G.geo(new THREE.TorusGeometry(0.078, 0.02, 4, 12).scale(0.92, 2.05, 1).translate(a + (i + 0.5) * w / n, (Y.frieze + Y.ledge) / 2, S + 0.012))
	}
	G.as(CARVED, TRIMS); G.mould(0, E, Y.ledge, [[0, 0], [0.05, 0.02], [0.07, 0.08], ...curve(0.1, 0.09, 0.24, 0.24, -1, 4), [0.3, 0.26], [0.3, 0.36], [0.26, 0.4], [0, 0.46]], false)
	if (G.fine) for (let x = 0.1; x < E - 0.1; x += 0.2) G.box(x, x + 0.1, Y.ledge + 0.03, Y.ledge + 0.12, S, S + 0.12)
}
export function room(G, x0, x1, deep, y1, ends = [1, 1]) { // a space behind an arch: floor, sides, ceiling. -> z of its back
	 const B = -deep; G.as(CARVED, BASE); G.box(x0, x1, -0.6, 0.06, B, S - 0.02); G.as(WALL, STONE); for (const [a, b] of [[x0, x0 + 0.16], [x1 - 0.16, x1]].filter((_, i) => ends[i])) G.box(a, b, -0.3, y1 + 0.1, B, -0.02); G.as(CARVED, STONE, 0.8); G.quad([x0, y1, B], [x1, y1, B], [x1, y1, -0.05], [x0, y1, -0.05], [0, -1, 0]); return B }
// the front wall's own back, as one sees it from under the arches: along wall k from d0 to d1, up to H, round the openings
export function innerWall(G, K, k, d0, d1, H = 4.25) {
	const z = -0.45, N = [0, 0, -1], n = G.fine ? 18 : 8, face = (a, b, y0, y1) => { if (b - a > 0.01) G.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], N) }, end = K.on(k, d1); let x = K.on(k, d0); G.as(WALL, STONE, 0.95)
	for (const h of K.ground.filter(h => h.side === k && h.x > x && h.x < end && ['way', 'corner', 'open', 'rail', 'grille'].includes(h.kind))) {
		face(x, h.x0, 0, H); x = h.x1; const r = (h.x1 - h.x0) / 2, A = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [h.x - Math.cos(a) * r, h.y1 - h.rise + Math.sin(a) * h.rise] })
		for (let i = 1; i < A.length; i++) G.quad([...A[i - 1], z], [...A[i], z], [A[i][0], H, z], [A[i - 1][0], H, z], N)
	}
	face(x, end, 0, H)
}
// a café's terrace L: { d0, d1, deep } behind the arches of wall k; back: the glazed arches at its back [d, width], tables [d, z].
// -> z of its back
export function terrace(G, K, shop, k, L, back, tables) {
	const x0 = K.on(k, L.d0), x1 = K.on(k, L.d1), B2 = room(G, x0, x1, L.deep, 4.25, L.ends), near = G.fine, low = K.ground.filter(h => h.side === k && h.x > x0 && h.x < x1)
	innerWall(G, K, k, L.d0, L.d1)
	// the back wall: arches of glass again
	G.as(WALL, STONE, 0.95); let x = x0; for (const [c, w] of [...back.map(([d, w]) => [K.on(k, d), w]), [x1 + 1, 2]]) { G.box(x, Math.min(x1, c - w / 2), 0, 4.25, B2, B2 + 0.2); x = c + w / 2 }
	for (const [d, w] of back) { const c = K.on(k, d), r = w / 2, y0 = 2.75, n = near ? 16 : 6, A = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [c - Math.cos(a) * r, y0 + Math.sin(a) * 0.85, B2 + 0.2] }); G.as(WALL, STONE, 0.95); sheet(G, A, A.map(p => [p[0], 4.25, p[2]]), [0, 0, 1]); shop(k, d - r, d + r, 0.08, 3.6, B2 + 0.08, 'food'); G.as(METAL, DARK); for (const e of [-r, -0.03, r - 0.06]) G.box(c + e, c + e + 0.06, 0.06, e === -0.03 ? 3.58 : 2.8, B2 + 0.08, B2 + 0.18); for (const y of [0.06, 2.45]) G.box(c - r, c + r, y, y + 0.07, B2 + 0.08, B2 + 0.18) }
	// a lamp in every bay, tables with chairs
	for (const h of low) { G.as(METAL, IRON); G.box(h.x - 0.01, h.x + 0.01, 3.62, 4.25, -L.deep / 2 - 0.01, -L.deep / 2 + 0.01); G.as(GLOWING, 0xf3d9a4); G.geo(new THREE.SphereGeometry(0.15, near ? 14 : 6, near ? 10 : 4).scale(1, 1.15, 1).translate(h.x, 3.48, -L.deep / 2)) }
	for (const [d, z] of tables) { const c = K.on(k, d); G.as(PAINTED, 0x5a3a22); G.geo(new THREE.CylinderGeometry(0.33, 0.33, 0.04, near ? 20 : 8).translate(c, 0.8, z)); G.as(METAL, IRON); G.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6).translate(c, 0.42, z)); G.geo(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 12).translate(c, 0.08, z)); for (const s of [-1, 1]) { const q = c + s * 0.6; G.as(PAINTED, 0x7b4a2a); G.box(q - 0.19, q + 0.19, 0.5, 0.54, z - 0.19, z + 0.19); G.box(q + s * 0.17 - 0.015, q + s * 0.17 + 0.015, 0.54, 0.96, z - 0.18, z + 0.18); if (near) for (const e of [-0.16, 0.16]) for (const f of [-0.16, 0.16]) G.box(q + e - 0.014, q + e + 0.014, 0.06, 0.5, z + f - 0.014, z + f + 0.014) } if (near) { G.as(PAINTED, 0xf0ece2); G.geo(lathe([[0.02, 0.82], [0.034, 0.82], [0.045, 0.89], [0.04, 0.89], [0.02, 0.83]], 10).translate(c + 0.1, 0, z + 0.08)); G.geo(new THREE.CylinderGeometry(0.075, 0.06, 0.012, 14).translate(c - 0.11, 0.828, z - 0.05)) } }
	for (const h of low) if (h.kind === 'rail') stoneRail(G, h.x0, h.x1, 0.05)
	return B2
}
export function storeys(G, K, up, panes) {
	const E = K.END, side = sides(K)
	courses(G, K, up, Y.f2 + 0.72, 9.18, 9, 0.045, 0.24); courses(G, K, up, Y.f3 + 0.62, 12.62, 7, 0.045, 0.22)
	up.forEach((o, i) => {
		joinery(G, panes, o, i + 3); const w = o.x1 - o.x0, two = o.f === 2, foot = two ? Y.f2 + 0.1 : Y.f3 + 0.14
		G.as(CARVED, TRIMS); if (o.arch) bands(G, o, o.y0, [[0.02, 0.13, 0.05], [0.13, 0.2, 0.085]]); else G.frame(o.x0, o.x1, o.y0, o.y1, [[0.2, 0], [0.2, 0.075], [0.13, 0.085], [0.12, 0.05], [0.02, 0.05], [0, 0]], true)
		if (o.arch) scroll(G, o.x, o.y1 + 0.3, 0.14, 0.34, 0.15)
		if (!o.door) { G.mould(o.x0 - 0.24, o.x1 + 0.24, o.y0 - 0.13, [[0, 0], [0.05, 0], [0.12, 0.05], [0.12, 0.11], [-0.16, 0.13]]); G.frame(o.x0 + 0.05, o.x1 - 0.05, foot + 0.12, o.y0 - 0.24, [[0.06, 0], [0.05, 0.04], [0, 0.04], [-0.03, 0]], false) }
		if (two && !o.arch) { // a straight hood on two carved blocks, a key between them
			const y = o.y1 + 0.2; for (const s of [-1, 1]) scroll(G, o.x + s * (w / 2 + 0.09), y + 0.34, 0.15, 0.36, 0.17); G.as(CARVED, TRIMS); for (let k = -1; k < 2; k++) G.box(o.x + k * 0.26 - 0.06, o.x + k * 0.26 + 0.06, y + 0.06, y + 0.3, S - 0.02, S + 0.09); G.mould(o.x0 - 0.26, o.x1 + 0.26, y + 0.33, [[0, 0], [0.1, 0.02], [0.13, 0.07], ...curve(0.15, 0.08, 0.27, 0.17, -1, 3), [0.27, 0.23], [0, 0.29]])
		}
	})
	G.as(CARVED, TRIMS); G.mould(0, E, 9.2, [[0, 0], [0.04, 0.01], [0.05, 0.07], [0.02, 0.1], [0.02, 0.32], [0.1, 0.36], [0.24, 0.42], [0.28, 0.44], [0.28, 0.53], [0.2, 0.57], [0, 0.62]], false)
	G.mould(0, E, 12.66, [[0, 0], [0.06, 0.02], [0.09, 0.08], [0.09, 0.13], [0, 0.17]], false)
	// brackets under the string course and, larger and in pairs, under the cornice
	for (let k = 0; k < K.LEN.length; k++) { const L = K.LEN[k], n = Math.round(L / 0.95); for (let i = 0; i < n; i++) scroll(G, side[k] + (i + 0.5) * L / n, 9.6, 0.15, 0.36, 0.2); const m = Math.round(L / 1.25); for (let i = 0; i < m; i++) for (const s of L < 6 ? [0] : [-0.16, 0.16]) scroll(G, side[k] + (i + 0.5) * L / m + s, Y.cornice + 0.1, 0.17, 0.62, 0.36) }
	G.as(CARVED, TRIMS); G.mould(0, E, Y.cornice + 0.08, [[0, 0], [0.4, 0.02], [0.42, 0.09], ...curve(0.44, 0.1, 0.6, 0.26, -1, 5), [0.66, 0.28], [0.66, 0.4], [0.62, 0.45], [0.1, 0.62], [0.1, 1.2], [0.14, 1.22], [0.14, 1.3], [-0.2, 1.32]], false)
}
export function downpipe(G, x, y1 = 13.5) { // it steps out over every ledge
	const near = G.fine; G.as(PAINTED, PIPE); G.geo(tube([[x, y1, S + 0.5], [x, y1 - 0.45, S + 0.14], [x, 9.95, S + 0.12], [x, 9.6, S + 0.38], [x, 9.15, S + 0.38], [x, 8.8, S + 0.12], [x, 5.9, S + 0.12], [x, 5.55, S + 0.4], [x, 5.05, S + 0.38], [x, 4.7, S + 0.17], [x, 0.35, S + 0.2], [x + 0.08, 0.1, S + 0.34]], 0.055, near ? 70 : 24, near ? 8 : 4)); if (near) for (const y of [1.6, 3.4, 7.2, 11.4]) G.geo(new THREE.TorusGeometry(0.062, 0.012, 4, 12).rotateX(Math.PI / 2).translate(x, y, S + 0.14)) }
export function spots(G, K, low) { // small floodlights on the piers
	const E = K.END; G.as(PAINTED, 0x6d6657); if (G.fine) for (const h of low) for (const x of [h.x0 - 0.42, ...(h.kind === 'market' ? [] : [h.x1 + 0.42])]) if (x > 0.2 && x < E - 0.5) { G.box(x - 0.13, x + 0.13, 3.72, 3.8, S + 0.06, S + 0.3) }
}
export function potted(G, x, z, k, hex = 0x24262a) { // a small round tree in a pot
	const near = G.fine; G.as(PAINTED, hex); G.geo(lathe([[0.02, 0], [0.19, 0], [0.26, 0.46], [0.29, 0.47], [0.29, 0.54], [0.22, 0.54]], near ? 18 : 7).translate(x, 0, z)); G.as(METAL, 0x5b4028); G.box(x - 0.02, x + 0.02, 0.5, 0.75, z - 0.02, z + 0.02); foliage(G, near ? 420 : 160, k, (a, b, c) => { const u = a * 6.283, v = Math.acos(2 * b - 1), r = 0.34 * Math.cbrt(0.35 + 0.65 * c); return [x + Math.cos(u) * Math.sin(v) * r, 1.02 + Math.cos(v) * r * 1.15, z + Math.sin(u) * Math.sin(v) * r] }, 0.05) }
