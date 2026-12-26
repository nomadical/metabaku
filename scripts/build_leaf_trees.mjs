#!/usr/bin/env node
// Grows the trees with leaves (on trial: Eldar pine and plane) with EZ-Tree and writes data/models/leaf_trees.bin,
// read by src/leafTrees.mjs.
//   git clone https://github.com/dgreenheck/ez-tree <folder>       (offline tool, MIT; made with commit dcf309b, 1.1.0;
//                                                                   without git-lfs the pictures fail: they aren't needed)
//   npm install --prefix <other folder> three@0.187.0
//   node scripts/build_leaf_trees.mjs <folder> <other folder>/node_modules/three
// EZ-Tree gives the branches and where the leaves sit; the cards, their light and the bark's colours are made here.
// Shapes set by eye: the pine after a grown Eldar pine on Wikimedia Commons (forking trunk, flat dark clumps, sky
// between them), the plane from what planes are like (a clear pale trunk, a wide round crown). Not measured.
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

// cell: the half of the leaf picture (src/leafTrees.mjs) its cards show; card: their size in crown radii;
// keep: how many cards (two crossed quads each, one in the light version); aspect: crown radius over height, as most registered ones are
const KINDS = {
	pine: {
		seeds: [11, 47, 83], cell: 0, card: 0.29, keep: [560, 170], aspect: 0.37, droop: 0.1, gain: 1.3,
		bark: (y, k) => mix([0.15, 0.1, 0.075], [0.3, 0.17, 0.1], clamp(y * 1.3 - 0.2) * (0.7 + 0.3 * k)), // grey-brown, reddish higher up
		branch: { levels: 3, angle: { 1: 58, 2: 50, 3: 45 }, children: { 0: 9, 1: 5, 2: 3 }, force: { direction: { x: 0, y: 1, z: 0 }, strength: 0.012 }, gnarliness: { 0: 0.07, 1: 0.16, 2: 0.18, 3: 0.1 },
			length: { 0: 46, 1: 24, 2: 11, 3: 5 }, radius: { 0: 1.7, 1: 0.55, 2: 0.6, 3: 0.6 }, sections: { 0: 9, 1: 6, 2: 4, 3: 2 }, segments: { 0: 8, 1: 5, 2: 3, 3: 3 }, start: { 1: 0.38, 2: 0.42, 3: 0.3 }, taper: { 0: 0.62, 1: 0.65, 2: 0.7, 3: 0.7 }, twist: { 0: 0.05, 1: 0, 2: 0, 3: 0 } },
		leaves: { count: 3, start: 0.3, angle: 30, size: 1, sizeVariance: 0.25 },
	},
	plane: {
		seeds: [5, 29, 71], cell: 1, card: 0.36, keep: [480, 150], aspect: 0.43, droop: 0.3, gain: 1.05,
		bark: (y, k) => k < 0.34 ? [0.27, 0.24, 0.17] : k < 0.62 ? [0.2, 0.19, 0.13] : k < 0.85 ? [0.36, 0.33, 0.25] : [0.15, 0.13, 0.09], // it flakes: cream, olive and grey patches
		branch: { levels: 3, angle: { 1: 46, 2: 48, 3: 50 }, children: { 0: 8, 1: 5, 2: 4 }, force: { direction: { x: 0, y: 1, z: 0 }, strength: 0.012 }, gnarliness: { 0: 0.04, 1: 0.14, 2: 0.16, 3: 0.1 },
			length: { 0: 42, 1: 30, 2: 14, 3: 6 }, radius: { 0: 1.8, 1: 0.55, 2: 0.6, 3: 0.6 }, sections: { 0: 10, 1: 6, 2: 4, 3: 2 }, segments: { 0: 8, 1: 5, 2: 3, 3: 3 }, start: { 1: 0.56, 2: 0.35, 3: 0.3 }, taper: { 0: 0.6, 1: 0.65, 2: 0.7, 3: 0.7 }, twist: { 0: 0, 1: 0, 2: 0, 3: 0 } },
		leaves: { count: 3, start: 0.2, angle: 45, size: 1, sizeVariance: 0.3 },
	},
}

const files = [], models = []
let at = 0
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
	// 0 in the heart of the crown, 1 at its skin
	const out = p => Math.hypot(p.x, (p.y - mid.y) / (p.y > mid.y ? 1 - mid.y : mid.y - y0 + 0.02), p.z)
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
		// leaves: a fair pick of them all, larger where fewer
		const pick = leaves.map(l => [R(), l]).sort((a, b) => a[0] - b[0]).slice(0, K.keep[light ? 1 : 0]).map(a => a[1])
		const size = K.card * (light ? 1.55 : 1) * Math.sqrt(Math.min(1.3, K.keep[light ? 1 : 0] / pick.length))
		for (const l of pick) {
			const c = to(l.origin), o = clamp(out(c)), dir = new THREE.Vector3(0, 1, 0).applyEuler(l.orientation)
			// a card's way: its twig's, outwards, and up (pine) or hanging (plane)
			dir.add(new THREE.Vector3(c.x, 0, c.z).multiplyScalar(0.7)).add(new THREE.Vector3(0, 0.35 - K.droop, 0)).normalize()
			const side = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).cross(dir).normalize(), other = new THREE.Vector3().crossVectors(dir, side), s = size * l.size
			const turnLight = 0.82 + 0.3 * R()
			for (const w of light ? [side] : [side, other]) {
				const b = pos.length / 3
				for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
					// sizes are in crown radii; upwards the unit tree is squeezed by its aspect
					const q = c.clone().add(new THREE.Vector3().addScaledVector(w, (u - 0.5) * s).addScaledVector(dir, (v - 0.35) * s).multiply(new THREE.Vector3(1, K.aspect, 1)))
					const n = new THREE.Vector3(q.x - mid.x, (q.y - mid.y) / K.aspect, q.z - mid.z).normalize().multiplyScalar(0.8).add(new THREE.Vector3(0, 0.45, 0)).normalize() // lit as one round crown, not card by card
					pos.push(q.x, Math.max(q.y, 0.05), q.z); nor.push(n.x, n.y, n.z); uv.push((K.cell + 0.02 + u * 0.96) / 2, 0.02 + v * 0.97); bark.push(0)
					const h = smooth((q.y - y0) / (1 - y0)), k = (0.42 + 0.58 * smooth(o * 1.15)) * turnLight * K.gain // toon.mjs's painted light, and dark in the heart
					col.push((0.6 + 0.66 * h) * k, (0.64 + 0.58 * h) * k, (0.6 + 0.2 * h) * k)
				}
				idx.push(b, b + 1, b + 2, b, b + 2, b + 3)
			}
		}
		const nv = pos.length / 3, nt = idx.length / 3, pad = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4)])
		const q = (T, a, k) => pad(Buffer.from(T.from(a, v => Math.round(clamp(v * k, T === Uint8Array ? 0 : -32767, T === Uint8Array ? 255 : 32767))).buffer))
		const parts = [q(Int16Array, pos, 16000), pad(Buffer.from(Uint16Array.from(idx).buffer)), q(Int8Array, nor, 127), q(Uint8Array, uv, 255), q(Uint8Array, col, 150), q(Uint8Array, bark, 1)]
		if (Math.max(...pos.map(Math.abs)) > 2.04 || nv > 65535) throw new Error(name + ' does not fit the file')
		const buf = Buffer.concat(parts)
		models.push({ name, light, nv, nt, at }); files.push(buf); at += buf.length
		console.log(name, seed, light ? 'light' : 'full ', nt, 'triangles', nv, 'vertices; crown from', y0.toFixed(2), 'of', leaves.length, 'leaf spots', pick.length, 'cards; natural radius/height', (rad / top).toFixed(2))
	}
}
const json = Buffer.from(JSON.stringify({ models })), head = Buffer.alloc(8), body = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)])
head.write('LTR1'); head.writeUInt32LE(body.length, 4)
const file = Buffer.concat([head, body, ...files])
writeFileSync(new URL('../data/models/leaf_trees.bin', import.meta.url), file)
console.log('data/models/leaf_trees.bin', (file.length / 1024).toFixed(0), 'KB')
