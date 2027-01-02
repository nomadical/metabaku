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

const FILE = new URL('../data/models/leaf_trees.bin?v=5', import.meta.url)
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
// trees that borrow another's branches, with leaves of their own (a picture of the sheet) and plain grey-brown bark
const FROM = { elm: ['plane', 1, 6], mulberry: ['olive', 3, 6], ash: ['plane', 1, 7], acacia: ['olive', 3, 7] }
function borrowed(G, was, cell) {
	return Object.fromEntries(Object.entries(G).map(([level, list]) => [level, list.map(g0 => {
		const g = new THREE.BufferGeometry(), uv = g0.attributes.uv.clone(), col = g0.attributes.color.clone(), bark = g0.attributes.bark
		for (const k of ['normal', 'bark']) g.setAttribute(k, g0.attributes[k]) // shared
		const pos = was === 3 ? g0.attributes.position.clone() : g0.attributes.position
		g.setAttribute('position', pos)
		if (was === 3) for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), t = Math.min(1, y / 0.1); pos.setY(i, y + 0.31 * t * t * (3 - 2 * t) * (1 - y)) } // street trees are pruned: a clear trunk, where the olive forks at the knee
		const low = i => !bark.getX(i) && g0.attributes.position.getY(i) < 0.17, I = g0.index.array // and no twigs hanging down to the knee
		g.setIndex(was === 3 ? new THREE.BufferAttribute(I.filter((_, i) => { const t = i - i % 3; return !low(I[t]) && !low(I[t + 1]) && !low(I[t + 2]) }), 1) : g0.index)
		for (let i = 0; i < uv.count; i++) {
			if (bark.getX(i)) { const l = (col.getX(i) + col.getY(i) + col.getZ(i)) / 3, k = 0.075 + l * 0.34; col.setXYZ(i, k * 1.12, k * 0.9, k * 0.72) }
			else if (uv.getY(i) > 0.01 || Math.abs(uv.getX(i) - 0.5) > 0.01) uv.setX(i, uv.getX(i) + (cell - was) / CELLS)
		}
		g.setAttribute('uv', uv); g.setAttribute('color', col)
		return g
	})]))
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

// the file was made for a sheet of four pictures side by side, now there are CELLS; the plain spot in its middle stays the middle
const sheet = a => { for (let i = 0; i < a.count; i++) if (a.getY(i) > 0.01 || Math.abs(a.getX(i) - 0.5) > 0.01) a.setX(i, a.getX(i) * 4 / CELLS) }
const grown = f => { const make = (seed, light) => { const S = f(seed, light, f === palm ? 4 : 5, CELLS), g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', S.pos, 3], ['normal', S.nor, 3], ['uv', S.uv, 2], ['color', S.col, 3], ['bark', S.bark, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(S.idx); return g }
	return { full: [7, 41].map(s => make(s, false)), light: [7, 41].map(s => make(s, true)) } }

export function readLeafTrees(buf) {
	const dv = new DataView(buf)
	if (dv.getUint32(0) !== 0x4c545231) throw new Error('leaf trees: bad header') // 'LTR1'
	const len = dv.getUint32(4, true), { models } = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, len))), out = {}
	for (const { name, light, nv, nt, at } of models) {
		let o = 8 + len + at
		const take = (T, n) => { const a = new T(buf, o, n); o += Math.ceil(a.byteLength / 4) * 4; return a }
		const P = take(Int16Array, nv * 3), I = take(Uint16Array, nt * 3), N = take(Int8Array, nv * 3), U = take(Uint8Array, nv * 2), C = take(Uint8Array, nv * 3), B = take(Uint8Array, nv)
		const g = new THREE.BufferGeometry(), set = (k, a, n, by) => g.setAttribute(k, new THREE.BufferAttribute(Float32Array.from(a, v => v / by), n))
		set('position', P, 3, 16000); set('normal', N, 3, 127); set('uv', U, 2, 255); sheet(g.attributes.uv); set('color', C, 3, 150); set('bark', B, 1, 1)
		g.setIndex(new THREE.BufferAttribute(I.slice(), 1))
		;((out[name] ||= { full: [], light: [] })[light ? 'light' : 'full']).push(g)
	}
	return out
}

// The leaves, painted here side by side: a pine shoot in needles, a twig of plane leaves, a cypress spray, a twig of olive
// leaves, a palm's frond, a privet twig, a mulberry's oval leaves, an acacia's feathered ones, all growing up from the bottom edge; near white, since each tree brings its own green
const CELL = 512, CELLS = 8, HALF = 256 // painted in units of half a pixel's worth: 256 to a picture
function paintLeaves() {
	const cv = document.createElement('canvas'); cv.width = CELL * CELLS; cv.height = CELL
	const c = cv.getContext('2d', { willReadFrequently: true })
	let s = 7
	const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }, grey = (l, warm = 0) => `rgb(${l + warm},${l},${l - 22 - warm})`
	c.lineCap = 'round'; c.scale(CELL / HALF, CELL / HALF)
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
	c.save(); c.beginPath(); c.rect(0, 0, HALF, HALF); c.clip()
	for (const [a, l] of [[-0.98, 104], [0.92, 116], [-0.72, 152], [0.66, 138], [-0.46, 160], [0.42, 184], [-0.22, 206], [0.2, 176], [-0.02, 214]]) shoot(a, l)
	c.restore()
	// a plane's leaf: five pointed lobes, the middle one longest
	const leaf = (x, y, a, r) => {
		c.save(); c.translate(x, y); c.rotate(a)
		const l = 165 + 80 * R(), P = [[0, 0], [-0.5, 0.02], [-0.92, -0.2], [-0.52, -0.42], [-0.72, -0.86], [-0.3, -0.72], [0, -1.25], [0.3, -0.72], [0.72, -0.86], [0.52, -0.42], [0.92, -0.2], [0.5, 0.02]]
		c.fillStyle = grey(l, 4); c.beginPath(); P.forEach(([u, v], i) => c[i ? 'lineTo' : 'moveTo'](u * r, v * r)); c.closePath(); c.fill()
		c.strokeStyle = grey(l + 22, 6); c.lineWidth = 0.6
		for (const [u, v] of [[0, -1.1], [-0.62, -0.72], [0.62, -0.72], [-0.75, -0.18], [0.75, -0.18]]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(u * r, v * r); c.stroke() }
		c.restore()
	}
	c.save(); c.beginPath(); c.rect(HALF, 0, HALF, HALF); c.clip()
	c.strokeStyle = 'rgb(128,112,84)'
	const twigs = [[384, 254, 384, 40, 3.4], [384, 215, 306, 150, 2.4], [384, 205, 462, 146, 2.4], [384, 150, 318, 74, 2], [384, 140, 450, 70, 2]]
	for (const [x0, y0, x1, y1, w] of twigs) { c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke() }
	// leaves the size they are, a hand across on a spray of a metre and a half: in tufts along the twigs, sky between the tufts
	for (let i = 0; i < 150; i++) {
		const [x0, y0, x1, y1] = twigs[i % 5], t = 0.18 + 0.86 * R(), a = R() * Math.PI * 2, d = 26 * Math.sqrt(R()) * (0.7 + 0.5 * t), x = x0 + (x1 - x0) * t + Math.cos(a) * d, y = y0 + (y1 - y0) * t + Math.sin(a) * d
		leaf(Math.min(Math.max(x, HALF + 15), HALF * 2 - 15), Math.min(Math.max(y, 17), 236), (R() - 0.5) * 2.4 + Math.cos(a) * 0.8, 10.5 + 5.5 * R())
	}
	c.restore()
	// a cypress spray: a plume of short upright twigs, all scales, no single leaf to be seen
	c.save(); c.beginPath(); c.rect(HALF * 2, 0, HALF, HALF); c.clip()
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
	c.save(); c.beginPath(); c.rect(HALF * 3, 0, HALF, HALF); c.clip()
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
	// oval leaves with a point, a finger long, hanging in two rows from thin twigs (mulberry, elm)
	const fan = (o, list) => list.map(([x0, y0, x1, y1, w]) => { c.lineWidth = w; c.beginPath(); c.moveTo(o + x0, y0); c.lineTo(o + x1, y1); c.stroke(); return [o + x0, y0, x1 - x0, y1 - y0] })
	c.save(); c.beginPath(); c.rect(HALF * 6, 0, HALF, HALF); c.clip()
	c.strokeStyle = 'rgb(112,98,76)'
	const thin = fan(HALF * 6, [[128, 254, 126, 26, 3], [128, 226, 40, 168, 2], [128, 214, 214, 160, 2], [127, 168, 52, 84, 1.8], [127, 156, 204, 78, 1.8], [127, 110, 84, 30, 1.5], [127, 104, 170, 28, 1.5]])
	for (let i = 0; i < 168; i++) {
		const [x0, y0, dx, dy] = thin[i % 7], t = 0.14 + 0.88 * R(), k = i % 2 ? 1 : -1, a = Math.atan2(dx, -dy) + k * (0.7 + 0.7 * R()), L = 17 + 9 * R(), w = L * (0.3 + 0.07 * R()), l = 128 + 92 * R(), off = 9 * R()
		c.save(); c.translate(Math.min(Math.max(x0 + dx * t + k * off, HALF * 6 + 17), HALF * 7 - 17), Math.max(y0 + dy * t, 20)); c.rotate(a)
		c.fillStyle = grey(l, 5); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-w * 1.5, -L * 0.12, -w * 1.1, -L * 0.66, 0, -L); c.bezierCurveTo(w * 1.1, -L * 0.66, w * 1.5, -L * 0.12, 0, 0); c.fill()
		c.strokeStyle = grey(Math.min(238, l + 24), 6); c.lineWidth = 0.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -L * 0.92); c.stroke()
		c.restore()
	}
	c.restore()
	// feathered leaves: a stalk with small leaflets in pairs, a dozen of them to a twig (acacia, ash, tree of heaven)
	c.save(); c.beginPath(); c.rect(HALF * 7, 0, HALF, HALF); c.clip()
	c.strokeStyle = 'rgb(118,104,80)'
	const ribs = fan(HALF * 7, [[128, 254, 130, 70, 3], [128, 220, 70, 150, 2], [128, 206, 190, 142, 2]])
	for (let i = 0; i < 40; i++) {
		const [x0, y0, dx, dy] = ribs[i % 3], t = 0.2 + 0.8 * R(), k = i % 2 ? 1 : -1, a = Math.atan2(dx, -dy) + k * (0.25 + 1.15 * R()) * (1.15 - 0.5 * t), L = 62 + 30 * R(), l = 125 + 85 * R(), x = x0 + dx * t, y = y0 + dy * t, bend = k * 0.012 * R()
		c.save(); c.translate(x, y); c.rotate(a)
		c.strokeStyle = grey(l - 14, 6); c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -L); c.stroke()
		for (let j = 1; j < 11; j++) for (const s of j === 10 ? [0] : [-1, 1]) {
			const q = L * (0.1 + 0.09 * j), len = (13 + 3 * R()) * (1 - 0.35 * Math.abs(j / 10 - 0.45)), m = Math.min(232, l + 18 * (R() - 0.3))
			c.save(); c.translate(bend * q * q, -q); c.rotate(s * (1.05 + 0.25 * R())); c.fillStyle = grey(m, 5)
			c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-3.6, -len * 0.45, 0, -len); c.quadraticCurveTo(3.6, -len * 0.45, 0, 0); c.fill(); c.restore()
		}
		c.restore()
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
function leafMaterial() {
	const m = swaying(new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: CUT, alphaToCoverage: true, vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, envMapIntensity: 0.3 }))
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
		const r = await fetch(FILE)
		if (!r.ok) throw new Error('HTTP ' + r.status)
		const shapes = { ...readLeafTrees(await r.arrayBuffer()), palm: grown(palm), shrub: grown(shrub) }; for (const [k, [from, was, cell]] of Object.entries(FROM)) shapes[k] = borrowed(shapes[from], was, cell)
		const material = leafMaterial(), made = {}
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
