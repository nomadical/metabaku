// What stands in the shop windows of Nizami Street: which goods, where, how turned and in what colour, by the kind of
// shop (invented; only the kinds of shop are known). No three.js: shopWindows.mjs draws it, scripts/test_shop_windows.mjs
// checks it.
const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v) }
export const DUMMIES = [['woman', 'contra'], ['man', 'pocket'], ['girlfriend', 'hip'], ['boss', 'contra'], ['matron', 'hip'], ['student', 'pocket']] // whose body and clothes (people.mjs), how it stands
const pick = (list, h) => list[Math.floor(h * list.length) % list.length]
// clothes this side of grey, a few strong ones between
const CLOTH = [0x1c2233, 0x2f3b57, 0xb9a88c, 0x7a1f24, 0xe4dfd4, 0x4a5a45, 0x9c6b3f, 0x25252a, 0x8fa3b8, 0xc98a8f, 0x5b3a52, 0xd8c08a], LOW = [0x20242f, 0x3a4660, 0x4b4038, 0x8a7a62, 0x1e1e20, 0x6d6f74]
const LEATHER = [0x1a1412, 0x6b3a1c, 0x3a2015, 0xb58a5a, 0x7a1a1c, 0xe3ddd0, 0x23283a], SPINES = [0x7a2323, 0x24506e, 0xd9b23c, 0x2f5d43, 0xe6e0d2, 0x33303c, 0xc4622d, 0x6e4a7e]
const BOXES = [0xf0efe9, 0x3f9d6b, 0x3c78b8, 0xe9e2d0, 0xd8604f, 0xf2f2f2], GLASSY = [0xd9a441, 0xe8b7a8, 0x7fb0c4, 0xb8d3b0, 0xa8456a, 0xe9dfc8], PETALS = [0xc22339, 0xf0b9c8, 0xf4d23c, 0xf6f2ea, 0x8f56a8, 0xe8743a], GLAZE = [0xe9e6dd, 0x5f7f86, 0xb6532f, 0x2f3f55, 0xd7b46a, 0x8a9a7b]
export const DOOR = 1.35, HIGH = 2.75 // panes narrower than DOOR and down to the ground are doors; m: under the sign
export const isDoor = (w, y0) => y0 < 0.2 && w < DOOR

// kind: nizamiCore.mjs' KINDS; the pane: w wide, from y0 up; own: 0..1, which window it is
// -> [{ m: model, x: along the pane, y: up from the paving, b: behind the glass, turn, s: size or [x, y, z], a, c: colours }]
export function goods(kind, w, y0, own) {
	const out = [], deck = Math.max(y0, 0.1) + 0.1, R = i => hash(own * 97 + 1.3, i + 0.37); let n = 0
	const put = (m, x, y, b, o = {}) => out.push({ m, x, y, b, turn: 0, s: 1, a: 0xffffff, c: 0x333333, ...o })
	const slab = (x0, x1, y, h, b0, b1, a) => put('block', (x0 + x1) / 2, y, (b0 + b1) / 2, { s: [x1 - x0, h, b1 - b0], a })
	// a row of things along the window, gap apart
	const row = (x0, x1, gap, f) => { const k = Math.max(1, Math.floor((x1 - x0) / gap)), g = (x1 - x0) / k; for (let i = 0; i < k; i++) f(x0 + (i + 0.5) * g, n++, i, k) }
	if (isDoor(w, y0)) return out
	const wood = own < 0.5, pale = 0xe2ded4
	const floor = (depth, a) => slab(0.02, w - 0.02, deck - 0.1, 0.1, 0.02, depth, a)
	const steps = (a, tall = 0.24, first = 0.14) => [0, 1, 2].map(i => { const h = first + i * tall, b0 = 0.16 + i * 0.36; slab(0.14, w - 0.14, deck, h, b0, b0 + 0.35, a); return [deck + h, b0 + 0.175] })
	if (kind === 'clothes') {
		floor(1.25, wood ? 0xa98d68 : pale); const k = Math.max(1, Math.floor((w - 0.2) / 0.92)), g = w / k, look = CLOTH.length
		for (let i = 0; i < k; i++) { const who = Math.floor(R(i) * 6 + i) % 6; put('dummy' + who, (i + 0.5) * g + 0.08 * (R(i + 9) - 0.5), deck, 0.62 + 0.14 * (i % 2), { turn: 0.7 * (R(i + 20) - 0.5), s: 0.985 + 0.03 * R(i + 5), a: CLOTH[Math.floor(R(i + 30) * look)], c: LOW[Math.floor(R(i + 40) * LOW.length)] }) }
		if (w > 1.7) { const x = own < 0.5 ? 0.42 : w - 0.42; slab(x - 0.22, x + 0.22, deck, 0.32, 0.1, 0.42, 0x3a3633); put('bag', x, deck + 0.32, 0.26, { turn: 0.3, a: pick(LEATHER, R(71)) }) }
		const x0 = 0.25, x1 = Math.max(0.9, w - 0.25), b = 2.15; put('rail', (x0 + x1) / 2, 0, b, { s: [x1 - x0, 1, 1] }) // a rail of clothes further in
		let run = 0; row(x0 + 0.06, x1 - 0.06, 0.075, (x, i) => { if (R(i + 60) < 0.3) run++; put('garment', x, 1.5, b, { turn: Math.PI / 2 + 0.18 * (R(i + 80) - 0.5), s: [1, 0.8 + 0.35 * hash(run, own), 1], a: CLOTH[Math.floor(hash(run + 3, own) * look)] }) })
	} else if (kind === 'shoes') {
		floor(1.3, 0x4a3a2e); steps(wood ? 0x8a6a48 : 0xd9d4c8).forEach(([y, b], j) => row(0.24, w - 0.24, j === 2 ? 0.52 : 0.4, (x, i) => {
			const a = pick(LEATHER, R(i)); if (j === 2 || R(i + 50) < 0.16) return put('bag', x, y, b, { turn: 0.5 * (R(i + 7) - 0.5), s: 0.88 + 0.2 * R(i + 3), a })
			const m = R(i + 90) < 0.42 ? 'heel' : 'shoe', turn = 0.55 + 0.3 * R(i + 4); for (const e of [-1, 1]) put(m, x + e * 0.062, y, b - e * 0.03, { turn, a, c: 0x18120f })
		}))
	} else if (kind === 'jewelry') {
		floor(1.2, 0x2a2026); const S = steps(0x3a2c34, 0.2, 0.3); row(0.26, w - 0.26, 0.42, (x, i) => put('bust', x, S[2][0], S[2][1], { turn: 0.4 * (R(i) - 0.5), a: R(i + 5) < 0.5 ? 0x1b1719 : 0xe8e0d4, c: R(i + 8) < 0.7 ? 0xf0c050 : 0xdfe6ee }))
		for (const j of [0, 1]) row(0.24, w - 0.24, 0.2, (x, i) => put(R(i + 2) < 0.6 ? 'ring' : 'bangle', x, S[j][0], S[j][1], { turn: 0.5 * (R(i + 4) - 0.5), a: R(i + 6) < 0.5 ? 0x5a1420 : 0xeee6da, c: R(i + 8) < 0.7 ? 0xf0c050 : 0xdfe6ee }))
	} else if (kind === 'pharmacy') {
		floor(1.25, pale); steps(0xf3f3f0, 0.26).forEach(([y, b], j) => row(0.22, w - 0.22, 0.17, (x, i) => {
			const set = Math.floor(i / 3); if (hash(set, own + j) < 0.45) put('carton', x, y, b, { turn: 0.3 * (R(i) - 0.5), s: [0.1 + 0.03 * hash(set, 2), 0.13 + 0.12 * hash(set, 5), 0.06], a: BOXES[Math.floor(hash(set, own + 8) * BOXES.length)], c: BOXES[Math.floor(hash(set, own + 9) * BOXES.length)] })
			else put(hash(set, own + 3) < 0.5 ? 'bottle' : 'flacon', x, y, b, { turn: 0.4 * R(i), s: 0.85 + 0.4 * hash(set, own + 4), a: GLASSY[Math.floor(hash(set, own + 6) * GLASSY.length)], c: 0xe9e4d8 })
		}))
	} else if (kind === 'optician') {
		floor(1.1, pale); steps(0xf4f3ef, 0.26, 0.3).forEach(([y, b]) => row(0.22, w - 0.22, 0.27, (x, i) => put('glasses', x, y, b, { turn: 0.5 * (R(i) - 0.5), a: pick([0x141212, 0x4a2614, 0xb08a4a, 0x1f2f52, 0x7a1a28], R(i + 4)), c: R(i + 9) < 0.5 ? 0x20242a : 0x8fb0c0 })))
	} else if (kind === 'books') {
		floor(1.3, 0x7a5a3c); steps(0x8d6a47, 0.26).forEach(([y, b], j) => { let x = 0.22; while (x < w - 0.42) {
			const i = n++, a = pick(SPINES, R(i)), c = pick(SPINES, R(i + 40))
			if (j === 1 || R(i + 11) < 0.4) { put('cover', x + 0.1, y, b, { turn: 0.3 * (R(i + 2) - 0.5), a, c }); x += 0.24 }
			else if (R(i + 13) < 0.5) { for (let k = 0; k < 4; k++) put('book', x + 0.12, y + k * 0.034, b, { turn: 0.4 * (R(i + k) - 0.5), s: [0.2, 0.034, 0.15], a: pick(SPINES, R(i + k + 20)) }); x += 0.28 }
			else { for (let k = 0; k < 6; k++) { const t = 0.024 + 0.02 * R(i + k + 30), h = 0.19 + 0.06 * R(i + k + 33); put('book', x + t / 2, y, b, { s: [t, h, 0.15], a: pick(SPINES, R(i + k + 20)) }); x += t + 0.002 } x += 0.06 }
		} })
	} else if (kind === 'food') {
		const k = Math.max(1, Math.floor((w - 0.1) / 1.45)), g = w / k // tables laid at the window, a lamp over each
		for (const [j, b] of [[0, 0.72], [1, 2.6]]) for (let i = 0; i < k; i++) { const x = (i + 0.5) * g, chair = Math.min(0.62, g / 2 - 0.22); put('table', x, 0, b, { a: 0x6b4426 }); for (const e of [-1, 1]) put('chair', x + e * chair, 0, b, { turn: -e * Math.PI / 2, a: own < 0.5 ? 0x7a2a22 : 0x3f4a3c }); put('lamp', x, 2.05, b, { a: own < 0.5 ? 0x1c1c1c : 0x8a5a24 }); if (j) continue; put('cup', x - 0.17, 0.765, b - 0.08, { turn: R(i) * 6 }); put('cup', x + 0.17, 0.765, b + 0.06, { turn: R(i + 1) * 6 }); put('vase', x, 0.765, b + 0.02, { s: 0.4, a: pick(GLAZE, R(i + 2)) }) }
	} else if (kind === 'houseware') {
		floor(1.3, wood ? 0xb59a74 : pale); steps(wood ? 0xc9b08a : 0xf0ede4).forEach(([y, b], j) => row(0.24, w - 0.24, [0.3, 0.34, 0.44][j], (x, i) => {
			const h = R(i + 3), a = pick(GLAZE, R(i)), m = j === 2 ? (h < 0.5 ? 'cushion' : 'vase') : h < 0.3 ? 'plates' : h < 0.6 ? 'pot' : h < 0.8 ? 'vase' : 'cup'
			put(m, x, y, b, { turn: 0.8 * (R(i + 5) - 0.5), s: m === 'cup' ? 1.7 : m === 'vase' ? (j === 2 ? 1.25 : 0.8) : 1, a, c: pick(GLAZE, R(i + 7)) })
		}))
	} else if (kind === 'flowers') {
		floor(1.35, 0x5a5348); steps(0x7a6a52, 0.22, 0.02).forEach(([y, b], j) => row(0.24, w - 0.24, 0.36, (x, i) => put('bouquet', x, y, b + 0.02 * (i % 2), { turn: R(i) * 6, s: 0.86 + 0.25 * R(i + 2), a: PETALS[Math.floor(R(i + 4) * PETALS.length)], c: pick([0x9aa3a0, 0x4a4f52, 0xb9a27a], R(i + 6)) })))
	}
	return out
}
