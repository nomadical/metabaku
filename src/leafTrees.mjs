// Trees, palms and shrubs with branches and leaves in place of the lumps, near the camera: those with a species, and the many more
// that only satellite photos know, of a kind guessed in treeKinds.mjs.
// Shapes: data/models/leaf_trees.bin (scripts/build_leaf_trees.mjs), fetched when the camera first comes near; palms and shrubs: leafShapes.mjs.
// Which tree stands where, its height and its crown stay the register's (inventoryTrees.mjs).
// ?trees=plain: the lumps everywhere, to compare.
import * as THREE from 'three'
import { swaying } from './toon.mjs?v=8'
import { wear } from './surfaceScan.mjs?v=2'
import { palm, shrub } from './leafShapes.mjs?v=1'
import { KINDS } from './treeKinds.mjs?v=1'

const FILE = new URL('../data/models/leaf_trees.bin?v=6', import.meta.url), SHEET = new URL('../data/models/leaf_sheet.png?v=1', import.meta.url)
const KIND = { pinus: 'pine', cedrus: 'pine', platanus: 'plane', acer: 'plane', cupressus: 'cypress', mediterranean: 'cypress', leylandi: 'cypress', olea: 'olive', elaeagnus: 'olive',
	ailanthus: 'ash', fraxinus: 'ash', juglans: 'ash', robinia: 'ash', gleditsia: 'ash', acacia: 'acacia', albizia: 'acacia', sophora: 'acacia', styphnolobium: 'acacia', melia: 'acacia', koelreuteria: 'acacia', pistacia: 'acacia' } // 'Mediterranean cypress', 'Leylandi': as the register writes them
export const LEAFY = new URLSearchParams(globalThis.location?.search ?? '').get('trees') !== 'plain'
// the others by their shape: small-leaved and tall like an elm, or low and wide like a mulberry; narrow ones as cypresses: nearer the truth than lumps
const LIKE = { broad: 'elm', spreading: 'mulberry', cone: 'pine', column: 'cypress', palm: 'palm', shrub: 'shrub' }
export function leafKind(latin, form) {
	return LEAFY && (KIND[(latin || '').trim().toLowerCase().split(/\s+/)[0]] || LIKE[form]) || null
}

// where the leaves were last sorted out from (x, z) and how far they reach (0: nowhere): the lumps of the same trees fold up within it
export const uLeaf = { value: new THREE.Vector3() }
const FOLD = `
#ifdef USE_INSTANCING
	if (distance(instanceMatrix[3].xz, uLeaf.xy) < uLeaf.z) transformed = vec3(0.0);
#endif`
const folding = sh => {
	sh.uniforms.uLeaf = uLeaf
	sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uLeaf;').replace('#include <project_vertex>', FOLD + '\n#include <project_vertex>')
}

// the lumps' material and their shadows', for the trees that have leaves near by; sway: for lumps taller than one metre, see toon.mjs
export function foldingLumps(material, sway1 = 1) {
	const m = swaying(material.clone(), sway1), sway = m.onBeforeCompile, key = m.customProgramCacheKey()
	m.onBeforeCompile = sh => { sway(sh); folding(sh) }
	m.customProgramCacheKey = () => key + '-fold'
	const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide })
	depth.onBeforeCompile = folding
	depth.customProgramCacheKey = () => 'leaf-fold'
	return { material: m, depth }
}

const grown = f => { const make = (seed, light) => { const S = f(seed, light, f === palm ? 4 : 5, CELLS), g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', S.pos, 3], ['normal', S.nor, 3], ['uv', S.uv, 2], ['color', S.col, 3], ['bark', S.bark, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(S.idx); return g }
	return { full: [7, 41].map(s => make(s, false)), light: [7, 41].map(s => make(s, true)) } }

export function readLeafTrees(buf) {
	const dv = new DataView(buf)
	if (dv.getUint32(0) !== 0x4c545232) throw new Error('leaf trees: bad header') // 'LTR2'
	const len = dv.getUint32(4, true), { models } = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, len))), out = {}
	for (const { name, light, nv, nt, at } of models) {
		let o = 8 + len + at
		const take = (T, n) => { const a = new T(buf, o, n); o += Math.ceil(a.byteLength / 4) * 4; return a }
		const P = take(Int16Array, nv * 3), I = take(Uint16Array, nt * 3), N = take(Int8Array, nv * 3), U = take(Uint16Array, nv * 2), C = take(Uint8Array, nv * 3), B = take(Uint8Array, nv)
		const g = new THREE.BufferGeometry(), set = (k, a, n, by) => g.setAttribute(k, new THREE.BufferAttribute(Float32Array.from(a, v => v / by), n))
		set('position', P, 3, 16000); set('normal', N, 3, 127); set('uv', U, 2, 65535); set('color', C, 3, 150); set('bark', B, 1, 1)
		g.setIndex(new THREE.BufferAttribute(I.slice(), 1))
		;((out[name] ||= { full: [], light: [] })[light ? 'light' : 'full']).push(g)
	}
	return out
}

// The leaves, side by side, all growing up from the bottom edge, near white, since each tree brings its own green: the trees' twigs as
// TreeGen draws them (data/models/leaf_sheet.png, scripts/build_leaf_trees.mjs: pine, plane, cypress, olive, then two left empty, mulberry,
// acacia, elm, ash), and painted here into the two empty ones a palm's frond and a privet twig
const CELL = 512, CELLS = 10, HALF = 256 // painted in units of half a pixel's worth: 256 to a picture
function paintLeaves(twigs) {
	const cv = document.createElement('canvas'); cv.width = CELL * CELLS; cv.height = CELL
	const c = cv.getContext('2d', { willReadFrequently: true })
	let s = 7
	const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }, grey = (l, warm = 0) => `rgb(${l + warm},${l},${l - 22 - warm})`
	c.drawImage(twigs, 0, 0)
	c.lineCap = 'round'; c.scale(CELL / HALF, CELL / HALF)
	// a palm's frond: the rib up the middle, narrow leaflets to both sides, longest a third of the way up
	c.save(); c.beginPath(); c.rect(HALF * 4, 0, HALF, HALF); c.clip()
	for (let i = 0; i < 128; i++) {
		const t = i / 127, k = i % 2 ? 1 : -1, y = 250 - 236 * t, L = 118 * Math.min(1, 0.35 + t * 2.4) * (1 - 0.72 * t ** 2.2) * (0.88 + 0.2 * R()), b = 0.95 - 0.5 * t + (R() - 0.5) * 0.16, l = 125 + 75 * R(), x = HALF * 4.5, ex = x + k * Math.sin(b) * L, ey = Math.max(3, y - Math.cos(b) * L * 0.62)
		c.fillStyle = grey(l, 6); c.beginPath(); c.moveTo(x, y - 1.6); c.quadraticCurveTo(x + (ex - x) * 0.45, y + (ey - y) * 0.45 - 3.4, ex, ey); c.quadraticCurveTo(x + (ex - x) * 0.45, y + (ey - y) * 0.45 + 2.2, x, y + 1.8); c.fill()
	}
	c.strokeStyle = 'rgb(206,196,140)'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(HALF * 4.5, 255); c.lineTo(HALF * 4.5, 20); c.stroke()
	c.restore()
	// a privet twig: small oval leaves in pairs on many thin shoots
	c.save(); c.beginPath(); c.rect(HALF * 5, 0, HALF, HALF); c.clip()
	for (const [a, len] of [[-1.15, 118], [1.1, 112], [-0.8, 158], [0.76, 150], [-0.46, 196], [0.42, 188], [-0.16, 214], [0.12, 222]]) {
		const x = HALF * 5.5, sa = Math.sin(a), ca = Math.cos(a)
		c.strokeStyle = 'rgb(120,106,80)'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(x, 254); c.lineTo(x + sa * len, 254 - ca * len); c.stroke()
		for (let i = 0, n = Math.round(len / 5.2); i < n; i++) {
			const t = 0.14 + 0.86 * i / (n - 1), b = a + (i % 2 ? 1 : -1) * (0.75 + 0.5 * R()) * (1.1 - 0.7 * t), L = 17 + 8 * R(), w = L * 0.3, l = 125 + 95 * R()
			c.save(); c.translate(x + sa * len * t, 254 - ca * len * t); c.rotate(b)
			c.fillStyle = grey(l, 5); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-w * 1.5, -L * 0.5, 0, -L); c.quadraticCurveTo(w * 1.5, -L * 0.5, 0, 0); c.fill()
			c.strokeStyle = grey(Math.min(235, l + 25), 5); c.lineWidth = 0.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -L * 0.9); c.stroke()
			c.restore()
		}
	}
	c.restore()
	return c.getImageData(0, 0, CELL * CELLS, CELL).data
}
// its smaller copies by hand: averaged as usual, leaves would thin out with distance, so each keeps the share of the picture they cover
const CUT = 0.4
function leafTexture(twigs) {
	const px = paintLeaves(twigs), W = CELL * CELLS, all = [...Array(CELLS).keys()]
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
			if (y < Math.max(1, h / 64) && Math.abs(x + 0.5 - w / 2) <= Math.max(1, w / 512)) d.fill(255, o, o + 4) // the bark's plain spot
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
function leafMaterial(twigs) {
	const m = swaying(new THREE.MeshStandardMaterial({ map: leafTexture(twigs), alphaTest: CUT, alphaToCoverage: true, vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, envMapIntensity: 0.3 }))
	const sway = m.onBeforeCompile, key = m.customProgramCacheKey()
	m.onBeforeCompile = sh => {
		sway(sh)
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vBark;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBark = bark;')
		// the sun behind a leaf shines through it, yellower: strongest looking towards the sun
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBark;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
	{ float thru = pow(max(0.0, -dot(geometryViewDir, directionalLights[0].direction)), 3.0);
	reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.15, 1.2, 0.45) * directionalLights[0].color * (0.03 + 0.3 * thru) * (1.0 - vBark); }
#endif`)
		// a card is lit as its part of the round crown, from whichever side it is seen
		sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
	}
	m.customProgramCacheKey = () => key + '-leaf'
	return wear(m, 'bark')
}

const hash = n => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v) }
// leaves shade each other and came out about half as bright as the lumps, a dark patch round the camera seen from above
const GAIN = { pine: 1.5, plane: 1.55, cypress: 1.5, olive: 1.95, palm: 1.6, shrub: 1.6, elm: 1.5, mulberry: 1.5, ash: 1.5, acacia: 1.5 }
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
	const WIDEST = { pine: 0.4, cypress: 0.24, elm: 0.5, ash: 0.5, plane: 0.5 } // crown radius over height: satellite crowns run together, and a shape pulled wide shows its cards
	// trees that exist only as numbers in tiles (tiles.mjs: { near: InstancedMesh with userData.tags, tx, tz } of `size` m), { r, h } a tree's size at scale 1:
	// 250,000 of them, looked through tile by tile, those near the camera lent an object
	let crowds = null, lent = 0
	const pool = []
	const inReach = (t, x, z, r) => Math.hypot(Math.max(Math.abs(t.x - x) - crowds.size / 2, 0), Math.max(Math.abs(t.z - z) - crowds.size / 2, 0)) < r
	function lend(cam, R) {
		lent = 0
		for (const t of crowds.tiles) {
			if (!inReach(t, cam.x, cam.z, R)) continue
			const M = t.near.instanceMatrix.array, C = t.near.instanceColor.array, K = t.near.userData.tags
			for (let i = 0; i < t.near.count; i++) {
				const o = i * 16, k = Math.hypot(M[o], M[o + 2]); if (!k) continue // left out: scaled to nothing
				const d = Math.hypot(M[o + 12] - cam.x, M[o + 14] - cam.z); if (d >= R) continue
				const p = pool[lent] ||= { tint: new THREE.Color() }; lent++
				p.x = M[o + 12]; p.z = M[o + 14]; p.h = M[o + 5] * crowds.h; p.leaf = KINDS[K[i]]; p.r = Math.min(k * crowds.r, (WIDEST[p.leaf] || 0.56) * p.h); p.d = d; p.tint.fromArray(C, i * 3)
				near.push(p)
			}
		}
	}
	const near = [] // the trees with leaves, nearest first: what stands behind them is hidden before it is painted
	let sets = null, asked = false, stale = true, on = true
	async function fetchThem() {
		const [r, twigs] = await Promise.all([fetch(FILE), new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('no leaf sheet')); i.src = SHEET })])
		if (!r.ok) throw new Error('HTTP ' + r.status)
		const shapes = { ...readLeafTrees(await r.arrayBuffer()), palm: grown(palm), shrub: grown(shrub) }
		const material = leafMaterial(twigs), made = {}
		for (const [kind, G] of Object.entries(shapes)) {
			const n = crowds ? Infinity : trees.reduce((a, t) => a + (t.leaf === kind), 0)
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
			if (!asked && cam.y - ground(cam.x, cam.z) < load && (around(cam.x, cam.z, load, () => true) || crowds?.tiles.some(t => inReach(t, cam.x, cam.z, load)))) { asked = true; fetchThem().catch(e => console.warn('trees stay plain:', e)) }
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
		if (R && crowds) lend(cam, R)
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
	return { group, update, also(c) { crowds = c; stale = true }, refresh() { stale = true }, trees, get ready() { return !!sets }, show(v, o = {}) { on = v; full = o.full ?? full; reach = o.reach ?? reach; most = Math.min(o.most ?? most, 900); mostFull = Math.min(o.mostFull ?? mostFull, 240); stale = true } } // tests: show(false) the lumps again, or other distances
}
