// More landmarks modelled by hand from photos (Wikimedia Commons), with the kit of statelyKit.mjs: the Taza Pir Mosque,
// the İsmailiyyə Palace, the Academy of Sciences, the National Library, the National Drama Theatre.
import * as THREE from 'three'
import { statelyKit, facing, bays, COURSED, PLAIN, PANE } from './statelyKit.mjs?v=2'

const middle = P => P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0])

// ---------- the Taza Pir Mosque ----------
// a square hall of honey stone under a broad low dome with gilt ribs; to the court three pointed arches, the middle one
// in a raised frame, between the square feet of two round minarets; gilt bulbs on every corner and buttress
export function tazaPir(P) {
	const K = statelyKit(83), S = 0xc6a871, T = 0xd9c08c, GOLD = 0xd39a2c, DEEP = 0x8c7346, WOOD = 0x4a2f1c, H = 13.4, c = middle(P)
	const ws = K.walls(P), front = facing(ws, 95), back = facing(ws, 275)
	const bulb = (p, y, k = 1) => { K.lathe(...p, [[0.5 * k, y], [0.5 * k, y + 1.5 * k], [0.72 * k, y + 1.65 * k], [0.72 * k, y + 1.85 * k], [0.45 * k, y + 1.95 * k]], T, { seg: 8 }); K.lathe(...p, [[0.45 * k, y + 1.9 * k], [0.66 * k, y + 2.3 * k], [0.6 * k, y + 2.7 * k], [0.25 * k, y + 3.15 * k], [0.06 * k, y + 3.4 * k], [0, y + 3.9 * k]], GOLD, { seg: 10 }) }
	const teeth = (w, a, b, y, z = 0) => { w.box(a, b, y, y + 0.35, z - 0.5, z + 0.1, T); for (const o of bays(a, b, 1.05)) { w.box(o.x - 0.3, o.x + 0.3, y + 0.35, y + 0.95, z - 0.4, z, T); w.gable(o.x, 0.6, y + 0.95, 0.35, z, 0.4, T) } }
	// a cornice of small pointed corbels
	const corbels = (w, a, b, y, z = 0) => { w.box(a, b, y + 0.75, y + 1.15, z, z + 0.55, T); w.box(a, b, y + 0.45, y + 0.75, z, z + 0.35, T); for (const o of bays(a, b, 0.62)) w.fine(o.x - 0.2, o.x + 0.2, y, y + 0.45, z, z + 0.3, T); w.box(a, b, y - 0.75, y - 0.55, z, z + 0.14, T) }
	for (const w of ws) {
		if (w === front) continue
		const n = w === back ? 5 : 6, B = bays(1.6, w.L - 1.6, (w.L - 3.2) / n), open = []
		for (const o of B) open.push({ x: o.x, y: 1.6, w: 1.1, h: 2.1, k: 'point', frame: 0.2, trim: T, bars: [2, 3] }, { x: o.x, y: 6, w: 1.5, h: 4, k: 'point', frame: 0.28, trim: T, bars: [3, 5] })
		w.skin(0, w.L, 0, H, open, S, { bar: WOOD }); w.box(0, w.L, 0, 1, 0, 0.3, T, COURSED); w.box(0, w.L, 4.6, 4.85, 0, 0.15, T); corbels(w, 0, w.L, H - 1.2); teeth(w, 0, w.L, H)
		for (const x of [0.8, ...B.slice(1).map(o => o.a), w.L - 0.8]) { w.box(x - 0.5, x + 0.5, 0, H - 0.3, 0, w === back ? 0.7 : 0.35, S); if (w === back || x < 1 || x > w.L - 1) bulb(w.at(x, 0), H - 0.2, 0.95) }
	}
	{ // the front: tower feet stand 2 m out, a porch of three arches between them
		const w = front, L = w.L, F = 7.2, z = 2, M = L / 2
		for (const [a, b] of [[0, F], [L - F, L]]) {
			const p = [w.at(a, z), w.at(b, z), w.at(b, z - F), w.at(a, z - F)]
			for (const q of K.walls(p)) { q.skin(0, F, 0, H + 0.6, [{ x: F / 2, y: 2.2, w: 0.7, h: 1.6, k: 'point', frame: 0.16, trim: T, bars: [1, 1] }, { x: F / 2, y: 6, w: 0.7, h: 1.6, k: 'point', frame: 0.16, trim: T, bars: [1, 1] }, { x: F / 2, y: 9.4, w: 0.7, h: 1.4, k: 'point', frame: 0.16, trim: T, bars: [1, 1] }], S); q.box(0, F, 0, 1, 0, 0.25, T, COURSED); corbels(q, 0, F, H - 0.7) }
			K.slab(p, H + 0.4, H + 0.7, T)
			// the minaret: a tapering shaft, corbels opening to a round balcony, a drum, a ribbed gilt cap
			const o = w.at((a + b) / 2, z - F / 2)
			K.lathe(...o, [[2.35, H + 0.6], [2.35, H + 1.2], [2.05, H + 1.6], [1.75, 25], [1.8, 25.3], [2.05, 25.7], [2.05, 26], [2.35, 26.4], [2.35, 26.7], [2.65, 27.1], [2.65, 27.5], [1.4, 27.55]], S, { seg: 24 })
			for (let i = 0; i < 20; i++) { const t = i * Math.PI / 10; K.lathe(o[0] + 2.55 * Math.sin(t), o[1] - 2.55 * Math.cos(t), [[0.06, 27.5], [0.06, 28.5]], DEEP, { seg: 4, list: K.small }) }
			K.lathe(...o, [[2.62, 28.45], [2.62, 28.6], [2.48, 28.6], [2.48, 28.45], [2.62, 28.45]], DEEP, { seg: 20 })
			for (const [i, y, h] of [[0, 17, 1], [2, 20.5, 1], [4, 23, 1]]) { const v = K.gon(...o, 2.12 - (y - 15) * 0.03, 6, i); K.plane(v[1], v[0]).panel(0.75, 1.15, y, y + h, 0.06, 0x3a3226) }
			K.lathe(...o, [[1.35, 27.5], [1.3, 30], [1.6, 30.2], [1.6, 30.5], [1.35, 30.6]], T, { seg: 16 }); for (const q of K.walls(K.gon(...o, 1.42, 8, i0(a)))) q.panel(q.L * 0.25, q.L * 0.75, 28, 29.6, 0.02, 0x3a3226)
			K.lathe(...o, [[1.4, 30.5], [1.62, 31.1], [1.5, 31.9], [1, 32.6], [0.35, 33], [0.12, 33.3], [0.2, 33.6], [0.05, 33.9], [0, 34.8]], GOLD, { seg: 16 })
			for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6, r = [Math.sin(t), -Math.cos(t)]; K.lathe(o[0] + r[0] * 1.5, o[1] + r[1] * 1.5, [[0.12, 30.6], [0.14, 31.6], [0, 32.1]], T, { seg: 4, list: K.small }) }
		}
		const a = F, b = L - F, m0 = M - 3.7, m1 = M + 3.7, z1 = 1.6
		const side = (p, q) => {
			const x = (p + q) / 2, W = q - p - 0.9
			w.skin(p, q, 0, H, [{ x, y: 0.9, w: W, h: 8.6, k: 'point', glass: 0, frame: 0.3, trim: T }], S, { z: z1, t: 0.7 }); w.box(x - W / 2, x + W / 2, 0.9, 3.4, z1 - 0.6, z1 - 0.25, T); w.fine(x - W / 2 + 0.3, x + W / 2 - 0.3, 1.3, 3, z1 - 0.25, z1 - 0.18, S)
			corbels(w, p, q, H - 1.2, z1); teeth(w, p, q, H, z1)
		}
		side(a, m0); side(m1, b)
		w.skin(m0, m1, 0, 16, [{ x: M, y: 0.9, w: 4.7, h: 9.6, k: 'point', glass: 0, frame: 0.4, d: 0.25, trim: T }], S, { z: z1 + 0.7, t: 1.4 })
		for (const x of [m0 + 0.35, m1 - 0.35]) { w.box(x - 0.35, x + 0.35, 0, 14.6, z1 + 0.7, z1 + 0.95, T); bulb(w.at(x, z1 + 0.3), 16.2, 0.85) }
		w.box(m0 + 0.9, m1 - 0.9, 11.1, 12.2, z1 + 0.7, z1 + 0.82, T); for (const o of bays(m0 + 1, m1 - 1, 0.9)) w.put(K.disc(0.32).translate(o.x, 11.65, z1 + 0.85), S, PLAIN, 0, 0, K.small)
		corbels(w, m0, m1, 13.2, z1 + 0.7); w.box(m0 - 0.2, m1 + 0.2, 14.4, 14.8, z1 - 0.7, z1 + 1.3, T)
		for (const o of bays(m0 + 0.8, m1 - 0.8, 1.1)) { w.box(o.a - 0.12, o.a + 0.12, 14.8, 16, z1 + 0.7, z1 + 0.85, T) } w.box(m0, m1, 16, 16.35, z1 - 0.7, z1 + 1, T); w.gable(M, 2.6, 16.35, 0.8, z1 + 0.8, 0.5, T)
		// the porch inside, its door, the steps
		w.skin(a, b, 0.9, H, [{ x: M, y: 0.95, w: 2.4, h: 4.6, k: 'point', door: true, glass: WOOD, frame: 0.35, trim: T }, ...[(a + m0) / 2, (m1 + b) / 2].map(x => ({ x, y: 3.6, w: 1.2, h: 3, k: 'point', frame: 0.2, trim: T, bars: [2, 3] }))], DEEP, { z: -1.6 })
		w.box(a, b, 0, 0.9, -1.8, z1 + 0.7, T); w.box(a, b, H - 0.6, H, -1.8, z1, S); for (let k = 0; k < 5; k++) w.box(m0 - 0.6 + k * 0.2, m1 + 0.6 - k * 0.2, 0, 0.18 * (k + 1), z1 + 0.7, z1 + 3.2 - k * 0.42, 0xb3a07a)
	}
	K.slab(P, H - 0.5, H - 0.1, 0xb9a57c)
	// the dome: a low drum of small arched windows framed in gilt, then twelve panels parted by gilt ribs
	const R = 10
	for (const w of K.walls(K.gon(...c, R, 24, 0.13))) { const M = w.L / 2; w.skin(0, w.L, H - 0.3, 16.6, [{ x: M, y: 14.2, w: 1, h: 1.9, k: 'round', frame: 0, bars: [1, 2] }], S, { t: 0.4 }); w.ring({ x: M, y: 14.2, w: 1, h: 1.9, k: 'round' }, 0.24, 0, 0.16, GOLD); w.box(-0.1, 0.1, H, 16.6, 0, 0.18, T); w.box(-0.05, w.L + 0.05, 16.4, 16.9, -0.2, 0.3, T) }
	const prof = Array.from({ length: 13 }, (_, i) => { const t = i / 12 * Math.PI / 2; return [Math.max(0.35, 9.7 * Math.cos(t)), 16.8 + 6.6 * Math.sin(t)] })
	K.lathe(...c, prof, S, { seg: 48 })
	for (let i = 0; i < 12; i++) {
		const t = i * Math.PI / 6 + 0.13, w = K.plane(c, [c[0] + Math.sin(t), c[1] - Math.cos(t)]) // x: out from the middle
		for (let k = 0; k < 12; k++) { const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], S1 = new THREE.Shape([[r0, y0 - 0.1], [r0 + 0.14, y0 + 0.1], [r1 + 0.1, y1 + 0.16], [r1, y1 - 0.1]].map(v => new THREE.Vector2(...v))); w.put(new THREE.ExtrudeGeometry(S1, { depth: 0.34, bevelEnabled: false }).translate(0, 0, -0.17), GOLD) }
		const u = t + Math.PI / 12, [r, y] = prof[3], e = [Math.sin(u), -Math.cos(u)]; const g = new THREE.TorusGeometry(0.75, 0.13, 5, 14).scale(0.8, 1.25, 1).rotateX(-0.62).translate(0, y, r + 0.12); g.rotateY(Math.atan2(e[0], e[1])).translate(c[0], 0, c[1]); K.add(g, GOLD)
	}
	K.lathe(...c, [[1.5, 23.2], [1.5, 23.45], [0.6, 23.7], [0.3, 24.1], [0.55, 24.5], [0.2, 24.9], [0.08, 25.2], [0.05, 26.6], [0, 26.7]], GOLD, { seg: 14 })
	return K
}
const i0 = a => (a ? 0.2 : 0)

// a figure on a loggia's rail: a robe, a head
function statue(K, [x, z], y, C = 0xefe9da) {
	K.lathe(x, z, [[0.42, y], [0.4, y + 0.9], [0.44, y + 1.5], [0.36, y + 1.8], [0.13, y + 1.95], [0.12, y + 2.05], [0.2, y + 2.15], [0.2, y + 2.35], [0.1, y + 2.5], [0, y + 2.52]], C, { seg: 8 })
}
const LATTICE = 12 // sightDetail.mjs's carved stars: the middle along the wall, the cell

// raised block letters, five dots by seven (a row of dots to a hex pair, from the top): `text` from x0 to x1, its foot at y
const LETTERS = { A: '0e11111f111111', B: '1e11111e11111e', C: '0f10101010100f', D: '1e11111111111e', E: '1f10101e10101f', Ə: '1e01011f11110e', I: '04040404040404', İ: '04000404040404', K: '11121418141211', L: '1010101010101f', M: '111b1515111111', N: '11191915131311', Ö: '0a000e1111110e', R: '1e11111e141211', S: '0f10100e01011e', T: '1f040404040404', V: '111111110a0a04', Y: '11110a04040404', Z: '1f01020408101f' }
function letters(w, text, x0, x1, y, z, hex) {
	const s = (x1 - x0) / (text.length * 6 - 1)
	;[...text].forEach((c, i) => {
		for (let r = 0; LETTERS[c] && r < 7; r++) {
			const row = parseInt(LETTERS[c].slice(r * 2, r * 2 + 2), 16), on = k => k < 5 && row >> (4 - k) & 1
			for (let k = 0; k < 5; k++) if (on(k)) { const from = k; while (on(k + 1)) k++; w.fine(x0 + (i * 6 + from) * s, x0 + (i * 6 + k + 1) * s, y + (6 - r) * s, y + (7 - r) * s, z, z + 0.1, hex) }
		}
	})
}

// ---------- the İsmailiyyə Palace ----------
// Venetian Gothic of golden stone: over a ground floor of round arches seven tall lights under pierced roundels, at each
// end a pavilion with one great window under red mosaic, twisted columns, stepped gables and slate spires. The long
// plain wing behind it came later.
export function ismailiyya(P) {
	const K = statelyKit(61), S = 0xc49a5e, T = 0xdcbd86, RED = 0x9c4a3c, PALE = 0xe6d6b4, SLATE = 0x6d8494, WOOD = 0x3a2a1c, H = 17.4
	const ws0 = K.walls(P), main = facing(ws0.filter(w => w.L > 30), 335), side = facing(ws0.filter(w => w.L < 17 && w.L > 14), 241)
	const A = main.at(main.L), B = main.at(0), C = side.at(side.L), e = [C[0] - A[0], C[1] - A[1]], D = [B[0] + e[0], B[1] + e[1]] // the palace proper: a slice along the street
	const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1
	const after = P.findIndex(p => near(p, B)) + 1 // round the outline from the palace's corner on, or the walls cross
	const wing = [D, ...[...P.slice(after), ...P.slice(0, after)].filter(p => ![A, B, C].some(q => near(p, q))), C]
	const twist = (p, y0, y1, r) => { // a rope of stone
		const n = Math.round((y1 - y0) / 0.5), s = (y1 - y0) / n, prof = []
		for (let i = 0; i < n; i++) prof.push([r * 0.86, y0 + s * i], [r * 1.12, y0 + s * (i + 0.5)])
		K.lathe(...p, [...prof, [r, y1], [r * 1.7, y1 + 0.35], [r * 1.7, y1 + 0.55]], T, { seg: 8 }); K.lathe(...p, [[r * 1.7, y0 - 0.5], [r * 1.5, y0 - 0.2], [r, y0]], T, { seg: 8 })
	}
	const spire = p => {
		K.lathe(...p, [[0.3, H - 1.4], [0.95, H - 0.4], [0.95, H + 0.3], [0.62, H + 0.4], [0.62, H + 2], [0.9, H + 2.2], [0.9, H + 2.4]], T, { seg: 8 })
		for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; K.lathe(p[0] + 0.72 * Math.sin(t), p[1] - 0.72 * Math.cos(t), [[0.1, H + 0.4], [0.1, H + 2.1]], PALE, { seg: 4, list: K.small }) }
		K.lathe(...p, [[0.66, H + 2.4], [0.36, H + 4], [0.06, H + 6], [0, H + 6.5]], SLATE, { seg: 8 })
	}
	const crest = (w, a, b) => { for (const o of bays(a, b, 1.75)) { const x = o.x; w.box(x - 0.55, x + 0.55, H, H + 0.8, -0.35, 0.15, T); w.box(x - 0.38, x + 0.38, H + 0.8, H + 1.4, -0.3, 0.1, T); w.gable(x, 0.7, H + 1.4, 0.55, 0.05, 0.3, T); w.fine(x - 0.08, x + 0.08, H + 1.9, H + 2.25, -0.18, -0.02, T); w.fine(o.b - 0.12, o.b + 0.12, H, H + 0.55, -0.3, 0.05, T) } }
	const cornice = (w, a, b) => { w.box(a, b, H - 0.35, H, -0.4, 0.55, T); w.box(a, b, H - 0.7, H - 0.35, 0, 0.32, T); for (const o of bays(a, b, 0.6)) w.fine(o.x - 0.14, o.x + 0.14, H - 1.05, H - 0.7, 0, 0.3, T) }
	const star = (w, x, y, r, z) => { w.put(new THREE.CylinderGeometry(r, r, 0.14, 18).rotateX(Math.PI / 2).translate(x, y, z), RED); w.put(new THREE.TorusGeometry(r, r * 0.16, 5, 18).translate(x, y, z + 0.06), T); w.put(new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.2, 14).rotateX(Math.PI / 2).translate(x, y, z), PALE, PLAIN, 0, 0, K.small); w.put(new THREE.CylinderGeometry(r * 0.36, r * 0.36, 0.26, 5).rotateX(Math.PI / 2).translate(x, y, z), RED, PLAIN, 0, 0, K.small) }
	// red mosaic: a field with rows of pale roundels
	const mosaic = (w, x0, x1, y0, y1, z) => { w.box(x0, x1, y0, y1, 0, z, RED); const r = Math.min(0.42, (y1 - y0) * 0.36), n = Math.max(1, Math.round((y1 - y0) / 1)); for (let j = 0; j < n; j++) for (const o of bays(x0 + 0.1, x1 - 0.1, 0.95)) w.put(new THREE.TorusGeometry(r * 0.72, r * 0.24, 4, 10).translate(o.x, y0 + (y1 - y0) * (j + 0.5) / n, z), PALE, PLAIN, 0, 0, K.small) }
	const tracery = (w, x, y, W, h, z) => { w.fine(x - 0.07, x + 0.07, y, y + h * 0.66, z, z + 0.14, T); for (const s of [-1, 1]) w.ring({ x: x + s * W * 0.25, y, w: W * 0.36, h: h * 0.72, k: 'point' }, 0.08, z, 0.12, T); w.put(new THREE.TorusGeometry(W * 0.15, 0.07, 4, 12).translate(x, y + h * 0.8, z + 0.08), T, PLAIN, 0, 0, K.small) }
	const great = (w, x) => { // a pavilion's window, its balcony, its mosaic; the opening itself is in the skin
		tracery(w, x, 8.3, 2.1, 5.1, -0.62); for (const [e0, z] of [[0.3, 0.12], [0.62, 0.3]]) w.ring({ x, y: 8.3, w: 2.1, h: 5.1, k: 'ogee' }, e0, 0, z, e0 < 0.5 ? T : S)
		for (const s of [-1, 1]) { w.cyl(x + s * 1.6, 8.2, 11.1, 0.17, 0.17, 0.35, T, 8); w.box(x + s * 1.6 - 0.3, x + s * 1.6 + 0.3, 11.1, 11.5, 0, 0.62, T) }
		w.balustrade(x - 1.7, x + 1.7, 7.3, T, { z: 0.75, h: 1, bay: 3.4 }); w.box(x - 1.75, x + 1.75, 7, 7.3, 0, 0.8, T)
		mosaic(w, x - 2.05, x - 1.35, 12.9, 15.2, 0.1); mosaic(w, x + 1.35, x + 2.05, 12.9, 15.2, 0.1); mosaic(w, x - 1.35, x + 1.35, 14.3, 15.2, 0.1)
		for (const [a, b, c, d] of [[-2.3, -2.05, 7.3, 15.45], [2.05, 2.3, 7.3, 15.45], [-2.3, 2.3, 15.2, 15.45]]) w.box(x + a, x + b, c, d, 0, 0.2, T)
	}
	const arch = (x, W = 3, h = 5.1) => ({ x, y: 0.5, w: W, h, k: 'round', frame: 0.42, d: 0.22, trim: T, bars: [3, 3] })
	const hall = x => ({ x, y: 8.3, w: 2.1, h: 5.1, k: 'ogee', frame: 0, bars: [2, 4], glass: 0x46505a })
	const belt = (w, a, b) => { w.box(a, b, 0, 0.6, 0, 0.35, S, COURSED); w.box(a, b, 6.2, 6.5, 0, 0.35, T); w.box(a, b, 6.75, 7, 0, 0.5, T); for (const o of bays(a, b, 0.55)) w.fine(o.x - 0.13, o.x + 0.13, 6.5, 6.75, 0, 0.3, T) }
	{
		const w = main, L = w.L, E = 8.2, M = L / 2, lights = bays(E + 0.7, L - E - 0.7, 3.5), low = [E + 4.7, L - E - 4.7]
		w.skin(0, L, 0, H, [arch(E / 2), arch(L - E / 2), ...low.map(x => arch(x, 3.6, 5.3)), { x: M, y: 0.5, w: 2.3, h: 5, k: 'round', door: true, glass: WOOD, frame: 0.6, d: 0.5, trim: T }, hall(E / 2), hall(L - E / 2),
			...lights.map(o => ({ x: o.x, y: 8.2, w: 2.55, h: 4.6, k: 'ogee', frame: 0.18, d: 0.12, trim: T, bars: [3, 4], glass: 0x46505a })), ...lights.map(o => ({ x: o.x, y: 13.15, w: 1.9, h: 1.9, k: 'disc', frame: 0.26, d: 0.2, trim: T, bars: [1, 1], glass: 0x46505a }))], S, { t: 0.7, bar: T })
		belt(w, 0, L); cornice(w, 0, L); crest(w, E + 0.4, L - E - 0.4); great(w, E / 2); great(w, L - E / 2)
		w.balustrade(E + 0.7, L - E - 0.7, 7.05, T, { z: 0.35, h: 1.05, bay: lights[0].s })
		for (const o of [...lights.map(q => q.a), lights.at(-1).b]) { w.column(Math.min(Math.max(o, E + 0.9), L - E - 0.9), 8.1, 11.2, 0.27, 0.15, T, 10) }
		for (const o of lights) for (let i = 0; i < 4; i++) w.put(new THREE.TorusGeometry(0.33, 0.07, 4, 10).translate(o.x + 0.43 * Math.cos(i * Math.PI / 2), 14.1 + 0.43 * Math.sin(i * Math.PI / 2), -0.5), T, PLAIN, 0, 0, K.small)
		w.box(E + 0.7, L - E - 0.7, 15.45, 16.3, 0, 0.12, RED); letters(w, 'AZƏRBAYCAN MİLLİ ELMLƏR AKADEMİYASI', M - 10, M + 10, 15.53, 0.12, 0xe0b04a)
		w.box(M - 2.4, M - 1.9, 0, 3.6, 0, 0.8, T); w.box(M + 1.9, M + 2.4, 0, 3.6, 0, 0.8, T); w.ring({ x: M, y: 0.6, w: 3.4, h: 5.6, k: 'round' }, 0.35, 0, 0.6, S)
		for (const x of [M - 2.9, M + 2.9]) { w.box(x - 0.45, x + 0.45, 4.2, 5.7, 0, 0.3, T); w.gable(x, 0.9, 5.7, 0.4, 0.3, 0.3, T) }
		for (const [x, k] of [[E / 2, 1], [L - E / 2, 1]]) { mosaic(w, x - 3, x + 3, 15.7, 16.3, 0.12); for (const s of [-1, 1]) star(w, x + s * 2.7, 4.9, 0.62, 0.14) }
		// the stepped gables
		for (const x of [E / 2, L - E / 2]) { for (const [a, y0, y1] of [[2.9, H, H + 1.3], [2.1, H + 1.3, H + 2.4], [1.2, H + 2.4, H + 3.5], [0.6, H + 3.5, H + 4.6]]) w.box(x - a, x + a, y0, y1, -0.6, 0.15, S); w.ring({ x, y: H + 0.2, w: 2.4, h: 1.7, k: 'round' }, 0.25, 0.15, 0.15, T); w.gable(x, 1.4, H + 4.6, 0.8, 0.1, 0.6, T); for (const [a, y] of [[2.5, H + 1.3], [1.65, H + 2.4], [0.9, H + 3.5]]) for (const s of [-1, 1]) { w.box(x + s * a - 0.22, x + s * a + 0.22, y, y + 0.5, -0.5, 0.1, T); w.gable(x + s * a, 0.44, y + 0.5, 0.4, 0, 0.4, T) } w.put(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 12).rotateX(Math.PI / 2).translate(x, H + 2.8, 0.17), 0x3a3226) }
		for (const x of [0, E, L - E, L]) { const p = w.at(x, x === 0 || x === L ? 0 : 0.3); twist(p, 7.6, H - 1.8, 0.3); spire(p) }
	}
	{
		const w = side, L = w.L, x1 = L * 0.27, x2 = L * 0.71
		w.skin(0, L, 0, H, [arch(x1), arch(x2), hall(x1), hall(x2)], S, { t: 0.7, bar: T }); belt(w, 0, L); cornice(w, 0, L); crest(w, 0.9, L - 0.9); great(w, x1); great(w, x2)
		for (const x of [x1, x2]) mosaic(w, x - 2.8, x + 2.8, 15.7, 16.3, 0.12); for (const x of [0.9, L / 2, L - 0.9]) star(w, x, 4.9, 0.6, 0.14); spire(w.at(x1 > L / 2 ? 0 : L, 0)); twist(w.at(L, 0), 7.6, H - 1.8, 0.3); w.box(L * 0.49 - 0.3, L * 0.49 + 0.3, 7, H - 0.7, 0, 0.2, S)
	}
	{ const w = K.plane(D, B); w.skin(0, w.L, 0, H, [hall(w.L * 0.72)], 0xa9835a, { t: 0.6, bar: T }); w.box(0, w.L, H - 0.3, H, 0, 0.2, T); K.plane(C, D).skin(0, main.L, 12, H, [], S) }
	{ // the roof, 4 cm inside the walls: flush with them its edge and the back wall would fight for the same plane
		const R = [A, B, D, C], c = [0, 1].map(k => (A[k] + B[k] + C[k] + D[k]) / 4)
		K.slab(R.map(p => { const l = Math.hypot(p[0] - c[0], p[1] - c[1]), q = 1 - 0.08 / l; return [c[0] + (p[0] - c[0]) * q, c[1] + (p[1] - c[1]) * q] }), H - 0.4, H - 0.05, 0x9a8a70)
	}
	for (const w of K.walls(wing)) {
		if (near(w.at(0), C) && near(w.at(w.L), D) || near(w.at(0), D) && near(w.at(w.L), C)) continue
		const B2 = w.L > 5 ? bays(0.6, w.L - 0.6, 2.9) : []
		w.skin(0, w.L, 0, 15.6, B2.flatMap(o => [{ x: o.x, y: 1.2, w: 1.5, h: 2.8, k: 'round', frame: 0.2, trim: T }, { x: o.x, y: 6.9, w: 1.4, h: 2.6, k: 'round', frame: 0.18, trim: T, sill: true }, { x: o.x, y: 11.4, w: 1.4, h: 2.3, frame: 0.18, trim: T, sill: true }]), S)
		w.box(0, w.L, 0, 0.7, 0, 0.25, S, COURSED); w.box(0, w.L, 5.4, 5.7, 0, 0.3, T); w.cornice(0, w.L, 14.7, 0.9, 0.6, T)
	}
	K.slab(wing, 15.2, 15.5, 0x9a8a70)
	return K
}

// ---------- the Academy of Sciences ----------
// a nine-storey block of pale stone with battlemented towers on its corners; on the long sides a loggia of five pointed
// arches on porphyry columns with gilt capitals, tall arched lights in pairs above, lower wings either side
export function academy(P) {
	const K = statelyKit(47), S = 0xd2bd94, T = 0xe6d6b2, PORPHYRY = 0x5e3a38, GOLD = 0xc79a45, H = 20, C = 36
	const ws = K.walls(P), east = facing(ws.filter(w => w.L > 80), 94)
	for (const w of ws) { // the wings
		const B = w.L > 6 ? bays(0.8, w.L - 0.8, 3.3) : [], mid = w.L > 80 ? w.L / 2 : -99
		const parts = mid > 0 ? [[0, mid - 21], [mid + 21, w.L]] : [[0, w.L]]
		for (const [x0, x1] of parts) w.skin(x0, x1, 0, H, B.filter(o => o.x > x0 + 1 && o.x < x1 - 1 && Math.abs(o.x - mid) > 22.5).flatMap(o => [{ x: o.x, y: 1.8, w: 1.5, h: 2.4 }, { x: o.x, y: 5.6, w: 1.5, h: 2.2 }, { x: o.x, y: 9.2, w: 1.5, h: 2.2 }, { x: o.x, y: 12.6, w: 1.5, h: 4.6, k: 'point', bars: [2, 5] }].map(q => ({ frame: 0.18, trim: T, sill: q.y < 12, bars: [2, 2], ...q }))), S)
		for (const [x0, x1] of parts) w.box(x0, x1, 0, 1, 0, 0.4, 0xb79f78, COURSED)
		for (const [x0, x1] of parts) w.box(x0, x1, 5, 5.25, 0, 0.2, T)
		for (const [x0, x1] of parts) { w.cornice(x0, x1, H - 1.1, 1.1, 0.8, T, { gap: 0.9 }); w.box(x0, x1, H, H + 0.45, -0.5, -0.1, T) }
		for (const o of bays(0.4, w.L - 0.4, 3.3)) if (Math.abs(o.a - mid) > 21) { w.box(o.a - 0.2, o.a + 0.2, H, H + 0.9, -0.5, -0.1, T); w.gable(o.a, 0.4, H + 0.9, 0.9, -0.1, 0.4, T) }
	}
	K.slab(P, H - 0.4, H - 0.05, 0xa89a80)
	// the core: across the bar of the H, its fronts a little before the wings
	const m = east.L / 2, W = 43, depth = 70
	const q = [east.at(m - W / 2, 0.9), east.at(m + W / 2, 0.9), east.at(m + W / 2, -depth), east.at(m - W / 2, -depth)]
	const tw = 9, corners = K.walls(q)
	for (const w of corners) {
		const front = w.L < 50, a = tw, b = w.L - tw, up = front ? bays(a + 0.4, b - 0.4, (b - a - 0.8) / 7) : bays(a + 0.4, b - 0.4, 3.7), y0 = front ? 0 : H - 1
		const pair = o => [-1, 1].map(s => o.x + s * o.s * 0.235), ww = up[0].s * 0.34
		const open = up.flatMap(o => pair(o).flatMap(x => [...(front ? [15.2, 18.7, 22.2] : [20.4, 23.2]).map(y => ({ x, y, w: ww, h: 2, frame: 0.1, trim: T, bars: [2, 2] })), { x, y: 25.6, w: ww, h: 6.2, k: 'point', frame: 0.14, trim: T, bars: [2, 6] }, { x, y: 33, w: 0.7, h: 0.8, frame: 0, bars: [1, 1] }]))
		const five = front ? bays(a + 0.3, b - 0.3, 4.9) : []
		w.skin(a, b, y0, C, [...open, ...five.map(o => ({ x: o.x, y: 0.8, w: 3.6, h: 11.6, k: 'point', glass: 0, frame: 0.5, d: 0.3, trim: T }))], S, { t: 0.6 })
		for (const o of up) w.box(o.a - 0.22, o.a + 0.22, front ? 14.8 : 20, 34.4, 0, 0.4, T); w.box(b - 0.62, b - 0.18, front ? 14.8 : 20, 34.4, 0, 0.4, T)
		for (const o of up) w.box(o.x - 0.12, o.x + 0.12, front ? 15 : 20, 32.4, 0, 0.18, T)
		w.box(a, b, 32.4, 32.7, 0, 0.3, T); w.cornice(a, b, C - 1.3, 1.3, 0.9, T, { gap: 0.8 }); w.box(a, b, C, C + 0.9, -0.5, 0, S)
		for (const o of bays(a + 1, b - 1, 4.6)) { w.box(o.x - 0.28, o.x + 0.28, C + 0.9, C + 1.7, -0.5, 0.05, T); w.gable(o.x, 0.56, C + 1.7, 2, 0, 0.5, T) }
		if (!front) continue
		// the loggia
		w.box(a, b, 13.6, 14, 0, 0.6, T); w.box(a, b, 14, 14.6, 0, 0.9, T); for (const o of bays(a, b, 0.8)) w.fine(o.x - 0.2, o.x + 0.2, 13.2, 13.6, 0, 0.5, T)
		for (const x of [...five.map(o => o.a), five.at(-1).b]) { const c = Math.min(Math.max(x, a + 0.1), b - 0.1); w.box(c - 0.85, c + 0.85, 0, 1.6, -0.6, 1.2, T); w.cyl(c, 1.6, 7.7, 0.66, 0.6, 0.35, PORPHYRY, 16); w.box(c - 0.8, c + 0.8, 7.7, 7.95, -0.45, 1.15, GOLD); w.box(c - 0.68, c + 0.68, 7.95, 8.5, -0.33, 1.03, GOLD); w.box(c - 0.85, c + 0.85, 8.5, 8.8, -0.5, 1.2, GOLD) }
		w.skin(a, b, 0.8, 13.6, five.flatMap(o => [{ x: o.x, y: 1, w: 2.4, h: 3.2, door: true, glass: 0x4a2f1c, frame: 0.3, trim: T }, { x: o.x, y: 5.6, w: 1.9, h: 4.8, k: 'point', frame: 0.24, trim: T, bars: [2, 5] }]), 0xbda77f, { z: -4.2 })
		w.box(a, b, 0, 0.8, -4.2, 1.6, T); w.box(a, b, 13, 13.5, -4.2, 0, S); for (let i = 0; i < 5; i++) w.box(a - 1 + i * 0.2, b + 1 - i * 0.2, 0, 0.16 * (i + 1), 1.6, 4.4 - i * 0.5, 0xb9ab8c)
	}
	K.slab(q, C - 0.5, C - 0.1, 0xa89a80)
	for (const [i, w] of corners.entries()) { // a tower on each corner, stepping in at the wings' roofs and at its crown
		const v = corners[(i + 3) % 4], o = w.at(0), ux = [w.at(1)[0] - o[0], w.at(1)[1] - o[1]], uz = [w.at(0, -1)[0] - o[0], w.at(0, -1)[1] - o[1]]
		const sq = (g0, g1) => [[g0, g0], [g1, g0], [g1, g1], [g0, g1]].map(([x, z]) => [o[0] + ux[0] * x + uz[0] * z, o[1] + ux[1] * x + uz[1] * z])
		for (const r of K.walls(sq(-0.8, tw + 0.2))) { r.skin(0, r.L, 0, 21.4, [], S); r.box(0, r.L, 0, 1.1, 0, 0.3, 0xb79f78, COURSED); r.cornice(0, r.L, 20.6, 0.8, 0.5, T); r.box(0, r.L, 13.9, 14.5, 0, 0.4, T) }
		K.slab(sq(-0.8, tw + 0.2), 21, 21.4, T)
		for (const r of K.walls(sq(-0.1, tw))) {
			r.skin(0, r.L, 21, 43, bays(0.5, r.L - 0.5, 2).map(b => ({ x: b.x, y: 38.6, w: 1.1, h: 2.6, k: 'point', frame: 0.18, trim: T, bars: [1, 2] })), S); r.box(0, r.L, 36.6, 37, 0, 0.35, T); r.box(0, r.L, 37.4, 37.6, 0, 0.18, T); r.cornice(0, r.L, 42.2, 0.9, 0.6, T)
			for (const b of bays(0.1, r.L - 0.1, 2.2)) { r.box(b.a - 0.05, b.a + 0.5, 43.1, 44.2, -0.5, 0.1, T); r.gable(b.a + 0.22, 0.55, 44.2, 1.5, 0.05, 0.5, T) } r.box(0, r.L, 43.1, 43.6, -0.4, 0, T)
		}
		K.slab(sq(-0.1, tw), 42.6, 43, 0xa89a80)
	}
	return K
}

// ---------- the National Library ----------
// a tall portico of three pointed arches over a flight of steps, a gallery of small arches along its top; beside it a
// corner pavilion with a loggia, and a wing of arches with poets and scientists standing in them
export function nationalLibrary(P) {
	const K = statelyKit(29), S = 0xcdb48a, T = 0xe3d2ac, DARK = 0x84705a, WOOD = 0x4a2f1c, H = 16
	// The front is to Khagani street and the garden (south): an end pavilion, seven arches, the portico, a corner pavilion
	// whose loggia turns to the east; to Nizami street an arcade and another corner loggia.
	const ws = K.walls(P), bearing = w => { const o = w.at(0), n = w.at(0, 1); return Math.atan2(n[0] - o[0], o[1] - n[1]) * 180 / Math.PI }
	const south = ws.find(w => w.L > 70), part = (x0, x1) => K.plane(south.at(x0), south.at(x1)), mid = part(35.5, south.L - 10)
	const base = w => { w.box(0, w.L, 0, 1.1, 0, 0.3, DARK, COURSED); w.cornice(0, w.L, H - 1.3, 1.3, 0.95, T, { gap: 0.6 }) }
	// an upper loggia: open arches on columns, a room behind, a rail, a figure in each arch
	const loggia = (w, about, people) => {
		const B = bays(0.9, w.L - 0.9, about), W = B[0].s - 1.05
		w.skin(0, w.L, 0, H, B.flatMap(o => [{ x: o.x, y: 1.7, w: 1.5, h: 2, frame: 0.2, trim: T, bars: [2, 2] }, { x: o.x, y: 4.7, w: 1.5, h: 2.1, frame: 0.2, trim: T, sill: true, bars: [2, 2] }, { x: o.x, y: 8.2, w: W, h: 5.6, k: 'point', glass: 0, frame: 0.25, d: 0.16, trim: T }]), S, { t: 0.7 })
		w.skin(0.5, w.L - 0.5, 8, H - 1, B.map(o => ({ x: o.x, y: 8.4, w: 1.5, h: 4.2, k: 'point', frame: 0.18, trim: T, bars: [2, 4] })), 0xb39c76, { z: -2.8, t: 0.3 }); w.box(0.5, w.L - 0.5, 7.7, 8, -2.8, -0.6, T); w.box(0, w.L, 7.4, 7.9, 0, 0.4, T)
		for (const x of [...B.map(o => o.a), B.at(-1).b]) { w.cyl(x, 8.2, 10.9, 0.36, 0.33, -0.1, T, 12); w.box(x - 0.55, x + 0.55, 10.9, 11.4, -0.6, 0.35, T); w.box(x - 0.5, x + 0.5, 7.9, 8.3, -0.6, 0.35, T) }
		for (const o of B) { w.balustrade(o.x - W / 2, o.x + W / 2, 8, T, { z: 0, h: 0.95, bay: W }); if (people) { w.box(o.x - 0.45, o.x + 0.45, 8, 9, -0.55, 0.25, T); statue(K, w.at(o.x, -0.15), 9) } }
		base(w)
	}
	for (const w of ws) {
		const east = Math.abs(bearing(w) - 66) < 6, north = Math.abs(bearing(w) + 24) < 6
		if (w === south) { loggia(part(0, 7.5), 6, false); loggia(part(7.5, 35.5), 4, true); loggia(part(south.L - 10, south.L), 4.1, true) }
		else if (east && w.L > 12) loggia(w, 3.9, false)
		else if (north && (w.L > 50 || w.L < 11 && w.L > 8)) loggia(w, 4.3, w.L < 11)
		else { const B = w.L > 7 ? bays(0.8, w.L - 0.8, 4.2) : []; w.skin(0, w.L, 0, H, B.flatMap(o => [{ x: o.x, y: 1.7, w: 1.5, h: 2 }, { x: o.x, y: 4.7, w: 1.5, h: 2.1 }, { x: o.x, y: 8.4, w: 2, h: 5, k: 'point', bars: [2, 4] }].map(q => ({ frame: 0.2, trim: T, bars: [2, 2], ...q }))), S); w.box(0, w.L, 7.4, 7.8, 0, 0.3, T); base(w) }
	}
	K.slab(P, H - 0.4, H - 0.05, 0xa3937a)
	{
		const w = mid, L = w.L, Y = 23, D = 15, M = L / 2, three = bays(M - 8.4, M + 8.4, 5.6), z = 1.8, up = bays(M - 10.8, M + 10.8, 1.8), y0 = 2.2
		for (const r of K.walls([w.at(0, z), w.at(L, z), w.at(L, -D), w.at(0, -D)])) {
			const o = r.at(0), n = r.at(0, 1), p = w.at(0), q = w.at(0, 1), front = (n[0] - o[0]) * (q[0] - p[0]) + (n[1] - o[1]) * (q[1] - p[1]) > 0.9
			r.skin(0, r.L, 0, Y, front ? [...three.map(b => ({ x: b.x, y: y0, w: 4.1, h: 12.8, k: 'point', glass: 0, frame: 0.4, d: 0.2, trim: T })), ...up.map(b => ({ x: b.x, y: 17.4, w: 1.15, h: 3.1, k: 'point', frame: 0.12, trim: T, bars: [2, 3] })), ...[1.6, L - 1.6].map(x => ({ x, y: 17.4, w: 1.3, h: 3.4, k: 'point', frame: 0.2, trim: T }))] : bays(1, r.L - 1, 5).map(b => ({ x: b.x, y: 17.4, w: 1.3, h: 3.2, k: 'point', frame: 0.2, trim: T })), S, { t: 0.9 })
			r.box(0, r.L, 16.3, 16.8, 0, 0.5, T); r.cornice(0, r.L, Y - 1.2, 1.2, 1, T, { gap: 0.6 }); r.box(0, r.L, 0, 2.2, 0, 0.25, DARK, COURSED)
			if (!front) continue
			for (const b of up) r.cyl(b.b, 17.4, 19.6, 0.14, 0.13, 0.12, T, 8); r.box(M - 11, M + 11, 17.1, 17.4, 0, 0.35, T)
			for (const x of [...three.map(b => b.a), three.at(-1).b]) for (const s of [-0.42, 0.42]) { r.box(x + s - 0.36, x + s + 0.36, y0, y0 + 0.6, -0.8, 0.3, T); r.cyl(x + s, y0 + 0.6, 9.4, 0.32, 0.29, -0.1, T, 12); r.box(x + s - 0.42, x + s + 0.42, 9.4, 9.9, -0.7, 0.35, T) }
			r.skin(M - 9.4, M + 9.4, y0, 16, three.flatMap(b => [{ x: b.x, y: y0 + 0.05, w: 2.6, h: 3.6, door: true, glass: WOOD, frame: 0.35, trim: T }, { x: b.x, y: 7.4, w: 2.8, h: 6.6, k: 'point', frame: 0.25, trim: T, bars: [3, 6] }]), 0xbaa27a, { z: -4.6, t: 0.4 })
			r.box(M - 9.4, M + 9.4, 0, y0, -4.6, 0.3, T); r.box(M - 9.4, M + 9.4, 15.6, 16, -4.6, -0.5, S); r.box(M - 4, M + 4, 6.4, 6.7, -4.2, -3.6, T)
			for (let i = 0; i < 11; i++) r.box(M - 9.6, M + 9.6, 0, y0 - 0.2 * i, 0.3 + i * 0.4, 0.7 + i * 0.4, 0xb9ab8c)
			for (const x of [M - 10.3, M + 9.6]) r.box(x, x + 0.7, 0, 1.3, 0.2, 4.6, T)
		}
		K.slab([w.at(0, z), w.at(L, z), w.at(L, -D), w.at(0, -D)], Y - 0.4, Y - 0.05, 0xa3937a)
	}
	return K
}

// ---------- the National Drama Theatre ----------
// six slender columns with leafy capitals before a deep loggia of tall pointed windows, a pylon with a panel of carved
// stars at each end, a richly carved cornice, a terrace of steps
export function dramaTheatre(P) {
	const K = statelyKit(97), S = 0xd2bf9c, T = 0xe2d2b0, CARVED = 0xc5a870, DEEP = 0x9d8562, WOOD = 0x33231a, H = 20.4
	const ws = K.walls(P), front = facing(ws.filter(w => w.L > 30 && w.L < 45), 72)
	const cornice = (w, a, b) => {
		w.box(a, b, 18, 18.3, 0, 0.3, CARVED); w.box(a, b, 18.3, 18.9, 0, 0.55, CARVED); w.box(a - 0.5, b + 0.5, 18.9, 19.6, 0, 0.9, CARVED); w.box(a - 0.9, b + 0.9, 19.6, 20.1, 0, 1.25, T); w.box(a - 1.1, b + 1.1, 20.1, H, -0.4, 1.5, CARVED)
		for (const o of bays(a, b, 0.7)) { w.fine(o.x - 0.2, o.x + 0.2, 18.4, 18.8, 0.55, 0.68, T); w.gable(o.x, 0.62, 18.95, 0.55, 1, 0.1, T); w.fine(o.x - 0.12, o.x + 0.12, 19.68, 20, 1.25, 1.34, CARVED) }
	}
	for (const w of ws) {
		if (w === front) continue
		// along the sides shallow niches, some with a lattice
		const B = w.L > 8 ? bays(0.8, w.L - 0.8, 5.4) : []
		w.skin(0, w.L, 0, H - 0.2, B.flatMap((o, i) => [{ x: o.x, y: 1.4, w: 1.6, h: 2.6, frame: 0.18, trim: T, bars: [2, 2] }, i % 2 ? { x: o.x, y: 7, w: 1.9, h: 5.4, k: 'point', frame: 0.25, trim: T, bars: [2, 5] } : { x: o.x, y: 6.4, w: 2.6, h: 9.6, glass: DEEP, shut: true, frame: 0.2, trim: T }]), S)
		B.forEach((o, i) => { if (!(i % 2)) w.panel(o.x - 1.2, o.x + 1.2, 6.5, 15.9, -0.3, 0xb0946a, LATTICE, w.u0(o.x), 0.8); w.box(o.a - 0.3, o.a + 0.3, 5.2, 18, 0, 0.25, T) })
		w.box(0, w.L, 0, 5, 0, 0.2, S, COURSED); w.box(0, w.L, 5, 5.3, 0, 0.35, T); cornice(w, 0, w.L)
	}
	{
		const w = front, L = w.L, E = 6.2, a = E, b = L - E, seven = bays(a, b, (b - a) / 7), z = 0
		for (const [x0, x1] of [[0, E], [b, L]]) {
			const M = (x0 + x1) / 2; w.skin(x0, x1, 0, H - 0.2, [{ x: M, y: 6.2, w: 2.9, h: 10.4, glass: DEEP, shut: true, frame: 0.18, d: 0.1, trim: T }], S, { t: 0.6 }); w.panel(M - 1.4, M + 1.4, 6.3, 16.5, -0.3, 0xa98c5e, LATTICE, w.u0(M), 0.7); w.box(x0, x1, 0, 5, 0, 0.12, S, COURSED); w.box(x0, x1, 4.9, 5.2, 0, 0.25, T)
			for (const q of K.walls([w.at(x0, 0), w.at(x1, 0), w.at(x1, -5), w.at(x0, -5)])) if (q.L < 5.5) q.skin(0, q.L, 0, 18, [], S)
		}
		// the ground floor's doors between piers, the columns standing over them
		w.skin(a, b, 0.6, 5.2, seven.map(o => ({ x: o.x, y: 0.65, w: 2, h: 3.7, door: true, glass: WOOD, frame: 0 })), S, { t: 0.6 }); w.box(a, b, 4.8, 5.2, 0, 0.25, T); w.box(a, b, 4.8, 5.2, -5, 0, T)
		for (const o of seven) { w.box(o.x - 1.25, o.x + 1.25, 5.2, 5.95, -0.35, 0, CARVED); for (const s of [-0.7, 0, 0.7]) w.put(K.disc(0.27).translate(o.x + s, 5.57, 0.03), T, PLAIN, 0, 0, K.small) }
		for (const o of seven.slice(1)) {
			const p = w.at(o.a, -0.65); w.box(o.a - 0.62, o.a + 0.62, 0.6, 5.9, -1.3, 0.3, S); w.box(o.a - 0.5, o.a + 0.5, 5.9, 6.2, -1.15, -0.15, T)
			K.lathe(...p, [[0.52, 6.2], [0.44, 6.5], [0.44, 14.1], [0.5, 14.2], [0.42, 14.35], [0.55, 14.8], [0.9, 15.5]], T, { seg: 16 }); w.box(o.a - 0.95, o.a + 0.95, 15.5, 15.9, -1.6, 0.3, CARVED)
			for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6; K.lathe(p[0] + 0.62 * Math.sin(t), p[1] - 0.62 * Math.cos(t), [[0.05, 14.4], [0.13, 14.9], [0.2, 15.3], [0, 15.5]], CARVED, { seg: 5, list: K.small }) }
		}
		w.box(a, b, 15.9, 18, -1.6, 0, S); w.box(a, b, 15.9, 16.1, 0, 0.12, T); cornice(w, 0, L)
		letters(w, 'AZƏRBAYCAN DÖVLƏT AKADEMİK MİLLİ DRAM TEATRI', L / 2 - 11.6, L / 2 + 11.6, 16.75, 0, 0x8a6c42)
		// the loggia's back wall: five tall windows, busts between, pairs of small lights over them
		w.skin(a, b, 5.2, 18, seven.flatMap((o, i) => [...(i > 0 && i < 6 ? [{ x: o.x, y: 6.4, w: 2, h: 5.8, k: 'point', frame: 0.22, trim: T, bars: [3, 5], glass: 0x7fa8b8 }] : []), ...[-0.5, 0.5].map(s => ({ x: o.x + s, y: 13.6, w: 0.62, h: 1.5, k: 'point', frame: 0.1, trim: T, bars: [1, 1] }))]), 0x9f8864, { z: -4.6, t: 0.4 })
		w.box(a, b, 13, 13.25, -4.6, -4.4, T); w.box(a, b, 17.6, 18, -4.6, -1.5, S)
		for (const o of seven.slice(1)) { w.box(o.a - 0.3, o.a + 0.3, 10, 10.7, -4.6, -4.05, T); K.lathe(...w.at(o.a, -4.3), [[0.3, 10.7], [0.26, 11], [0.12, 11.15], [0.24, 11.4], [0.22, 11.7], [0, 11.85]], 0x6a5038, { seg: 8 }) }
		// the terrace, and at both ends a stair with a stepped carved parapet
		for (let i = 0; i < 6; i++) w.box(-7 - i * 0.4, L + 7 + i * 0.4, 0, 0.6 - i * 0.1, i ? 4 + i * 0.45 : 0, 4.45 + i * 0.45, 0xb3a68c)
		for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = s < 0 ? -1.1 * (i + 1) : L + 1.1 * i, y = 5 - i * 0.75; w.box(x, x + 1.1, 0.5, y, -0.6, 0, S); w.box(x, x + 1.1, y, y + 0.3, -0.75, 0.12, T); w.box(x + 0.15, x + 0.95, y - 0.65, y - 0.15, 0, 0.1, CARVED); w.box(x, x + 1.1, 0.5, y - 0.6, -4, -0.6, 0xb3a68c) }
	}
	K.slab(P, H - 0.6, H - 0.25, 0xa3937a)
	return K
}
