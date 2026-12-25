// Məhəllə futbolu: a yard at Papanin, two schoolbags for a goal, a kid keeping it, and a ball lying there for
// whoever walks by. On foot, walk into the ball and it goes where you were going; put it between the bags and it is
// a goal, unless the keeper gets across. The ball stays in the yard (it comes back off the kerbs round it).
// The kid is a box figure, nobody in particular.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { terrainMode } from './terrain.mjs?v=10'

const YARD = [49.828295, 40.398402] // the yard's middle: open ground between the long house and the street
const GOAL_Z = 4.2, POST = 1.25, FIELD = 5.6 // m: the goal line south of the middle; half the goal's width; the ball's leash
const R = 0.11, TOUCH = 0.55, FRICTION = 0.9, G = 9.8, KEEPER = 1.1, REACH = 0.38 // ball radius, m; a foot's reach, m; 1/s; m/s²; the keeper's pace, m/s; his reach, m
const SHOWN = 300, LIVE = 60 // m

const paint = (g, color) => { g = g.toNonIndexed(); g.deleteAttribute('uv'); const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }
const box = (w, h, d, x, y, z, color, rz = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateZ(rz).translate(x, y, z), color)

// a boy of ten in a striped shirt, arms out, facing -z (up the yard)
const kid = () => mergeGeometries([
	box(0.11, 0.5, 0.12, -0.09, 0.25, 0, 0x2c3350), box(0.11, 0.5, 0.12, 0.09, 0.25, 0, 0x2c3350), box(0.12, 0.06, 0.2, -0.09, 0.03, -0.04, 0xe9e9e4), box(0.12, 0.06, 0.2, 0.09, 0.03, -0.04, 0xe9e9e4),
	box(0.32, 0.2, 0.17, 0, 0.6, 0, 0x1d6fb8), box(0.32, 0.2, 0.17, 0, 0.8, 0, 0xf2f2ee), // the shirt's two bands
	box(0.09, 0.42, 0.1, -0.3, 0.78, 0, 0xc79a74, 1.0), box(0.09, 0.42, 0.1, 0.3, 0.78, 0, 0xc79a74, -1.0),
	box(0.19, 0.2, 0.19, 0, 1.02, 0, 0xc79a74), box(0.2, 0.07, 0.2, 0, 1.14, 0, 0x1c1a18),
])
const bag = (x, color) => mergeGeometries([box(0.34, 0.3, 0.24, x, 0.15, GOAL_Z, color), box(0.3, 0.1, 0.2, x, 0.33, GOAL_Z, color), box(0.2, 0.12, 0.03, x, 0.14, GOAL_Z - 0.13, 0xd9d2c0)])
// a ball of black and white patches
function ballGeo() {
	const g = new THREE.IcosahedronGeometry(R, 1).toNonIndexed(), n = g.attributes.position.count, a = new Float32Array(n * 3)
	for (let i = 0; i < n; i += 3) { const v = (i / 3) % 4 === 0 ? 0.08 : 0.93; for (let j = 0; j < 9; j++) a[i * 3 + j] = v }
	g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv')
	return g
}

// on(what, n): 'kick' each touch, 'goal' with the tally, 'saved'. update(cam, dt, onFoot) once a frame
export function buildFootball(proj, ground, on) {
	const [cx, cz] = proj(...YARD), group = new THREE.Group(); group.name = 'football'
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })
	const still = new THREE.Mesh(mergeGeometries([bag(-POST, 0xb3392f), bag(POST, 0x2f6b4a)]), mat), boy = new THREE.Mesh(kid(), mat), ball = new THREE.Mesh(ballGeo(), mat)
	const gy = ground(cx, cz + GOAL_Z)
	still.position.set(cx, gy, cz); boy.position.set(cx, gy, cz + GOAL_Z - 0.5)
	for (const m of [still, boy, ball]) m.castShadow = true
	ball.name = 'ball'; boy.name = 'keeper'
	group.add(still, boy, ball)
	terrainMode(group, 'off')
	const b = { x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0 }, last = new THREE.Vector3(), axis = new THREE.Vector3()
	let kx = 0, goals = 0, back = 0, seen = false, clock = 0 // the keeper's place along his line; seconds until the ball is thrown back
	const place = () => ball.position.set(cx + b.x, ground(cx + b.x, cz + b.z) + R + b.y, cz + b.z)
	place()
	function update(cam, dt, onFoot) {
		const far = Math.hypot(cam.x - cx, cam.z - cz)
		group.visible = far < SHOWN
		if (far > LIVE) { seen = false; return }
		clock += dt
		// how the walker is moving, from where they were a frame ago
		const wx = seen && dt > 0 ? (cam.x - last.x) / dt : 0, wz = seen && dt > 0 ? (cam.z - last.z) / dt : 0
		last.copy(cam); seen = true
		if (back > 0) { // the keeper has it: then it comes back to the middle
			back -= dt
			if (back <= 0) { b.x = 0; b.z = 0; b.y = 0; b.vx = b.vz = b.vy = 0 }
		} else {
			const dx = cx + b.x - cam.x, dz = cz + b.z - cam.z, d = Math.hypot(dx, dz), speed = Math.hypot(wx, wz)
			if (onFoot && d < TOUCH && speed > 0.3 && speed < 20 && wx * dx + wz * dz > 0) { // walked into, from behind it
				const k = Math.max(4, speed * 1.8) / speed
				b.vx = wx * k * 0.8 + dx / d * 1.2; b.vz = wz * k * 0.8 + dz / d * 1.2; b.vy = 1.6; on?.('kick')
			}
			const z0 = b.z, f = Math.exp(-FRICTION * dt)
			b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; b.vy -= G * dt
			if (b.y <= 0) { b.y = 0; b.vy = b.vy < -1.2 ? -b.vy * 0.45 : 0; b.vx *= f; b.vz *= f } // it slows on the ground, not in the air
			if (Math.hypot(b.vx, b.vz) < 0.06) b.vx = b.vz = 0
			if (z0 < GOAL_Z && b.z >= GOAL_Z && Math.abs(b.x) < POST - 0.2) { // over the line between the bags
				if (Math.abs(b.x - kx) < REACH && b.y < 1.2) { b.z = GOAL_Z - 0.6; b.vz = -Math.abs(b.vz) * 0.5; b.vx += (b.x - kx) * 3; on?.('saved') }
				else { goals++; back = 2.2; b.vx *= 0.2; b.vz *= 0.2; on?.('goal', goals) }
			}
			const r = Math.hypot(b.x, b.z)
			if (r > FIELD) { // the kerb: back the way it came, with less in it
				const nx = b.x / r, nz = b.z / r, vn = b.vx * nx + b.vz * nz
				b.x = nx * FIELD; b.z = nz * FIELD
				if (vn > 0) { b.vx -= 1.6 * vn * nx; b.vz -= 1.6 * vn * nz }
			}
			const v = Math.hypot(b.vx, b.vz)
			if (v > 0) ball.rotateOnWorldAxis(axis.set(b.vz / v, 0, -b.vx / v), v * dt / R)
		}
		place()
		if (back > 0) ball.position.set(cx + kx, gy + 0.62, cz + GOAL_Z - 0.3) // in the keeper's hands
		// the keeper shuffles across to cover the ball, and bounces on his toes
		const want = Math.max(-0.55, Math.min(0.55, b.x)), step = KEEPER * dt // he leaves the corners open
		kx += Math.max(-step, Math.min(step, want - kx))
		boy.position.set(cx + kx, gy + Math.abs(Math.sin(clock * 5)) * 0.03, cz + GOAL_Z - 0.5)
	}
	return { group, update, ball: b, get goals() { return goals } }
}
