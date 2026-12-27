#!/usr/bin/env node
// Grows the trees with leaves (Eldar pine, plane, cypress and olive) with EZ-Tree and writes data/models/leaf_trees.bin,
// read by src/leafTrees.mjs.
//   git clone https://github.com/dgreenheck/ez-tree <folder>       (offline tool, MIT; made with commit dcf309b, 1.1.0;
//                                                                   without git-lfs the pictures fail: they aren't needed)
//   npm install --prefix <other folder> three@0.187.0
//   node scripts/build_leaf_trees.mjs <folder> <other folder>/node_modules/three
// EZ-Tree gives the branches and where the leaves sit; the cards, their light and the bark's colours are made here.
// Shapes set by eye: the pine after a grown Eldar pine on Wikimedia Commons (forking trunk, flat dark clumps, sky
// between them), the plane from what planes are like (a clear pale trunk, a wide round crown),
// the cypress and the olive likewise. Not measured.
// Unit trees: 1 m tall, crown radius 1 m, as in src/inventoryTrees.mjs, so the same sizes fit them.
// File: 'LTR1', u32 length of the JSON, the JSON (padded to 4 bytes): { models: [{ name, light, nv, nt, at }] }; at `at`
// (from the end of the JSON) position i16 x3 / 16000, index u16 x3 a triangle, normal i8 x3, uv u8 x2, colour u8 x3 / 150, bark u8.
import { writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'

const [ez, three] = process.argv.slice(2)
if (!ez || !three) { console.error('usage: node scripts/build_leaf_trees.mjs <ez-tree folder> <three folder>'); process.exit(1) }
const threeURL = pathToFileURL(resolve(three, 'build/three.module.js')).href
registerHooks({ // EZ-Tree is written for a bundler: names without .js, presets as bare JSON (not used here)
	resolve(name, ctx, next) {
		if (name === 'three') return { url: threeURL, shortCircuit: true }
		if (name.endsWith('presets/index')) return { url: 'data:text/javascript,export const loadPreset=()=>{},TreePreset={}', shortCircuit: true }
		return next(/^\.\.?\//.test(name) && ctx.parentURL?.includes('/src/lib/') && !/\.\w+$/.test(name) ? name + '.js' : name, ctx)
	},
})
const THREE = await import(threeURL), { Tree } = await import(pathToFileURL(resolve(join(ez, 'src/lib/tree.js'))).href)

const rnd = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b)
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t) }

// The crown is a number of clumps, each a dark solid heart with a few cards standing off it: the heart hides what is
// behind it, so few cards are enough (they are what these trees cost to draw).
// cell: the quarter of the leaf picture (src/leafTrees.mjs) its cards show; clumps, cards: how many clumps, and cards on each
// (full, light); flat: a clump's height over its width; heart: its heart's size in clump radii (0: none, the olive's crown is loose and they showed); card: a card's length in clump radii; up: how far cards turn upwards;
// outline: the card's corners, close round what is painted on it; aspect: crown radius over height, as most registered ones are
const CELLS = 4
const KINDS = {
	pine: {
		seeds: [11, 47, 83], cell: 0, clumps: 21, cards: [13, 5], flat: 0.62, heart: 0.4, card: 1.3, up: 0.5, aspect: 0.37, gain: 1.3,
		outline: [[0.36, 0], [0.64, 0], [1, 0.5], [0.94, 0.8], [0.62, 1], [0.38, 1], [0.06, 0.8], [0, 0.5]],
		bark: (y, k) => mix([0.15, 0.1, 0.075], [0.3, 0.17, 0.1], clamp(y * 1.3 - 0.2) * (0.7 + 0.3 * k)), // grey-brown, reddish higher up
		branch: { levels: 3, angle: { 1: 58, 2: 50, 3: 45 }, children: { 0: 9, 1: 5, 2: 3 }, force: { direction: { x: 0, y: 1, z: 0 }, strength: 0.012 }, gnarliness: { 0: 0.07, 1: 0.16, 2: 0.18, 3: 0.1 },
			length: { 0: 46, 1: 24, 2: 11, 3: 5 }, radius: { 0: 1.7, 1: 0.55, 2: 0.6, 3: 0.6 }, sections: { 0: 9, 1: 6, 2: 4, 3: 2 }, segments: { 0: 8, 1: 5, 2: 3, 3: 3 }, start: { 1: 0.38, 2: 0.42, 3: 0.3 }, taper: { 0: 0.62, 1: 0.65, 2: 0.7, 3: 0.7 }, twist: { 0: 0.05, 1: 0, 2: 0, 3: 0 } },
		leaves: { count: 3, start: 0.3, angle: 30, size: 1, sizeVariance: 0.25 },
	},
	plane: {
		seeds: [5, 29, 71], cell: 1, clumps: 20, cards: [10, 4], flat: 0.8, heart: 0.55, card: 1.25, up: 0.15, aspect: 0.43, gain: 1.05,
		outline: [[0.3, 0], [0.7, 0], [1, 0.3], [1, 0.7], [0.7, 1], [0.3, 1], [0, 0.7], [0, 0.3]],
		bark: (y, k) => k < 0.34 ? [0.27, 0.24, 0.17] : k < 0.62 ? [0.2, 0.19, 0.13] : k < 0.85 ? [0.36, 0.33, 0.25] : [0.15, 0.13, 0.09], // it flakes: cream, olive and grey patches
		branch: { levels: 3, angle: { 1: 46, 2: 48, 3: 50 }, children: { 0: 8, 1: 5, 2: 4 }, force: { direction: { x: 0, y: 1, z: 0 }, strength: 0.012 }, gnarliness: { 0: 0.04, 1: 0.14, 2: 0.16, 3: 0.1 },
			length: { 0: 42, 1: 30, 2: 14, 3: 6 }, radius: { 0: 1.8, 1: 0.55, 2: 0.6, 3: 0.6 }, sections: { 0: 10, 1: 6, 2: 4, 3: 2 }, segments: { 0: 8, 1: 5, 2: 3, 3: 3 }, start: { 1: 0.56, 2: 0.35, 3: 0.3 }, taper: { 0: 0.6, 1: 0.65, 2: 0.7, 3: 0.7 }, twist: { 0: 0, 1: 0, 2: 0, 3: 0 } },
		leaves: { count: 3, start: 0.2, angle: 45, size: 1, sizeVariance: 0.3 },
	},
	olive: { // a short crooked trunk that forks low, a loose round crown
		seeds: [3, 17, 61], cell: 3, clumps: 18, cards: [12, 5], flat: 0.8, heart: 0, card: 1.3, up: 0.3, aspect: 0.6, gain: 1.15,
		outline: [[0.34, 0], [0.66, 0], [1, 0.4], [0.96, 0.78], [0.66, 1], [0.34, 1], [0.04, 0.78], [0, 0.4]],
		bark: (y, k) => mix([0.2, 0.18, 0.15], [0.3, 0.28, 0.24], k),
		branch: { levels: 3, angle: { 1: 50, 2: 52, 3: 50 }, children: { 0: 6, 1: 5, 2: 4 }, force: { direction: { x: 0, y: 1, z: 0 }, strength: 0.01 }, gnarliness: { 0: 0.16, 1: 0.24, 2: 0.2, 3: 0.1 },
			length: { 0: 26, 1: 27, 2: 13, 3: 6 }, radius: { 0: 2.1, 1: 0.6, 2: 0.6, 3: 0.6 }, sections: { 0: 8, 1: 6, 2: 4, 3: 2 }, segments: { 0: 8, 1: 5, 2: 3, 3: 3 }, start: { 1: 0.42, 2: 0.3, 3: 0.3 }, taper: { 0: 0.55, 1: 0.65, 2: 0.7, 3: 0.7 }, twist: { 0: 0.1, 1: 0, 2: 0, 3: 0 } },
		leaves: { count: 3, start: 0.2, angle: 45, size: 1, sizeVariance: 0.3 },
	},
}
// The cypress shows no branches: a solid dark body in the shape of a flame, sprays standing close on it. No EZ-Tree in it.
// profile: [height, radius] of the crown; cards: how many (full, light); card: width and length in crown radii
const CYPRESS = { seeds: [2, 23, 59], cell: 2, aspect: 0.12, gain: 1.45, cards: [150, 46], card: [0.95, 1.7], outline: [[0.3, 0], [0.7, 0], [0.96, 0.4], [0.62, 1], [0.38, 1], [0.04, 0.4]],
	profile: [[0.05, 0.3], [0.1, 0.66], [0.2, 0.88], [0.36, 0.95], [0.55, 0.84], [0.73, 0.6], [0.88, 0.32], [0.97, 0.06]] }

const files = [], models = []
let at = 0
function bake(name, seed, light, { pos, nor, uv, col, bark, idx }, about) {
	const nv = pos.length / 3, nt = idx.length / 3, pad = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4)])
	const q = (T, a, k) => pad(Buffer.from(T.from(a, v => Math.round(clamp(v * k, T === Uint8Array ? 0 : -32767, T === Uint8Array ? 255 : 32767))).buffer))
	const parts = [q(Int16Array, pos, 16000), pad(Buffer.from(Uint16Array.from(idx).buffer)), q(Int8Array, nor, 127), q(Uint8Array, uv, 255), q(Uint8Array, col, 150), q(Uint8Array, bark, 1)]
	if (Math.max(...pos.map(Math.abs)) > 2.04 || nv > 65535) throw new Error(name + ' does not fit the file')
	const buf = Buffer.concat(parts)
	models.push({ name, light, nv, nt, at }); files.push(buf); at += buf.length
	console.log(name, seed, light ? 'light' : 'full ', nt, 'triangles', nv, 'vertices;', about)
}
for (const [name, K] of Object.entries(KINDS)) for (const seed of K.seeds) {
	const tree = new Tree(), o = tree.options, R = rnd(seed * 7919)
	o.seed = seed; o.type = 'deciduous'
	Object.assign(o.branch, K.branch); Object.assign(o.leaves, K.leaves)
	tree.createGeometry() // grows the skeleton
	const { branches, leaves } = tree.skeleton
	// to 1 m tall with 19 of 20 leaves within 1 m of the crown's middle line
	const cx = leaves.reduce((a, l) => a + l.origin.x, 0) / leaves.length, cz = leaves.reduce((a, l) => a + l.origin.z, 0) / leaves.length
	const far = leaves.map(l => Math.hypot(l.origin.x - cx, l.origin.z - cz)).sort((a, b) => a - b), rad = far[Math.floor(far.length * 0.95)] * 1.08, top = Math.max(...leaves.map(l => l.origin.y)) * 1.04
	const to = v => new THREE.Vector3(v.x / rad - cx / rad * smooth(v.y / top * 2.5), v.y / top, v.z / rad - cz / rad * smooth(v.y / top * 2.5)) // the crown over its foot, the trunk leaning to it
	const lows = leaves.map(l => l.origin.y / top).sort((a, b) => a - b), y0 = lows[Math.floor(lows.length * 0.03)], mid = new THREE.Vector3(0, y0 + (1 - y0) * 0.42, 0)
	// the clumps: the leaf spots gathered round as many centres (k-means), in crown radii
	const spots = leaves.map(l => { const p = to(l.origin); p.y /= K.aspect; return p })
	const C = [spots[Math.floor(R() * spots.length)].clone()]
	while (C.length < K.clumps) C.push(spots.reduce((best, p) => { const d = Math.min(...C.map(c => c.distanceToSquared(p))); return d > best[0] ? [d, p] : best }, [-1])[1].clone())
	let of = []
	for (let k = 0; k < 12; k++) {
		of = spots.map(p => C.reduce((b, c, i) => { const d = c.distanceToSquared(p); return d < b[0] ? [d, i] : b }, [Infinity, 0])[1])
		C.forEach((c, i) => { const own = spots.filter((_, j) => of[j] === i); if (own.length) { c.set(0, 0, 0); own.forEach(p => c.add(p)); c.divideScalar(own.length) } })
	}
	const clumps = C.map((c, i) => { const own = spots.filter((_, j) => of[j] === i); return { c, r: clamp(Math.sqrt(own.reduce((a, p) => a + p.distanceToSquared(c), 0) / Math.max(1, own.length)) * 1.3, 0.22, 0.42) } })
	for (const light of [false, true]) {
		const pos = [], nor = [], uv = [], col = [], bark = [], idx = []
		// wood: the light version keeps the trunk and the limbs only
		const wood = branches.filter(b => b.baseRadius > (light ? 0.5 : 0.2))
		tree.skeleton = { branches: wood, leaves: [] }
		const g = tree.createGeometry(light ? { sectionStride: 3, segmentFactor: 0.4 } : { sectionStride: 2 }).branches, P = g.attributes.position, N = g.attributes.normal
		for (let i = 0; i < P.count; i++) {
			const p = to(new THREE.Vector3().fromBufferAttribute(P, i)), n = new THREE.Vector3().fromBufferAttribute(N, i)
			const spot = Math.sin(Math.round(p.y * 26) * 12.9898 + Math.round(Math.atan2(n.z, n.x) * 2) * 78.233) * 43758.5453
			pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(0.5, 0.004); bark.push(1)
			col.push(...K.bark(p.y, spot - Math.floor(spot)).map(v => v * (0.8 + 0.3 * smooth(p.y * 4)) * (p.y > y0 ? 0.75 : 1)))
		}
		idx.push(...g.index.array)
		const put = (q, n, u, v, shade) => { // q in crown radii, upwards from the ground too
			const y = q.y * K.aspect, h = smooth((y - y0) / (1 - y0))
			pos.push(q.x, Math.max(y, 0.05), q.z); nor.push(n.x, n.y, n.z); uv.push(u, v); bark.push(0)
			col.push((0.6 + 0.66 * h) * shade, (0.64 + 0.58 * h) * shade, (0.6 + 0.2 * h) * shade) // toon.mjs's painted light
		}
		const M = new THREE.Vector3(0, mid.y / K.aspect, 0), round = q => q.clone().sub(M).normalize().multiplyScalar(0.8).add(new THREE.Vector3(0, 0.45, 0)).normalize() // lit as one round crown, not card by card
		const hearts = new THREE.IcosahedronGeometry(1, 0).attributes.position
		const T = rnd(seed * 31 + 5), later = []
		for (const { c, r } of clumps) {
			const b = pos.length / 3
			if (K.heart) for (let i = 0; i < hearts.count; i++) {
				const d = new THREE.Vector3().fromBufferAttribute(hearts, i), q = c.clone().add(d.clone().multiply(new THREE.Vector3(1, K.flat, 1)).multiplyScalar(r * K.heart))
				put(q, round(q), 0.5, 0.004, (0.15 + 0.054 * d.y) * K.gain); idx.push(b + i)
			}
			const n = K.cards[light ? 1 : 0], turn = T() * 6.283
			for (let i = 0; i < n; i++) {
				// spread evenly over the heart, most on its upper side
				const y = 1 - (i + 0.5) / n * (light ? 1.6 : 1.9), a = turn + i * 2.39996, k = Math.sqrt(Math.max(0, 1 - y * y))
				const d = new THREE.Vector3(Math.cos(a) * k, y, Math.sin(a) * k), away = new THREE.Vector3(c.x, 0, c.z).multiplyScalar(0.45)
				const foot = c.clone().add(d.clone().multiply(new THREE.Vector3(1, K.flat, 1)).multiplyScalar(r * 0.3)), dir = d.clone().add(away).add(new THREE.Vector3(0, K.up, 0)).normalize()
				const side = new THREE.Vector3(T() - 0.5, T() - 0.5, T() - 0.5).cross(dir).normalize(), L = r * K.card * (light ? 1.2 : 1) * (0.85 + 0.3 * T()), glow = 0.8 + 0.32 * T()
				later.push(() => {
					const b = pos.length / 3, P = light ? [[0, 0], [1, 0], [1, 1], [0, 1]] : K.outline
					for (const [u, v] of P) {
						const q = foot.clone().addScaledVector(side, (u - 0.5) * L).addScaledVector(dir, v * L)
						put(q, round(q), (K.cell + 0.02 + u * 0.96) / CELLS, 0.02 + v * 0.97, (0.52 + 0.48 * v) * glow * K.gain) // dark at the foot
					}
					for (let j = 1; j < P.length - 1; j++) idx.push(b, b + j, b + j + 1)
				})
			}
		}
		later.forEach(f => f()) // the hearts drawn first
		bake(name, seed, light, { pos, nor, uv, col, bark, idx }, `crown from ${y0.toFixed(2)}, ${K.clumps * K.cards[light ? 1 : 0]} cards, natural radius/height ${(rad / top).toFixed(2)}`)
	}
}
for (const seed of CYPRESS.seeds) {
	const K = CYPRESS, F = K.profile, T = rnd(seed * 977), wave = [T() * 6.3, T() * 6.3, T() * 6.3]
	// the flame, a little uneven all round
	const at = (y, a) => { let i = 0; while (i < F.length - 2 && y > F[i + 1][0]) i++; const [y0, r0] = F[i], [y1, r1] = F[i + 1]; return (r0 + (r1 - r0) * clamp((y - y0) / (y1 - y0))) * (1 + 0.09 * Math.sin(a * 2 + wave[0] + y * 5) + 0.07 * Math.sin(a * 3 + wave[1] - y * 9)) }
	for (const light of [false, true]) {
		const pos = [], nor = [], uv = [], col = [], bark = [], idx = []
		const put = (x, y, z, n, u, v, shade, wood = 0) => {
			const h = smooth(y), c = wood ? [0.17, 0.12, 0.09] : [(0.6 + 0.66 * h) * shade, (0.64 + 0.58 * h) * shade, (0.6 + 0.2 * h) * shade]
			pos.push(x, clamp(y), z); nor.push(...n); uv.push(u, v); bark.push(wood); col.push(...c)
		}
		const ring = (y, r, m, shade, wood) => { for (let j = 0; j < m; j++) { const a = j / m * 2 * Math.PI, R = r(a); put(Math.cos(a) * R, y, Math.sin(a) * R, [Math.cos(a) * 0.94, 0.34, Math.sin(a) * 0.94], 0.5, 0.004, shade, wood) } }
		const tube = (from, m, rows) => { for (let i = 0; i < rows; i++) for (let j = 0; j < m; j++) { const p = from + i * m + j, q = from + i * m + (j + 1) % m; idx.push(p, p + m, q, q, p + m, q + m) } }
		ring(0, () => 0.17, 5, 1, 1); ring(0.14, () => 0.13, 5, 1, 1); tube(0, 5, 1)
		const m = light ? 6 : 9, rows = light ? F.filter((_, i) => i % 2 === 0 || i === F.length - 1) : F, from = pos.length / 3
		for (const [y] of rows) ring(y, a => at(y, a) * 0.8, m, (0.42 + 0.12 * y) * K.gain)
		tube(from, m, rows.length - 1)
		// sprays, spread evenly over the surface by turning a golden angle for each, more of them where it is wider
		const n = K.cards[light ? 1 : 0], areas = [0]
		for (let i = 0; i < 100; i++) areas.push(areas[i] + at(0.06 + 0.9 * (i + 0.5) / 100, 0) + 0.12)
		for (let i = 0; i < n; i++) {
			const want = (i + T()) / n * areas[100], k = areas.findIndex(v => v >= want), y = 0.06 + 0.88 * Math.max(0, k - 0.5) / 100, a = i * 2.39996 + (T() - 0.5) * 0.5
			const r = at(y, a), face = a + (T() - 0.5) * 1.5, size = (light ? 1.5 : 1) * (0.8 + 0.4 * T()) * (0.55 + 0.45 * Math.min(1, r)), w = K.card[0] * size, L = K.card[1] * size, lean = 0.1 + 0.14 * T()
			const cx = Math.cos(a) * r * 0.78, cz = Math.sin(a) * r * 0.78, glow = 0.82 + 0.3 * T(), b = pos.length / 3, P = light ? [[0, 0], [1, 0], [1, 1], [0, 1]] : K.outline
			for (const [u, v] of P) {
				// towards the top they lean in with the flame, so that it ends in a point
				const out = (lean - 0.3 * smooth((y - 0.6) / 0.35)) * v * L, x = cx - Math.sin(face) * (u - 0.5) * w + Math.cos(a) * out, z = cz + Math.cos(face) * (u - 0.5) * w + Math.sin(a) * out, d = Math.hypot(x, z) || 1
				put(x, y + v * L * K.aspect * (1 - 0.35 * y), z, [x / d * 0.9, 0.42, z / d * 0.9], (K.cell + 0.02 + u * 0.96) / CELLS, 0.02 + v * 0.97, (0.6 + 0.4 * v) * glow * K.gain)
			}
			for (let j = 1; j < P.length - 1; j++) idx.push(b, b + j, b + j + 1)
		}
		bake('cypress', seed, light, { pos, nor, uv, col, bark, idx }, n + ' cards')
	}
}
const json = Buffer.from(JSON.stringify({ models })), head = Buffer.alloc(8), body = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)])
head.write('LTR1'); head.writeUInt32LE(body.length, 4)
const file = Buffer.concat([head, body, ...files])
writeFileSync(new URL('../data/models/leaf_trees.bin', import.meta.url), file)
console.log('data/models/leaf_trees.bin', (file.length / 1024).toFixed(0), 'KB')
