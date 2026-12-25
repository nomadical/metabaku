// Çərpələng: a kid flying a kite on the seaside promenade below the Maiden Tower, in the city of winds. The kite
// flies on the live wind: downwind of the kid, higher the harder it blows, swinging in the gusts and coming
// round when the wind does. Under 2 m/s it lies on the paving and the kid waits.
// The kid is a box figure, nobody in particular.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { terrainMode } from './terrain.mjs?v=10'

const AT = [49.837483, 40.362727] // on the promenade, a few metres in from the rail
const LINE = 26, CALM = 2, HAND = 1.25, UP = 0.3 // m of string; m/s under which it will not fly; the hand's height, m; paving over the ground, m
const SHOWN = 900, LIVE = 250, NEAR = 14, REARM = 60 // m

const paint = (g, color) => { g = g.toNonIndexed(); g.deleteAttribute('uv'); const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }
const box = (w, h, d, x, y, z, color, rx = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), color)

// a girl of nine, facing +z, both hands up on the line
const kid = () => mergeGeometries([
	box(0.1, 0.48, 0.11, -0.08, 0.24, 0, 0x34406a), box(0.1, 0.48, 0.11, 0.08, 0.24, 0, 0x34406a), box(0.11, 0.06, 0.19, -0.08, 0.03, 0.03, 0xe9e9e4), box(0.11, 0.06, 0.19, 0.08, 0.03, 0.03, 0xe9e9e4),
	box(0.3, 0.4, 0.16, 0, 0.68, 0, 0xd9a21f), box(0.08, 0.08, 0.42, -0.17, 0.98, 0.16, 0xd9a21f, -0.9), box(0.08, 0.08, 0.42, 0.17, 0.98, 0.16, 0xd9a21f, -0.9),
	box(0.18, 0.19, 0.18, 0, 0.99, 0, 0xc79a74), box(0.2, 0.1, 0.2, 0, 1.1, -0.01, 0x2a1c14), box(0.07, 0.3, 0.07, 0, 0.92, -0.12, 0x2a1c14), // head, hair, plait
])
// a diamond in the xy plane, 0.9 m tall, its four panes in two colours, facing +z; and a bow for its tail
function diamond() {
	const P = [[0, 0.5], [0.33, 0.12], [0, -0.4], [-0.33, 0.12]], C = [0xd93a2b, 0xf2c230, 0xd93a2b, 0xf2c230], pos = [], col = []
	for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], c = new THREE.Color(C[i]); for (const [x, y] of [[0, 0.12], a, b]) { pos.push(x, y, 0); col.push(c.r, c.g, c.b) } }
	const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals()
	return g
}

// on(speed, from): someone has come up to the kid (the wind's m/s and bearing). update(cam, dt, weather) once a frame
export function buildKite(proj, ground, on) {
	const [kx, kz] = proj(...AT), gy = ground(kx, kz) + UP, group = new THREE.Group(); group.name = 'kite'
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), cloth = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
	const girl = new THREE.Mesh(kid(), mat); girl.position.set(kx, gy, kz); girl.castShadow = true
	const kite = new THREE.Group(); kite.add(new THREE.Mesh(diamond(), cloth))
	const bows = [0, 1, 2, 3, 4, 5].map(i => { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.07), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xf2c230 : 0x2f7fd0, side: THREE.DoubleSide })); kite.add(b); return b })
	const line = new THREE.Mesh(box(0.012, 1, 0.012, 0, 0.5, 0, 0xf4f4f4), new THREE.MeshBasicMaterial({ vertexColors: true }))
	group.add(girl, kite, line)
	terrainMode(group, 'off')
	const hand = new THREE.Vector3(kx, gy + HAND, kz), want = new THREE.Vector3(), at = new THREE.Vector3(kx, gy + 0.05, kz + 3), d = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0)
	let clock = 0, armed = true, face = 0
	function update(cam, dt, weather) {
		const far = Math.hypot(cam.x - kx, cam.z - kz)
		group.visible = far < SHOWN
		if (far > LIVE) { if (far > REARM) armed = true; return }
		clock += dt
		const speed = weather?.windSpeed ?? 0, from = (weather?.windFrom ?? 0) * Math.PI / 180, wx = -Math.sin(from), wz = Math.cos(from) // where the wind blows to (north = -z)
		const flying = speed >= CALM
		if (flying) { // downwind, at an angle up that grows with the wind; swinging across it and bobbing in the gusts
			const e = (25 + 37 * Math.min(1, (speed - CALM) / 8)) * Math.PI / 180, sway = Math.sin(clock * 0.7) * 2.2 + Math.sin(clock * 1.9) * 0.8, bob = Math.sin(clock * 1.3 + 1) * 1.1
			want.set(hand.x + wx * LINE * Math.cos(e) - wz * sway, hand.y + LINE * Math.sin(e) + bob, hand.z + wz * LINE * Math.cos(e) + wx * sway)
		} else want.set(kx + Math.sin(face) * 3, gy + 0.05, kz + Math.cos(face) * 3) // on the ground in front of her
		at.lerp(want, 1 - Math.exp(-(flying ? 1.4 : 0.8) * dt))
		at.y = Math.max(at.y, gy + 0.05)
		kite.position.copy(at)
		if (at.y > gy + 0.6) kite.lookAt(hand); else kite.rotation.set(-Math.PI / 2, 0, face) // flat on the paving
		bows.forEach((b, i) => b.position.set(Math.sin(clock * 6 - i * 0.9) * 0.05 * (i + 1) * (flying ? 1 : 0), -0.52 - 0.3 * i, -0.02 * i))
		// she turns to face it; the string runs from her hands to it
		face = Math.atan2(at.x - kx, at.z - kz); girl.rotation.y = face
		hand.set(kx + Math.sin(face) * 0.3, gy + HAND, kz + Math.cos(face) * 0.3)
		d.subVectors(at, hand); line.position.copy(hand); line.scale.set(1, d.length(), 1); line.quaternion.setFromUnitVectors(UPV, d.normalize())
		if (far > REARM) armed = true
		else if (armed && far < NEAR && cam.y < gy + 25) { armed = false; on?.(speed, weather?.windFrom ?? 0) }
	}
	return { group, update, kite }
}
