// Rubbish containers near the eye (rubbishCore.mjs says where and which), after photos: the city's green and orange ones of 1,100 litres, of
// plastic, on four castors in a steel frame, their label on the front; and the old ones of zinc, oval at the ends, with a lid that slides
// round, rusty and dented. They stand on a pad of concrete before a low wall of blocks, the old ones on the bare ground; bags and boxes lie
// where somebody left them. small (phones, light mode): the plain form, close by only.
import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { SHOP } from './furniture.mjs?v=3'
import { pictured } from './signs.mjs?v=2'
import { wallBy } from './lampPostsCore.mjs?v=3'
import { rubbishSteps, GREEN, GREEN_OPEN, ORANGE, ZINC, ZINC_OPEN, PITCH, DEEP } from './rubbishCore.mjs?v=1'
import { surfaceKind } from './surfaceWeather.mjs?v=4'

const { IRON, STEEL, CONCRETE, PLASTIC, OLD, rod, bar, whole, stuffs } = SHOP
const CELL = 96, STEP = 7, NEAR = 30, REACH = 330, LABELS = 38 // m
const GREENS = 0x1f4a38, ORANGES = 0xe2660c, BARE = 0x9d988b, WHEEL = 0x1a1a1b, TUBE = 0xa9adad
const noise = (x, y, z) => { const v = Math.sin(x * 12.99 + y * 78.23 + z * 37.72) * 43758.5453; return v - Math.floor(v) }

// ---------- shapes ----------
// a box with rounded corners, drawn up through levels [y, width, depth, radius]; its caps: 1 the lowest, 2 the highest; inside out with flip
function loft(levels, n, caps = 3, flip = false) {
	const P = [], N = [], ring = ([y, w, d, r]) => { const L = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) { const a = (a0 + i / n) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); L.push([sx * (w / 2 - r) + c * r, y, sz * (d / 2 - r) + s * r, c, s]) } return L }
	const R = levels.map(ring), m = R[0].length, tri = (a, b, c, na, nb, nc) => { for (const [p, q] of flip ? [[a, na], [b, nb], [c, nc]] : [[a, na], [c, nc], [b, nb]]) { P.push(p[0], p[1], p[2]); N.push(...(flip ? q.map(v => -v) : q)) } }
	for (let k = 1; k < R.length; k++) { const A = R[k - 1], B = R[k], dy = levels[k][0] - levels[k - 1][0], dr = (levels[k][1] - levels[k - 1][1] + levels[k][2] - levels[k - 1][2]) / 4, l = Math.hypot(dy, dr) || 1, nn = p => [p[3] * dy / l, -dr / l, p[4] * dy / l]
		for (let i = 0; i < m; i++) { const j = (i + 1) % m; tri(A[i], A[j], B[j], nn(A[i]), nn(A[j]), nn(B[j])); tri(A[i], B[j], B[i], nn(A[i]), nn(B[j]), nn(B[i])) } }
	for (const [k, up] of [[0, -1], [R.length - 1, 1]]) if (caps & (up < 0 ? 1 : 2)) { const L = R[k], c = [0, levels[k][0], 0], v = [0, up, 0]; for (let i = 0; i < m; i++) { const a = L[i], b = L[(i + 1) % m]; if (up > 0) tri(c, a, b, v, v, v); else tri(c, b, a, v, v, v) } }
	const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g
}
// a sack: a lump with folds, tied at the top
function sack(r, seed, n = 3) {
	const ico = new THREE.IcosahedronGeometry(1, n); ico.deleteAttribute('normal'); ico.deleteAttribute('uv'); const g = mergeVertices(ico, 1e-3), p = g.attributes.position
	for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.07 * Math.sin(a * 5 + seed) * (1 - y * y) + 0.09 * Math.sin(x * 4.1 + seed * 2) * Math.cos(z * 3.7 + seed) + 0.05 * Math.sin(a * 11 + y * 6), neck = y > 0.72 ? 1 - (y - 0.72) * 2.6 : 1, h = y > 0.72 ? 0.62 + (y - 0.72) * 1.5 : y * 0.86; p.setXYZ(i, x * r * k * neck, Math.max(h * r * 0.95, -0.62 * r) + 0.62 * r, z * r * k * neck) }
	g.computeVertexNormals(); return g
}
const SACKS = [0x17181a, 0x1d2c52, 0xa9a79f, 0x17181a, 0x8f8430, 0x7d2226]
// what lies in an open one
const heap = (w, d, y, seed, n) => Array.from({ length: n }, (_, i) => { const h = q => noise(seed, i, q), r = 0.15 + 0.1 * h(1); return [sack(r, i + seed, 2).rotateZ((h(2) - 0.5) * 1.6).rotateY(h(3) * 6).translate((h(4) - 0.5) * (w - r * 2), y - 0.2 + h(5) * 0.16, (h(6) - 0.5) * (d - r * 2)), SACKS[Math.floor(h(7) * SACKS.length)], PLASTIC] })
const castor = (x, z, a, fine, r = 0.1) => { const at = g => g.rotateY(a).translate(x, 0, z), L = [[at(new THREE.CylinderGeometry(r, r, 0.045, fine ? 14 : 6).rotateX(Math.PI / 2).translate(-0.03, r, 0)), WHEEL, CONCRETE]]
	if (fine) { L.push([at(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.05, 10).rotateX(Math.PI / 2).translate(-0.03, r, 0)), 0x4c4f50, STEEL], [at(bar(0.13, 0.014, 0.1, 0.01, r * 2 + 0.03, 0)), TUBE, STEEL]); for (const s of [-1, 1]) L.push([at(new THREE.BoxGeometry(0.05, r + 0.05, 0.006).rotateZ(-0.25).translate(-0.01, r * 1.5, s * 0.032)), TUBE, STEEL]) } return L }

function plastic(hex, fine, opened) {
	const n = fine ? 4 : 1, lip = new THREE.Color(hex).multiplyScalar(0.9).getHex(), P = [[loft([[0.22, 1.02, 0.66, 0.06], [0.25, 1.1, 0.72, 0.08], [1.1, 1.24, 0.94, 0.09], [1.1, 1.3, 1.0, 0.1], [1.2, 1.32, 1.02, 0.1]], n, opened ? 1 : 3), hex, PLASTIC]]
	const lid = [[loft([[1.205, 1.36, 1.08, 0.1], [1.245, 1.37, 1.09, 0.1], [1.27, 1.32, 1.03, 0.12], [1.315, 1.16, 0.86, 0.14], [1.33, 1.0, 0.68, 0.16]], n), hex, PLASTIC]]
	if (fine) {
		for (const x of [-0.34, 0.34]) lid.push([loft([[1.25, 0.56, 0.98, 0.06], [1.325, 0.52, 0.86, 0.08], [1.345, 0.46, 0.76, 0.08]], 3, 2).translate(x, 0, 0), hex, PLASTIC]); lid.push([bar(0.34, 0.03, 0.05, 0, 1.235, 0.56), lip, PLASTIC])
		for (let i = 0; i < 10; i++) for (const s of [-1, 1]) P.push([bar(0.014, 0.085, 0.05, -0.56 + i * 1.12 / 9, 1.055, s * 0.478), lip, PLASTIC]); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) P.push([bar(0.05, 0.085, 0.014, s * 0.628, 1.055, -0.36 + i * 0.144), lip, PLASTIC])
		for (const s of [-1, 1]) P.push([new THREE.CylinderGeometry(0.045, 0.045, 0.1, 12).rotateZ(Math.PI / 2).translate(s * 0.69, 1.0, 0), WHEEL, IRON], [bar(0.03, 0.2, 0.16, s * 0.635, 1.0, 0), WHEEL, IRON], [rod([[s * 0.66, 1.17, 0.3], [s * 0.72, 1.17, 0.3], [s * 0.72, 1.17, -0.3], [s * 0.66, 1.17, -0.3]], 0.016, 12, 6), lip, PLASTIC], [bar(0.07, 0.11, 0.09, s * 0.42, 1.19, -0.54), lip, PLASTIC])
		P.push([rod([[-0.5, 0.21, 0.3], [-0.3, 0.21, 0.4], [-0.2, 0.225, 0.43], [0.2, 0.225, 0.43], [0.3, 0.21, 0.4], [0.5, 0.21, 0.3]], 0.015, 20, 6), TUBE, STEEL]); for (const s of [-1, 1]) P.push([rod([[s * 0.52, 0.215, -0.34], [s * 0.57, 0.215, -0.2], [s * 0.57, 0.215, 0.2], [s * 0.52, 0.215, 0.34]], 0.015, 10, 6), TUBE, STEEL]); P.push([new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8).rotateX(Math.PI / 2).translate(0.38, 0.3, 0.38), WHEEL, IRON])
	}
	if (opened) { // its lid hangs down behind
		P.push([loft([[0.9, 1.16, 0.84, 0.08], [1.2, 1.25, 0.95, 0.08]], n, 1, true), new THREE.Color(hex).multiplyScalar(0.45).getHex(), PLASTIC], [loft([[1.2, 1.25, 0.95, 0.08], [1.2, 1.32, 1.02, 0.1]], n, 0, true), hex, PLASTIC])
		for (const l of lid) P.push([l[0].translate(0, -1.22, 0.54).rotateX(-3.55).translate(0, 1.22, -0.56), l[1], l[2]]); P.push(...heap(1.2, 0.9, 1.12, hex % 97, fine ? 9 : 4))
	} else P.push(...lid)
	for (const [x, z, a] of [[-0.42, 0.25, 0.5], [0.42, 0.25, 1.35], [-0.42, -0.25, -0.3], [0.42, -0.25, 2.6]]) P.push(...castor(x, z, a, fine))
	return P
}
// the old kind: a trough of bent sheet between two oval ends, the lid a curved sheet that slides round in them
function zinc(fine, opened) {
	const S = [[-0.43, 1.0], [-0.425, 0.74], [-0.385, 0.5], [-0.3, 0.33], [-0.15, 0.235], [0.15, 0.235], [0.3, 0.33], [0.385, 0.5], [0.425, 0.74], [0.43, 1.0]], dome = (a, r = 0) => [Math.sin(a) * (0.43 + r), 1.0 + Math.cos(a) * (0.37 + r)], P = []
	// a line in (z, y) drawn out along x, of some thickness
	const sheet = (L, x0, x1, t) => { const s = new THREE.Shape(), off = L.map(([z, y], i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [z + (b[1] - a[1]) / l * t, y - (b[0] - a[0]) / l * t] }); [...L, ...off.reverse()].forEach(([z, y], i) => s[i ? 'lineTo' : 'moveTo'](-z, y)); return new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false, steps: 1 }).rotateY(Math.PI / 2).translate(x0, 0, 0) }
	const arc = (a, b, r, n) => Array.from({ length: n + 1 }, (_, i) => dome(a + (b - a) * i / n, r)), k = fine ? 12 : 5, line = [...S, ...arc(Math.PI / 2, -Math.PI / 2, 0, k).slice(1, -1)]
	P.push([sheet(S, -0.58, 0.58, 0.012), BARE, OLD], [bar(1.16, 0.05, 0.035, 0, 0.995, 0.435), BARE, OLD], [bar(1.16, 0.05, 0.035, 0, 0.995, -0.435), BARE, OLD])
	for (const s of [-1, 1]) {
		const o = new THREE.Shape(); line.forEach(([z, y], i) => o[i ? 'lineTo' : 'moveTo'](-z, y)); P.push([new THREE.ExtrudeGeometry(o, { depth: 0.014, bevelEnabled: false }).rotateY(Math.PI / 2).translate(s * 0.59 - 0.007, 0, 0), BARE, OLD]); if (!fine) continue
		P.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line.map(([z, y]) => new THREE.Vector3(s * 0.597, y, z)), true), 48, 0.014, 5, true), BARE, OLD])
		for (const q of [0.78, 0.6]) P.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line.map(([z, y]) => new THREE.Vector3(s * 0.594, 0.8 + (y - 0.8) * q, z * q)), true), 40, 0.009, 4, true), BARE, OLD]) // pressed into the sheet
		P.push([new THREE.CylinderGeometry(0.085, 0.1, 0.03, 16).rotateZ(-s * Math.PI / 2).translate(s * 0.612, 0.86, 0), BARE, OLD], [new THREE.CylinderGeometry(0.03, 0.03, 0.11, 10).rotateZ(Math.PI / 2).translate(s * 0.655, 0.86, 0), 0x55564f, STEEL], [rod([[s * 0.6, 0.98, 0.2], [s * 0.65, 0.97, 0.2], [s * 0.65, 0.7, 0.24], [s * 0.6, 0.69, 0.24]], 0.011, 10, 5), 0x6b6c66, STEEL])
	}
	if (fine) for (const s of [-1, 1]) for (const [y, w] of [[1.17, 0.3], [0.52, 0.34]]) P.push([bar(0.012, 0.03, w, s * 0.6, y, 0), BARE, OLD])
	if (fine) for (const s of [-1, 1]) for (const y of [0.52, 0.84]) P.push([bar(1.14, 0.03, 0.014, 0, y, s * (y > 0.7 ? 0.437 : 0.395)), BARE, OLD])
	P.push([sheet(opened ? arc(-Math.PI * 0.72, -Math.PI * 0.12, 0.014, k) : arc(-Math.PI / 2, Math.PI / 2, 0.014, k), -0.575, 0.575, 0.01), 0xa39e92, OLD]); if (opened) P.push(...heap(1.1, 0.78, 1.0, 5, fine ? 10 : 4)); else if (fine) P.push([rod([[-0.16, 1.17, 0.39], [-0.16, 1.18, 0.45], [0.16, 1.18, 0.45], [0.16, 1.17, 0.39]], 0.012, 10, 5), 0x6b6c66, STEEL])
	for (const [x, z, a] of [[-0.42, 0.27, 0.9], [0.42, 0.27, 2.1], [-0.42, -0.27, 0.2], [0.42, -0.27, -0.7]]) P.push(...castor(x, z, a, fine, 0.085), [bar(0.14, 0.07, 0.16, x, 0.225, z), 0x6f6a5e, OLD])
	return P
}
// one container's share of the pad: a slab, the wall of blocks behind it with a rail on top
function pad(fine) {
	const P = [[bar(PITCH - 0.012, 0.55, DEEP * 2, 0, -0.275, 0), 0x938e84, CONCRETE]], z = -DEEP + 0.1; if (!fine) return [...P, [bar(PITCH, 0.8, 0.18, 0, 0.4, z), 0xb3aa98, CONCRETE], [bar(PITCH, 0.04, 0.04, 0, 1.06, z), 0x2c3331, IRON]]
	for (let r = 0; r < 4; r++) for (let i = 0; i < (r % 2 ? 4 : 3); i++) { const w = PITCH / 3, x0 = r % 2 ? Math.max(-PITCH / 2, -PITCH / 2 - w / 2 + i * w) : -PITCH / 2 + i * w, x1 = r % 2 ? Math.min(PITCH / 2, -PITCH / 2 + w / 2 + i * w) : x0 + w, t = noise(r, i, 3); P.push([bar(x1 - x0 - 0.012, 0.188, 0.18 + 0.008 * t, (x0 + x1) / 2, 0.1 + r * 0.2, z), new THREE.Color(0xb9ae99).multiplyScalar(0.82 + 0.28 * t).getHex(), CONCRETE]) }
	P.push([bar(PITCH, 0.8, 0.155, 0, 0.4, z), 0x8a857b, CONCRETE], [bar(PITCH, 0.045, 0.24, 0, 0.822, z), 0xa39d90, CONCRETE], [bar(PITCH, 0.035, 0.035, 0, 1.08, z), 0x2c3331, IRON]); for (let i = 0; i < 6; i++) P.push([bar(0.016, 0.25, 0.016, -PITCH / 2 + (i + 0.5) * PITCH / 6, 0.96, z), 0x2c3331, IRON]); return P
}
const boxes = () => { const c = 0x9a7448, d = 0x86633c, P = [[bar(0.46, 0.3, 0.36, 0.1, 0.15, 0.1), c, CONCRETE], [new THREE.BoxGeometry(0.46, 0.006, 0.18).rotateX(-0.7).translate(0.1, 0.35, 0.34), c, CONCRETE], [new THREE.BoxGeometry(0.46, 0.006, 0.18).rotateX(0.9).translate(0.1, 0.36, -0.13), d, CONCRETE]]; for (const [a, z, t] of [[-0.28, -0.14, 0.1], [-0.22, -0.1, -0.15]]) P.push([new THREE.BoxGeometry(0.85, 0.66, 0.012).rotateX(a).rotateY(t).translate(-0.05, 0.32, z), a < -0.25 ? d : c, CONCRETE]); return P }
function labels() { // on the orange, on the green
	const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#f1eee4'; g.textAlign = 'center'; g.textBaseline = 'middle'
	const put = (x, L, px, y) => { g.font = `700 ${px}px Arial, sans-serif`; L.forEach((t, i) => g.fillText(t, x, y + i * px * 1.16, 236)) }
	put(128, ['KAĞIZ - KARTON', 'PLASTİK - ŞÜŞƏ', 'METAL', 'ÜÇÜN'], 29, 78); put(384, ['QARIŞIQ', 'TULLANTI', 'ÜÇÜN'], 46, 74)
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}

// where(): what rubbishSteps asks for, when it is time (start()): the places are worked out a few milliseconds a frame, after the city is there; done(): all are
export function createRubbish({ scene, ground, uNight, where, houses = null, small = false, done = () => {} }) {
	const group = new THREE.Group(), cells = new Map(), last = new THREE.Vector3(1e9, 0, 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), size = new THREE.Vector3(1, 1, 1), tone = new THREE.Color()
	group.name = 'rubbish'; scene.add(group)
	const sites = [], add = s => {
		const H = s.tiles * PITCH / 2, low = small ? (s.pad ? 0.1 : 0.04) : 0, k = Math.floor(s.x / CELL) * 65536 + Math.floor(s.z / CELL), L = cells.get(k); if (L) L.push(s); else cells.set(k, [s])
		s.turn = Math.atan2(s.nx, s.nz); if (s.pad) s.g = Math.max(...[-H, 0, H].map(a => ground(s.x + s.tx * a, s.z + s.tz * a))) + s.y - low // a pad is level
		for (const b of [...s.boxes, ...s.bags]) b.g = s.pad ? s.g : ground(b.x, b.z) + s.y - low; if (s.card) s.card.g = s.pad ? s.g : ground(...s.card) + s.y - low
	}
	let job = null
	function* steps() { const given = where(); yield; const S = yield* rubbishSteps(...given); let n = 0; for (const s of S) { add(s); sites.push(s); if (++n % 60 === 0) yield } }
	const mat = surfaceKind(stuffs(uNight), 'wall'), all = [], pool = (parts, n, name, m = mat) => { const M = new THREE.InstancedMesh(parts.isBufferGeometry ? parts : whole(parts), m, n); M.count = 0; M.frustumCulled = false; M.castShadow = M.receiveShadow = true; M.name = name; M.matrixAutoUpdate = false; group.add(M); all.push(M); return M }
	const make = { [GREEN]: f => plastic(GREENS, f, false), [GREEN_OPEN]: f => plastic(GREENS, f, true), [ORANGE]: f => plastic(ORANGES, f, false), [ZINC]: f => zinc(f, false), [ZINC_OPEN]: f => zinc(f, true) }, near = small ? null : Object.entries(make).map(([k, f]) => pool(f(true), 14, 'rubbish-near-' + k)), far = Object.entries(make).map(([k, f]) => pool(f(false), 160, 'rubbish-' + k))
	const padNear = small ? null : pool(pad(true), 24, 'rubbish-pads-near'), padFar = pool(pad(false), 400, 'rubbish-pads'), sacks = small ? null : pool([[sack(0.25, 1.7, 5), 0xffffff, PLASTIC]], 90, 'rubbish-bags'), cards = small ? null : pool(boxes(), 20, 'rubbish-boxes')
	let text = null
	if (!small) { const g = new THREE.PlaneGeometry(0.5, 0.5).rotateX(Math.atan(0.11 / 0.85)).translate(0, 0.78, 0.4315), m = pictured(labels(), 2, 1, 0, 'rubbish'); g.setAttribute('aBack', new THREE.Float32BufferAttribute(new Float32Array(4), 1)); g.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(50), 1)); m.userData.night = uNight; text = pool(g, 50, 'rubbish-labels', surfaceKind(m, 'wall')); text.castShadow = false }
	// one of the satellite's houses, known only from near by, may stand there
	const free = s => { if (s.free === false || s.free && s.d > 130) return s.free; s.free = true; if (!houses) return true; const H = s.tiles * PITCH / 2; for (const a of [-1, 0, 1]) for (const b of [-1, 1]) { const x = s.x + s.tx * a * H + s.nx * b * DEEP, z = s.z + s.tz * a * H + s.nz * b * DEEP; for (const P of houses(x - 1, z - 1, x + 1, z + 1)) if (wallBy(P, x, z).d < 0.3) return s.free = false } return true }
	const into = (M, x, y, z, turn, k = 1) => { if (M.count >= M.instanceMatrix.count) return false; q.setFromAxisAngle(up, turn); size.setScalar(k); M.setMatrixAt(M.count++, m4.compose(pos.set(x, y, z), q, size)); return true }
	const out = { group, sites, near: 0, shown: 0, ready: false }
	return Object.assign(out, {
		// once a frame; true when what casts a shadow changed
		update(camera, show = true) {
			if (job) { const t = performance.now(); while (job && performance.now() - t < 4) if (job.next().done) { job = null; out.ready = true; last.set(1e9, 0, 0); done() } }
			const p = camera.position, reach = small ? 120 : REACH, on = show && p.y - ground(p.x, p.z) < 260; group.visible = on
			if (!on || Math.hypot(last.x - p.x, last.y - p.y, last.z - p.z) < STEP) return false
			last.copy(p); for (const M of all) M.count = 0
			const R = Math.ceil(reach / CELL), ci = Math.floor(p.x / CELL), cj = Math.floor(p.z / CELL), L = []
			for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) for (const s of cells.get(i * 65536 + j) || []) { const d = Math.hypot(s.x - p.x, s.boxes[0].g - p.y, s.z - p.z); s.d = d; if (d < reach && free(s)) L.push(s) }
			L.sort((a, b) => a.d - b.d); out.near = 0; out.shown = L.length
			for (const s of L) {
				const close = near && s.d < NEAR
				for (const b of s.boxes) { if (close && into(near[b.kind], b.x, b.g, b.z, b.turn)) out.near++; else into(far[b.kind], b.x, b.g, b.z, b.turn); if (text && s.d < LABELS && b.kind <= ORANGE && into(text, b.x, b.g, b.z, b.turn)) text.geometry.attributes.aCell.setX(text.count - 1, b.kind === ORANGE ? 0 : 1) }
				if (s.pad) for (let i = 0; i < s.tiles; i++) { const a = (i + 0.5 - s.tiles / 2) * PITCH, x = s.x + s.tx * a, z = s.z + s.tz * a; if (!(close && into(padNear, x, s.g, z, s.turn))) into(padFar, x, s.g, z, s.turn) }
				if (sacks && s.d < 110) { for (const b of s.bags) if (into(sacks, b.x, b.g, b.z, b.turn, b.size)) sacks.setColorAt(sacks.count - 1, tone.set(SACKS[Math.floor(b.tone * SACKS.length)])); if (s.card) into(cards, s.card[0], s.card.g, s.card[1], s.card[2]) }
			}
			for (const M of all) { M.visible = M.count > 0; M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true } if (text) text.geometry.attributes.aCell.needsUpdate = true
			return true
		},
		start() { if (!job && !sites.length) job = steps() },
		again() { for (const s of sites) s.free = undefined; last.set(1e9, 0, 0) },
		// what stops a car or a walker: [x, z, r]
		solids: () => sites.flatMap(s => s.boxes.flatMap(b => [-0.32, 0.32].map(a => [b.x + Math.cos(b.turn) * a, b.z - Math.sin(b.turn) * a, 0.48]))),
		triangles: () => all.reduce((t, M) => t + M.count * M.geometry.attributes.position.count / 3, 0),
	})
}
