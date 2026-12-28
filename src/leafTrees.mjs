// Pines, planes, cypresses and olives (43,000 of the register's 71,000 trees) with branches and leaves in place of the
// lumps, near the camera.
// Shapes: data/models/leaf_trees.bin (scripts/build_leaf_trees.mjs), fetched when the camera first comes near.
// Which tree stands where, its height and its crown stay the register's (inventoryTrees.mjs).
// ?trees=plain: the lumps everywhere, to compare.
import * as THREE from 'three'
import { swaying } from './toon.mjs?v=4'

const FILE = new URL('../data/models/leaf_trees.bin?v=5', import.meta.url)
const KIND = { pinus: 'pine', platanus: 'plane', cupressus: 'cypress', mediterranean: 'cypress', leylandi: 'cypress', olea: 'olive' } // 'Mediterranean cypress', 'Leylandi': as the register writes them
export const LEAFY = new URLSearchParams(globalThis.location?.search ?? '').get('trees') !== 'plain'
// the other broad-leaved trees borrow the plane's branches, the other narrow ones the cypress's: nearer the truth than lumps
const LIKE = { broad: 'plane', spreading: 'plane', column: 'cypress' }
export function leafKind(latin, form) {
	return LEAFY && (KIND[(latin || '').trim().toLowerCase().split(/\s+/)[0]] || LIKE[form]) || null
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

// The leaves, painted here side by side: a pine shoot in needles, a twig of plane leaves, a cypress spray, a twig of olive
// leaves, all growing up from the bottom edge; near white, since each tree brings its own green
const CELL = 256, CELLS = 4
function paintLeaves() {
	const cv = document.createElement('canvas'); cv.width = CELL * CELLS; cv.height = CELL
	const c = cv.getContext('2d', { willReadFrequently: true })
	let s = 7
	const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }, grey = (l, warm = 0) => `rgb(${l + warm},${l},${l - 22 - warm})`
	c.lineCap = 'round'
	// a branch end: straight shoots fanning out from the foot, each a narrow brush of needles that ends in a point, so
	// that small and far away the edge still is a row of points
	const shoot = (a, len) => {
		const sa = Math.sin(a), ca = Math.cos(a), n = Math.round(len * 1.25)
		for (let i = 0; i < n; i++) {
			const t = 0.12 + 0.88 * i / n, b = a + (i % 2 ? 1 : -1) * (0.35 + 0.55 * R()) * (1.15 - 0.65 * t), L = (30 + 16 * R()) * (1 - 0.3 * t), x = 128 + sa * len * t, y = 256 - ca * len * t
			c.strokeStyle = grey(95 + 60 * t + 95 * R(), 5); c.lineWidth = 1.1 + 0.7 * R()
			c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(b) * L, y - Math.cos(b) * L); c.stroke()
		}
	}
	c.save(); c.beginPath(); c.rect(0, 0, CELL, CELL); c.clip()
	for (const [a, l] of [[-0.98, 104], [0.92, 116], [-0.72, 152], [0.66, 138], [-0.46, 160], [0.42, 184], [-0.22, 206], [0.2, 176], [-0.02, 214]]) shoot(a, l)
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
	for (let i = 0; i < 34; i++) {
		const t = i / 33, a = (i * 2.4) % (Math.PI * 2), d = 98 * Math.sqrt((i + 0.5) / 34)
		leaf(384 + Math.cos(a) * d, 128 + Math.sin(a) * d * 0.95, (R() - 0.5) * 1.6 + Math.cos(a) * 0.7, 27 + 12 * R() - 4 * t)
	}
	c.restore()
	// a cypress spray: a plume of short upright twigs, all scales, no single leaf to be seen
	c.save(); c.beginPath(); c.rect(CELL * 2, 0, CELL, CELL); c.clip()
	const twig = (x, y, a, len, w) => {
		for (let i = 0, n = Math.round(len / 3.2); i < n; i++) {
			const t = i / n, b = a + (i % 2 ? 1 : -1) * (0.35 + 0.3 * R()), L = (15 + 9 * R()) * (1.1 - 0.7 * t), px = x + Math.sin(a) * len * t, py = y - Math.cos(a) * len * t
			c.strokeStyle = grey(105 + 60 * t + 80 * R(), 4); c.lineWidth = w * (0.8 + 0.5 * R())
			c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.sin(b) * L, py - Math.cos(b) * L); c.stroke()
		}
	}
	for (let i = 0; i < 26; i++) { const t = i / 25, k = i % 2 ? 1 : -1; twig(640 + k * (8 + 30 * R()) * (1 - t), 252 - 150 * t, k * (0.12 + 0.62 * R()) * (1 - 0.65 * t), (62 + 46 * R()) * (1 - 0.15 * t), 4.2) }
	twig(640, 254, 0, 232, 4.6)
	c.restore()
	// an olive twig: narrow leaves in pairs, grey-green, some showing their silver underside
	c.save(); c.beginPath(); c.rect(CELL * 3, 0, CELL, CELL); c.clip()
	for (const [a, len] of [[-1, 120], [0.96, 126], [-0.62, 172], [0.58, 164], [-0.28, 204], [0.26, 196], [0, 214]]) {
		c.strokeStyle = 'rgb(140,130,112)'; c.lineWidth = 2
		c.beginPath(); c.moveTo(896, 254); c.lineTo(896 + Math.sin(a) * len, 254 - Math.cos(a) * len); c.stroke()
		for (let i = 0, n = Math.round(len / 7); i < n; i++) {
			const t = 0.16 + 0.84 * i / (n - 1), b = a + (i % 2 ? 1 : -1) * (0.5 + 0.55 * R()) * (1.1 - 0.75 * t), L = 32 + 14 * R(), l = R() < 0.22 ? 212 : 130 + 60 * R()
			c.save(); c.translate(896 + Math.sin(a) * len * t, 254 - Math.cos(a) * len * t); c.rotate(b)
			c.fillStyle = `rgb(${l},${l},${l - 8})`; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-5.6, -L * 0.5, 0, -L); c.quadraticCurveTo(5.6, -L * 0.5, 0, 0); c.fill()
			c.restore()
		}
	}
	c.restore()
	return c.getImageData(0, 0, CELL * CELLS, CELL).data
}
// its smaller copies by hand: averaged as usual, leaves would thin out with distance, so each keeps the share of the picture they cover
const CUT = 0.4
function leafTexture() {
	const px = paintLeaves(), W = CELL * CELLS, all = [...Array(CELLS).keys()]
	let w = W, h = CELL, a = new Float32Array(w * h * 4)
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((h - 1 - y) * w + x) * 4, o = (y * w + x) * 4, k = px[i + 3] / 255; a[o] = px[i] * k; a[o + 1] = px[i + 1] * k; a[o + 2] = px[i + 2] * k; a[o + 3] = k }
	// one quarter's own pixels; the last copies are narrower than four, and quarters share them
	const span = (w, c) => { const x0 = Math.floor(c * w / CELLS); return [x0, Math.max(x0 + 1, Math.floor((c + 1) * w / CELLS))] }
	const cover = (a, w, h, c, k) => { const [x0, x1] = span(w, c); let n = 0; for (let y = 0; y < h; y++) for (let x = x0; x < x1; x++) if (a[(y * w + x) * 4 + 3] * k > CUT) n++; return n / (h * (x1 - x0)) }
	const want = all.map(c => cover(a, w, h, c, 1)), mean = all.map(c => { const s = [0, 0, 0, 0], [x0, x1] = span(w, c); for (let y = 0; y < h; y++) for (let x = x0; x < x1; x++) for (let k = 0; k < 4; k++) s[k] += a[(y * w + x) * 4 + k]; return s.slice(0, 3).map(v => v / s[3]) })
	const mipmaps = []
	for (;;) {
		const gain = all.map(c => { let lo = 0.5, hi = 8; for (let i = 0; i < 14; i++) { const k = (lo + hi) / 2; if (cover(a, w, h, c, k) < want[c]) lo = k; else hi = k } return mipmaps.length ? hi : 1 })
		const d = new Uint8Array(w * h * 4)
		for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
			const o = (y * w + x) * 4, c = Math.floor(x * CELLS / w), k = a[o + 3]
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
// leaves shade each other and came out about half as bright as the lumps, a dark patch round the camera seen from above
const GAIN = { pine: 1.7, plane: 1.55, cypress: 1.5, olive: 1.95 }
// trees: [{ x, z, h, r, hidden, leaf: 'pine' | 'plane' | 'cypress' | 'olive', tint: Color }]. Within `reach` m of the camera each has leaves,
// within `full` m the full model, but no more than `most` trees, `mostFull` of them full: the nearest. In the thickest
// parks (2,300 such trees within 250 m) the leaves therefore end sooner. update(camera position) -> true when what casts shadows changed
export function buildLeafTrees(trees, ground, { full = 90, reach = 250, load = 700, most = 900, mostFull = 240 } = {}) {
	const group = new THREE.Group(); group.name = 'leaf trees'
	const C = 50, cells = new Map(), key = (i, j) => (i + 32768) * 65536 + (j + 32768)
	for (const t of trees) { const k = key(Math.floor(t.x / C), Math.floor(t.z / C)), a = cells.get(k); if (a) a.push(t); else cells.set(k, [t]) }
	const around = (x, z, r, f) => { // f(trees of a cell) for every cell within r m; stops when f returns true
		for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) { const a = cells.get(key(i, j)); if (a && f(a)) return true }
		return false
	}
	const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), last = new THREE.Vector3(Infinity, 0, 0), c = new THREE.Color()
	const near = [] // the trees with leaves, nearest first: what stands behind them is hidden before it is painted
	let sets = null, asked = false, stale = true, on = true
	async function fetchThem() {
		const r = await fetch(FILE)
		if (!r.ok) throw new Error('HTTP ' + r.status)
		const shapes = readLeafTrees(await r.arrayBuffer()), material = leafMaterial(), made = {}
		for (const [kind, G] of Object.entries(shapes)) {
			const n = trees.reduce((a, t) => a + (t.leaf === kind), 0)
			made[kind] = Object.fromEntries(Object.entries(G).map(([level, list]) => [level, list.map(g => {
				const mesh = new THREE.InstancedMesh(g, material, Math.max(1, Math.min(n, level === 'full' ? mostFull : most)))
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
			if (!asked && cam.y - ground(cam.x, cam.z) < load && around(cam.x, cam.z, load, () => true)) { asked = true; fetchThem().catch(e => console.warn('trees stay plain:', e)) }
			return false
		}
		if (!stale && last.distanceToSquared(cam) < 9) return false
		last.copy(cam); stale = false
		const all = Object.values(sets).flatMap(k => [...k.full, ...k.light]), before = all.reduce((a, x) => a + x.count, 0)
		for (const x of all) x.count = 0
		const dy = cam.y - ground(cam.x, cam.z), F = Math.sqrt(Math.max(full * full - dy * dy, 0))
		let R = on ? Math.sqrt(Math.max(reach * reach - dy * dy, 0)) : 0, fulls = 0
		near.length = 0
		if (R) around(cam.x, cam.z, R, a => { for (const t of a) { t.d = Math.hypot(t.x - cam.x, t.z - cam.z); if (!t.hidden && t.d < R) near.push(t) } })
		near.sort((a, b) => a.d - b.d)
		if (near.length > most) { R = (near[most - 1].d + near[most].d) / 2; near.length = most } // the lumps begin between the two
		uLeaf.value.set(cam.x, cam.z, R)
		for (const t of near) {
			const k = hash(t.x + t.z * 1.7), G = sets[t.leaf][t.d < F && fulls++ < mostFull ? 'full' : 'light'], mesh = G[Math.floor(hash(k * 57) * G.length)], i = mesh.count++
			mesh.setMatrixAt(i, m.compose(v.set(t.x, 0, t.z), q.setFromAxisAngle(up, k * Math.PI * 2), s.set(t.r, t.h, t.r)))
			mesh.setColorAt(i, c.copy(t.tint).multiplyScalar(GAIN[t.leaf]))
		}
		let now = 0
		for (const x of all) { now += x.count; x.visible = x.count > 0; if (!x.count) continue
			for (const a of [x.instanceMatrix, x.instanceColor]) { a.clearUpdateRanges(); a.addUpdateRange(0, x.count * a.itemSize); a.needsUpdate = true } }
		return now > 0 || before > 0
	}
	return { group, update, refresh() { stale = true }, trees, get ready() { return !!sets }, show(v, o = {}) { on = v; full = o.full ?? full; reach = o.reach ?? reach; most = Math.min(o.most ?? most, 900); mostFull = Math.min(o.mostFull ?? mostFull, 240); stale = true } } // tests: show(false) the lumps again, or other distances
}
