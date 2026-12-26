// On trial: trees with branches and leaves in place of the lumps, near the camera, on one stretch of the boulevard.
// Shapes: data/models/leaf_trees.bin (scripts/build_leaf_trees.mjs), fetched when the camera first comes near.
// Which tree stands where, its height and its crown stay the register's (inventoryTrees.mjs).
// ?trees=plain: the lumps everywhere, to compare.
import * as THREE from 'three'
import { swaying } from './toon.mjs?v=2'

const FILE = new URL('../data/models/leaf_trees.bin?v=1', import.meta.url)
// the stretch: the boulevard south of the Government House, [lon, lat] corners; both kinds stand there in numbers
export const STRETCH = [49.8465, 40.3690, 49.8535, 40.3728]
const KIND = { pinus: 'pine', platanus: 'plane' }
export const LEAFY = new URLSearchParams(globalThis.location?.search ?? '').get('trees') !== 'plain'
export function leafKind(latin, lon, lat) {
	if (!LEAFY || lon < STRETCH[0] || lon > STRETCH[2] || lat < STRETCH[1] || lat > STRETCH[3]) return null
	return KIND[(latin || '').trim().toLowerCase().split(/\s+/)[0]] || null
}

// where the leaves were last sorted out from (x, z) and how far they reach (0: nowhere): the lumps of the same trees fold up within it
const uLeaf = { value: new THREE.Vector3() }
const FOLD = `
#ifdef USE_INSTANCING
	if (distance(instanceMatrix[3].xz, uLeaf.xy) < uLeaf.z) transformed = vec3(0.0);
#endif`
const folding = sh => {
	sh.uniforms.uLeaf = uLeaf
	sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uLeaf;').replace('#include <project_vertex>', FOLD + '\n#include <project_vertex>')
}
// the lumps' material and their shadows', for the trees that have leaves near by
export function foldingLumps(material) {
	const m = swaying(material.clone()), sway = m.onBeforeCompile, key = m.customProgramCacheKey()
	m.onBeforeCompile = sh => { sway(sh); folding(sh) }
	m.customProgramCacheKey = () => key + '-fold'
	const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide })
	depth.onBeforeCompile = folding
	depth.customProgramCacheKey = () => 'leaf-fold'
	return { material: m, depth }
}

export function readLeafTrees(buf) {
	const dv = new DataView(buf)
	if (dv.getUint32(0) !== 0x4c545231) throw new Error('leaf trees: bad header') // 'LTR1'
	const len = dv.getUint32(4, true), { models } = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, len))), out = {}
	for (const { name, light, nv, nt, at } of models) {
		let o = 8 + len + at
		const take = (T, n) => { const a = new T(buf, o, n); o += Math.ceil(a.byteLength / 4) * 4; return a }
		const P = take(Int16Array, nv * 3), I = take(Uint16Array, nt * 3), N = take(Int8Array, nv * 3), U = take(Uint8Array, nv * 2), C = take(Uint8Array, nv * 3), B = take(Uint8Array, nv)
		const g = new THREE.BufferGeometry(), set = (k, a, n, by) => g.setAttribute(k, new THREE.BufferAttribute(Float32Array.from(a, v => v / by), n))
		set('position', P, 3, 16000); set('normal', N, 3, 127); set('uv', U, 2, 255); set('color', C, 3, 150); set('bark', B, 1, 1)
		g.setIndex(new THREE.BufferAttribute(I.slice(), 1))
		;((out[name] ||= { full: [], light: [] })[light ? 'light' : 'full']).push(g)
	}
	return out
}

// The leaves, painted here: left half a pine shoot in needles, right half a twig of plane leaves, both growing up from the
// bottom edge; near white, since each tree brings its own green
const CELL = 256
function paintLeaves() {
	const cv = document.createElement('canvas'); cv.width = CELL * 2; cv.height = CELL
	const c = cv.getContext('2d', { willReadFrequently: true })
	let s = 7
	const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }, grey = (l, warm = 0) => `rgb(${l + warm},${l},${l - 22 - warm})`
	c.lineCap = 'round'
	// a branch end: a bare twig that forks, and at every tip a tuft of long needles, spread like a brush
	const tuft = (x, y, a, n) => {
		for (let i = 0; i < n; i++) {
			const b = a + (R() - 0.5) * 3.4, L = (15 + 17 * R()) * (1.25 - 0.3 * Math.abs(b - a)), dx = Math.sin(a) * 14 * R(), dy = Math.cos(a) * 14 * R()
			c.strokeStyle = grey(130 + 115 * R(), 6); c.lineWidth = 1 + 0.6 * R()
			c.beginPath(); c.moveTo(x - dx, y + dy); c.lineTo(x - dx + Math.sin(b) * L, y + dy - Math.cos(b) * L); c.stroke()
		}
	}
	c.save(); c.beginPath(); c.rect(0, 0, CELL, CELL); c.clip()
	c.strokeStyle = 'rgb(120,96,72)'
	const tips = []
	for (let i = 0; i < 34; i++) { const t = i / 33, a = (i % 2 ? 1 : -1) * (0.25 + 0.95 * R()) * (1.1 - 0.5 * t), l = (30 + 72 * R()) * (1.05 - 0.45 * t), y = 236 - 176 * t; tips.push([128 + Math.sin(a) * l, y - Math.cos(a) * l * 0.55, a, y]) }
	c.lineWidth = 3; c.beginPath(); c.moveTo(128, 254); c.lineTo(128, 60); c.stroke()
	c.lineWidth = 1.6; for (const [x, y, , y0] of tips) { c.beginPath(); c.moveTo(128, y0); c.lineTo(x, y); c.stroke() }
	for (const [x, y, a] of tips) tuft(x, y, a, 30)
	c.restore()
	// a plane's leaf: five pointed lobes, the middle one longest
	const leaf = (x, y, a, r) => {
		c.save(); c.translate(x, y); c.rotate(a)
		const l = 165 + 80 * R(), P = [[0, 0], [-0.5, 0.02], [-0.92, -0.2], [-0.52, -0.42], [-0.72, -0.86], [-0.3, -0.72], [0, -1.25], [0.3, -0.72], [0.72, -0.86], [0.52, -0.42], [0.92, -0.2], [0.5, 0.02]]
		c.fillStyle = grey(l, 4); c.beginPath(); P.forEach(([u, v], i) => c[i ? 'lineTo' : 'moveTo'](u * r, v * r)); c.closePath(); c.fill()
		c.strokeStyle = grey(l + 22, 6); c.lineWidth = 1.4
		for (const [u, v] of [[0, -1.1], [-0.62, -0.72], [0.62, -0.72], [-0.75, -0.18], [0.75, -0.18]]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(u * r, v * r); c.stroke() }
		c.restore()
	}
	c.save(); c.beginPath(); c.rect(CELL, 0, CELL, CELL); c.clip()
	c.strokeStyle = 'rgb(128,112,84)'; c.lineWidth = 4
	for (const [x0, y0, x1, y1] of [[384, 252, 384, 90], [384, 200, 322, 140], [384, 185, 448, 128]]) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke() }
	for (let i = 0; i < 17; i++) {
		const t = i / 16, a = (i * 2.4) % (Math.PI * 2), d = 22 + 74 * Math.sqrt(R())
		leaf(384 + Math.cos(a) * d, 128 + Math.sin(a) * d * 0.95, (R() - 0.5) * 1.6 + Math.cos(a) * 0.7, 27 + 12 * R() - 4 * t)
	}
	c.restore()
	return c.getImageData(0, 0, CELL * 2, CELL).data
}
// its smaller copies by hand: averaged as usual, leaves would thin out with distance, so each keeps the share of the picture they cover
const CUT = 0.4
function leafTexture() {
	const px = paintLeaves(), W = CELL * 2
	let w = W, h = CELL, a = new Float32Array(w * h * 4)
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((h - 1 - y) * w + x) * 4, o = (y * w + x) * 4, k = px[i + 3] / 255; a[o] = px[i] * k; a[o + 1] = px[i + 1] * k; a[o + 2] = px[i + 2] * k; a[o + 3] = k }
	const cover = (a, w, h, cell, k) => { let n = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w / 2; x++) if (a[(y * w + x + cell * w / 2) * 4 + 3] * k > CUT) n++; return n / (h * w / 2) }
	const want = [0, 1].map(c => cover(a, w, h, c, 1)), mean = [0, 1].map(c => { const s = [0, 0, 0, 0]; for (let y = 0; y < h; y++) for (let x = 0; x < w / 2; x++) for (let k = 0; k < 4; k++) s[k] += a[(y * w + x + c * w / 2) * 4 + k]; return s.slice(0, 3).map(v => v / s[3]) })
	const mipmaps = []
	for (;;) {
		const gain = [0, 1].map(c => { let lo = 0.5, hi = 8; for (let i = 0; i < 14; i++) { const k = (lo + hi) / 2; if (cover(a, w, h, c, k) < want[c]) lo = k; else hi = k } return mipmaps.length ? hi : 1 })
		const d = new Uint8Array(w * h * 4)
		for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
			const o = (y * w + x) * 4, c = x < w / 2 ? 0 : 1, k = a[o + 3]
			for (let j = 0; j < 3; j++) d[o + j] = k > 0.02 ? a[o + j] / k : mean[c][j]
			d[o + 3] = Math.min(255, k * gain[c] * 255)
			if (y < Math.max(1, h / 64) && Math.abs(x + 0.5 - w / 2) <= Math.max(1, w / 128)) d.fill(255, o, o + 4) // the bark's plain spot
		}
		mipmaps.push({ data: d, width: w, height: h })
		if (w === 1 && h === 1) break
		const w2 = Math.max(1, w >> 1), h2 = Math.max(1, h >> 1), b = new Float32Array(w2 * h2 * 4)
		for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) for (let j = 0; j < 4; j++) {
			let s = 0
			for (const [i, k] of [[0, 0], [1, 0], [0, 1], [1, 1]]) s += a[(Math.min(h - 1, y * 2 + k) * w + Math.min(w - 1, x * 2 + i)) * 4 + j]
			b[(y * w2 + x) * 4 + j] = s / 4
		}
		a = b; w = w2; h = h2
	}
	const t = new THREE.DataTexture(mipmaps[0].data, W, CELL)
	t.mipmaps = mipmaps; t.generateMipmaps = false
	t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter
	t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true
	return t
}
function leafMaterial() {
	const m = swaying(new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: CUT, alphaToCoverage: true, vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, envMapIntensity: 0.3 }))
	const sway = m.onBeforeCompile, key = m.customProgramCacheKey()
	m.onBeforeCompile = sh => {
		sway(sh)
		// a card is lit as its part of the round crown, from whichever side it is seen
		sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
	}
	m.customProgramCacheKey = () => key + '-leaf'
	return m
}

const hash = n => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v) }
// trees: [{ x, z, h, r, hidden, leaf: 'pine' | 'plane', tint: Color }]. Within `reach` m of the camera each has leaves,
// within `full` m the full model. update(camera position) -> true when what casts shadows changed
export function buildLeafTrees(trees, ground, { full = 90, reach = 250, load = 700 } = {}) {
	const group = new THREE.Group(); group.name = 'leaf trees'
	const box = trees.reduce((b, t) => [Math.min(b[0], t.x), Math.min(b[1], t.z), Math.max(b[2], t.x), Math.max(b[3], t.z)], [Infinity, Infinity, -Infinity, -Infinity])
	const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), last = new THREE.Vector3(Infinity, 0, 0)
	let sets = null, asked = false, stale = true, on = true
	async function fetchThem() {
		const r = await fetch(FILE)
		if (!r.ok) throw new Error('HTTP ' + r.status)
		const shapes = readLeafTrees(await r.arrayBuffer()), material = leafMaterial(), made = {}
		for (const [kind, G] of Object.entries(shapes)) {
			const n = trees.filter(t => t.leaf === kind).length
			made[kind] = Object.fromEntries(Object.entries(G).map(([level, list]) => [level, list.map(g => {
				const mesh = new THREE.InstancedMesh(g, material, n)
				mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.setColorAt(0, new THREE.Color()); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage)
				mesh.count = 0; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false // the camera stands among them
				mesh.name = `leaf-${kind}-${level}`; mesh.userData.noLift = true
				group.add(mesh); mesh.updateMatrixWorld(true)
				return mesh
			})]))
		}
		sets = made; stale = true
	}
	function update(cam) {
		if (!sets) {
			if (!asked && Math.hypot(Math.max(box[0] - cam.x, 0, cam.x - box[2]), cam.y, Math.max(box[1] - cam.z, 0, cam.z - box[3])) < load) { asked = true; fetchThem().catch(e => console.warn('trees stay plain:', e)) }
			return false
		}
		if (!stale && last.distanceToSquared(cam) < 9) return false
		last.copy(cam); stale = false
		const all = Object.values(sets).flatMap(k => [...k.full, ...k.light]), before = all.reduce((a, x) => a + x.count, 0)
		for (const x of all) x.count = 0
		const dy = cam.y - ground(cam.x, cam.z), R = on ? Math.sqrt(Math.max(reach * reach - dy * dy, 0)) : 0, F = Math.sqrt(Math.max(full * full - dy * dy, 0))
		uLeaf.value.set(cam.x, cam.z, R)
		if (R) for (const t of trees) {
			const d = Math.hypot(t.x - cam.x, t.z - cam.z)
			if (t.hidden || d >= R) continue
			const k = hash(t.x + t.z * 1.7), G = sets[t.leaf][d < F ? 'full' : 'light'], mesh = G[Math.floor(hash(k * 57) * G.length)], i = mesh.count++
			mesh.setMatrixAt(i, m.compose(v.set(t.x, 0, t.z), q.setFromAxisAngle(up, k * Math.PI * 2), s.set(t.r, t.h, t.r)))
			mesh.setColorAt(i, t.tint)
		}
		let now = 0
		for (const x of all) { now += x.count; x.visible = x.count > 0; x.instanceMatrix.needsUpdate = x.instanceColor.needsUpdate = true }
		return now > 0 || before > 0
	}
	return { group, update, refresh() { stale = true }, trees, get ready() { return !!sets }, show(v, o = {}) { on = v; full = o.full ?? full; reach = o.reach ?? reach; stale = true } } // tests: show(false) the lumps again, or other distances
}
