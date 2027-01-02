// Things that happen in the streets by the calendar and the clock (Baku time, UTC+4):
// - Novruz bonfires: from four weeks before the holiday (20 March) to a few days after it, a fire burns after
//   dark at Papanin, behind Təzəpir and on Fountains Square. Whoever jumps over one on foot says what is said:
//   "Ağırlığım-uğurluğum odda yansın" (may my troubles burn in the fire).
// - The quşbaz's pigeons: a loft on posts at Papanin and a flock circling over the məhəllə. It comes home when
//   someone walks up to the loft (he whistles), and at night.
// - A wedding convoy: on Saturdays and Sundays, 11 to 22 h, white cars with ribbons stand in the middle of
//   Murtuza Muxtarov street (OSM w183158733) before the Palace of Happiness, the city's wedding palace, and sound their horns at
//   whoever walks up.
// All of it is ours: boxes and cones, nobody and nothing in particular.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { terrainMode } from './terrain.mjs?v=18'
import { beside, LINES } from './mehelle.mjs?v=10'
import { carGeometry, carMaterial } from './parkedCars.mjs?v=32'

const BAKU = 4 * 3600e3
// days from `date` to this year's Novruz (20 March), Baku time: negative before it
export function daysToNovruz(date) { const d = new Date(+date + BAKU); return (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 2, 20)) / 864e5 }
export const novruzSeason = date => { const d = daysToNovruz(date); return d >= -28 && d <= 4 }
export function weddingHours(date) { const d = new Date(+date + BAKU), day = d.getUTCDay(), h = d.getUTCHours(); return (day === 6 || day === 0) && h >= 11 && h < 22 }

const paint = (g, color) => { g = g.toNonIndexed(); g.deleteAttribute('uv'); const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }
const box = (w, h, d, x, y, z, color, ry = 0, rz = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateZ(rz).rotateY(ry).translate(x, y, z), color)
const UP = 0.3 // m: the paving over the bare ground

// --- Novruz bonfires -------------------------------------------------------------------------------------
const FIRE_NEAR = 0.9, FIRE_REARM = 4
export function buildBonfires(proj, ground, onJump) {
	const group = new THREE.Group(); group.name = 'bonfires'
	const wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })
	const flame = new THREE.MeshBasicMaterial({ color: 0xff9a3a, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })
	const core = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })
	const a = beside([49.828436, 40.398728], LINES.papanin, proj, -9.5), b = beside([49.828389, 40.371831], LINES['taza-pir-yard'], proj, 11), c = proj(49.83667, 40.3708)
	const fires = [[a.x, a.z], [b.x, b.z], c].map(([x, z], i) => {
		const g = new THREE.Group(), logs = []
		for (let k = 0; k < 5; k++) logs.push(box(0.09, 0.09, 0.8, 0, 0.05 + (k % 2) * 0.08, 0, 0x3a2a1c, k * 1.25 + i, 0)) // a heap of sticks
		for (let k = 0; k < 4; k++) logs.push(box(0.07, 0.7, 0.07, Math.cos(k * 1.57) * 0.16, 0.36, Math.sin(k * 1.57) * 0.16, 0x4a3524, 0, Math.cos(k * 1.57) * 0.4))
		g.add(new THREE.Mesh(mergeGeometries(logs), wood))
		const tongues = [0, 1].map(k => { const h = k ? 0.9 : 1.4, m = new THREE.Mesh(new THREE.ConeGeometry(k ? 0.2 : 0.34, h, 9, 1, true), k ? core : flame); m.userData.h = h; g.add(m); return m })
		g.position.set(x, ground(x, z) + UP, z); group.add(g)
		return { g, tongues, armed: true, ph: i * 1.9 }
	})
	terrainMode(group, 'off')
	let clock = 0
	// night 0–1; walk: the walker (or null when not on foot)
	function update(cam, dt, date, night, walk) {
		clock += dt
		const season = novruzSeason(date), lit = season && night > 0.35
		group.visible = season
		if (!season) return
		for (const f of fires) {
			f.tongues.forEach((m, k) => {
				m.visible = lit
				const s = 1 + 0.22 * Math.sin(clock * (7 + k * 3) + f.ph) + 0.1 * Math.sin(clock * 23 + f.ph * 3)
				m.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); m.position.y = 0.1 + m.userData.h * s / 2; m.rotation.y = clock * (1 + k) + f.ph
			})
			const d = Math.hypot(cam.x - f.g.position.x, cam.z - f.g.position.z)
			if (d > FIRE_REARM) f.armed = true
			else if (lit && walk && f.armed && d < FIRE_NEAR && !walk.grounded) { f.armed = false; onJump?.() }
		}
	}
	return { group, update, spots: fires.map(f => f.g.position) }
}

// --- the pigeons --------------------------------------------------------------------------------------------
const FLOCK = 22, RING = 26, HIGH = 15, LOFT_H = 2.6, CALL = 5, HOME_FOR = 14, PIGEONS_SHOWN = 500
export function buildPigeons(proj, ground, onCall) {
	const group = new THREE.Group(); group.name = 'pigeons'
	const at = beside([49.828436, 40.398728], LINES.papanin, proj, -11.5), gy = ground(at.x, at.z)
	// the loft: a slatted box on four posts with a pitched roof and a landing board
	const loftGeo = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => box(0.09, LOFT_H + 0.5, 0.09, sx * 0.7, (LOFT_H - 0.5) / 2, sz * 0.5, 0x4a3828))
	loftGeo.push(box(1.6, 0.06, 1.2, 0, LOFT_H, 0, 0x6e5238), box(1.5, 0.9, 1.1, 0, LOFT_H + 0.48, 0, 0x8a9a8c), box(1.9, 0.05, 0.3, 0, LOFT_H + 0.05, 0.75, 0x6e5238))
	for (let i = 0; i < 7; i++) loftGeo.push(box(0.04, 0.9, 0.02, -0.66 + i * 0.22, LOFT_H + 0.48, 0.56, 0x5a4630)) // slats
	loftGeo.push(box(1.0, 0.05, 1.3, -0.42, LOFT_H + 1.1, 0, 0x7a3a2a, 0, 0.42), box(1.0, 0.05, 1.3, 0.42, LOFT_H + 1.1, 0, 0x7a3a2a, 0, -0.42))
	const loft = new THREE.Mesh(mergeGeometries(loftGeo), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }))
	loft.name = 'pigeon loft'; loft.position.set(at.x, gy, at.z); loft.rotation.y = at.turn; loft.castShadow = true; group.add(loft)
	const body = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), wingGeo = paint(new THREE.BoxGeometry(0.26, 0.012, 0.13).translate(0.13, 0, 0), 0xd8d8dc)
	const COATS = [0x8d93a0, 0xe9e9ea, 0x6e7482, 0xb9a48c]
	const birds = Array.from({ length: FLOCK }, (_, i) => {
		const g = new THREE.Group(), coat = COATS[i % COATS.length]
		g.add(new THREE.Mesh(mergeGeometries([box(0.09, 0.08, 0.24, 0, 0, 0, coat), box(0.06, 0.06, 0.07, 0, 0.05, 0.14, coat), box(0.1, 0.015, 0.12, 0, 0, -0.17, coat)]), body))
		const wings = [1, -1].map(s => { const w = new THREE.Mesh(wingGeo, body); w.scale.x = s; g.add(w); return w })
		group.add(g)
		const r = (n => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v) })
		return { g, wings, da: (r(1) - 0.5) * 1.1, dr: (r(2) - 0.5) * 9, dy: (r(3) - 0.5) * 4, ph: r(4) * 6.28, perch: [(r(5) - 0.5) * 1.7, LOFT_H + (i % 3 ? 0.12 : 1.35), i % 3 ? 0.75 : (r(6) - 0.5) * 0.6], home: 0 }
	})
	terrainMode(group, 'off')
	let ang = 0, clock = 0, homeT = 0, armed = true
	const P = new THREE.Vector3(), Q = new THREE.Vector3()
	function update(cam, dt, night, onFoot) {
		const d = Math.hypot(cam.x - at.x, cam.z - at.z)
		group.visible = d < PIGEONS_SHOWN
		if (!group.visible) return
		clock += dt; ang += dt * 0.34
		if (d > 12) armed = true
		else if (onFoot && armed && d < CALL) { armed = false; homeT = HOME_FOR; onCall?.() }
		homeT = Math.max(0, homeT - dt)
		const want = homeT > 0 || night > 0.6 ? 1 : 0, cs = Math.cos(at.turn), sn = Math.sin(at.turn)
		for (const b of birds) {
			b.home += Math.sign(want - b.home) * Math.min(Math.abs(want - b.home), dt / (3 + b.ph * 0.4))
			const k = b.home * b.home * (3 - 2 * b.home), a = ang + b.da + Math.sin(clock * 0.21 + b.ph) * 0.15
			const rr = (RING + b.dr + Math.sin(clock * 0.13) * 6) * (1 - 0.8 * k)
			P.set(at.x + Math.cos(a) * rr, gy + HIGH + b.dy + Math.sin(clock * 0.4 + b.ph) * 1.5, at.z + Math.sin(a) * rr)
			Q.set(at.x + b.perch[0] * cs + b.perch[2] * sn, gy + b.perch[1], at.z - b.perch[0] * sn + b.perch[2] * cs)
			b.g.position.lerpVectors(P, Q, k)
			const flap = b.home > 0.995 ? 0 : 1
			b.g.rotation.set(0, flap ? -a : at.turn + b.ph, flap ? 0.25 * (1 - k) : 0) // nose along the ring, banked into it
			const w = flap ? Math.sin(clock * 17 + b.ph) * 0.9 : -1.35
			b.wings[0].rotation.z = w; b.wings[1].rotation.z = -w
		}
	}
	return { group, update, at }
}

// --- the wedding convoy ---------------------------------------------------------------------------------------
const HORN_NEAR = 14, HORN_REARM = 40, CARS = 4
export function buildWedding(proj, ground, onHorn) {
	const group = new THREE.Group(); group.name = 'wedding'
	const A = proj(49.8314637, 40.3688826), B = proj(49.8316433, 40.368058), dx = B[0] - A[0], dz = B[1] - A[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len
	const cars = new THREE.InstancedMesh(carGeometry(0), carMaterial(), CARS), m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(ux, uz))
	const bits = []
	for (let i = 0; i < CARS; i++) {
		const s = 22 + i * 6.2, x = A[0] + ux * s, z = A[1] + uz * s, y = ground(x, z) + UP // down the middle, between the cars parked along both kerbs
		cars.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1)))
		cars.setColorAt(i, new THREE.Color(i === CARS - 1 ? 0x1b1b1e : 0xf2f2f0)) // the leading car (furthest along the one-way street) black
		// ribbons in a V over the bonnet and a posy where they meet; the leading car gets flowers along the roof too
		const local = (lx, ly, lz, g) => g.rotateY(Math.atan2(ux, uz)).translate(x, y, z) && g
		for (const sd of [-1, 1]) bits.push(local(0, 0, 0, box(0.05, 0.012, 1.25, sd * 0.36, 0.93, 1.5, i === CARS - 1 ? 0xf4f4f4 : 0xd93a52, sd * 0.56)))
		bits.push(local(0, 0, 0, box(0.22, 0.12, 0.22, 0, 0.9, 2.05, 0xf3b6c4)))
		if (i === CARS - 1) for (let k = 0; k < 5; k++) bits.push(local(0, 0, 0, box(0.16, 0.1, 0.16, -0.5 + k * 0.25, 1.5, 0.1, k % 2 ? 0xffffff : 0xf3b6c4)))
	}
	cars.castShadow = true; group.add(cars)
	group.add(new THREE.Mesh(mergeGeometries(bits), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })))
	terrainMode(group, 'off')
	const mid = [A[0] + ux * 31, A[1] + uz * 31]
	let armed = true
	function update(cam, date) {
		group.visible = weddingHours(date)
		if (!group.visible) return
		const d = Math.hypot(cam.x - mid[0], cam.z - mid[1])
		if (d > HORN_REARM) armed = true
		else if (armed && d < HORN_NEAR) { armed = false; onHorn?.() }
	}
	return { group, update, mid }
}
