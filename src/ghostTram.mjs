// The ghost tram: Baku's trams ran from 8 February 1924 until January 2004, and the rails are long gone. Between
// midnight and five (Baku time) a pale one still runs the length of Füzuli street (OSM "Füzuli küçəsi", from
// Səməd Vurğun gardens past the Heydar Aliyev Palace to the west), down the middle of the road and through
// whatever is on it, fading out at each end and coming back the other way. Its rails glow only under it.
// The car is ours: a plain two-bogie tram of no particular make.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { terrainMode } from './terrain.mjs?v=12'

const WAY = [[49.847227, 40.379759], [49.840621, 40.378019], [49.83972, 40.377774], [49.836004, 40.376739], [49.83258, 40.375764], [49.832477, 40.375739], [49.832168, 40.375697], [49.831671, 40.375664], [49.831257, 40.375616], [49.830137, 40.375438], [49.829774, 40.375371], [49.829515, 40.375309], [49.829312, 40.37525], [49.828502, 40.374969], [49.828279, 40.3749], [49.828014, 40.374835], [49.827685, 40.374775], [49.827281, 40.374714], [49.826588, 40.37462], [49.826129, 40.374566]]
const BAKU = 4 * 3600e3, FROM = 0, TO = 5 // its hours, Baku time
const SPEED = 7, ENDS = 20, FADE = 60, WAIT = 8 // m/s; m kept clear of each end; m over which it fades in and out; s gone at an end
const LEN_CAR = 14, BOGIE = 4, ROAD = 0.26, SHOWN = 1500, NEAR = 30, REARM = 150 // m

export function tramHours(date) { const h = new Date(+date + BAKU).getUTCHours(); return h >= FROM && h < TO }

const paint = (g, color) => { g = g.toNonIndexed(); g.deleteAttribute('uv'); const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }
const box = (w, h, d, x, y, z, color, rz = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateZ(rz).translate(x, y, z), color)

// along z, its wheels on y = 0; the colours are light, not paint (drawn unlit and see-through)
function car() {
	const BODY = 0x6fb0a8, ROOF = 0x4d8f8a, GLASS = 0xf2ffe8, LAMP = 0xffffff, IRON = 0x3f6f70, H = LEN_CAR / 2
	const parts = [
		box(2.4, 1.0, LEN_CAR - 1.2, 0, 1.0, 0, BODY), box(2.4, 0.5, LEN_CAR - 1.2, 0, 2.75, 0, BODY), box(2.2, 0.22, LEN_CAR - 0.6, 0, 3.1, 0, ROOF), // skirt and waist, cantrail, roof
		box(2.0, 0.5, 2.4, 0, 0.4, BOGIE, IRON), box(2.0, 0.5, 2.4, 0, 0.4, -BOGIE, IRON), // bogies
		box(0.5, 0.06, 2.2, 0, 3.24, 0, IRON), // the pantograph's base
	]
	for (const s of [-1, 1]) parts.push(box(2.1, 2.4, 0.6, 0, 1.75, s * (H - 0.3), BODY), box(1.6, 0.8, 0.08, 0, 2.1, s * (H + 0.02), GLASS), box(0.3, 0.3, 0.08, 0, 1.0, s * (H + 0.02), LAMP)) // cab end, windscreen, headlamp
	for (const x of [-1.21, 1.21]) for (let k = 0; k < 6; k++) parts.push(box(0.04, 0.95, 1.5, x, 2.02, (k - 2.5) * 1.9, GLASS)) // lit windows
	// the pantograph, and its pan on the wire that is not there
	parts.push(box(0.05, 0.95, 0.05, -0.22, 3.68, 0, IRON, -0.5), box(0.05, 0.95, 0.05, 0.22, 3.68, 0, IRON, 0.5), box(1.5, 0.05, 0.3, 0, 4.1, 0, LAMP))
	return mergeGeometries(parts)
}
// the rails it brings with it: bright under the car, gone a little way off
function rails() {
	const L = 46, N = 23, g = new THREE.BufferGeometry(), pos = [], col = []
	for (const x of [-0.762, 0.762]) for (let i = 0; i < N; i++) {
		const z0 = -L / 2 + i * L / N, z1 = z0 + L / N, f = z => Math.max(0, 1 - Math.abs(z) / (L / 2)) ** 1.5
		for (const [px, pz] of [[x - 0.05, z0], [x + 0.05, z0], [x + 0.05, z1], [x - 0.05, z0], [x + 0.05, z1], [x - 0.05, z1]]) { pos.push(px, 0.03, pz); const v = f(pz) * 0.9; col.push(v * 0.75, v, v * 0.92) }
	}
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
	return g
}

// onMeet(): it went by someone. update(cam, dt, date) once a frame
export function buildGhostTram(proj, ground, onMeet) {
	const P = WAY.map(q => proj(q[0], q[1])), cum = [0]
	for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
	const LEN = cum[cum.length - 1] - 2 * ENDS
	const at = s => { // the centre line s metres along → [x, z]
		s = Math.min(Math.max(s, 0), cum[cum.length - 1])
		let i = 1; while (i < cum.length - 1 && cum[i] < s) i++
		const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1])
		return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]
	}
	const group = new THREE.Group(); group.name = 'ghost tram'; group.visible = false
	const glow = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.4, depthWrite: false, fog: false, side: THREE.DoubleSide })
	const steel = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
	const body = new THREE.Mesh(car(), glow), track = new THREE.Mesh(rails(), steel)
	const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), new THREE.MeshBasicMaterial({ color: 0xcfeaff, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }))
	spark.position.set(0, 4.15, 0); spark.visible = false
	body.renderOrder = track.renderOrder = spark.renderOrder = 5
	group.add(body, track, spark)
	terrainMode(group, 'off')
	let s = LEN * 0.45, dir = -1, wait = 0, clock = 0, armed = true, flash = 0
	function update(cam, dt, date) {
		if (!tramHours(date)) { group.visible = false; armed = true; return }
		clock += dt
		if (wait > 0) { wait -= dt; if (wait <= 0) dir = -dir }
		else { s += dir * SPEED * dt; if (s > LEN || s < 0) { s = Math.min(Math.max(s, 0), LEN); wait = WAIT } }
		const [fx, fz] = at(s + ENDS + BOGIE * dir), [bx, bz] = at(s + ENDS - BOGIE * dir), x = (fx + bx) / 2, z = (fz + bz) / 2
		const y = (ground(fx, fz) + ground(bx, bz)) / 2 + ROAD
		group.position.set(x, y, z)
		group.rotation.set(-Math.atan2(ground(fx, fz) - ground(bx, bz), 2 * BOGIE), Math.atan2(fx - bx, fz - bz), 0, 'YXZ')
		const d = Math.hypot(cam.x - x, cam.z - z, cam.y - y)
		const fade = wait > 0 ? 0 : Math.min(1, s / FADE, (LEN - s) / FADE) // thin air at the ends of the line
		group.visible = fade > 0 && d < SHOWN
		glow.opacity = fade * (0.36 + 0.06 * Math.sin(clock * 3.1) + 0.04 * Math.sin(clock * 7.7))
		steel.opacity = fade
		// the pan spits now and then
		if (flash > 0) flash -= dt; else if (Math.random() < dt * 0.5) flash = 0.09
		spark.visible = flash > 0; spark.material.opacity = fade
		if (flash > 0) spark.scale.setScalar(0.6 + Math.random() * 1.2)
		if (d > REARM) armed = true
		else if (armed && fade > 0.5 && d < NEAR) { armed = false; onMeet?.() }
	}
	return { group, update }
}
