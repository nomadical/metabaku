// The castle carousel on the boulevard (measures and sources: carouselCore.mjs): a round arcade of moulded stone, glazed, under a canvas
// cone with a horse on it; its terrace and ticket booth; inside, two floors of painted beasts that really go round. The railing and the
// awning of earlier photos were gone by 2025. Guesses: three of the shields, how the upper floor is laid out, which beast rides where.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { raise, ASHLAR, CUT, METAL, PAVED, PLASTER, WOOD } from './buildKit.mjs?v=6'
import { plan } from './cityMosques.mjs?v=5'
import { herd, horse, giraffe, pig, tub, pole } from './carouselBeasts.mjs?v=1'
import { CELLS, OUTLINE, SIZE, paint } from './carouselSigns.mjs?v=1'
import * as K from './carouselCore.mjs?v=1'

const { N, BAY, TERRACE, WALL, PILLAR, PARAPET, ROOF, FRAME, DECK, UPPER, DRUM, TOP, STAIRS, KIOSK, RAMP } = K, UP = [0, 1, 0], LOW = -1.7
const STONE = 0xcdbf9d, PALE = 0xd9cfb4, TRIM = 0xd2c6a6, CANVAS = 0xcdb998, DARK = 0x1d1d20, RED = 0x7c241d, GOLD = 0xb98d41
const at = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r], out = (a, y = 0) => { const l = Math.hypot(1, y); return [Math.sin(a) / l, y / l, Math.cos(a) / l] }
// a frame standing on a round wall: x along it to the right, y up, z out
const stand = (a, r, y = 0) => new THREE.Matrix4().makeRotationY(a).setPosition(...at(a, r, y))
const face = k => ['dark', 'lady', 'dark', 'king', 'lion', 'dark', 'witch', 'jester', 'dark', 'knight'][k % 10]

export function carousel(spec, proj, uNight, uTime, ground = null, { small = false } = {}) {
	const { xz, y } = plan(spec, proj, ground), o = xz(0, 0), a = xz(1, 0), b = xz(0, -1), M = new THREE.Matrix4().makeBasis(new THREE.Vector3(a[0] - o[0], 0, a[1] - o[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - o[0], 0, b[1] - o[1])).setPosition(o[0], y + TERRACE.up, o[1])
	const under = ground ? (() => { const g0 = ground(...xz(...spec.level)); return (x, z) => ground(...xz(x, -z)) - g0 - TERRACE.up })() : () => -TERRACE.up
	const group = new THREE.Group(); group.name = 'carousel'
	const hall = raise(G => draw(G, under), { matrix: M, uNight, small, near: 150, bounce: 0.35, name: 'carousel', glass: { clear: 0x33393c, dense: 0.3 }, px: 4096 })
	const works = raise(turning, { uNight, small, near: 70, turns: true, name: 'carousel-works', glass: { warm: 0 } })
	// the part that goes round stands in a frame of its own: everything in it is laid out from the middle
	const rotor = new THREE.Group(), base = new THREE.Matrix4().copy(M); base.decompose(rotor.position, rotor.quaternion, rotor.scale); const q0 = rotor.quaternion.clone(), spin = new THREE.Quaternion(), eye = new THREE.Vector3(); rotor.name = 'carousel-ride'; rotor.add(works)
	const lights = [bulbs(still(small), uNight, small, M), bulbs(moving(small), uNight, small)], uBob = { value: 0 }, paintwork = beastMaterial(uNight, uBob), far = beasts(false, paintwork); far.name = 'carousel-beasts-far'
	const signs = pictures(uNight, under, M); group.add(hall, rotor, lights[0], signs); rotor.add(lights[1], far); let near = null
	group.userData.update = (cam, zoom = 1) => { // every frame (landmarks.mjs)
		hall.userData.update?.(cam, zoom); eye.copy(cam).sub(rotor.position); works.userData.update?.(eye, zoom)
		const d = eye.length() * zoom; lights[0].visible = d < 700; lights[1].visible = d < 250; if (d > 900) return
		const t = uTime.value; rotor.quaternion.copy(q0).multiply(spin.setFromAxisAngle(eye.set(0, 1, 0), (t / K.RIDE % 1) * 2 * Math.PI)); uBob.value = t * 1.9 % (2 * Math.PI)
		if (!small && !near && d < 75) { near = beasts(true, paintwork); near.name = 'carousel-beasts'; const b = far.geometry.attributes.aTBase?.array[0]; if (b !== undefined) near.geometry.setAttribute('aTBase', new THREE.BufferAttribute(new Float32Array(near.geometry.attributes.position.count).fill(b), 1)); near.customDepthMaterial = far.customDepthMaterial; near.customDistanceMaterial = far.customDistanceMaterial; rotor.add(near) }
		if (near) { near.visible = d < 70; far.visible = !near.visible }
	}
	return group
}

// ---------- the lights ----------
function still(small) { // along the arches, the ledge and the merlons
	const L = [], along = (n, f) => { for (let i = 0; i < n; i++) L.push(f(i, n)) }, k = small ? 0.45 : 1
	along(Math.round(270 * k), (i, n) => at(i / n * 2 * Math.PI, 9.06, 4.68))
	along(Math.round(330 * k), (i, n) => { const a = i / n * 2 * Math.PI, w = BAY / PARAPET.per, u = ((a + BAY / 2 + w / 2) / w) % 1 - 0.5; return at(a, PARAPET.r + 0.03, PARAPET.valley + K.merlon(u, w * PARAPET.r) - 0.02) })
	for (let b = 0; b < N; b++) along(Math.round(30 * k), (i, n) => { const t = Math.PI * (i + 0.5) / n; return at(b * BAY - Math.cos(t) * (WALL.half - 0.03) / WALL.r, WALL.r + 0.03, WALL.spring + Math.sin(t) * (WALL.rise - 0.03)) })
	const [c, s] = [Math.cos(KIOSK.turn), Math.sin(KIOSK.turn)]; along(Math.round(36 * k), (i, n) => { const a = i / n * 2 * Math.PI, f = Math.cos(Math.PI / 6) * KIOSK.r / Math.cos(((a + Math.PI / 6) % (Math.PI / 3)) - Math.PI / 6) + 0.16; return [KIOSK.at[0] + f * Math.sin(a + KIOSK.turn), KIOSK.wall - 0.36, KIOSK.at[1] + f * Math.cos(a + KIOSK.turn)] })
	return L
}
function moving(small) { // round the canopy and the upper floor, up the drum
	const L = [], n = small ? 40 : 96; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; L.push(at(a, TOP.r + 0.05, TOP.y + 0.08)); if (i % 3 !== 1) L.push(at(a, UPPER.r + 0.05, UPPER.y - 0.2)) }
	for (let k = 0; k < 8; k++) for (let i = 0; i < (small ? 6 : 15); i++) L.push(at((k + 0.5) * Math.PI / 4, DRUM + 0.05, 0.6 + i * (small ? 0.75 : 0.31)))
	for (let k = 0; k < 10; k++) for (let i = 1; i < (small ? 3 : 8); i++) { const f = i / (small ? 3 : 8); L.push(at(k * Math.PI / 5, DRUM + (TOP.r - DRUM) * f, TOP.y + 0.28 * Math.sin(f * Math.PI) + 0.02)) }
	return L
}
function bulbs(L, uNight, small, M = null) {
	const one = new THREE.OctahedronGeometry(small ? 0.05 : 0.038, small ? 0 : 1); one.deleteAttribute('uv'); const g = mergeGeometries(L.map(p => one.clone().translate(...p))); if (M) g.applyMatrix4(M)
	const mat = new THREE.MeshStandardMaterial({ color: 0xf3ead6, roughness: 0.25 }); mat.onBeforeCompile = sh => { sh.uniforms.uNight = uNight; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.8, 0.55) * (0.1 + 2.6 * uNight);') }; mat.customProgramCacheKey = () => 'carousel-bulbs'
	const m = new THREE.Mesh(g, mat); m.name = 'carousel-bulbs'; return m
}

// ---------- the pictures ----------
function pictures(uNight, under, M) {
	const P = [], N3 = [], U = [], m4 = new THREE.Matrix4(), v = new THREE.Vector3(), n = new THREE.Vector3()
	const put = (F, k, pts, tri) => { const [cx, cy, cw, ch] = CELLS[k]; m4.copy(M).multiply(F); n.set(0, 0, 1).transformDirection(m4); for (const i of tri) { const [x, y, u, w] = pts[i]; v.set(x, y, 0).applyMatrix4(m4); P.push(v.x, v.y, v.z); N3.push(n.x, n.y, n.z); U.push((cx + 1.5 + u * (cw - 3)) / SIZE, 1 - (cy + 1.5 + (1 - w) * (ch - 3)) / SIZE) } }
	const board = (F, k, x0, x1, y0, y1) => put(F, k, [[x0, y0, 0, 0], [x1, y0, 1, 0], [x1, y1, 1, 1], [x0, y1, 0, 1]], [0, 1, 2, 0, 2, 3])
	K.SHIELDS.forEach((k, i) => { const T = THREE.ShapeUtils.triangulateShape(OUTLINE.map(p => new THREE.Vector2(...p)), []).flatMap(t => { const [a, b, c] = t.map(j => OUTLINE[j]); return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? t : [t[0], t[2], t[1]] }); put(stand(K.shieldAt(i), WALL.r + 0.17), k, OUTLINE.map(([x, y]) => [x * 1.12, 2.7 + y * 1.78, x + 0.5, y]), T) })
	windows((a, r, y, k, w, h) => { const Q = lancet(w, h), F = stand(a, r + 0.012, y); put(F, 'face-' + k, [[0, h * 0.4, 0.5, 0.4], ...Q.map(([x, y]) => [x, y, x / w + 0.5, y / h])], Q.flatMap((_, i) => [0, i + 1, (i + 1) % Q.length + 1])) })
	booth((F, w) => { board(F(0), 'ducks', -w + 0.17, w - 0.17, 0.08, 1); board(F(0), 'prices', -w + 0.17, w - 0.17, 1.06, 1.93); for (const k of [2, 4]) board(F(k), 'boy', -w + 0.17, w - 0.17, 0.08, 1.9); const f = F(0); board(f.multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.17)), 'plaque', -0.32, 0.32, 2.16, 2.48); board(F(-1).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.004)), 'kassa', -0.3, 0.3, 0.52, 0.82) }, under)
	const g = new THREE.BufferGeometry(); for (const [k, A, s] of [['position', P, 3], ['normal', N3, 3], ['uv', U, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(A, s))
	const map = new THREE.CanvasTexture(paint(document.createElement('canvas'))); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
	const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.55, envMapIntensity: 0.4 }); mat.onBeforeCompile = sh => { sh.uniforms.uNight = uNight; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.34 * uNight;') }; mat.customProgramCacheKey = () => 'carousel-signs'
	const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = 'carousel-signs'; return m
}
const lancet = (w, h, n = 8) => [[-w / 2, 0], [w / 2, 0], ...Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI; return [Math.cos(a) * w / 2, h - w * 0.4 + Math.sin(a) * w * 0.4] })]
// the little windows: two to a bay beside the arch's crown, two up in the merlons
function windows(f) { for (let b = 0; b < N; b++) { for (const [i, s] of [-1, 1].entries()) f(b * BAY + s * 1.5 / WALL.r, WALL.r, 3.94, face(b * 2 + i), 0.42, 0.52); for (const s of [-1, 1]) f(b * BAY + s * BAY / PARAPET.per, PARAPET.r, PARAPET.y + 0.1, b === 3 && s > 0 ? 'king' : 'dark', 0.22, 0.4) } }
// the booth's sides: F(k) stands on the k-th, w half a side's width
function booth(f, under) { const w = KIOSK.r / 2, y = under(...KIOSK.at), c = new THREE.Matrix4().makeRotationY(KIOSK.turn).setPosition(KIOSK.at[0], y, KIOSK.at[1]); f(k => c.clone().multiply(stand(k * Math.PI / 3, KIOSK.r * Math.cos(Math.PI / 6) + 0.012)), w, y, c) }

// ---------- what stands still ----------
function flood(x, y, z, n) {
	const r = Math.hypot(x, z), a = Math.atan2(x, z), o = (x * n.x + z * n.z) / (r || 1)
	if (r < WALL.r - 0.1 && y > -0.1 && y < 9) return y > 4.6 ? [0.05, 0.02, 0.018] : [0.42, 0.29, 0.16]
	if (r < 9.4 && y > -0.1 && y < 6.2) { let k = 0.05 + 0.16 * Math.exp(-((y - 4.7) ** 2) / 0.5); const b = Math.round(a / BAY) * BAY, d = (a - b) * r, h = y - 4.4; k += 0.42 * Math.exp(-(d * d + h * h) / 1.3); if (o < -0.4) k *= 0.4; return [k, 0.83 * k, 0.6 * k] }
	if (r >= 8.6 && r < 16 && Math.abs(y) < 0.1 && n.y > 0.5) { const k = 0.3 * Math.exp(-(r - 8.7) / 3.2); return [k, 0.8 * k, 0.56 * k] }
	if (Math.hypot(x - KIOSK.at[0], z - KIOSK.at[1]) < 1.7) { const k = 0.08 + 0.2 * Math.exp(-((y - KIOSK.wall + 0.8) ** 2) / 0.8); return [k, 0.82 * k, 0.6 * k] }
	return null
}
function draw(G, under) {
	G.lit(flood); const fine = G.fine, W = WALL
	// a curved strip r0..r1, y0..y1 of one bay's piece a0..a1, seen from outside or (s = -1) from inside
	const skin = (r, a0, a1, y0, y1, n = 1, s = 1) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, f = v => typeof v === 'function' ? v : () => v, l = f(y0), h = f(y1), q = [at(a, r, l(a)), at(b, r, l(b)), at(b, r, h(b)), at(a, r, h(a))]; G.quad(...q, out(a).map(v => v * s), out(b).map(v => v * s), out(b).map(v => v * s), out(a).map(v => v * s), [[a * r, l(a)], [b * r, l(b)], [b * r, h(b)], [a * r, h(a)]]) } }
	const flat = (a0, a1, r0, r1, y, n = 1, up = 1) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; G.quad(at(a, r0, y), at(b, r0, y), at(b, r1, y), at(a, r1, y), [0, up, 0]) } }

	// ---------- the terrace ----------
	const R = TERRACE.r, seg = fine ? 90 : 30
	for (let i = 0; i < seg; i++) { const a = i / seg * 2 * Math.PI, b = (i + 1) / seg * 2 * Math.PI, D = fine ? [W.r - 0.5, 10.2, 11.8, 13.4, R - 0.32] : [W.r - 0.5, R - 0.32]; for (let j = 1; j < D.length; j++) { G.as(PAVED, 0xb59b8a); flat(a, b, D[j - 1], D[j], 0) } G.as(CUT, 0xc4ad9c); flat(a, b, R - 0.32, R + 0.03, 0.015); skin(R + 0.03, a, b, -0.07, 0.015); G.as(CUT, 0xb0927f); skin(R, a, b, a => Math.min(-0.12, under(...at(a, R).filter((_, i) => i !== 1)) - 0.55), -0.07)
		const g = under(R * Math.sin((a + b) / 2), R * Math.cos((a + b) / 2)); if (g > -0.06) { G.as(CUT, 0xa9a49a); skin(R + 0.04, a, b, -0.02, a => under(...at(a, R).filter((_, i) => i !== 1)) + 0.1, 1, -1); G.quad(at(a, R + 0.04, under(...at(a, R).filter((_, i) => i !== 1)) + 0.1), at(b, R + 0.04, under(...at(b, R).filter((_, i) => i !== 1)) + 0.1), at(b, R + 0.3, under(...at(b, R).filter((_, i) => i !== 1)) + 0.1), at(a, R + 0.3, under(...at(a, R).filter((_, i) => i !== 1)) + 0.1), UP) } }
	if (fine) { const n = 420; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, g = under(...at(a, R).filter((_, i) => i !== 1)); if (g < -0.12) { G.as(WOOD, [0x84685a, 0x755b4e, 0x927463, 0x6b5247][(i * 7 + (i >> 3)) % 4]); skin(R + 0.035, a, a + 2 * Math.PI / n * 0.95, g - 0.05, -0.07) } } } // its boarded edge
	G.as(PAVED, 0x8f8a86); for (let i = 0; i < N; i++) { const a = (i + 0.5) * BAY, u = at(a, 1, 0), p = 0.14, s = [Math.cos(a) * p, 0, -Math.sin(a) * p], q = (r, k) => [u[0] * r + s[0] * k, 0.006, u[2] * r + s[2] * k]; G.quad(q(W.r, -1), q(W.r, 1), q(R - 0.32, 1), q(R - 0.32, -1), UP) } // grey bands out from the pillars
	{ const [x0, x1] = RAMP.x, [z0, z1] = RAMP.z, y = (x, z) => { const t = (z - z0) / (z1 - z0); return Math.max(under(x, z) + 0.05, 0.02 * (1 - t) + (under(x, z1) + 0.06) * t) }, m = 6; for (let i = 0; i < m; i++) { const a = z0 + (z1 - z0) * i / m, b = z0 + (z1 - z0) * (i + 1) / m, h = y; G.as(PAVED, 0xb59b8a); G.quad([x0, h(x0, a), a], [x1, h(x1, a), a], [x1, h(x1, b), b], [x0, h(x0, b), b], [0, 0.99, 0.13]); G.as(CUT, 0x9c8f85); for (const [x, s] of [[x0, -1], [x1, 1]]) G.quad([x, LOW, a], [x, LOW, b], [x, h(x, b), b], [x, h(x, a), a], [s, 0, 0]) } G.quad([x0, LOW, z1], [x1, LOW, z1], [x1, y(x1, z1), z1], [x0, y(x0, z1), z1], [0, 0, 1]) }

	// ---------- the arcade ----------
	G.as(CUT, 0x5d4a40); flat(0, 2 * Math.PI, 0.01, W.r - 0.3, 0.004, fine ? 60 : 20)
	const half = BAY / 2, ha = W.half / W.r, IN = W.r - W.thick
	for (let b = 0; b < N; b++) {
		const c = b * BAY, p = c + half, ph = PILLAR.half / W.r, n = fine ? 36 : 10
		// the pillar, its foot and its cap
		G.as(ASHLAR, STONE); G.at(stand(p, W.r), () => { const h = PILLAR.half, t = W.thick + 0.08; G.box(-h, h, 0, PILLAR.y, -t, 0.05, 'tb'); G.as(CUT, TRIM); G.box(-h - 0.04, h + 0.04, 0, 0.16, -t - 0.03, 0.09, 'b'); G.box(-h - 0.05, h + 0.05, PILLAR.y, PILLAR.y + 0.05, -t - 0.03, 0.1); G.box(-h - 0.09, h + 0.09, PILLAR.y + 0.05, W.spring, -t - 0.06, 0.14) })
		// the wall over the arch, seen from both sides, and the arch's own soffit
		const foot = a => { const s = (a - c) * W.r; return K.arch(s) || W.spring }, cols = [c - half, ...Array.from({ length: n + 1 }, (_, i) => c - Math.cos(Math.PI * i / n) * ha), c + half]
		for (let i = 1; i < cols.length; i++) { const [a0, a1] = [cols[i - 1], cols[i]], m = fine ? 3 : 1, y = (a, j) => { const f = foot(a); return f + (W.top - f) * j / m }; for (let j = 0; j < m; j++) { G.as(ASHLAR, STONE); skin(W.r, a0, a1, a => y(a, j), a => y(a, j + 1)); G.as(PLASTER, RED); skin(IN, a0, a1, a => y(a, j), a => y(a, j + 1), 1, -1) }
			if (i > 1 && i < cols.length - 1) { const t = Math.PI * (i - 1.5) / n, k = [Math.sin((a0 + a1) / 2) * 0, -Math.sin(t), 0], e = Math.cos(t), am = (a0 + a1) / 2, nn = [e * Math.cos(am), k[1], -e * Math.sin(am)]; G.as(CUT, 0xc4b594); G.quad(at(a0, IN, foot(a0)), at(a1, IN, foot(a1)), at(a1, W.r + 0.045, foot(a1)), at(a0, W.r + 0.045, foot(a0)), nn) } }
		// its ring of wedge stones stands a little proud
		{ const m = 19, pt = (t, o) => [c - Math.cos(t) * Math.min(W.half + o * 0.75, half * W.r) / W.r, W.spring + Math.sin(t) * (W.rise + o)]; for (let i = 0; i < m; i++) { G.as(CUT, i % 3 === 1 ? 0xd6c9a8 : i % 3 ? 0xcbbd99 : 0xd0c3a1); const t0 = Math.PI * (i + 0.02) / m, t1 = Math.PI * (i + 0.98) / m, s = fine ? 3 : 1; for (let j = 0; j < s; j++) { const u = t0 + (t1 - t0) * j / s, v = t0 + (t1 - t0) * (j + 1) / s, Q = [pt(u, 0), pt(v, 0), pt(v, 0.33), pt(u, 0.33)], r = W.r + 0.045; G.quad(...Q.map(q => at(q[0], r, q[1])), out(c), out(c), out(c), out(c), Q.map(q => [q[0] * r, q[1]])); if (fine) { const e = [-Math.cos((u + v) / 2) * Math.cos(c), Math.sin((u + v) / 2), Math.cos((u + v) / 2) * Math.sin(c)]; G.quad(at(Q[3][0], W.r, Q[3][1]), at(Q[2][0], W.r, Q[2][1]), at(Q[2][0], r, Q[2][1]), at(Q[3][0], r, Q[3][1]), e) } } } }
		// the glazing: four lights under a transom, two over it; one stands open at the entrance
		{ const r = W.r - 0.24, gh = (W.half + 0.1) / W.r, bar = (a, y0, y1, w = 0.06) => { G.as(METAL, DARK); G.at(stand(a, r), () => G.box(-w / 2, w / 2, y0, y1, -0.05, 0.05, 'tb')) }, step = fine ? 12 : 4
			G.as(METAL, DARK); for (let i = 0; i < step; i++) { const a0 = c - gh + 2 * gh * i / step, a1 = c - gh + 2 * gh * (i + 1) / step; for (const [y0, y1] of [[FRAME - 0.05, FRAME + 0.05], [0, 0.07]]) { skin(r + 0.05, a0, a1, y0, y1); skin(r - 0.05, a0, a1, y0, y1, 1, -1); flat(a0, a1, r - 0.05, r + 0.05, y1) } }
			for (const f of [-1, -0.5, 0, 0.5, 1]) bar(c + f * (gh - 0.004), 0, FRAME); bar(c, FRAME, W.spring + W.rise, 0.07); for (const f of [-0.56, 0.56]) bar(c + f * gh, FRAME, K.arch(f * W.half) + 0.05, 0.04)
			for (let i = 0; i < 4; i++) { if (b === 0 && i === 2) { G.at(stand(c + gh * 0.02, r).multiply(new THREE.Matrix4().makeRotationY(-1.9)), () => { G.pane([0, 0.08, 0], [1.15, 0.08, 0], [1.15, FRAME - 0.06, 0], [0, FRAME - 0.06, 0], { clear: true }); G.as(METAL, DARK); G.box(0, 1.15, 0.02, 0.08, -0.03, 0.03); G.box(0, 1.15, FRAME - 0.1, FRAME - 0.05, -0.03, 0.03); G.box(1.1, 1.15, 0.02, FRAME - 0.05, -0.03, 0.03) }); continue } const a0 = c + gh * (i / 2 - 1), a1 = c + gh * (i / 2 - 0.5); G.pane(at(a0, r, 0.07), at(a1, r, 0.07), at(a1, r, FRAME - 0.05), at(a0, r, FRAME - 0.05), { clear: true }) }
			const m = fine ? 14 : 4; for (let i = 0; i < m; i++) { const s0 = -W.half + 2 * W.half * i / m, s1 = -W.half + 2 * W.half * (i + 1) / m, top = s => Math.max(FRAME + 0.06, K.arch(s * 0.999) + 0.02); G.pane(at(c + s0 / W.r, r, FRAME + 0.05), at(c + s1 / W.r, r, FRAME + 0.05), at(c + s1 / W.r, r, top(s1)), at(c + s0 / W.r, r, top(s0)), { clear: true }) } }
		// a torch over the arch's crown
		G.at(stand(c, W.r), () => { G.as(METAL, 0x2c3138); G.box(-0.05, 0.05, 4.05, 4.4, 0, 0.07, 'k'); G.strut([0, 4.2, 0.03], [0, 4.2, 0.3], 0.05, 0.05, UP); G.turn(0, 0.32, [[0.015, 3.72], [0.045, 3.82], [0.05, 4.2], [0.1, 4.26], [0.12, 4.4], [0.085, 4.42]], 14); G.as(PLASTER, 0xd8d4c6, 1); G.turn(0, 0.32, [[0.085, 4.42], [0.115, 4.52], [0.1, 4.64], [0.045, 4.76], [0.005, 4.84]], 14) })
		// the shield's own board behind its picture
		G.at(stand(p, W.r), () => { G.as(METAL, 0x8d8159); OUTLINE.forEach(([x, y], i) => { const [u, v] = OUTLINE[(i + 1) % OUTLINE.length], A = [x * 1.12, 2.7 + y * 1.78], B = [u * 1.12, 2.7 + v * 1.78], l = Math.hypot(B[0] - A[0], B[1] - A[1]); G.quad([...A, 0.02], [...B, 0.02], [...B, 0.168], [...A, 0.168], [-(B[1] - A[1]) / l, (B[0] - A[0]) / l, 0]) }) })
		// a turret on the pillar's line: a stem out of the wall, a bowl pierced with hearts, a red roof
		G.at(stand(p, W.r + 0.24), () => { G.as(CUT, TRIM); G.turn(0, 0, [[0.01, 4.36], [0.05, 4.45], [0.1, 4.52], [0.12, 4.58], [0.115, 4.86], [0.14, 4.9], [0.15, 4.95]], 16); G.as(PLASTER, 0x6f7a55); G.turn(0, 0, [[0.15, 4.95], [0.24, 5.02], [0.27, 5.1]], 18); G.as(CUT, PALE); G.turn(0, 0, [[0.27, 5.1], [0.275, 5.22], [0.3, 5.23], [0.3, 5.28]], 18); G.as(PLASTER, 0xa8402f); G.turn(0, 0, [[0.3, 5.28], [0.2, 5.4], [0.1, 5.56], [0.03, 5.66]], 18); G.as(PLASTER, 0x5b8068); G.turn(0, 0, [[0.03, 5.66], [0.045, 5.7], [0.012, 5.76], [0.004, 5.88]], 10)
			if (fine) for (let i = 0; i < 8; i++) { G.as(METAL, 0x17150f); const a = i * Math.PI / 4; G.at(new THREE.Matrix4().makeRotationY(a).setPosition(Math.sin(a) * 0.279, 5.16, Math.cos(a) * 0.279), () => { G.tri([-0.045, 0.012, 0], [0, -0.05, 0], [0.045, 0.012, 0], [0, 0, 1]); for (const s of [-1, 1]) G.tri([s * 0.045, 0.012, 0], [0, 0.012, 0], [s * 0.024, 0.036, 0], [0, 0, 1]) }); G.as(PLASTER, 0x8c3324); const q = at(a + 0.39, 0.245, 5.35); G.strut(q, at(a + 0.39, 0.06, 5.62), 0.018, 0.012, out(a + 0.39, 0.8)) } })
	}
	// frames of the little windows
	if (fine) windows((a, r, y, k, w, h) => G.at(stand(a, r, y), () => { const Q = lancet(w, h), E = lancet(w + 0.12, h + 0.07); G.as(CUT, PALE); for (let i = 1; i < Q.length; i++) { const j = (i + 1) % Q.length, A = [...Q[i], 0.05], B = [...Q[j], 0.05], C = [...E[j], 0.05], D = [...E[i], 0.05]; G.quad(A, B, C, D, [0, 0, 1]); const l = Math.hypot(C[0] - D[0], C[1] - D[1]) || 1, m = [-(D[1] - C[1]) / l, (D[0] - C[0]) / l, 0]; G.quad([D[0], D[1], 0], [C[0], C[1], 0], C, D, m); G.quad([A[0], A[1], 0], [B[0], B[1], 0], B, A, m.map(v => -v)) } G.box(-w / 2 - 0.1, w / 2 + 0.1, -0.07, 0, 0, 0.09, 'k') }))
	// the ledge, then the parapet with its waves
	const all = 120; G.as(CUT, TRIM); G.turn(0, 0, [[W.r, W.top - 0.06], [W.r + 0.06, W.top - 0.04], [W.r + 0.1, W.top], [W.r + 0.24, W.top + 0.05], [W.r + 0.3, W.top + 0.1], [W.r + 0.3, W.top + 0.2], [PARAPET.r + 0.02, PARAPET.y]], all)
	const n = N * PARAPET.per, k = fine ? 24 : 7, w = 2 * Math.PI / n, Rp = PARAPET.r, top = a => { const u = ((a + BAY / 2 + w / 2) / w + 1000) % 1 - 0.5; return PARAPET.valley + K.merlon(u, w * Rp) }
	for (let i = 0; i < n * k; i++) { const a = i / (n * k) * 2 * Math.PI, b = (i + 1) / (n * k) * 2 * Math.PI, T0 = top(a), T1 = top(b), l = (b - a) * Rp, s = (T1 - T0) / l, m = (a + b) / 2, up = [-s * Math.cos(m), 1, s * Math.sin(m)].map(v => v / Math.hypot(1, s)); G.as(ASHLAR, PALE); skin(Rp, a, b, PARAPET.y - 0.05, a === m ? T0 : x => x === a ? T0 : T1); G.as(CUT, 0xb9ac8c); skin(Rp - 0.22, a, b, PARAPET.y - 0.1, x => x === a ? T0 : T1, 1, -1); G.as(CUT, PALE); G.quad(at(a, Rp - 0.22, T0), at(b, Rp - 0.22, T1), at(b, Rp + 0.02, T1), at(a, Rp + 0.02, T0), up) }

	// ---------- the canvas cone, its seams, the dark star cloth beneath, a horse on top ----------
	const { r: rr, y: ry, tip } = ROOF, m = fine ? 60 : 24, sag = f => ry + (tip - ry) * (1 - f) - 0.22 * Math.sin(Math.PI * f)
	for (let i = 0; i < m; i++) { const a = i / m * 2 * Math.PI, b = (i + 1) / m * 2 * Math.PI, S = fine ? 6 : 2; for (let j = 0; j < S; j++) { const f0 = 0.02 + 0.98 * j / S, f1 = 0.02 + 0.98 * (j + 1) / S, sl = (sag(f0) - sag(f1)) / (rr * (f1 - f0)); G.as(PLASTER, i % 3 ? CANVAS : 0xc5b08e); G.quad(at(a, rr * f0, sag(f0)), at(b, rr * f0, sag(f0)), at(b, rr * f1, sag(f1)), at(a, rr * f1, sag(f1)), out(a, 1 / sl).map(v => v), out(b, 1 / sl), out(b, 1 / sl), out(a, 1 / sl)); const dy = 0.12; G.as(PLASTER, 0x17131a); G.quad(at(a, rr * f0, sag(f0) - dy), at(b, rr * f0, sag(f0) - dy), at(b, rr * f1, sag(f1) - dy), at(a, rr * f1, sag(f1) - dy), out(a, 1 / sl).map(v => -v)) } }
	if (fine) { G.lit(() => [1.4, 1.3, 1.1]); G.as(PLASTER, 0xe9e6da); for (let i = 0; i < 260; i++) { const h = q => { const v = Math.sin(i * 12.9898 + q * 78.2) * 43758.5; return v - Math.floor(v) }, f = Math.sqrt(0.1 + 0.88 * h(1)), a = h(2) * 6.283, p = at(a, rr * f, sag(f) - 0.135), d = 0.018 + 0.02 * h(3); G.quad([p[0] - d, p[1], p[2]], [p[0], p[1], p[2] - d], [p[0] + d, p[1], p[2]], [p[0], p[1], p[2] + d], [0, -1, 0]) } G.lit(flood) }
	{ const s = fine ? 160 : 40; for (let i = 0; i < s; i++) { const a = i / s * 2 * Math.PI, b = (i + 1) / s * 2 * Math.PI, y = x => 4.42 - 0.12 * Math.abs(Math.sin(x * 20)); G.as(PLASTER, i % 2 ? 0x8c2a20 : 0x7c231b); skin(IN - 0.05, a, b, y, 4.72, 1, -1) } } // a red valance inside
	G.as(METAL, GOLD); G.turn(0, 0, [[0.2, tip - 0.14], [0.22, tip], [0.12, tip + 0.05], [0.06, tip + 0.2], [0.05, tip + 0.32]], 14)
	{ const H = herd(fine); H.at(new THREE.Matrix4().makeRotationY(-1.1).multiply(new THREE.Matrix4().makeRotationX(-0.12)).setPosition(0, tip - 0.6, 0), [0, 0], () => horse(H, 0, 5)); G.as(PLASTER, 0xe4e0d4); for (let i = 0; i < H.P.length; i += 9) { const q = j => H.P.slice(i + j, i + j + 3), A = q(0), B = q(3), C = q(6), u = B.map((v, e) => v - A[e]), v = C.map((v, e) => v - A[e]), nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...nn); if (l > 1e-9) G.tri(A, B, C, nn.map(e => e / l)) } }

	// ---------- the ticket booth: a little six-sided castle ----------
	booth((F, w, y, c) => {
		for (let k = 0; k < 6; k++) G.at(F(k), () => {
			const door = k === 3, bright = [0xcdbf9d, 0x9fbfc2, 0x9fbfc2, 0x9fbfc2, 0x9fbfc2, 0xcdbf9d][k]; G.as(PLASTER, bright); G.quad([-w, LOW, -0.012], [w, LOW, -0.012], [w, KIOSK.wall, -0.012], [-w, KIOSK.wall, -0.012], [0, 0, 1]); G.as(ASHLAR, STONE); for (const s of [-1, 1]) G.box(s < 0 ? -w - 0.02 : w - 0.15, s < 0 ? -w + 0.15 : w + 0.02, LOW, 2.02, -0.1, 0.035, 'kb')
			if (k === 5) { G.pane([-w + 0.17, 1.06, 0], [w - 0.17, 1.06, 0], [w - 0.17, 1.9, 0], [-w + 0.17, 1.9, 0], { veil: 0, seed: 0.23, light: 2 }); G.as(CUT, PALE); G.box(-w + 0.1, w - 0.1, 0.98, 1.05, 0, 0.16) }
			if (k === 0) { G.as(CUT, PALE); G.box(-w + 0.15, w - 0.15, 1, 1.06, 0, 0.07) }
			if (door) { G.as(WOOD, 0x9a7a2c); G.box(-0.4, 0.4, 0.02, 1.98, 0, 0.05, 'k'); G.as(METAL, 0xb8b8b4); G.box(0.28, 0.34, 0.98, 1.02, 0.05, 0.1) }
			// the crest: a tall middle lobe, studs; low shoulders at the corners
			G.as(CUT, PALE); const e = 0.16, W2 = w + e * 0.58, crest = u => 2.36 + (Math.abs(u) < 0.17 ? 0.34 + Math.sqrt(0.0289 - u * u) : Math.abs(u) < 0.27 ? 0.3 : Math.abs(u) < 0.4 ? 0.12 + 0.1 * Math.sqrt(Math.max(0, 1 - ((Math.abs(u) - 0.29) / 0.11) ** 2)) : 0.1), S = fine ? 40 : 10
			for (let i = 0; i < S; i++) { const u0 = -W2 + 2 * W2 * i / S, u1 = -W2 + 2 * W2 * (i + 1) / S, h0 = crest(u0), h1 = crest(u1); G.as(ASHLAR, PALE); G.quad([u0, 2.14, e], [u1, 2.14, e], [u1, h1, e], [u0, h0, e], [0, 0, 1]); G.as(CUT, 0xbcae8c); G.quad([u0, 2.1, 0], [u1, 2.1, 0], [u1, h1, 0], [u0, h0, 0], [0, 0, -1]); const l = Math.hypot(u1 - u0, h1 - h0); G.quad([u0, h0, 0], [u1, h1, 0], [u1, h1, e], [u0, h0, e], [-(h1 - h0) / l, (u1 - u0) / l, 0]) }
			G.as(CUT, TRIM); const q = (y0, z0, y1, z1, nn) => G.quad([-w - z0 * 0.58, y0, z0], [w + z0 * 0.58, y0, z0], [w + z1 * 0.58, y1, z1], [-w - z1 * 0.58, y1, z1], nn); q(1.99, 0, 2.03, 0.2, [0, -0.9, 0.4]); q(2.03, 0.2, 2.11, 0.22, [0, 0, 1]); q(2.11, 0.22, 2.15, 0.16, [0, 0.7, 0.7])
			if (fine) { G.as(CUT, 0xe2dcc8); for (let i = 0; i < 5; i++) for (const y of [2.2, 2.42]) if (y < 2.3 ? k !== 0 || i === 0 || i === 4 : k !== 0 && Math.abs(i - 2) < 2) G.geo(new THREE.IcosahedronGeometry(0.032, 0).translate((i - 2) * 0.24, y, e + 0.01)) }
		})
		G.at(c, () => { G.as(METAL, 0x6d6a62); for (let k = 0; k < 6; k++) { const a = (k - 0.5) * Math.PI / 3, b = (k + 0.5) * Math.PI / 3; G.tri([0, 2.5, 0], at(a, KIOSK.r, 2.2), at(b, KIOSK.r, 2.2), [Math.sin((a + b) / 2) * 0.28, 0.96, Math.cos((a + b) / 2) * 0.28]) } G.as(PLASTER, 0x4f7a5e); G.turn(0, 0, [[0.16, 2.48], [0.18, 2.6], [0.09, 2.68], [0.12, 2.78], [0.04, 2.9], [0.01, 3.02]], 14) })
	}, under)
}

// ---------- what goes round, from its own middle ----------
function turning(G) {
	const fine = G.fine; G.lit((x, y, z) => { const r = Math.hypot(x, z), k = 0.34 + 0.2 * Math.exp(-Math.abs(y - TOP.y)) + 0.14 * Math.exp(-(r - DRUM)); return [k, 0.77 * k, 0.5 * k] })
	const D = 0.6, n = fine ? 64 : 20, floor = (r0, r1, y, hex, up = 1) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI; G.as(WOOD, i % 2 ? hex : hex - 0x080302, D); G.quad(at(a, r0, y), at(b, r0, y), at(b, r1, y), at(a, r1, y), [0, up, 0], undefined, undefined, undefined, [[0, r0], [0.3, r0], [0.3, r1], [0, r1]]) } }
	floor(DRUM, DECK.r, DECK.y, 0x6b2a20); G.as(PLASTER, 0xe0d6be, D); G.turn(0, 0, [[DECK.r - 0.06, 0.06], [DECK.r, 0.08], [DECK.r + 0.03, DECK.y], [DECK.r - 0.04, DECK.y + 0.02]], fine ? n : n * 2.5)
	if (fine) { G.as(METAL, GOLD, D); for (let i = 0; i < 80; i++) { const a = i / 80 * 2 * Math.PI, w = 0.035; G.tri(at(a - w, DECK.r + 0.03, 0.27), at(a + w, DECK.r + 0.03, 0.27), at(a, DECK.r + 0.022, 0.13), out(a)) } }
	// the drum: eight panels, mirrors in gilt frames, scrolls
	for (let k = 0; k < 8; k++) { const f = DRUM * Math.cos(Math.PI / 8), w = DRUM * Math.sin(Math.PI / 8); G.at(stand(k * Math.PI / 4, f), () => {
		G.as(PLASTER, k % 2 ? 0xd9cba6 : 0xcfc3a8, D); G.face([-w, 0, 0], [w, 0, 0], [w, TOP.y, 0], [-w, TOP.y, 0]); for (const [y0, y1] of [[0.62, 2.5], [UPPER.y + 0.45, TOP.y - 0.35]]) { G.as(METAL, 0x8fa0a6, 0.9); G.quad([-w + 0.16, y0, 0.012], [w - 0.16, y0, 0.012], [w - 0.16, y1, 0.012], [-w + 0.16, y1, 0.012], [0, 0, 1]); G.as(METAL, GOLD, D); G.frame(-w + 0.16, w - 0.16, y0, y1, [[0, 0], [0, 0.05], [0.05, 0.06], [0.08, 0]]) }
		G.as(METAL, GOLD, D); G.strut([-w, 0, 0], [-w, TOP.y, 0], 0.07, 0.05, [0, 0, 1]); G.as(PLASTER, 0x4f6d5b, D); G.box(-w, w, 2.6, 2.85, 0, 0.06, 'k')
		if (fine) for (const y of [2.72, 0.4]) for (const s of [-1, 1]) { G.as(METAL, 0xd0a550, D); G.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => { const t = i / 11 * 7.5, q = 0.1 * (1 - i / 14); return new THREE.Vector3(s * (0.2 + Math.cos(t) * q), y + Math.sin(t) * q * 0.9, 0.075) })), 22, 0.012, 5)) }
	}) }
	// the upper floor, its painted rim and railing, open where the stairs come up
	const gap = a => STAIRS.at.some(s => { const d = Math.atan2(Math.sin(a - s), Math.cos(a - s)); return d > -0.13 && d < 0.13 }), U = UPPER
	for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI, r = gap((a + b) / 2) ? STAIRS.to : U.r; G.as(WOOD, i % 2 ? 0x6b2a20 : 0x63271e, D); G.quad(at(a, DRUM, U.y), at(b, DRUM, U.y), at(b, r, U.y), at(a, r, U.y), UP); G.as(PLASTER, 0xcdbf9f, D * 0.8); G.quad(at(a, DRUM, U.y - 0.12), at(b, DRUM, U.y - 0.12), at(b, r, U.y - 0.12), at(a, r, U.y - 0.12), [0, -1, 0]); G.as(PLASTER, i % 4 < 2 ? 0xe3d8bd : 0x9e3b2c, D); G.quad(at(a, r, U.y - 0.34 + (i % 2) * 0.06), at(b, r, U.y - 0.34 + ((i + 1) % 2) * 0.06), at(b, r, U.y + 0.03), at(a, r, U.y + 0.03), out((a + b) / 2)); G.quad(at(a, r - 0.03, U.y - 0.34), at(b, r - 0.03, U.y - 0.34), at(b, r - 0.03, U.y), at(a, r - 0.03, U.y), out((a + b) / 2).map(v => -v))
		if (!gap((a + b) / 2)) { G.as(WOOD, 0x5e231a, D); G.strut(at(a, U.r - 0.06, U.y + 0.9), at(b, U.r - 0.06, U.y + 0.9), 0.06, 0.05, UP); if (fine) for (const f of [0.25, 0.75]) { const c = a + (b - a) * f; G.as(METAL, 0xd9c79a, D); G.turn(...[at(c, U.r - 0.06, 0)].map(q => q[0]), at(c, U.r - 0.06, 0)[2], [[0.014, U.y], [0.024, U.y + 0.3], [0.014, U.y + 0.6], [0.014, U.y + 0.9]], 6) } } }
	// the two stairs
	for (const s of STAIRS.at) G.at(new THREE.Matrix4().makeRotationY(s), () => { const { from, to, wide, n: m } = STAIRS, h = (U.y - DECK.y) / m, w = wide / 2, z = t => from + (to - from) * t, y = t => DECK.y + (U.y - DECK.y) * t; for (let i = 0; i < m; i++) { G.as(WOOD, 0x5e231a, D); G.box(-w, w, DECK.y + (i + 1) * h - 0.04, DECK.y + (i + 1) * h, z((i + 1) / m), z(i / m) + 0.03) }
		for (const x of [-w, w]) { G.as(WOOD, 0x4f1d16, D); G.strut([x, y(0), z(0)], [x, y(1), z(1)], 0.2, 0.03, [Math.sign(x), 0, 0]); G.strut([x, y(0) + 0.9, z(0)], [x, y(1) + 0.9, z(1)], 0.06, 0.05, [Math.sign(x), 0, 0]); if (fine) for (let i = 0; i <= m; i++) { const t = i / m; G.as(METAL, 0xd9c79a, D); G.box(x - 0.012, x + 0.012, y(t), y(t) + 0.9, z(t) - 0.012, z(t) + 0.012, 'tb') } } })
	// the canopy: scalloped boards with painted ovals, a ribbed ceiling, a low cone
	const T = TOP; for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10, b = a + Math.PI / 10, m = fine ? 6 : 1; for (let j = 0; j < m; j++) { const p = a + (b - a) * j / m, q = a + (b - a) * (j + 1) / m, e = t => T.y - 0.12 - 0.12 * Math.sin((t - a) / (b - a) * Math.PI), g = t => T.y + 0.32 + 0.14 * Math.sin((t - a) / (b - a) * Math.PI); G.as(PLASTER, i % 2 ? 0x8f3327 : 0xddd0b0, D); for (const [r, s] of [[T.r, 1], [T.r - 0.04, -1]]) G.quad(at(p, r, e(p)), at(q, r, e(q)), at(q, r, g(q)), at(p, r, g(p)), out((p + q) / 2).map(v => v * s)); G.as(PLASTER, j % 2 ? 0xc9bb98 : 0xd2c5a4, D * 0.9); G.quad(at(p, DRUM, T.y), at(q, DRUM, T.y), at(q, T.r, T.y), at(p, T.r, T.y), [0, -1, 0]); G.as(PLASTER, i % 2 ? 0x7e2b21 : 0xc9b88f, D * 0.8); G.quad(at(p, 0.05, T.tip), at(q, 0.05, T.tip), at(q, T.r, T.y + 0.3), at(p, T.r, T.y + 0.3), out((p + q) / 2, 4)) }
		if (fine) G.at(stand((a + b) / 2, T.r * Math.cos(Math.PI / 20) + 0.075, T.y + 0.1), () => { G.as(METAL, GOLD, D); G.geo(new THREE.TorusGeometry(0.17, 0.022, 6, 20).scale(1.7, 1, 1)); G.as(PLASTER, [0x5d8791, 0x86955f, 0xa98a5e][i % 3], D); G.geo(new THREE.CircleGeometry(0.16, 20).scale(1.7, 1, 1)) }) }
	if (fine) for (let i = 0; i < 10; i++) { G.as(METAL, GOLD, D); const a = i * Math.PI / 5; G.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.33, 0.66, 1].map(f => new THREE.Vector3(...at(a, DRUM + (T.r - DRUM) * f, T.y - 0.02 - 0.03 * Math.sin(f * Math.PI))))), 8, 0.03, 6)) }
}
function beastMaterial(uNight, uBob) {
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, envMapIntensity: 0.45 })
	mat.onBeforeCompile = sh => {
		Object.assign(sh.uniforms, { uNight, uBob }); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aBob; uniform float uBob;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += aBob.x * sin(uBob + aBob.y);')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.72;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.76, 0.5) * 0.85 * uNight * (0.55 + 0.45 * normalize((vec4(normal, 0.0) * viewMatrix).xyz).y);')
	}
	mat.customProgramCacheKey = () => 'carousel-beasts'
	return mat
}
function beasts(fine, mat) {
	const H = herd(fine), kinds = { horse, giraffe, pig, tub }
	K.BEASTS.forEach((b, i) => { const M = new THREE.Matrix4().makeRotationY(b.a + Math.PI / 2).setPosition(...at(b.a, b.r, b.y)), top = b.y > 1 ? TOP.y : b.r < UPPER.r ? UPPER.y - 0.12 : TOP.y, still = b.kind === 'tub' || b.kind === 'giraffe'
		H.at(M, still ? [0, 0] : [0.13, b.phase], () => { kinds[b.kind](H, b.coat, i); if (b.kind !== 'tub') pole(H, 0, top - b.y) }) })
	const m = H.mesh(mat); m.receiveShadow = true; return m
}
