// The Palace of the Shirvanshahs, modelled: the residence with its dome and portal, the Divankhana in its arcaded
// court, the family tomb, the mosque with its minaret, Seyid Yahya Bakuvi's tomb, the ruins of the Key Gubad mosque
// and the bath-house, the east portal, and the courts and walls between them. Layout: shirvanshahsCore.mjs.
// One mesh at absolute heights (terrainMode 'off'), each part on its court's level.
import * as THREE from 'three'
import { Mesher } from './stadiumMall.mjs?v=18'
import { terrainMode } from './terrain.mjs?v=17'
import * as K from './shirvanshahsCore.mjs?v=2'
import { wear, PALE_STONE } from './surfaceScan.mjs?v=2'
import { stoneKit, stone, lerp, dist, arch, STONE, PALE, TRIM, ROOF, PAVE, WOOD, DARK, IRON, WATER, RUBBLE, ASHLAR, LATTICE, SLABS, CARVED, STAR, PLAIN, UNLIT } from './stoneKit.mjs?v=3'
import { carvedPortal } from './carved.mjs?v=3'

const CARVED_NEAR = 120, CARVED_LOAD = 350 // m from the camera: the carved portal drawn, and fetched

export function shirvanshahsPalace(proj, ground, uNight) {
	const m = new Mesher(), O = proj(49.85, 40.375), Y = K.levels(ground)
	const { upper: U, lower: L, bath: B } = Y

	const { flat, block, outward, building, beam, pierced, panel, windows, turn, domeProfile, dome, column, portal } = stoneKit(m)

	// ---------- the courts ----------
	const up = 0.24 // over the mapped footpaths, which run on the ground
	flat([[-1434.4, 933], [-1405.9, 933.3], [-1387.9, 956], [-1383.4, 978], [-1384, 1003], [-1392.5, 1012.2], [-1415.5, 1016.6], [-1423.2, 993.2], [-1429, 993], [-1434.4, 980.4]], U + up, PAVE, SLABS)
	flat([[-1466.9, 964.5], [-1439.2, 959.7], [-1439.2, 980.3], [-1446.2, 980.4], [-1446.3, 993.9], [-1459.7, 993.9], [-1463.4, 988]], L + up, PAVE, SLABS)
	block(K.PASSAGE, L - 1, U + up, STONE, ASHLAR, PAVE)
	for (const t of K.flightTreads(U - L)) block(t.P, L - 0.5, U + t.y, TRIM, PLAIN, PAVE)
	for (const w of K.WALLS) {
		const y = Y[w.on], T = K.thick(w), col = w.ruin ? RUBBLE : STONE
		w.p.slice(1).forEach((b, i) => {
			const a = w.p[i], l = dist(a, b), doors = i ? [] : (w.doors || [])
			pierced(a, b, T, y + w.y0, y + w.y1, doors.map(([s, dw, h]) => [s, dw, y + Math.min(h, w.y1 - 0.12), y]), col)
			if (w.ruin) return
			if (w.teeth) { const n = Math.floor(l / 0.75); for (let k = 0; k < n; k++) { const s = (k + 0.5) / n; beam(lerp(a, b, s - 0.24 / l), lerp(a, b, s + 0.24 / l), T * 0.7, y + w.y1, y + w.y1 + 0.55, STONE, PLAIN) } } else beam(a, b, T + 0.24, y + w.y1, y + w.y1 + 0.2, TRIM, PLAIN)
			if (w.slits) for (let s = 2; s < l - 1; s += 3.4) for (const d of [-1, 1]) panel(a, b, s, 0.16, y + 1.4, y + 2.3, d * (T / 2 + 0.04), DARK, UNLIT)
		})
	}
	for (const p of K.POOLS) {
		const y = Y[p.on], P = K.ngon(...p.at, p.r, 8), I = K.ngon(...p.at, p.r - 0.4, 8)
		m.wall(P, y, y + 0.7, STONE, ASHLAR, true); m.wall(I, y + 0.45, y + 0.7, TRIM, PLAIN, true); flat(I, y + 0.5, WATER)
		P.forEach((a, i) => { const j = (i + 1) % 8, h = y + 0.7; m.quad([a[0], h, a[1]], [P[j][0], h, P[j][1]], [I[j][0], h, I[j][1]], [I[i][0], h, I[i][1]], TRIM, { ...PLAIN, face: 1 }) })
	}
	// the pergola by the lower court's south wall
	for (const x of [-1457.5, -1454.3, -1451.1, -1447.9]) for (const z of [990, 993]) m.prism(K.rect(x - 0.1, z - 0.1, x + 0.1, z + 0.1), L, L + 2.8, WOOD)
	for (const z of [990, 993]) beam([-1458, z], [-1447.4, z], 0.16, L + 2.8, L + 3, WOOD, UNLIT)
	for (let x = -1457.8; x < -1447.4; x += 0.8) beam([x, 989.6], [x, 993.4], 0.1, L + 3, L + 3.12, WOOD, UNLIT)

	// ---------- the residence ----------
	const H = K.HOUSE
	building(H.P, U, H.h); building(K.ANNEXE.P, U, K.ANNEXE.h)
	const tall = k => [[k, 5.2, 0.85, 1.6], [k, 7.4, 0.7, 0.85]]
	const small = k => [k, 4.7, 0.6, 0.8], slit = k => [k, 1.5, 0.16, 0.95, 1]
	windows(H.P, 0, U, [small(0.42), small(0.62), small(0.82), slit(0.42), slit(0.64), slit(0.84)])
	windows(H.P, 1, U, [small(0.35), small(0.7)])
	for (const i of [4, 7, 9, 11]) windows(H.P, i, U, tall(0.5))
	for (const i of [6, 8, 10, 12]) windows(H.P, i, U, [...tall(0.55), slit(0.3)])
	for (const i of [14, 15, 16]) windows(H.P, i, U, tall(0.5))
	windows(H.P, 17, U, [[0.2, 6.2, 0.8, 1.3], [0.45, 6.2, 0.8, 1.3], [0.85, 6, 0.7, 1]])
	windows(K.ANNEXE.P, 4, U, [slit(0.3), slit(0.7)]); windows(K.ANNEXE.P, 2, U, [slit(0.5)])
	dome(K.HOUSE_DOME.at, K.HOUSE_DOME.r, U + H.h, 1.5, 4.5, ASHLAR, 40)
	{ const [x, z] = K.HOUSE_DOME.at, r = K.HOUSE_DOME.r + 0.06; for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2 + Math.PI / 4, c = [x + Math.cos(a) * r, z + Math.sin(a) * r], t = [-Math.sin(a) * 0.4, Math.cos(a) * 0.4]; panel([c[0] - t[0], c[1] - t[1]], [c[0] + t[0], c[1] + t[1]], 0.4, 0.7, U + H.h + 0.45, U + H.h + 1.25, 0.03, PALE, LATTICE) } }
	turn(K.VESTIBULE.at, [[2.3, U + H.h], [2.2, U + H.h + 0.5], [1.5, U + H.h + 1.15], [1, U + H.h + 1.3], [1, U + H.h + 1]], PALE, PLAIN, 16)
	flat(K.ngon(...K.VESTIBULE.at, 1, 16), U + H.h + 1.05, DARK)
	// the Bayil stones: carved blocks from the sunken castle, racked along the south front
	for (const i of [10, 12, 14, 15]) {
		let a = H.P[i], b = H.P[i + 1]; if (outward(H.P) < 0) [a, b] = [b, a]
		const l = dist(a, b), n = Math.floor(l / 0.62)
		if (l < 2) continue
		for (let k = 0; k < n; k++) panel(a, b, (k + 0.5) * l / n, 0.5, U + 1.35, U + 2, 0.75, RUBBLE, CARVED)
		for (const k of [0.02, 0.35, 0.68, 0.98]) panel(a, b, l * k, 0.07, U, U + 2.5, 0.72, IRON, UNLIT)
	}

	// ---------- the Divankhana and its court ----------
	const A = K.ARCADE, [a, b, c, d] = A.out
	pierced(a, b, 0.8, U - 2, U + A.h, []); pierced(b, c, 0.8, U - 2, U + A.h, []); pierced(d, a, 0.8, U - 2, U + A.h, [[19.5, 1.6, U + 2.6, U]]); pierced(d, c, 0.8, U - 2, U + A.h, [[12, 1.8, U + 2.8, U]])
	const floors = [K.rect(a[0], a[1], A.x0 + 0.4, d[1]), K.rect(A.x0 + 0.4, a[1], A.x1 - 0.4, A.z0 + 0.4), K.rect(A.x1 - 0.4, b[1], b[0], c[1])]
	for (const P of floors) { block(P, U, U + A.floor, TRIM, PLAIN, PAVE); flat(P, U + A.h - 0.35, STONE, PLAIN); flat(P, U + A.h + 0.02, ROOF, PLAIN) }
	for (const [p, q, n] of K.arcadeLines()) {
		const l = dist(p, q), w = l / n
		pierced(p, q, 0.5, U + 2.15, U + A.h + 0.12, Array.from({ length: n }, (_, i) => [(i + 0.5) * w, w - 0.46, U + 3.75]))
		for (let i = 0; i <= n; i++) { const [x, z] = lerp(p, q, i / n); column(x, z, U + A.floor, U + 2.15, 0.2) }
		beam(p, q, 0.72, U + A.h + 0.12, U + A.h + 0.3, TRIM, PLAIN)
	}
	const R = K.HALL, sides = K.hallSides()
	block(sides.V, U - 0.5, U + R.floor, STONE, ASHLAR, PAVE)
	block(sides.H, U + R.floor, U + R.hallTop)
	for (let i = 0; i < 8; i++) { // the hall's own arched doorways, dark inside
		let p = sides.H[i], q = sides.H[(i + 1) % 8]; if (outward(sides.H) < 0) [p, q] = [q, p]
		const l = dist(p, q); panel(p, q, l / 2, 1.05, U + R.floor, U + R.floor + 1.9, 0.05, DARK, UNLIT); panel(p, q, l / 2, 1.5, U + R.floor + 1.95, U + R.floor + 2.3, 0.05, PALE, CARVED)
	}
	sides.all.forEach(([p, q], i) => {
		const l = dist(p, q), w = l / 2, y = U + R.col
		if (sides.open.includes(i)) {
			pierced(p, q, 0.6, y, U + R.top, [[w * 0.5, w - 0.6, U + 6, y], [w * 1.5, w - 0.6, U + 6, y]])
			for (const k of [0.5, 1]) column(...lerp(p, q, k), U + R.floor, y, k === 1 ? 0.3 : 0.26)
			if (i === sides.open[0]) column(...p, U + R.floor, y, 0.3)
		} else if (i !== 2) pierced(p, q, 0.6, U + R.floor, U + R.top, i === 1 ? [[w, 1.5, U + R.floor + 2.4, U + R.floor]] : [])
	})
	{ // the gallery's roof, round the hall
		const { V, H } = sides
		for (const y of [U + R.top - 0.6, U + R.top]) V.forEach((p, i) => { const j = (i + 1) % 8; m.quad([p[0], y, p[1]], [V[j][0], y, V[j][1]], [H[j][0], y, H[j][1]], [H[i][0], y, H[i][1]], ROOF, { ...PLAIN, face: 1 }) })
		const C = K.ngon(...R.at, R.out + 0.3, 8); C.forEach((p, i) => beam(p, C[(i + 1) % 8], 0.2, U + R.top, U + R.top + 0.18, TRIM, PLAIN))
	}
	dome(R.at, R.r, U + R.hallTop, 0.5, 2.7, ASHLAR, 32)
	for (let i = 0; i < 4; i++) block(K.rect(...K.ROTUNDA_STEPS, -1413.4 + i * 0.35, 954.6), U, U + R.floor - i * 0.4, TRIM, PLAIN, PAVE)

	// ---------- the family tomb ----------
	const T = K.TOMB
	building(T.P, L, T.h)
	windows(T.P, 0, L, [[0.5, 4.2, 0.8, 1], [0.15, 2.6, 0.16, 0.7, 1], [0.85, 2.6, 0.16, 0.7, 1]])
	windows(T.P, 1, L, [[0.3, 4.2, 0.8, 1], [0.7, 4.2, 0.8, 1]]); windows(T.P, 7, L, [[0.25, 4.2, 0.8, 1], [0.8, 4.2, 0.8, 1]])
	dome(T.dome, T.r, L + T.h, 1.1, 3.1, { ...STAR, star: true }, 12)

	// ---------- the mosque ----------
	const M = K.MOSQUE
	building(M.P, L, M.h); building(M.P2, L, M.h2)
	{
		const W = 3, n = 0 // north front: the deep arch in its frame; west front: the plain door, screens
		panel(M.P[1], M.P[0], 6.6, W + 1.4, L, L + 6.2, -0.05, TRIM, CARVED)
		const p = (s, y) => [M.P[0][0] + s, y, M.P[0][1] - 0.1], at = 4.3, N = 10
		for (let i = 0; i < N; i++) { const t0 = -1 + 2 * i / N, t1 = t0 + 2 / N, h = t => L + 3.2 + 1.9 * arch(t); m.quad(p(at + t0 * W / 2, L + n), p(at + t1 * W / 2, L), p(at + t1 * W / 2, h(t1)), p(at + t0 * W / 2, h(t0)), DARK, UNLIT) }
	}
	windows(M.P, 3, L, [[0.24, 6, 0.75, 0.9], [0.66, 6, 0.75, 0.9], [0.64, 3.5, 0.65, 0.95]])
	{ const a = M.P[3], b = M.P[0]; panel(a, b, dist(a, b) * 0.77, 1.1, L, L + 2.2, outward(M.P) > 0 ? 0.05 : -0.05, WOOD, UNLIT) }
	windows(M.P2, 3, L, [[0.6, 4.6, 0.65, 0.9], [0.6, 1, 0.75, 1.5]]); windows(M.P2, 2, L, [[0.3, 4.6, 0.65, 0.9], [0.7, 4.6, 0.65, 0.9]]); windows(M.P2, 1, L, [[0.5, 4.6, 0.65, 0.9]])
	dome([M.small[0], M.small[1]], M.small[2], L + M.h, 0.2, 2, ASHLAR, 28); dome([M.big[0], M.big[1]], M.big[2], L + M.h2, 0.9, 2.9, ASHLAR, 32)
	{
		const r = M.r, y0 = L + M.h - 0.3, g = L + M.H - 4.3, top = L + M.H, C = M.minaret
		turn(C, [[r * 1.12, y0], [r, y0 + 0.9], [r * 0.95, g - 2.1]], STONE, ASHLAR, 24)
		turn(C, [[r * 0.97, g - 2.1], [r * 0.97, g - 1.5]], PALE, CARVED, 24) // the band of script
		for (let t = 0; t < 3; t++) for (let i = 0; i < 20; i++) { // stalactites under the balcony
			const a = (i + (t % 2) / 2) / 20 * 2 * Math.PI, w = 0.1, q = (rr, da) => [C[0] + Math.cos(a + da) * rr, C[1] + Math.sin(a + da) * rr], ro = r * 0.95 + 0.17 * (t + 1)
			block([q(r * 0.9, -w), q(ro, -w), q(ro, w), q(r * 0.9, w)], g - 1.5 + t * 0.4, g - 1.5 + (t + 1) * 0.4, t % 2 ? TRIM : PALE, PLAIN, TRIM)
		}
		turn(C, [[r * 0.95, g - 0.3], [r + 0.52, g - 0.3], [r + 0.52, g], [r * 0.7, g]], STONE, PLAIN, 24)
		for (const h of [0.5, 1.05]) turn(C, [[r + 0.46, g + h], [r + 0.46, g + h + 0.05]], IRON, UNLIT, 24)
		for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * Math.PI, x = C[0] + Math.cos(a) * (r + 0.46), z = C[1] + Math.sin(a) * (r + 0.46); m.prism(K.rect(x - 0.02, z - 0.02, x + 0.02, z + 0.02), g, g + 1.05, IRON) }
		turn(C, [[r * 0.76, g], [r * 0.74, top - 1], [r * 0.8, top - 1], [r * 0.8, top - 0.85], [r * 0.62, top - 0.4], [r * 0.32, top - 0.08], [0.01, top]], PALE, ASHLAR, 20)
	}

	// ---------- Seyid Yahya Bakuvi's tomb, and the Key Gubad mosque's remains ----------
	const Q = K.BAKUVI
	turn(Q.at, [[Q.r, U - 1], [Q.r, U + Q.h - 1.1], [Q.r + 0.14, U + Q.h - 1], [Q.r + 0.14, U + Q.h - 0.85], [Q.r, U + Q.h - 0.75], [Q.r, U + Q.h], [Q.r + 0.16, U + Q.h], [Q.r * 0.5, U + Q.h + (Q.top - Q.h) * 0.53], [0.06, U + Q.top], [0.01, U + Q.top + 0.3]], PALE, ASHLAR, 8, Math.PI / 8)
	{ const V = K.ngon(...Q.at, Q.r, 8); for (const i of [1, 3, 5, 7]) windows(V, i, U, [[0.5, 2.6, 0.4, 0.7, 1]]) }
	{
		const [k0, k1, k2, k3] = K.KEYGUBAD, at = (s, t) => lerp(lerp(k0, k1, s), lerp(k3, k2, s), t)
		for (const [s, t] of [[0.3, 0.3], [0.68, 0.62]]) column(...at(s, t), U + 0.2, U + 2.7, 0.28)
		pierced(at(0.62, 1), at(1, 1), 0.9, U, U + 3.6, [[2.1, 2.4, U + 3, U]], RUBBLE) // the one arch still up
		beam(at(1, 0.55), at(1, 1), 0.9, U, U + 2.2, RUBBLE, ASHLAR)
	}
	// the bath-house's one roofed room, two little domes on it
	building(K.rect(-1482, 966.5, -1476, 973), B, 2.2)
	for (const z of [968.2, 971.3]) turn([-1479, z], domeProfile(0.9, B + 2.2, 0.05, 0.6, 5), PALE, PLAIN, 14)
	flat([[-1488, 966], [-1470.4, 964], [-1465.8, 988.6], [-1477.1, 995], [-1481.6, 988.6]], B + 0.18, RUBBLE, SLABS)

	portal(K.LANE_GATE, U, { carved: false })

	const mat = wear(stone(uNight), 'limestone', PALE_STONE), mesh = m.mesh(mat)
	mesh.position.set(O[0], 0, O[1])
	mesh.name = 'shirvanshahs-palace'
	mesh.userData.noLift = true
	terrainMode(mesh, 'off')

	// the other portals, each cut from one solid (scripts/build_carved_portals.mjs) within CARVED_NEAR of the camera, fetched the first
	// time it comes within CARVED_LOAD; a plain one until it has loaded and if it doesn't. ?portal=plain keeps them plain, to compare
	const carve = new URLSearchParams(location.search).get('portal') !== 'plain'
	const files = { hall: '../data/models/portal_hall.bin?v=1', residence: '../data/models/portal_residence.bin?v=1', tomb: '../data/models/portal_tomb.bin?v=1', east: '../data/models/portal_east.bin?v=1' }
	for (const [name, at, y] of [['hall', K.HALL_PORTAL, U], ['residence', K.HOUSE_PORTAL, U], ['tomb', K.TOMB_PORTAL, L], ['east', K.EAST_PORTAL, U]]) {
		const far = new Mesher(), lod = new THREE.LOD(), [px, pz] = at.at
		stoneKit(far).portal(at, y)
		const plain = far.mesh(mat), add = (part, d) => { part.position.set(-px, -y - 5, -pz); part.userData.noLift = true; lod.addLevel(part, d, 0.1) }
		lod.name = 'portal-' + name; lod.position.set(px, y + 5, pz)
		add(plain, 0); mesh.add(lod)
		const load = () => carvedPortal(new URL(files[name], import.meta.url), at, y).then(g => {
			const part = new THREE.Mesh(g, mat)
			part.castShadow = part.receiveShadow = true
			lod.removeLevel(0); lod.remove(plain)
			add(part, 0); add(plain, CARVED_NEAR)
		}).catch(e => console.warn(name + ' portal stays plain:', e))
		const eye = new THREE.Vector3(), here = new THREE.Vector3()
		if (carve) lod.update = function (camera) { // three.js calls it for every frame drawn
			if (eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(here.setFromMatrixPosition(lod.matrixWorld)) < CARVED_LOAD) { delete lod.update; load() }
		}
	}
	return mesh
}
