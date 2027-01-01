// Baku State Circus (1967, Ənvər İsmayılov and F. Leontyev), from a street panorama of the front (May 2026), photos and
// aerial imagery (looked at 2026-12-28, not copied or traced) on OSM's round outline.
//
// A drum of 36 bays between slanting concrete fins with a flagpole on each. Towards the avenue five bays have an open
// porch under two rows of windows; on each side of them stands a panel of concrete rings in white, pink, yellow and green,
// and past it the foyer's tall glass. The roof is a shallow dome with small hoods near the rim and a crown of larger ones.
// Heights are from the photos, give or take two metres (the dome's three). Guesses: how far the glass goes round and the
// bays at the back, which no photo shows. The street terrace below the front, with its ticket hall, is not drawn.
import * as THREE from 'three'
import { Mesher, material } from './stadiumMall.mjs?v=19'

const WALL = 0xd6c8ab, FIN = 0xc6b898, STONE = 0xb9ae99, GLASS = 0x33434c, BLUE = 0x3b5a78, DARK = 0x23282c, DOME = 0xc3c8c5, HOOD = 0xe2e0d6
const PAINT = [0xe9e4d6, 0xe0a097, 0xe6cb70, 0x9dc49a] // the rings, in diagonal stripes
const WARM = [0.07, 0.055, 0.035], LIT = [0.5, 0.39, 0.22], LAMP = [0.7, 0.55, 0.32]
const FOOT = -1.5, FLOOR = 1, R = 30.4, IN = 29.5, BAYS = 36

export function circus(spec, proj, uNight) {
	const m = new Mesher(), P = spec.ring.map(p => proj(...p)), mid = k => (Math.min(...P.map(p => p[k])) + Math.max(...P.map(p => p[k]))) / 2, cx = mid(0), cz = mid(1)
	const { rim, top } = spec, STEP = Math.PI * 2 / BAYS
	// b: bays clockwise from the middle of the front; r from the centre
	const at = (b, r, y) => { const t = spec.front * Math.PI / 180 + b * STEP; return [cx + Math.sin(t) * r, y, cz - Math.cos(t) * r] }
	const face = (b0, b1, r0, r1, y0, y1, col, o = {}) => m.quad(at(b0, r0, y0), at(b1, r0, y0), at(b1, r1, y1), at(b0, r1, y1), col, { uv: [[b0 * 5.3, y0], [b1 * 5.3, y0], [b1 * 5.3, y1], [b0 * 5.3, y1]], ...o })
	const flat = (b0, b1, r0, r1, y, col, up, o = {}) => m.quad(at(b0, r0, y), at(b1, r0, y), at(b1, r1, y), at(b0, r1, y), col, { face: up, ...o })
	const xz = (b, r) => { const p = at(b, r, 0); return [p[0], p[2]] }
	const box = (b0, b1, r0, r1, y0, y1, col, o = { em: WARM }, cap = col) => m.prism([xz(b0, r0), xz(b1, r0), xz(b1, r1), xz(b0, r1)], y0, y1, col, o, cap)
	const F = FLOOR, EAVE = F + 10.6

	for (let i = 0; i < BAYS; i++) {
		const b = i <= BAYS / 2 ? i : i - BAYS, n = Math.abs(b), l = b - 0.5, r = b + 0.5, lit = (k, q) => (Math.abs(Math.sin(b * 12.9898 + k * 78.233) * 43758.5453) % 1 < q ? LIT : [0, 0, 0])
		// plinth, the blank wall under the rim with a row of vents in every other bay
		face(l, r, R, R, FOOT, F, STONE, { em: WARM }); face(l, r, R, R, EAVE, rim, WALL, { em: WARM }); flat(l, r, IN, R, EAVE, WALL, -1, { em: WARM })
		if (n % 2) for (let k = 0; k < 7; k++) face(b - 0.3 + k * 0.088, b - 0.3 + k * 0.088 + 0.068, R + 0.03, R + 0.03, F + 12.7, F + 13.35, k % 2 ? STONE : DARK)
		// the fin on the bay's edge, its foot further out than its head; the flagpole
		const w = 0.045, f0 = R + 1.15, f1 = R + 0.45, y1 = rim - 1.1
		for (const s of [-w, w]) m.quad(at(l + s, IN, FOOT), at(l + s, f0, FOOT), at(l + s, f1, y1), at(l + s, IN, y1), FIN, { em: WARM })
		face(l - w, l + w, f0, f1, FOOT, y1, FIN, { em: WARM }); flat(l - w, l + w, IN, f1, y1, FIN, 1)
		m.strut(at(l, R + 0.25, y1), at(l, R + 0.25, rim + 2.4), 0.045, 0x8d9499)
		if (n === 3) rings(b)
		else if (n > 3 && n <= 9) { // the foyer's glass, floor to eave, in blue frames
			face(l, r, IN, IN, F, EAVE, GLASS, { k: 8 }); flat(l, r, IN, R, F, STONE, 1)
			for (const q of [-0.22, 0, 0.22]) box(b + q - 0.01, b + q + 0.01, IN, IN + 0.12, F, EAVE, BLUE, {}); for (const y of [2.6, 5.2, 7.8]) box(l, r, IN, IN + 0.1, F + y, F + y + 0.12, BLUE, {})
		} else {
			// two rows of windows over sills that lean out; under them the porch, or a third row at the back
			for (const [k, y0, y1] of [[0, 5.1, 7], [1, 8.6, 10.6]]) {
				face(l, r, IN, IN, F + y0, F + y1, DARK, { em: lit(k, 0.55) }); for (const q of [-0.25, 0, 0.25]) box(b + q - 0.008, b + q + 0.008, IN, IN + 0.08, F + y0, F + y1, 0x4a4f52, {})
				box(l, r, IN, IN + 0.08, F + y1 - 0.62, F + y1 - 0.54, 0x4a4f52, {})
				face(l, r, R + 0.25, IN + 0.1, F + y0 - 1, F + y0, WALL, { em: WARM }); face(l, r, R + 0.25, R + 0.25, F + y0 - 1.6, F + y0 - 1, WALL, { em: WARM }); flat(l, r, IN - 0.1, R + 0.25, F + y0 - 1.6, WALL, -1, { em: WARM })
			}
			if (n <= 1) { // the way in: a deep porch, glass doors between piers
				const B = 26.8
				flat(l, r, B, R, F, STONE, 1); flat(l, r, B, IN, F + 3.5, WALL, -1, { em: LAMP }); face(l, r, B, B, F, F + 3.5, GLASS, { em: LAMP })
				for (const q of [-0.5, -0.17, 0.17, 0.5]) box(b + q - 0.03, b + q + 0.03, B - 0.1, B + 0.5, F, F + 3.5, WALL, { em: LIT })
				for (const q of [-0.335, 0, 0.335]) box(b + q - 0.008, b + q + 0.008, B, B + 0.1, F, F + 3.5, DARK, {}); box(l, r, B, B + 0.1, F + 2.4, F + 2.5, DARK, {})
			} else if (n === 2) { // the porch's ends: a wall running back to the doors
				const s = Math.sign(b); flat(l, r, 26.8, R, F, STONE, 1); flat(l, r, 26.8, IN, F + 3.5, WALL, -1, { em: LAMP })
				m.quad(at(b - s * 0.5, 26.8, F), at(b + s * 0.5, IN, F), at(b + s * 0.5, IN, F + 3.5), at(b - s * 0.5, 26.8, F + 3.5), WALL, { em: LIT })
			} else { face(l, r, IN, IN, F, F + 3.5, WALL, { em: WARM }); flat(l, r, IN, R, F, STONE, 1); face(b - 0.3, b + 0.3, IN + 0.04, IN + 0.04, F + 1.2, F + 2.9, DARK, { em: lit(2, 0.4) }) }
		}
	}

	// a panel of rings: rows shifted by half a ring, each ring on a tapered plate, glass blocks behind
	function rings(b) {
		face(b - 0.5, b + 0.5, IN, IN, F, EAVE, 0x4d5a5c, { em: [0.22, 0.19, 0.12] }); flat(b - 0.5, b + 0.5, IN, R, F, STONE, 1)
		const M = 5.31, N = 10, row = 0.96, q = IN + 0.1, o = IN + 0.55, c = 1.25 / M
		for (let j = 0; j < 11; j++) for (let i = -2; i <= 2; i++) {
			const u = (i + (j % 2 ? 0.5 : 0)) * c; if (Math.abs(u) > 0.36) continue
			const y = F + 0.5 + j * row, col = PAINT[(((i + Math.floor(j / 2) + (j % 2)) % 4) + 4) % 4], em = [0.1, 0.09, 0.07]
			m.quad(at(b + u - 0.115, q, y - row / 2), at(b + u + 0.115, q, y - row / 2), at(b + u + 0.075, q, y + row / 2), at(b + u - 0.075, q, y + row / 2), col, { em })
			const p = (k, r, d) => { const t = k / N * Math.PI * 2; return at(b + u + Math.cos(t) * r / M, d, y + Math.sin(t) * r) }
			for (let k = 0; k < N; k++) { m.quad(p(k, 0.44, q), p(k + 1, 0.44, q), p(k + 1, 0.44, o), p(k, 0.44, o), col, { em }); m.quad(p(k, 0.44, o), p(k + 1, 0.44, o), p(k + 1, 0.3, o), p(k, 0.3, o), col, { em }); m.tri(p(k, 0.3, q + 0.02), p(k + 1, 0.3, q + 0.02), at(b + u, q + 0.02, y), DARK) }
		}
	}

	// the rim and the dome; its height at r
	const RISE = top - rim, high = r => rim - 0.2 + RISE * (1 - (r / R) ** 1.7), RS = [30, 25, 20, 15, 10.5, 6, 0]
	for (let i = 0; i < 72; i++) {
		const l = i / 2, r = l + 0.5
		flat(l, r, 30, R, rim, WALL, 1, { em: WARM }); face(l, r, 30, 30, rim - 0.2, rim, WALL)
		for (let k = 1; k < RS.length; k++) m.quad(at(l, RS[k - 1], high(RS[k - 1])), at(r, RS[k - 1], high(RS[k - 1])), at(r, RS[k], high(RS[k])), at(l, RS[k], high(RS[k])), DOME, { face: 1 })
	}
	// a half-round hood that opens outwards at r0 and runs into the dome at r1
	const hood = (b, r0, r1, w, h, col, glow) => {
		const y0 = high(r0) - 0.1, tip = at(b, r1, high(r1) + 0.05), N = 8, p = k => { const t = k / N * Math.PI; return at(b + Math.cos(t) * w / r0 / STEP, r0, y0 + Math.sin(t) * h) }
		for (let k = 0; k < N; k++) { m.tri(p(k), p(k + 1), tip, col, { face: 1 }); m.tri(p(k), p(k + 1), at(b, r0 - 0.25, y0), DARK, { em: glow }) }
	}
	for (let i = 0; i < 12; i++) { hood(i * 3 + 1.5, 26.2, 23.6, 0.75, 0.9, DOME, [0, 0, 0]); hood(i * 3, 9.8, 4.2, 2.1, 2.3, HOOD, [0.3, 0.24, 0.14]) }
	for (let i = 0; i < 12; i++) { box(i * 3, i * 3 + 3, 0.01, 3.6, high(4) - 0.3, high(0) + 0.5, HOOD); box(i * 3, i * 3 + 3, 10.3, 10.6, high(10.6) - 0.2, high(10.6) + 0.3, HOOD) }

	// the steps before the front, round the drum
	for (let k = 0; k < 7; k++) for (let b = -5.5; b < 5.5; b++) { const y = F - k * F / 7, r0 = R - 0.2, r1 = R + 2.4 + k * 0.42; flat(b, b + 1, k ? r1 - 0.42 : r0, r1, y, STONE, 1, { em: WARM }); face(b, b + 1, r1, r1, k === 6 ? FOOT : y - F / 7, y, STONE, { em: WARM }) }
	for (const b of [-5.5, 5.5]) for (let k = 0; k < 7; k++) m.quad(at(b, R, FOOT), at(b, R + 2.4 + k * 0.42, FOOT), at(b, R + 2.4 + k * 0.42, F - k * F / 7), at(b, R, F - k * F / 7), STONE, { em: WARM })
	return m.mesh(material(uNight))
}
