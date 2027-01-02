// What stands and hangs in the Old City's lanes (layout: oldLifeCore.mjs), drawn: signs with the places' names in
// plain lettering (no one's logo), café tables under parasols, carpets, copperware, the lean-to café of the trade
// street, lamp posts. One instanced mesh a kind and tile, drawn only near; the signs and carpets one mesh each.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { terrainMode } from './terrain.mjs?v=18'
import { paint, box, cyl, lantern, IRON } from './oldHouses.mjs?v=25'
import { carpetCanvas } from './streetScenes.mjs?v=10'
import { POST_H } from './oldLifeCore.mjs?v=6'

const TILE = 120, NEAR = { post: 480, parasol: 700, table: 320, tablec: 320, board: 260, copper: 260, crates: 260, barrel: 260 }, SHADE = 220
const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b] }
const WICKER = rgb(0x3a2a20), WOOD = rgb(0x7a4f2c), CLOTH = rgb(0xe9e4d8), BRASS = rgb(0xb08a45), COPPER = rgb(0x9a5a36), PEWTER = rgb(0x5b5a55), GREEN = rgb(0x24483a), WHITE = rgb(0xe8e8e4), SLATE = rgb(0x23282a)
const chair = s => [box(s * 0.62 - 0.2, s * 0.62 + 0.2, 0.4, 0.45, -0.2, 0.2, WICKER), box(...(s > 0 ? [0.79, 0.83] : [-0.83, -0.79]), 0.45, 0.88, -0.2, 0.2, WICKER), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => box(s * 0.62 + a * 0.17 - 0.015, s * 0.62 + a * 0.17 + 0.015, -0.12, 0.4, b * 0.17 - 0.015, b * 0.17 + 0.015, WICKER))]
// a glass of tea and its saucer
const tea = (x, z) => [cyl(0.05, 0.04, 0.012, x, 0.752, z, WHITE, 8), cyl(0.028, 0.02, 0.07, x, 0.764, z, rgb(0x8a3510), 7)]
const PARTS = {
	table: () => [box(-0.37, 0.37, 0.71, 0.75, -0.37, 0.37, WOOD), cyl(0.03, 0.03, 0.83, 0, -0.12, 0, IRON, 6), box(-0.22, 0.22, -0.12, 0.02, -0.03, 0.03, IRON), box(-0.03, 0.03, -0.12, 0.02, -0.22, 0.22, IRON), ...chair(1), ...chair(-1), ...tea(0.2, 0.1), ...tea(-0.2, -0.08)],
	tablec: () => [box(-0.38, 0.38, 0.735, 0.752, -0.38, 0.38, CLOTH), ...[[-0.38, -0.37, -0.38, 0.38], [0.37, 0.38, -0.38, 0.38], [-0.37, 0.37, -0.38, -0.37], [-0.37, 0.37, 0.37, 0.38]].map(([a, b, c, d]) => box(a, b, 0.5, 0.735, c, d, CLOTH)), cyl(0.03, 0.03, 0.83, 0, -0.12, 0, IRON, 6), ...chair(1), ...chair(-1), ...tea(0.2, 0.1), ...tea(-0.2, -0.08)],
	// the canopy in white, for the instance's own colour
	parasol: () => [cyl(0.03, 0.03, 2.75, 0.45, -0.12, 0.45, rgb(0x4a3422), 7), box(0.2, 0.7, -0.12, 0.07, 0.2, 0.7, PEWTER), paint(new THREE.ConeGeometry(1.85, 0.62, 4, 1, true).rotateY(Math.PI / 4).translate(0, 2.62, 0), [1, 1, 1]), ...[[-1.3, 1.3, 1.295, 1.31], [-1.3, 1.3, -1.31, -1.295]].flatMap(([a, b, c, d]) => [box(a, b, 2.17, 2.32, c, d, [0.94, 0.94, 0.94]), box(c, d, 2.17, 2.32, a, b, [0.94, 0.94, 0.94])])],
	board: () => { const lean = g => g.rotateX(-0.16), o = []; for (const s of [1, -1]) { const p = [box(-0.3, 0.3, 0, 0.98, -0.015, 0.015, rgb(0xa5592a)), box(-0.25, 0.25, 0.14, 0.92, 0.015, 0.022, SLATE), ...[0.8, 0.68, 0.6, 0.52, 0.44, 0.32, 0.24].map((y, i) => box(-0.19, -0.19 + [0.38, 0.3, 0.34, 0.24, 0.31, 0.2, 0.28][i], y, y + 0.022, 0.022, 0.025, rgb(0xcfcabd)))]; for (const g of p) { lean(g); g.translate(0, 0, 0.17); if (s < 0) g.rotateY(Math.PI); o.push(g) } } return o },
	crates: () => [0, 1].flatMap(k => { const x = k ? 0.3 : -0.3, c = rgb(k ? 0x9b2a1c : 0xc77a22), o = [box(x - 0.27, x + 0.27, -0.1, 0.3, -0.2, 0.2, rgb(0x6d4f30)), box(x - 0.27, x + 0.27, 0.3, 0.42, -0.2, -0.17, WOOD), box(x - 0.27, x + 0.27, 0.3, 0.42, 0.17, 0.2, WOOD), box(x - 0.27, x - 0.24, 0.3, 0.42, -0.17, 0.17, WOOD), box(x + 0.24, x + 0.27, 0.3, 0.42, -0.17, 0.17, WOOD)]; for (let i = 0; i < 15; i++) o.push(paint(new THREE.IcosahedronGeometry(0.055, 0).translate(x - 0.19 + (i % 5) * 0.095, 0.37 + (i % 2) * 0.015, -0.11 + Math.floor(i / 5) * 0.11), c)); return o }),
	barrel: () => [cyl(0.29, 0.25, 0.44, 0, -0.1, 0, rgb(0x6b4426), 12), cyl(0.25, 0.29, 0.44, 0, 0.34, 0, rgb(0x6b4426), 12), ...[0.1, 0.56].map(y => cyl(0.283, 0.283, 0.045, 0, y, 0, IRON, 12)), cyl(0.06, 0.05, 0.3, 0, 0.78, 0, rgb(0x1d2f1c), 8), cyl(0.02, 0.05, 0.12, 0, 1.08, 0, rgb(0x1d2f1c), 8)],
	// pots, trays, jugs and a samovar in rows on a cloth, as they stand on the pavement by Gasim bey's
	copper: () => {
		const o = [box(-1.15, 1.15, -0.1, 0.02, -0.62, 0.62, rgb(0x5a2320))], M = [BRASS, COPPER, PEWTER]
		for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) {
			const k = (i * 7 + r * 5) % 11, x = -1.03 + i * 0.255 + (k % 3) * 0.015, z = -0.47 + r * 0.31, c = M[(i + r * 2 + k) % 3], s = 0.8 + (k % 4) * 0.1
			if (r < 2 && k % 3 === 0) o.push(cyl(0.05 * s, 0.09 * s, 0.1 * s, x, 0.02, z, c, 9), cyl(0.045 * s, 0.09 * s, 0.13 * s, x, 0.02 + 0.1 * s, z, c, 9), cyl(0.07 * s, 0.03 * s, 0.12 * s, x, 0.02 + 0.23 * s, z, c, 9)) // a jug
			else if (r < 2) o.push(cyl(0.11 * s, 0.09 * s, 0.13 * s, x, 0.02, z, c, 10), cyl(0.02, 0.11 * s, 0.05, x, 0.02 + 0.13 * s, z, c, 10)) // a lidded pot
			else o.push(cyl(0.125 * s, 0.07 * s, 0.05, x, 0.02 + (k % 2) * 0.012, z, c, 12), cyl(0.1 * s, 0.1 * s, 0.004, x, 0.071 + (k % 2) * 0.012, z, c.map(v => v * 0.55), 12)) // a bowl
		}
		o.push(cyl(0.09, 0.12, 0.08, 0.98, 0.02, -0.18, BRASS, 10), cyl(0.15, 0.09, 0.3, 0.98, 0.1, -0.18, BRASS, 12), cyl(0.07, 0.15, 0.08, 0.98, 0.4, -0.18, BRASS, 12), cyl(0.06, 0.05, 0.1, 0.98, 0.48, -0.18, BRASS, 10), box(0.8, 1.16, 0.3, 0.33, -0.2, -0.16, BRASS))
		return o
	},
	post: () => [cyl(0.09, 0.13, 0.35, 0, -0.1, 0, IRON, 8), cyl(0.035, 0.055, POST_H - 0.25, 0, 0.25, 0, IRON, 8), box(-0.22, 0.22, POST_H - 0.45, POST_H - 0.42, -0.012, 0.012, IRON), ...lantern(0, POST_H - 0.02, 0, 1.25)],
}
const TINTS = [[0.62, 0.54, 0.41], [0.66, 0.61, 0.52], [0.62, 0.54, 0.41], [0.33, 0.055, 0.05], [0.035, 0.1, 0.07]]
const LOOKS = [['#1e3b2e', '#efe6cf'], ['#241c17', '#d9b25f'], ['#6b1f1c', '#f3e3c0'], ['#3f2a1b', '#ecd9ae'], ['#e9dfc8', '#3b2414']]

// a painted board's lettering, all in one picture: cells of 512 x 64, four across
function lettering(signs) {
	const CW = 512, CH = 64, rows = Math.max(1, Math.ceil(signs.length / 4)), H = 2 ** Math.ceil(Math.log2(rows * CH)), c = document.createElement('canvas'); c.width = CW * 4; c.height = H
	const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'
	const cells = signs.map((s, i) => {
		const x = (i % 4) * CW, y = Math.floor(i / 4) * CH, [back, ink] = LOOKS[s.look], w = Math.min(CW, CH * s.w / s.h)
		g.save(); g.beginPath(); g.rect(x, y, CW, CH); g.clip()
		g.fillStyle = back; g.fillRect(x, y, CW, CH); g.strokeStyle = ink; g.lineWidth = 2; g.strokeRect(x + 5, y + 5, w - 10, CH - 10)
		// a long name goes on two lines on a small board
		const words = s.text.split(' '), two = s.w / s.h < 3 && s.text.length > 9 && words.length > 1
		let lines = [s.text]
		if (two) { let k = 1; for (let j = 1; j < words.length; j++) if (Math.abs(words.slice(0, j).join(' ').length * 2 - s.text.length) < Math.abs(words.slice(0, k).join(' ').length * 2 - s.text.length)) k = j; lines = [words.slice(0, k).join(' '), words.slice(k).join(' ')] }
		let px = two ? 22 : 36; const font = () => `600 ${px}px Georgia, "Times New Roman", serif`
		g.font = font(); while (px > 9 && Math.max(...lines.map(l => g.measureText(l).width)) > w - 26) { px--; g.font = font() }
		g.fillStyle = ink; lines.forEach((l, j) => g.fillText(l, x + w / 2, y + CH / 2 + 2 + (two ? (j - 0.5) * (px + 3) : 0)))
		g.restore()
		return [x / c.width, 1 - (y + CH) / H, (x + w) / c.width, 1 - y / H]
	})
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
	return { t, cells }
}
// quads with a picture on them; o: where the mesh stands
class Boards {
	constructor(o) { this.o = o; this.p = []; this.n = []; this.uv = [] }
	quad(a, b, c, d, n, [u0, v0, u1, v1]) { for (const [q, u, v] of [[a, u0, v0], [b, u1, v0], [c, u1, v1], [a, u0, v0], [c, u1, v1], [d, u0, v1]]) { this.p.push(q[0] - this.o[0], q[1], q[2] - this.o[1]); this.n.push(...n); this.uv.push(u, v) } }
	// a box with its picture on the front (and the back, mirrored round), its edges in the picture's own ground colour
	board(at, n, w, h, t, cell, both) {
		const s = [n[1], -n[0]], P = (a, b, d) => [at[0] + s[0] * a * w / 2 + n[0] * d * t / 2, at[1] + b * h / 2, at[2] + s[1] * a * w / 2 + n[1] * d * t / 2], N = [n[0], 0, n[1]], e = 3 / 2048, plain = [cell[0] + e * 0.3, cell[1] + e * 0.3, cell[0] + e * 0.6, cell[1] + e * 0.6]
		this.quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), N, cell)
		if (both) this.quad(P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), N.map(v => -v), cell)
		for (const a of [-1, 1]) this.quad(P(a, -1, -a), P(a, -1, a), P(a, 1, a), P(a, 1, -a), [s[0] * a, 0, s[1] * a], plain)
		this.quad(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), [0, 1, 0], plain); this.quad(P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), [0, -1, 0], plain)
	}
	mesh(mat, name) {
		const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n)
		g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.uv, 2))
		const m = new THREE.Mesh(g, mat); m.position.set(this.o[0], 0, this.o[1]); m.name = name; m.castShadow = m.receiveShadow = true
		return m
	}
}

// the café under a tin roof: posts, a green valance, white lattice at its ends, bulbs under the eaves. x along it, z out
function leanTo({ L, depth: D, foot }) {
	const h = L / 2, o = [], dark = rgb(0x3b2a1f), n = Math.round(L / 3)
	for (let i = 0; i <= n; i++) { const x = -h + 0.06 + (L - 0.12) * i / n; o.push(box(x - 0.05, x + 0.05, foot - 0.3, 2.42, D - 0.1, D, dark), box(x - 0.035, x + 0.035, 2.3, 2.42, 0, D, dark)) }
	const roof = box(-h - 0.1, h + 0.1, 0, 0.05, 0, 1, rgb(0x46604f)), P = roof.attributes.position
	for (let i = 0; i < P.count; i++) { const z = P.getZ(i); P.setZ(i, z * (D + 0.3)); P.setY(i, P.getY(i) + 2.85 - 0.4 * z) } roof.computeVertexNormals(); o.push(roof)
	for (let x = -h; x < h - 0.05; x += 0.4) o.push(box(x, Math.min(h, x + 0.36), 2.1 + 0.04 * (Math.round((x + h) / 0.4) % 2), 2.44, D + 0.27, D + 0.29, GREEN)) // the valance
	const lat = (x0, x1, z0, z1) => { for (const [y, t] of [[0.12, 0.06], [0.55, 0.03], [1.04, 0.06]]) o.push(box(x0, x1, y, y + t, z0, z1, WHITE)); const alongX = x1 - x0 > z1 - z0, len = alongX ? x1 - x0 : z1 - z0; for (let s = 0; s < len; s += 0.13) o.push(alongX ? box(x0 + s, x0 + s + 0.03, 0.12, 1.08, z0, z1, WHITE) : box(x0, x1, 0.12, 1.08, z0 + s, z0 + s + 0.03, WHITE)) }
	lat(-h + 0.03, -h + 0.07, 0.1, D - 0.1); lat(h - 0.07, h - 0.03, 0.1, D - 0.1)
	const g = mergeGeometries(o), bulbs = []
	for (let i = 0; i < n * 2; i++) bulbs.push(paint(new THREE.IcosahedronGeometry(0.045, 1).translate(-h + L * (i + 0.5) / (n * 2), 2.2, D * 0.55), [1, 0.86, 0.6]), box(-h + L * (i + 0.5) / (n * 2) - 0.005, -h + L * (i + 0.5) / (n * 2) + 0.005, 2.24, 2.62, D * 0.55 - 0.005, D * 0.55 + 0.005, IRON))
	return [g, mergeGeometries(bulbs)]
}
// an electric car for visitors: a white body, a roof on thin posts, two benches
function cart() {
	const o = [box(-0.58, 0.58, 0.25, 0.55, -1.15, 1.15, WHITE), box(-0.55, 0.55, 0.55, 0.85, 0.75, 1.13, WHITE), box(-0.5, 0.5, 0.55, 0.72, -0.35, 0.15, SLATE), box(-0.5, 0.5, 0.72, 1.15, -0.45, -0.35, SLATE), box(-0.5, 0.5, 0.55, 0.72, -1.05, -0.6, SLATE), box(-0.62, 0.62, 1.86, 1.92, -1.15, 0.95, WHITE), box(-0.5, 0.5, 0.6, 0.66, 1.13, 1.15, SLATE)]
	for (const s of [-1, 1]) { for (const z of [-1.05, 0.85]) o.push(box(s * 0.55 - 0.02, s * 0.55 + 0.02, 0.5, 1.88, z - 0.02, z + 0.02, PEWTER)); for (const z of [-0.78, 0.8]) o.push(paint(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 14).rotateZ(Math.PI / 2).translate(s * 0.52, 0.24, z), [0.02, 0.02, 0.02])); o.push(box(s * 0.42 - 0.08, s * 0.42 + 0.08, 0.68, 0.78, 1.12, 1.16, rgb(0xf4f0dc))) }
	o.push(paint(new THREE.PlaneGeometry(1.05, 0.95).translate(0, 1.36, 0.86), rgb(0x9fb4bd)))
	return mergeGeometries(o)
}

export function buildOldLife(life, ground, { uNight, small = false }) {
	const group = new THREE.Group(); group.name = 'old-life'
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.05, flatShading: true, envMapIntensity: 0.35, side: THREE.DoubleSide })
	const glow = mat.clone(); glow.emissive = new THREE.Color(0xffb866)
	glow.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= step(0.5, vColor.r);') } // the glass alone
	glow.customProgramCacheKey = () => 'oldhouses-lamp'
	// ---------- instanced, by tile ----------
	const tiles = new Map(), M = new THREE.Matrix4(), c = new THREE.Color(), geos = {}, list = []
	const add = (part, i) => { const a = Math.floor(i.x / TILE), b = Math.floor(i.z / TILE), k = a + ',' + b; if (!tiles.has(k)) tiles.set(k, { o: [(a + 0.5) * TILE, (b + 0.5) * TILE], parts: {} }); (tiles.get(k).parts[part] ||= []).push(i) }
	for (const i of life.items) if (PARTS[i.part]) add(i.part === 'table' && i.cloth ? 'tablec' : i.part, i)
	for (const p of life.posts) add('post', p)
	for (const tl of tiles.values()) for (const [part, F] of Object.entries(tl.parts)) {
		geos[part] ||= mergeGeometries(PARTS[part]())
		const im = new THREE.InstancedMesh(geos[part], part === 'post' ? glow : mat, F.length)
		F.forEach((f, k) => { M.set(f.nz, 0, f.nx, f.x - tl.o[0], 0, 1, 0, f.y, -f.nx, 0, f.nz, f.z - tl.o[1], 0, 0, 0, 1); im.setMatrixAt(k, M); im.setColorAt(k, part === 'parasol' ? c.setRGB(...TINTS[Math.floor(f.tint * TINTS.length)]) : c.setScalar(1)) })
		im.position.set(tl.o[0], 0, tl.o[1]); im.receiveShadow = true; im.name = 'old-life-' + part; im.computeBoundingSphere()
		group.add(im); list.push({ part, im, o: tl.o })
	}
	// ---------- the trade street's own ----------
	const own = (g, i, m) => { const s = new THREE.Mesh(g, m); s.position.set(i.x, i.y, i.z); s.rotation.y = Math.atan2(i.nx, i.nz); s.castShadow = s.receiveShadow = true; s.name = 'old-life-' + i.part; group.add(s) }
	const shelter = life.items.find(i => i.part === 'leanTo'); if (shelter) { const [g, b] = leanTo(shelter); own(g, shelter, mat); own(b, shelter, glow) }
	const carts = life.items.filter(i => i.part === 'cart'); if (carts.length) { const g = cart(); for (const i of carts) own(g, i, mat) }
	// ---------- signs and carpets ----------
	const centre = [life.signs.reduce((s, q) => s + q.x, 0) / life.signs.length, life.signs.reduce((s, q) => s + q.z, 0) / life.signs.length]
	const { t, cells } = lettering(life.signs), S = new Boards(centre), arms = []
	life.signs.forEach((s, i) => {
		if (!s.blade) return S.board([s.x, s.y, s.z], [s.nx, s.nz], s.w, s.h, 0.06, cells[i], false)
		S.board([s.x, s.y, s.z], [-s.nz, s.nx], s.w, s.h, 0.05, cells[i], true)
		arms.push(box(-0.012, 0.012, s.h / 2 + 0.03, s.h / 2 + 0.055, -0.5, 0.45, IRON).rotateY(Math.atan2(s.nx, s.nz)).translate(s.x - centre[0], s.y, s.z - centre[1]))
	})
	const signMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0 })
	const signs = S.mesh(signMat, 'old-life-signs'); group.add(signs)
	if (arms.length) { const m = new THREE.Mesh(mergeGeometries(arms), mat); m.position.set(centre[0], 0, centre[1]); m.name = 'old-life-sign-arms'; group.add(m) }
	let rugs = null
	if (life.rugs.length) {
		const N = 8, cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const g = cv.getContext('2d'), sx = 1024 / N
		for (let k = 0; k < N; k++) { g.fillStyle = '#cbbd9c'; g.fillRect(k * sx, 0, sx, 256); g.fillStyle = '#8d7f62'; for (let x = 0; x < sx; x += 4) { g.fillRect(k * sx + x, 0, 1.5, 8); g.fillRect(k * sx + x, 248, 1.5, 8) } g.drawImage(carpetCanvas([3, 6, 4, 9, 12, 5, 15, 8][k]), k * sx, 8, sx, 240) } // pale fringes at both ends
		const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8
		const o = [life.rugs[0].x, life.rugs[0].z], B = new Boards(o)
		for (const r of life.rugs) {
			const k = r.no % N, cell = [(k + 0.004) / N, 0, (k + 0.996) / N, 1], s = [r.nz, -r.nx]
			if (!r.lie) { B.board([r.x, r.y, r.z], [r.nx, r.nz], r.w, r.h, 0.04, cell, false); continue }
			const P = (a, b) => { const x = r.x + s[0] * a * r.w / 2 + r.nx * b * r.h / 2, z = r.z + s[1] * a * r.w / 2 + r.nz * b * r.h / 2; return [x, ground(x, z) + 0.05, z] }
			for (let i = 0; i < 4; i++) { const b0 = -1 + i / 2, b1 = b0 + 0.5, v = b => (1 - b) / 2; B.quad(P(-1, b1), P(1, b1), P(1, b0), P(-1, b0), [0, 1, 0], [cell[0], v(b1), cell[2], v(b0)]) }
		}
		rugs = B.mesh(new THREE.MeshStandardMaterial({ map: tx, roughness: 1, side: THREE.DoubleSide }), 'old-life-rugs'); group.add(rugs)
	}
	group.traverse(m => { m.userData.noLift = true }); terrainMode(group, 'off')
	return {
		group,
		// where the posts' light is: [x, y, z, height over the ground]
		lamps: life.posts.map(p => [p.x, p.y + POST_H + 0.25, p.z, POST_H + 0.25]),
		update(cam) {
			glow.emissiveIntensity = uNight.value * 1.4; signMat.emissiveIntensity = uNight.value * 0.35
			let changed = false
			const far = (o, r) => Math.hypot(o[0] - cam.x, o[1] - cam.z, Math.max(cam.y - 40, 0)) - r
			for (const { part, im, o } of list) { const d = far(o, TILE * 0.7), cast = d < SHADE; if (im.castShadow !== cast) changed = true; im.castShadow = cast; im.visible = d < NEAR[part] * (small ? 0.5 : 1) }
			signs.visible = far(centre, 260) < 450; if (rugs) rugs.visible = far(centre, 260) < 350
			return changed
		},
	}
}
