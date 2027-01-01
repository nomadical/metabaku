// More of the street, all of it ours (box figures, nobody in particular; patterns and music made up here):
// - a çayxana trio (tar, kamança, qaval) playing in the park behind Təzəpir (trioSound.mjs);
// - two men at chess on the boulevard: the position has moved on each time someone comes back;
// - Molla Nəsrəddin, the folk tales' wise fool, riding his donkey backwards up and down Böyük Qala street in the
//   Old City (OSM w165508016);
// - the wind: washing on a line at Papanin that hangs or flies by the live weather, and in a strong wind a hat
//   bowling down the street to be caught (Xəzri from the north, Gilavar from the south);
// - a kvas barrel on Fountains Square, June to August; a pomegranate cart by the Double Gates, October and
//   November (Baku time);
// - carpets out on a rack by the Maiden Tower, each woven from a few motifs by its own number.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { terrainMode } from './terrain.mjs?v=18'
import { beside, LINES } from './mehelle.mjs?v=10'

const BAKU = 4 * 3600e3, UP = 0.3
const monthIn = (date, a, b) => { const m = new Date(+date + BAKU).getUTCMonth() + 1; return m >= a && m <= b }
const paint = (g, color) => { g = g.toNonIndexed(); g.deleteAttribute('uv'); const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }
const box = (w, h, d, x, y, z, color, ry = 0, rx = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).translate(x, y + h / 2, z), color)
const cyl = (r0, r1, h, x, y, z, color, seg = 12, rz = 0) => paint(new THREE.CylinderGeometry(r0, r1, h, seg).rotateZ(rz).translate(x, y + h / 2, z), color)
const wheel = (r, w, x, z, color = 0x151515) => paint(new THREE.CylinderGeometry(r, r, w, 12).rotateX(Math.PI / 2).translate(x, r, z), color) // axle along z
const moved = (parts, x, z, ry = 0) => parts.map(g => g.rotateY(ry).translate(x, 0, z))
const stool = (x, z) => [box(0.32, 0.035, 0.32, x, 0.42, z, 0x7a5a3c), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => box(0.04, 0.9, 0.04, x + a * 0.12, -0.5, z + b * 0.12, 0x3d2c1e))]
const SKIN = 0xc79a74
// a figure facing +z with feet at y = 0: standing, or seated on something 0.45 high
function person({ coat = 0x4a4f3c, legs = 0x33343a, hat = 0x2a2a2e, seated = false, arms = true }) {
	const hip = seated ? 0.46 : 0.82, p = []
	if (seated) p.push(box(0.12, 0.12, 0.42, -0.1, hip - 0.06, 0.2, legs), box(0.12, 0.12, 0.42, 0.1, hip - 0.06, 0.2, legs), box(0.11, 0.46, 0.12, -0.1, 0, 0.38, legs), box(0.11, 0.46, 0.12, 0.1, 0, 0.38, legs))
	else p.push(box(0.13, hip, 0.14, -0.1, 0, 0, legs), box(0.13, hip, 0.14, 0.1, 0, 0, legs))
	p.push(box(0.36, 0.56, 0.22, 0, hip, 0, coat), box(0.2, 0.21, 0.2, 0, hip + 0.58, 0, SKIN))
	if (hat !== null) p.push(box(0.24, 0.07, 0.24, 0, hip + 0.79, 0, hat))
	if (arms) p.push(box(0.09, 0.09, 0.4, -0.23, hip + 0.3, 0.16, coat, 0, 0.5), box(0.09, 0.09, 0.4, 0.23, hip + 0.3, 0.16, coat, 0, 0.5))
	return p
}
const mat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })
const mesh = (parts, name) => { const m = new THREE.Mesh(mergeGeometries(parts), mat()); m.name = name; m.castShadow = true; return m }
const rnd = seed => () => { seed = (seed * 16807 + 1) % 2147483647; return seed / 2147483647 }

// a carpet's face, drawn from its number: borders, a field, a row of medallions with stepped edges, small stars
export function carpetCanvas(seed) {
	const r = rnd(seed * 7919 + 13), c = document.createElement('canvas'), W = c.width = 128, H = c.height = 192, g = c.getContext('2d')
	const pal = [['#7a1f22', '#1f2a4a', '#e6d3a3', '#c9892e'], ['#1f2f52', '#8a2a23', '#ead9b0', '#3f6b4f'], ['#6b2233', '#d9c08a', '#22304a', '#b5532d']][seed % 3]
	g.fillStyle = pal[0]; g.fillRect(0, 0, W, H)
	for (let i = 0; i < 3; i++) { g.strokeStyle = pal[1 + i % 3]; g.lineWidth = 5 - i; const o = 4 + i * 7; g.strokeRect(o, o, W - 2 * o, H - 2 * o) }
	for (let y = 12; y < H - 8; y += 8) for (const x of [9, W - 9]) { g.fillStyle = pal[2]; g.fillRect(x - 1.5, y - 1.5, 3, 3) } // the border's beads
	const n = 1 + Math.floor(r() * 3), step = (H - 60) / n
	for (let k = 0; k < n; k++) { // medallions: stepped diamonds, one inside another
		const cx = W / 2, cy = 30 + step * (k + 0.5), s0 = Math.min(34, step * 0.42)
		for (let j = 0; j < 3; j++) { const s = s0 * (1 - j * 0.3); g.fillStyle = pal[(j + 1 + k) % 3 + 1]; for (let q = -4; q <= 4; q++) { const w = s * (1 - Math.abs(q) / 5); g.fillRect(cx - w, cy + q * s / 5 - s / 10, 2 * w, s / 5 + 0.5) } }
	}
	for (let i = 0; i < 26; i++) { const x = 30 + r() * (W - 60), y = 30 + r() * (H - 60); g.fillStyle = pal[1 + Math.floor(r() * 3)]; g.fillRect(x - 2, y - 0.7, 4, 1.4); g.fillRect(x - 0.7, y - 2, 1.4, 4) }
	return c
}
function carpetTexture(seed) {
	const t = new THREE.CanvasTexture(carpetCanvas(seed)); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter
	return t
}

// on(what, detail): 'trio' | 'chess' | 'molla' | 'hat' (detail: the wind's name) | 'kvas' | 'nar' | 'carpets'
export function buildScenes(proj, ground, on) {
	const group = new THREE.Group(); group.name = 'street scenes'
	const stand = (m, x, z, turn = 0, up = UP) => { m.position.set(x, ground(x, z) + up, z); m.rotation.y = turn; group.add(m); return m }
	const meets = [] // { p, near, rearm, what, when?, armed }
	const meet = (obj, near, what, extra = {}) => meets.push({ obj, near, rearm: near * 3, what, armed: true, ...extra })

	// the trio, in a row on stools: tar across the chest, kamança upright on the knee, qaval held up
	const tp = beside([49.828452, 40.371566], LINES['taza-pir-yard'], proj, 9.5)
	const players = [
		...moved([...stool(0, 0), ...person({ seated: true, coat: 0x2f3a4a }).map(g => g.translate(0, 0, 0.05)), box(0.16, 0.2, 0.09, 0.12, 0.72, 0.3, 0x7a4a22), box(0.035, 0.03, 0.6, -0.12, 0.84, 0.3, 0x4a2c14, 1.2)], -0.85, 0, 0.3),
		...moved([...stool(0, 0), ...person({ seated: true, coat: 0x5a2e2a }).map(g => g.translate(0, 0, 0.05)), cyl(0.07, 0.07, 0.1, 0, 0.56, 0.36, 0x8a5a2b), box(0.03, 0.62, 0.03, 0, 0.64, 0.36, 0x4a2c14), box(0.5, 0.012, 0.012, 0.1, 0.72, 0.42, 0xe8e2d2)], 0, 0.15, 0),
		...moved([...stool(0, 0), ...person({ seated: true, coat: 0x3f5a3a }).map(g => g.translate(0, 0, 0.05)), paint(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 14).rotateX(Math.PI / 2 - 0.3).translate(0, 0.98, 0.4), 0xe6d6b0)], 0.85, 0, -0.3),
	]
	const trio = stand(mesh(players, 'trio'), tp.x, tp.z, tp.turn - Math.PI / 2)
	meet(trio, 5, 'trio')

	// chess on the boulevard
	const [cx, cz] = proj(49.834616, 40.359293)
	const chessParts = [box(0.7, 0.035, 0.7, 0, 0.68, 0, 0x6e4f33), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => box(0.04, 1.2, 0.04, a * 0.3, -0.5, b * 0.3, 0x3d2c1e)), box(0.5, 0.012, 0.5, 0, 0.715, 0, 0x2a2420)]
	for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) chessParts.push(box(0.058, 0.004, 0.058, -0.203 + i * 0.058, 0.727, -0.203 + j * 0.058, 0xe6d6b0))
	chessParts.push(...moved([...stool(0, 0), ...person({ seated: true, coat: 0x55584a, hat: 0x6a6a6e })], 0, -0.62, 0), ...moved([...stool(0, 0), ...person({ seated: true, coat: 0x3a3f52, hat: null })], 0, 0.62, Math.PI))
	const chess = stand(mesh(chessParts, 'chess'), cx + 4.6, cz - 10.5, 0.6) // off the crossing, onto the paved walk north of it
	const men = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.05, 8), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x1b1716 : 0xf4efe2, roughness: 0.5 })); chess.add(m); return m })
	const setBoard = () => { const used = new Set(); for (const m of men) { let k; do k = Math.floor(Math.random() * 64); while (used.has(k)); used.add(k); m.position.set(-0.203 + (k % 8) * 0.058, 0.757, -0.203 + Math.floor(k / 8) * 0.058) } }
	setBoard(); meet(chess, 2.6, 'chess', { then: setBoard })

	// Molla Nəsrəddin: a grey donkey, and on it, facing its tail, a man in a robe and a big white turban
	const donkey = [box(0.3, 0.34, 0.9, 0, 0.62, 0, 0x8a8782), box(0.2, 0.26, 0.36, 0, 0.86, 0.6, 0x8a8782, 0, -0.5), box(0.05, 0.2, 0.05, -0.07, 1.12, 0.52, 0x77746f), box(0.05, 0.2, 0.05, 0.07, 1.12, 0.52, 0x77746f), box(0.13, 0.1, 0.12, 0, 0.8, 0.82, 0xd8d2c6), box(0.04, 0.34, 0.04, 0, 0.56, -0.48, 0x55524e),
		...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => box(0.08, 0.64, 0.08, a * 0.1, 0, b * 0.34, 0x77746f)), box(0.34, 0.05, 0.44, 0, 0.96, -0.02, 0xa5352b)]
	const rider = moved([box(0.4, 0.62, 0.26, 0, 1.0, 0, 0x5a4a8a), box(0.2, 0.21, 0.2, 0, 1.62, 0, SKIN), box(0.34, 0.2, 0.34, 0, 1.8, 0, 0xf2efe6), box(0.14, 0.12, 0.08, 0, 1.52, 0.12, 0xe8e4dc), box(0.12, 0.5, 0.14, -0.2, 0.58, 0.08, 0x5a4a8a), box(0.12, 0.5, 0.14, 0.2, 0.58, 0.08, 0x5a4a8a)], 0, 0, Math.PI)
	const molla = mesh([...donkey, ...rider], 'molla'); group.add(molla)
	const WAY = [[49.835626, 40.365176], [49.835332, 40.36542], [49.835106, 40.365604], [49.835107, 40.365625], [49.835122, 40.365642], [49.835162, 40.365666], [49.8353, 40.365738], [49.835382, 40.365785], [49.835535, 40.3659], [49.835784, 40.366087], [49.835945, 40.366231], [49.836069, 40.3663]].map(q => proj(q[0], q[1]))
	const cum = [0]; for (let i = 1; i < WAY.length; i++) cum.push(cum[i - 1] + Math.hypot(WAY[i][0] - WAY[i - 1][0], WAY[i][1] - WAY[i - 1][1]))
	const LEN = cum[cum.length - 1]; let ms = LEN * 0.4, mdir = 1
	meet(molla, 4, 'molla')

	// the washing line at Papanin, and the hat
	const wp = beside([49.828452, 40.398676], LINES.papanin, proj, -9.5) // in the open between the pavement and the houses, a few steps from the fire's place
	const line = stand(mesh([box(0.07, 3.0, 0.07, 0, -0.5, -2.1, 0x4a3828), box(0.07, 3.0, 0.07, 0, -0.5, 2.1, 0x4a3828), box(0.015, 0.015, 4.2, 0, 2.3, 0, 0xd8d8d8)], 'washing line'), wp.x, wp.z, wp.turn, 0)
	const washing = [0xf2f2f2, 0x4a78b0, 0xd9a23a, 0xb0483a, 0x7fae8a].map((color, i) => { const w = 0.5 + (i % 3) * 0.14, h = 0.6 + (i % 2) * 0.3, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, -h / 2, 0).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide })); m.position.set(0, 2.3, -1.6 + i * 0.8); m.castShadow = true; line.add(m); return m })
	const hat = mesh([cyl(0.14, 0.15, 0.09, 0, 0, 0, 0x2a2a2e), box(0.2, 0.015, 0.12, 0, 0, 0.16, 0x2a2a2e)], 'hat'); group.add(hat)
	const HW = LINES.papanin.map(q => proj(q[0], q[1])), ha = HW[0], hb = HW[HW.length - 1], hlen = Math.hypot(hb[0] - ha[0], hb[1] - ha[1])
	let hs = 0, hatRest = 0

	// kvas on Fountains Square, in summer
	const [fx, fz] = proj(49.83667, 40.3708)
	const kvas = stand(mesh([paint(new THREE.CylinderGeometry(0.55, 0.55, 1.7, 14).rotateZ(Math.PI / 2).translate(0, 1.0, 0), 0xe0b62a), wheel(0.3, 0.12, -0.25, 0.6), wheel(0.3, 0.12, -0.25, -0.6), box(0.9, 0.08, 1.0, -0.1, 0.4, 0, 0x555555), box(0.06, 0.5, 0.06, 0.95, 0, 0, 0x555555), box(0.5, 0.03, 0.4, 0.9, 0.78, 0.55, 0x9aa0a6),
		cyl(0.02, 0.02, 2.1, 1.3, 0, 0.9, 0x777777), cyl(0.02, 0.9, 0.3, 1.3, 2.0, 0.9, 0xd94a3a, 10),
		...moved([...stool(0, 0), ...person({ seated: true, coat: 0xf0f0f0, hat: 0xf0f0f0 })], 1.35, 0.95, Math.PI), ...moved(person({ coat: 0x4a6a8a, hat: null, arms: false }), 0.9, 1.9, Math.PI), ...moved(person({ coat: 0x8a4a5a, hat: 0xd8c8a0, arms: false }), 0.95, 2.6, Math.PI)], 'kvas'), fx + 14, fz + 7, 0.4)
	meet(kvas, 4, 'kvas', { when: d => monthIn(d, 6, 8) })

	// the pomegranate cart by the Double Gates, in autumn
	const [gx, gz] = proj(49.83629, 40.36876)
	const nars = []; { const r = rnd(5); for (let i = 0; i < 34; i++) { const lv = i < 18 ? 0 : i < 29 ? 1 : 2, s = 0.38 - lv * 0.11; nars.push(paint(new THREE.SphereGeometry(0.075, 7, 5).translate((r() - 0.5) * 2 * s * 1.5, 0.93 + lv * 0.11, (r() - 0.5) * 2 * s), i % 5 ? 0xb5232a : 0xd24a3a)) } }
	const cart = stand(mesh([box(1.3, 0.08, 0.8, 0, 0.78, 0, 0x7a5a3c), box(1.3, 0.1, 0.04, 0, 0.86, 0.4, 0x6e4f33), box(1.3, 0.1, 0.04, 0, 0.86, -0.4, 0x6e4f33), wheel(0.36, 0.06, 0, 0.46, 0x3d2c1e), wheel(0.36, 0.06, 0, -0.46, 0x3d2c1e), box(0.05, 0.8, 0.05, 0.6, 0, 0, 0x3d2c1e), box(0.05, 0.05, 0.7, -0.95, 0.8, 0.3, 0x3d2c1e, 1.57), ...nars,
		...moved(person({ coat: 0x4f5a3c, hat: 0x2a2a2e }), -1.25, 0, Math.PI / 2)], 'nar cart'), gx + 6, gz - 9, 0.3)
	meet(cart, 4, 'nar', { when: d => monthIn(d, 10, 11) })

	// carpets on a rack by the Maiden Tower
	const [mx, mz] = proj(49.83705, 40.36628)
	const rack = stand(mesh([box(0.07, 2.9, 0.07, -3.3, -0.5, 0, 0x4a3828), box(0.07, 2.9, 0.07, 3.3, -0.5, 0, 0x4a3828), box(0.07, 2.9, 0.07, 0, -0.5, 0, 0x4a3828), box(6.7, 0.06, 0.06, 0, 2.38, 0, 0x4a3828)], 'carpet rack'), mx, mz, 0.5, 0)
	for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 2.02), new THREE.MeshStandardMaterial({ map: carpetTexture(i + 3), roughness: 1, side: THREE.DoubleSide })); m.position.set(-2.4 + i * 1.6, 1.36, 0.05); m.castShadow = true; rack.add(m) }
	meet(rack, 4.5, 'carpets')

	terrainMode(group, 'off')
	let clock = 0
	// weather: { windSpeed (m/s), windFrom (°) }. Returns { trio: 0–1 } for the sound
	function update(cam, dt, date, weather, onFoot) {
		clock += dt
		kvas.visible = monthIn(date, 6, 8); cart.visible = monthIn(date, 10, 11)
		// the Molla, at a donkey's pace, turning at each end
		ms += mdir * 1.1 * dt; if (ms > LEN || ms < 0) { ms = Math.min(Math.max(ms, 0), LEN); mdir = -mdir }
		let i = 1; while (i < cum.length - 1 && cum[i] < ms) i++
		const t = (ms - cum[i - 1]) / (cum[i] - cum[i - 1]), ddx = WAY[i][0] - WAY[i - 1][0], ddz = WAY[i][1] - WAY[i - 1][1], x = WAY[i - 1][0] + ddx * t, z = WAY[i - 1][1] + ddz * t
		molla.position.set(x, ground(x, z) + UP + Math.abs(Math.sin(clock * 5)) * 0.02, z); molla.rotation.set(0, Math.atan2(ddx * mdir, ddz * mdir), Math.sin(clock * 5) * 0.025)
		// the wind
		const wind = weather?.windSpeed || 0, lean = Math.min(1.25, wind * 0.07)
		washing.forEach((m, k) => { m.rotation.z = lean + Math.sin(clock * (2.2 + wind * 0.35) + k * 1.7) * (0.04 + lean * 0.22) })
		const strong = wind >= 9
		if (hatRest > 0) hatRest -= dt
		hat.visible = strong && hatRest <= 0
		if (hat.visible) {
			hs += wind * 0.3 * dt; if (hs > hlen) { hs = 0; hatRest = 12 }
			const hx = ha[0] + (hb[0] - ha[0]) * hs / hlen + 1.2, hz = ha[1] + (hb[1] - ha[1]) * hs / hlen
			hat.position.set(hx, ground(hx, hz) + 0.42 + Math.abs(Math.sin(clock * 6)) * 0.25, hz); hat.rotation.set(clock * 7, clock * 2, 0)
			if (onFoot && Math.hypot(cam.x - hx, cam.z - hz) < 1.3) { hs = 0; hatRest = 60; const c = Math.cos(weather.windFrom * Math.PI / 180); on?.('hat', c > 0.6 ? 'Xəzri' : c < -0.6 ? 'Gilavar' : 'the wind') }
		}
		for (const m of meets) {
			if (m.when && !m.when(date)) continue
			const d = Math.hypot(cam.x - m.obj.position.x, cam.z - m.obj.position.z, cam.y - m.obj.position.y - 1.5)
			if (d > m.rearm) m.armed = true
			else if (onFoot && m.armed && d < m.near) { m.armed = false; m.then?.(); on?.(m.what) }
		}
		const dT = Math.hypot(cam.x - trio.position.x, cam.z - trio.position.z, cam.y - trio.position.y)
		return { trio: dT < 45 ? (1 - dT / 45) ** 2 : 0 }
	}
	return { group, update }
}
