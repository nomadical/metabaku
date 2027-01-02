#!/usr/bin/env node
// Grows the trees with leaves (Eldar pine, plane, cypress, olive, elm, mulberry, ash, acacia) with TreeGen Studio's three.js
// module and writes data/models/leaf_trees.bin and data/models/leaf_sheet.png, read by src/leafTrees.mjs.
//   gh release download v2.34.0 -R SamG-Coder/ProcThreeTree -p threejs-tree-gen-2.34.0.tgz     (offline tool, MIT;
//   tar xzf threejs-tree-gen-2.34.0.tgz -C <folder>                                               sha256 0d8e3d1a…fbe5f4)
//   node scripts/build_leaf_trees.mjs <folder>/package
// It runs on our own three.js (lib/), nothing to install. About a minute.
// TreeGen gives each species its branches, where its twigs sit and how they turn, and the picture of a twig in leaf; chosen
// and put together here: which twigs a tree keeps at our number of triangles, their light, the bark's colours, and the
// sheet of twig pictures, where each kind's leaves are brought down to life size (TreeGen draws few, large ones).
// Species: the register's genus -> the nearest TreeGen has (for the Eldar pine the two of its pines that grow as it does; Robinia for
// "acacia", as the street tree is called here). Sizes, bark colours and the clear trunks of street trees set by eye. Not measured.
// Unit trees: 1 m tall, crown radius 1 m, as in src/inventoryTrees.mjs, so the same sizes fit them.
// File: 'LTR2', u32 length of the JSON, the JSON (padded to 4 bytes): { models: [{ name, light, nv, nt, at }] }; at `at`
// (from the end of the JSON) position i16 x3 / 16000, index u16 x3 a triangle, normal i8 x3, uv u16 x2 / 65535, colour u8 x3 / 150, bark u8;
// each padded to 4 bytes.
import { writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { deflateSync } from 'node:zlib'

const [gen] = process.argv.slice(2)
if (!gen) { console.error('usage: node scripts/build_leaf_trees.mjs <threejs-tree-gen package folder>'); process.exit(1) }
const threeURL = new URL('../lib/three-0.187.0/build/three.module.js', import.meta.url).href
registerHooks({
	resolve(name, ctx, next) {
		if (name === 'three') return { url: threeURL, shortCircuit: true }
		if (name.startsWith('three/addons/')) return { url: new URL('../examples/jsm/' + name.slice(13), threeURL).href, shortCircuit: true }
		return next(name, ctx)
	},
})
const THREE = await import(threeURL), G = await import(pathToFileURL(resolve(join(gen, 'src/index.js'))).href)

const rnd = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b)
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t) }

// cell: its picture on the leaf sheet (src/leafTrees.mjs); species, height (m, a grown city tree), grow: TreeGen's recipe;
// (radius: the trunk's, m); cards: how many twigs (full, light); limbs: how many boughs the light one keeps beside the trunk;
// shapes: what the second, third… shape has of its own; leaf: how much smaller than TreeGen's a leaf is in life (1: as drawn);
// needles: see twigCell; lift: how far twigs turn to the sky (0); core: a dark body inside (the cypress is solid); cover: see `size` below;
// gain: the cards' brightness; bark(height 0..1, a patch's lot 0..1) -> colour
const CELLS = 10
const KINDS = {
	// after grown Eldar pines on Wikimedia Commons (Pinus brutia var. eldarica, Pinus eldarica): a bare trunk forking into reddish limbs, over them
	// a flat umbrella of tufts that stand up, dark below and lit on top. TreeGen's stone pine and Aleppo pine grow so; its Turkish pine is a round-headed tree
	pine: { cell: 0, species: 'Italian Stone Pine', shapes: [{}, { species: 'Aleppo Pine' }], height: 13, seeds: [11, 47], cards: [400, 80], limbs: 12,
		needles: 0.12, lift: 0.45, gain: 1.8, cover: 4.6, grow: { radius: 0.3 },
		bark: (y, k) => mix([0.15, 0.1, 0.075], [0.3, 0.17, 0.1], clamp(y * 1.3 - 0.2) * (0.7 + 0.3 * k)) }, // grey-brown, reddish higher up
	plane: { cell: 1, species: 'Oriental Plane', height: 17, seeds: [5, 29], cards: [420, 84], limbs: 14, leaf: 0.55, gain: 1.05, grow: { radius: 0.33 },
		bark: (y, k) => k < 0.34 ? [0.27, 0.24, 0.17] : k < 0.62 ? [0.2, 0.19, 0.13] : k < 0.85 ? [0.36, 0.33, 0.25] : [0.15, 0.13, 0.09] }, // it flakes: cream, olive and grey patches
	cypress: { cell: 2, species: 'Italian Cypress', height: 12, seeds: [2, 23], cards: [440, 90], limbs: 0, leaf: 1, gain: 1.45, core: true, grow: { radius: 0.15 },
		bark: () => [0.17, 0.12, 0.09] },
	olive: { cell: 3, species: 'Mediterranean Olive', height: 5.5, seeds: [3, 17], cards: [400, 84], limbs: 12, leaf: 0.38, gain: 1.15, cover: 3.8, grow: { radius: 0.2, flare: 0.5 },
		bark: (y, k) => mix([0.2, 0.18, 0.15], [0.3, 0.28, 0.24], k) },
	mulberry: { cell: 6, species: "Mulberry 'Illinois Everbearing'", height: 8, seeds: [13, 37], cards: [400, 84], limbs: 12, leaf: 0.5, gain: 1.1, grow: { start: 0.3, radius: 0.19, leafSize: 0.2 },
		bark: (y, k) => mix([0.19, 0.14, 0.09], [0.28, 0.21, 0.13], k) }, // brown with an orange cast in the furrows
	acacia: { cell: 7, species: 'Black Locust', height: 11, seeds: [19, 53], cards: [380, 80], limbs: 12, leaf: 0.55, gain: 1.1, cover: 4.5, grow: { start: 0.3, radius: 0.2 },
		bark: (y, k) => mix([0.12, 0.1, 0.08], [0.22, 0.19, 0.15], k) }, // dark, deeply furrowed
	elm: { cell: 8, species: 'Field Elm', height: 14, seeds: [7, 31], cards: [420, 84], limbs: 14, leaf: 0.6, gain: 1.05, grow: { radius: 0.25 },
		bark: (y, k) => mix([0.15, 0.13, 0.1], [0.25, 0.22, 0.18], k) },
	ash: { cell: 9, species: 'Narrow-leaved Ash', height: 14, seeds: [9, 43], cards: [400, 84], limbs: 14, leaf: 0.6, gain: 1.05, cover: 5, grow: { radius: 0.24 },
		bark: (y, k) => mix([0.2, 0.19, 0.17], [0.31, 0.3, 0.27], k) }, // pale grey
}

// ---- the sheet: one twig picture a kind, 512 px, its foot in the middle of the lower edge, near white (each tree brings its green)
const CELL = 512, sheet = new Uint8Array(CELL * CELLS * CELL * 4)
// TreeGen's picture: four tiles, a single leaf and three twigs hanging from the middle of their first row
function twigCell(K, map, R, s) { // s: a TreeGen twig's size on the picture
	const n = map.width / 2, src = map.data, S = 2, W = CELL * S, acc = new Float32Array(W * W * 4) // painted at twice the size, premultiplied
	const tiles = [[1, 0], [0, 1], [1, 1]], sum = [0, 0, 0, 0]
	for (const [tx, ty] of tiles) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = ((ty * n + y) * map.width + tx * n + x) * 4, a = src[o + 3] / 255; for (let k = 0; k < 3; k++) sum[k] += src[o + k] * a; sum[3] += a }
	const mean = sum.slice(0, 3).map(v => v / sum[3]), pale = c => clamp(c[0] / mean[0] * 0.5 + c[1] / mean[1] * 0.3 + c[2] / mean[2] * 0.2, 0.3, 1.42) // a leaf's light and shade, no colour of its own
	const at = (tile, u, v) => { // u across, v from the foot, both 0..1 -> premultiplied [r, g, b, a], smoothed between pixels
		const [tx, ty] = tiles[tile], fx = clamp(u) * (n - 1), fy = clamp(v) * (n - 1), x0 = Math.floor(fx), y0 = Math.floor(fy), out = [0, 0, 0, 0]
		for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
			const w = (dx ? fx - x0 : 1 - fx + x0) * (dy ? fy - y0 : 1 - fy + y0), o = ((ty * n + Math.min(n - 1, y0 + dy)) * map.width + tx * n + Math.min(n - 1, x0 + dx)) * 4, a = src[o + 3] / 255 * w
			const l = pale([src[o], src[o + 1], src[o + 2]]) * 168, hi = Math.max(src[o], src[o + 1], src[o + 2]), wood = src[o] > src[o + 1] * 1.04 || hi - Math.min(src[o], src[o + 1], src[o + 2]) < hi * 0.12 // twigs are browner or greyer than any leaf
			out[0] += (wood ? l * 0.8 : l + 5) * a; out[1] += (wood ? l * 0.62 : l) * a; out[2] += (wood ? l * 0.5 : l - 20) * a; out[3] += a
		}
		return out
	}
	// a twig of size s (in cells) from (x, y) in direction a (0: up the picture)
	const stamp = (tile, x, y, a, s, flip) => {
		const ca = Math.cos(a), sa = Math.sin(a), r = s * 1.13 * W
		for (let py = Math.max(0, Math.floor(y * W - r)); py < Math.min(W, y * W + r); py++) for (let px = Math.max(0, Math.floor(x * W - r)); px < Math.min(W, x * W + r); px++) {
			const dx = (px + 0.5) / W - x, dy = (py + 0.5) / W - y, v = (dx * sa + dy * ca) / s, u = (dx * ca - dy * sa) / s * (flip ? -1 : 1) + 0.5
			if (u < 0 || u > 1 || v < 0 || v > 1) continue
			const c = at(tile, u, v), o = (py * W + px) * 4
			for (let k = 0; k < 4; k++) acc[o + k] = c[k] + acc[o + k] * (1 - c[3])
		}
	}
	const line = (x0, y0, x1, y1, w0, w1, c0 = [118, 100, 78], c1 = c0) => { // a bare twig, w in picture pixels
		const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * W)
		for (let i = 0; i <= n; i++) { const t = i / n, cx = (x0 + (x1 - x0) * t) * W, cy = (y0 + (y1 - y0) * t) * W, r = (w0 + (w1 - w0) * t) * S / 2
			for (let py = Math.floor(cy - r); py <= cy + r; py++) for (let px = Math.floor(cx - r); px <= cx + r; px++) if (px >= 0 && py >= 0 && px < W && py < W && Math.hypot(px + 0.5 - cx, py + 0.5 - cy) <= r) acc.set([c0[0] + (c1[0] - c0[0]) * t, c0[1] + (c1[1] - c0[1]) * t, c0[2] + (c1[2] - c0[2]) * t, 1], (py * W + px) * 4) }
	}
	// a bough: twigs left and right of a stem and one at its end, each a bough again until it is one of TreeGen's twigs at life size
	let k = 0
	const bough = (x, y, a, len, w) => {
		if (len <= s * 1.2) return stamp(k++ % 3, x, y, a, Math.min(s, len * 1.1), R() < 0.5)
		const stem = len - s * 0.9, n = Math.max(2, Math.round(stem / (s * 0.5)))
		line(x, y, x + Math.sin(a) * stem, y + Math.cos(a) * stem, w, w * 0.45)
		for (let i = 0; i < n; i++) {
			const t = (i + 0.35 + 0.3 * R()) / n, side = (i % 2 ? 1 : -1) * (1.05 - 0.35 * t) * (0.85 + 0.3 * R()), b = a + side, px = x + Math.sin(a) * stem * t, py = y + Math.cos(a) * stem * t
			const dx = Math.sin(b), dy = Math.cos(b), room = Math.min(dx > 0 ? (0.97 - px) / dx : dx < 0 ? (0.03 - px) / dx : 9, dy > 0 ? (0.98 - py) / dy : dy < 0 ? (0.01 - py) / dy : 9) // stays on the picture
			bough(px, py, b, Math.max(s * 0.6, Math.min(len * (0.62 - 0.2 * t), room)), w * 0.55)
		}
		stamp(k++ % 3, x + Math.sin(a) * stem, y + Math.cos(a) * stem, a, s, R() < 0.5)
	}
	// a pine's shoot: TreeGen's twig holds a hundred tufts too small to tell from leaves, so the needles are drawn here, K.needles of the picture long,
	// in loose brushes over the outer half of each shoot, pointing forward, dark at the shoot and light at their ends
	const brushes = []
	const shoot = (x, y, a, len, w, deep) => {
		line(x, y, x + Math.sin(a) * len, y + Math.cos(a) * len, w, w * 0.55, [120, 92, 70], [150, 112, 82])
		if (deep) for (let i = 0, n = 3 + (R() < 0.5 ? 1 : 0); i < n; i++) {
			const t = 0.08 + 0.7 * (i + R()) / n
			const b = a + (i % 2 ? 1 : -1) * (0.45 + 0.4 * R()), px = x + Math.sin(a) * len * t, py = y + Math.cos(a) * len * t, dx = Math.sin(b), dy = Math.cos(b), m = K.needles * 1.2
			const room = Math.min(dx > 0 ? (1 - m - px) / dx : dx < 0 ? (m - px) / dx : 9, dy > 0 ? (1 - m - py) / dy : dy < 0 ? (m - py) / dy : 9) // needles and all stay on the picture
			if (room > 0.03) shoot(px, py, b, Math.min(len * (0.62 - 0.3 * t), room), w * 0.6, deep - 1)
		}
		brushes.push([x, y, a, len])
	}
	const brush = ([x, y, a, len]) => {
		for (let i = 0, n = Math.round(45 + 130 * len); i < n; i++) {
			const t = 1 - 0.75 * R() ** 1.4, b = a + (R() < 0.5 ? 1 : -1) * (0.2 + 0.75 * R()) * (1.15 - 0.5 * t), l = K.needles * (0.7 + 0.45 * R()), lit = 0.75 + 0.5 * R()
			const px = x + Math.sin(a) * len * t, py = y + Math.cos(a) * len * t
			line(px, py, px + Math.sin(b) * l, py + Math.cos(b) * l, 2.1, 1.3, [62 * lit, 60 * lit, 50 * lit], [205 * lit, 200 * lit, 170 * lit])
		}
	}
	if (K.needles) { shoot(0.5, 0, 0, 0.85, 5, 3); brushes.sort((p, q) => q[1] + q[3] - p[1] - p[3]).forEach(brush) } // the lower ones over the upper
	else bough(0.5, 0, 0, 1, 5)
	for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) {
		const c = [0, 0, 0, 0]
		for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const o = ((y * S + dy) * W + x * S + dx) * 4; for (let k = 0; k < 4; k++) c[k] += acc[o + k] / 4 }
		const o = ((CELL - 1 - y) * CELL * CELLS + K.cell * CELL + x) * 4 // the foot at the lower edge of the PNG
		if (c[3] > 0.004) sheet.set([clamp(c[0] / c[3], 0, 255), clamp(c[1] / c[3], 0, 255), clamp(c[2] / c[3], 0, 255), c[3] * 255], o)
	}
}
function writePng(url, data, w, h) {
	const crc = b => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c >>> 1 ^ 0xedb88320 & -(c & 1) } return ~c >>> 0 }
	const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length); b.write(t, 4); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b }
	const raw = Buffer.alloc((w * 4 + 1) * h), head = Buffer.alloc(13)
	for (let y = 0; y < h; y++) Buffer.from(data.buffer, y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1)
	head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6
	const file = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
	writeFileSync(url, file)
	return file.length
}

// ---- the shapes
const files = [], models = []
let at = 0
function bake(name, seed, light, { pos, nor, uv, col, bark, idx }, about) {
	const nv = pos.length / 3, nt = idx.length / 3, pad = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4)])
	const q = (T, a, k, lo, hi) => pad(Buffer.from(T.from(a, v => Math.round(clamp(v * k, lo, hi))).buffer))
	const parts = [q(Int16Array, pos, 16000, -32767, 32767), pad(Buffer.from(Uint16Array.from(idx).buffer)), q(Int8Array, nor, 127, -127, 127), q(Uint16Array, uv, 65535, 0, 65535), q(Uint8Array, col, 150, 0, 255), q(Uint8Array, bark, 1, 0, 1)]
	if (pos.some(v => Math.abs(v) > 2.04) || nv > 65535) throw new Error(name + ' does not fit the file')
	const buf = Buffer.concat(parts)
	models.push({ name, light, nv, nt, at }); files.push(buf); at += buf.length
	console.log(name, seed, light ? 'light' : 'full ', nt, 'triangles', nv, 'vertices;', about)
}
// a mesh's separate pieces (TreeGen makes each bough a tube of its own): [{ tris: [first index of each], size }], the largest first
function pieces(g) {
	const P = g.attributes.position, I = g.index.array, par = Int32Array.from({ length: P.count }, (_, i) => i), seen = new Map()
	const find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i }
	for (let i = 0; i < P.count; i++) { const k = `${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)}`; if (seen.has(k)) par[find(i)] = find(seen.get(k)); else seen.set(k, i) } // seams
	for (let i = 0; i < I.length; i += 3) { par[find(I[i])] = find(I[i + 1]); par[find(I[i + 1])] = find(I[i + 2]) }
	const out = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
	for (let i = 0; i < I.length; i += 3) {
		const k = find(I[i]), p = out.get(k) || { tris: [], size: 0 }
		a.fromBufferAttribute(P, I[i]); b.fromBufferAttribute(P, I[i + 1]); c.fromBufferAttribute(P, I[i + 2])
		p.tris.push(i); p.size += b.sub(a).cross(c.sub(a)).length() / 2; out.set(k, p) // by its surface: long and thick
	}
	return [...out.values()].sort((x, y) => y.size - x.size)
}

for (const [name, K] of Object.entries(KINDS)) for (const seed of K.seeds) {
	const first = seed === K.seeds[0]
	const own = K.shapes?.[K.seeds.indexOf(seed)] || {}
	const tree = G.createTree({ species: own.species || K.species, seed, height: K.height, branchCards: 'single', organ: 'none', resolution: first ? 1024 : 128, ...K.grow, ...own.grow }), [, leaf] = tree.children
	const LP = leaf.geometry.attributes.position, twigs = G.getLeafTransforms(tree), per = LP.count / twigs.length
	if (per !== 6 || leaf.geometry.index.count !== twigs.length * 12) throw new Error(name + ': TreeGen draws its twigs otherwise now') // three across, foot and tip, folded along the middle
	// to 1 m tall, 19 of 20 twig ends within 1 m of the crown's middle line
	const cards = twigs.map((_, i) => {
		const V = Array.from({ length: 6 }, (_, k) => new THREE.Vector3().fromBufferAttribute(LP, i * 6 + k))
		if (K.lift) { // turned towards the sky about its foot, as a pine's shoots stand
			const dir = V[4].clone().sub(V[1]).normalize(), q = new THREE.Quaternion().setFromUnitVectors(dir, dir.clone().lerp(new THREE.Vector3(0, 1, 0), K.lift).normalize())
			const foot = V[1].clone(); for (const p of V) p.sub(foot).applyQuaternion(q).add(foot)
		}
		return V
	})
	const tips = cards.map(V => V[4]), feet = cards.map(V => V[1])
	const cx = tips.reduce((a, p) => a + p.x, 0) / tips.length, cz = tips.reduce((a, p) => a + p.z, 0) / tips.length
	const far = tips.map(p => Math.hypot(p.x - cx, p.z - cz)).sort((a, b) => a - b), rad = far[Math.floor(far.length * 0.95)] * 1.04
	const top = Math.max(...cards.flat().map(p => p.y))
	const to = v => new THREE.Vector3(v.x / rad - cx / rad * smooth(v.y / top * 2.5), v.y / top, v.z / rad - cz / rad * smooth(v.y / top * 2.5)) // the crown over its foot, the trunk leaning to it
	const lows = tips.map(p => p.y / top).sort((a, b) => a - b), y0 = lows[Math.floor(lows.length * 0.03)], mid = new THREE.Vector3(0, y0 + (1 - y0) * 0.45, 0), aspect = top / rad
	// lit as one round crown, not card by card; q in unit-tree space
	const round = q => new THREE.Vector3(q.x, (q.y - mid.y) * aspect, q.z).normalize().multiplyScalar(0.8).add(new THREE.Vector3(0, 0.45, 0)).normalize()
	// how far out in the crown a point is, 0 at its heart .. 1 at its skin: leaves inside stand in the others' shade
	const skin = q => clamp(Math.hypot(q.x, (q.y - mid.y) / ((q.y > mid.y ? 1 - mid.y : mid.y - y0) || 1), q.z))
	// the twigs kept: always the one farthest from those taken so far, from the top down, so that they stay spread evenly
	const order = [tips.reduce((b, p, i) => p.y > tips[b].y ? i : b, 0)], gap = tips.map(p => p.distanceToSquared(tips[order[0]]))
	while (order.length < Math.min(K.cards[0], twigs.length)) { let b = 0; for (let i = 1; i < gap.length; i++) if (gap[i] > gap[b]) b = i; order.push(b); tips.forEach((p, i) => { gap[i] = Math.min(gap[i], p.distanceToSquared(tips[b])) }) }

	// how much larger the kept cards are: together six times the crown's skin, which closes it (a card is mostly air); K.cover: less, for crowns one sees through
	const area = twigs.reduce((a, t) => a + t.size[0] * t.size[1], 0) / twigs.length, ra = rad, rb = top * (1 - y0) / 2, crown = 4 * Math.PI * (((ra * rb) ** 1.6 * 2 + (ra * ra) ** 1.6) / 3) ** (1 / 1.6)
	const long = twigs.reduce((a, t) => a + t.size[1], 0) / twigs.length, size = (n, most) => clamp(Math.sqrt((K.cover || 6) * crown / (n * area)), 1, Math.max(1, Math.min(most, 1.2 * rad / long))) // and none longer than the crown is wide
	if (first) twigCell(K, leaf.material.map.image, rnd(K.cell * 31 + 7), Math.min(1, K.leaf / size(Math.min(K.cards[0], twigs.length), 3)))
	for (const light of [false, true]) {
		const pos = [], nor = [], uv = [], col = [], bark = [], idx = []
		// wood: TreeGen's own reduced tubes; the light one keeps the trunk and the largest boughs
		const wood = G.createMeshLOD(tree, light ? 0.004 : 0.03).children[0].geometry, P = wood.attributes.position, N = wood.attributes.normal, C = wood.attributes.color, parts = pieces(wood)
		const keep = light ? parts.slice(0, 1 + K.limbs) : K.core ? parts.slice(0, 40) : parts, map = new Map() // inside the cypress's body nothing shows
		for (const part of keep) for (const t of part.tris) for (let k = 0; k < 3; k++) {
			const i = wood.index.array[t + k]
			if (!map.has(i)) {
				const p = to(new THREE.Vector3().fromBufferAttribute(P, i)), n = new THREE.Vector3().fromBufferAttribute(N, i)
				const spot = Math.sin(Math.round(p.y * 26) * 12.9898 + Math.round(Math.atan2(n.z, n.x) * 2) * 78.233) * 43758.5453, shade = clamp((C.getX(i) + C.getY(i) + C.getZ(i)) / 3 * 1.25, 0.55, 1.1) // TreeGen darkens the forks
				map.set(i, pos.length / 3)
				pos.push(p.x, clamp(p.y), p.z); nor.push(n.x, n.y, n.z); uv.push(0.5, 0.004); bark.push(1)
				col.push(...K.bark(p.y, spot - Math.floor(spot)).map(v => v * shade * (0.8 + 0.3 * smooth(p.y * 4)) * (p.y > y0 ? 0.75 : 1)))
			}
			idx.push(map.get(i))
		}
		const woodTris = idx.length / 3
		const put = (q, u, v, shade) => {
			const h = smooth((q.y - y0) / (1 - y0)), n = round(q)
			const out = Math.min(1, 2 / Math.hypot(q.x, q.z)) // a stray twig far out stays within what the file holds
			pos.push(q.x * out, clamp(q.y, 0.03, 1), q.z * out); nor.push(n.x, n.y, n.z); uv.push((K.cell + 0.02 + u * 0.96) / CELLS, 0.02 + v * 0.97); bark.push(0)
			col.push((0.6 + 0.66 * h) * shade, (0.64 + 0.58 * h) * shade, (0.6 + 0.2 * h) * shade) // toon.mjs's painted light
		}
		if (K.core) { // a dark solid body inside: rings as wide as the twigs' feet stand out at each height
			const m = light ? 6 : 9, rows = light ? 5 : 8, from = pos.length / 3, F = feet.map(to)
			for (let j = 0; j <= rows; j++) {
				const y = y0 + (1 - y0) * (0.02 + 0.95 * j / rows), near = F.filter(p => Math.abs(p.y - y) < 0.09).map(p => Math.hypot(p.x, p.z)).sort((a, b) => a - b), r = (near[Math.floor(near.length * 0.45)] || 0.05) * (j === rows ? 0.3 : 1) + 0.03
				for (let i = 0; i < m; i++) { const a = i / m * 2 * Math.PI; pos.push(Math.cos(a) * r, y, Math.sin(a) * r); nor.push(Math.cos(a) * 0.94, 0.34, Math.sin(a) * 0.94); uv.push(0.5, 0.004); bark.push(0); const h = smooth(y), s = (0.16 + 0.06 * y) * K.gain; col.push((0.6 + 0.66 * h) * s, (0.64 + 0.58 * h) * s, (0.6 + 0.2 * h) * s) }
			}
			for (let j = 0; j < rows; j++) for (let i = 0; i < m; i++) { const p = from + j * m + i, q = from + j * m + (i + 1) % m; idx.push(p, p + m, q, q, p + m, q + m) }
		}
		// cards: TreeGen's folded twig cards, fewer of them and as much larger as keeps the crown closed
		const n = Math.min(K.cards[light ? 1 : 0], order.length), grow = size(n, light ? 4.2 : 3), T = rnd(seed * 31 + 5)
		for (const i of order.slice(0, n)) {
			const V = cards[i].map(p => p.clone()), c = V[1].clone().lerp(V[4], 0.75) // grown from near its tip, inwards: the crown keeps its outline
			const glow = 0.82 + 0.3 * T(), flip = T() < 0.5, b = pos.length / 3, deep = 0.5 + 0.5 * smooth(skin(to(c)) * 1.25 - 0.1)
			V.forEach((p, k) => { const q = to(p.sub(c).multiplyScalar(grow).add(c)), u = (k % 3) / 2, v = k < 3 ? 0 : 1; put(q, flip ? 1 - u : u, v, (0.5 + 0.5 * v) * glow * deep * K.gain) }) // dark at the foot
			if (light) idx.push(b, b + 3, b + 2, b + 2, b + 3, b + 5) // flat, the middle left out
			else idx.push(b, b + 3, b + 1, b + 1, b + 3, b + 4, b + 1, b + 4, b + 2, b + 2, b + 4, b + 5)
		}
		bake(name, seed, light, { pos, nor, uv, col, bark, idx }, `${woodTris} of wood, ${n} of ${twigs.length} twigs x ${grow.toFixed(2)}, crown from ${y0.toFixed(2)}, natural radius/height ${(rad / top).toFixed(2)}`)
		wood.dispose()
	}
	tree.dispose()
}
const json = Buffer.from(JSON.stringify({ models })), head = Buffer.alloc(8), body = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)])
head.write('LTR2'); head.writeUInt32LE(body.length, 4)
const file = Buffer.concat([head, body, ...files])
writeFileSync(new URL('../data/models/leaf_trees.bin', import.meta.url), file)
console.log('data/models/leaf_trees.bin', (file.length / 1024).toFixed(0), 'KB')
console.log('data/models/leaf_sheet.png', (writePng(new URL('../data/models/leaf_sheet.png', import.meta.url), sheet, CELL * CELLS, CELL) / 1024).toFixed(0), 'KB')
