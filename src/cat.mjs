// A cat's Baku: along the walls, over the parked cars and up to the roofs of the Old City. WASD go where the camera looks,
// Shift runs, Space leaps (and pulls itself up onto what it can reach), C or Ctrl creeps, E miaows; left alone it sits down.
import * as THREE from 'three'
import { buildCat } from './catBody.mjs?v=1'
import { terrainMode } from './terrain.mjs?v=17'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), turnBy = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
const WALK = 1.5, RUN = 6.8, CREEP = 0.55, GRAVITY = 15, LEAP = 7.4, REACH = 2.7, R = 0.12, TALL = 0.3, STEP = 0.24

export function createCat({ scene, camera, world, walk, ground, input, sound, status, env }) {
	let cat = null, yaw = 0, pitch = 0.18, face = 0, phase = 0, y = 0, x = 0, z = 0, vx = 0, vz = 0, vy = 0, down = true, idle = 0, sit = 0, climb = null, held = false, blinkT = 3, washT = 0, slope = 0, far = 1.5
	const camAt = new THREE.Vector3(), eye = new THREE.Vector3(), aim = new THREE.Vector3()
	const lowest = (a, b) => { const g = ground(a, b), r = world().road(a, b, y + 0.4); return Math.max(g + (env.paved?.(a, b) ?? 0.3), r ? r.y : -Infinity) }
	const floor = (a, b, most) => Math.max(lowest(a, b), walk.floor(a, b, most, 0.06), world().carTop(a, b, most) ?? -Infinity)
	// a car's side stops it too, unless it is on top
	const shut = (a, b, h) => walk.stops(a, b, h, TALL, R, STEP) || (world().carTop(a, b, Infinity) ?? -Infinity) > h + STEP
	function enter({ look, from, foot }) {
		if (!cat) { cat = buildCat(); terrainMode(cat.root, 'off'); scene.add(cat.root) }
		cat.root.visible = true
		const at = foot || look, p = foot ? null : env.starts(at.x, at.z).find(q => !shut(q.x, q.z, ground(q.x, q.z) + 0.3))
		x = p?.x ?? at.x; z = p?.z ?? at.z; y = floor(x, z, foot ? foot.y + 0.4 : ground(x, z) + 1.2)
		if (!foot) for (let k = 0; shut(x, z, y) && k < 400; k++) { const a = k * 2.4, r = 0.6 * Math.sqrt(k); x = at.x + Math.cos(a) * r; z = at.z + Math.sin(a) * r; y = floor(x, z, ground(x, z) + 1.2) }
		vx = vz = vy = 0; down = true; climb = null; idle = 0; yaw = foot ? -foot.yaw : Math.atan2(look.x - from.x, -(look.z - from.z)); face = yaw; pitch = 0.18; held = true
		camera.near = 0.04; camera.fov = 58; camera.updateProjectionMatrix(); camAt.set(x - Math.sin(yaw) * far, y + 0.6, z + Math.cos(yaw) * far)
	}
	function exit() { if (cat) cat.root.visible = false; camera.near = 1; camera.fov = 55; camera.updateProjectionMatrix(); camera.rotation.z = 0 }

	function update(dt) {
		const k = input, m = k.mouse()
		yaw += m.x; pitch = clamp(pitch + m.y, -0.55, 1.25)
		const side = clamp(k.axis('KeyD', 'ArrowRight') - k.axis('KeyA', 'ArrowLeft') + k.stick.x, -1, 1), fore = clamp(k.axis('KeyW', 'ArrowUp') - k.axis('KeyS', 'ArrowDown') + k.stick.y, -1, 1), much = Math.min(1, Math.hypot(side, fore))
		const creep = k.has('KeyC') || k.has('ControlLeft') || k.has('ControlRight'), fast = k.has('ShiftLeft') || k.has('ShiftRight'), leap = k.has('Space')
		let wantX = 0, wantZ = 0
		if (much > 0.05) {
			const a = yaw + Math.atan2(side, fore), v = (creep ? CREEP : fast ? RUN : WALK) * much
			wantX = Math.sin(a) * v; wantZ = -Math.cos(a) * v; idle = 0
			face += clamp(turnBy(face, a), -dt * (down ? 8.5 : 3), dt * (down ? 8.5 : 3))
			if (!m.x) yaw += turnBy(yaw, yaw + clamp(side, -1, 1) * 0.55) * dt * (fast ? 1.4 : 0.9) // the view comes round by itself
		} else idle += dt
		if (climb) {
			// paws over the edge, then the rest of it
			climb.t += dt / climb.secs; const t = Math.min(1, climb.t), up = Math.min(1, t * 1.35), on = clamp((t - 0.55) / 0.45, 0, 1)
			x = climb.x0 + (climb.x1 - climb.x0) * on; z = climb.z0 + (climb.z1 - climb.z0) * on; y = climb.y0 + (climb.y1 - climb.y0) * (1 - (1 - up) ** 2)
			if (t >= 1) { climb = null; down = true; vy = 0; y = floor(x, z, y + 0.1) }
		} else {
			const grip = 1 - Math.exp(-dt * (down ? 11 : 2.2)); vx += (wantX - vx) * grip; vz += (wantZ - vz) * grip
			const n = Math.max(1, Math.ceil(Math.hypot(vx, vz) * dt / 0.07))
			for (let i = 0; i < n; i++) {
				const dx = vx * dt / n, dz = vz * dt / n
				if (!shut(x + dx, z + dz, y)) { x += dx; z += dz } else if (!shut(x + dx, z, y)) { x += dx; vz *= 0.5 } else if (!shut(x, z + dz, y)) { z += dz; vx *= 0.5 } else { vx = vz = 0 }
			}
			if (down && leap && !held) {
				const run = Math.hypot(vx, vz), fx = Math.sin(face), fz = -Math.cos(face)
				vy = LEAP * (creep ? 0.8 : 1); down = false; idle = 0
				if (run < 0.6 && much > 0.1) { vx = fx * 1.8; vz = fz * 1.8 } else { vx *= 1.12; vz *= 1.12 }
			}
			held = leap
			if (!down) {
				vy -= GRAVITY * dt
				// something to hold on to ahead, no higher than it can reach?
				if (much > 0.1 || leap) for (const d of [0.2, 0.34]) {
					const fx = Math.sin(face), fz = -Math.cos(face), tx = x + fx * d, tz = z + fz * d
					if (!shut(tx, tz, y)) continue
					const top = floor(tx + fx * 0.12, tz + fz * 0.12, y + REACH * (vy > 0 ? 0.62 : 0.3))
					if (top > y + STEP * 0.6 && !walk.stops(tx + fx * 0.12, tz + fz * 0.12, top + 0.01, TALL, R * 0.8, 0.05)) { climb = { t: 0, secs: 0.2 + (top - y) * 0.2, x0: x, z0: z, y0: y, x1: tx + fx * 0.14, z1: tz + fz * 0.14, y1: top }; vx = vz = vy = 0; break }
				}
			}
			if (!climb) {
				const f = floor(x, z, y + STEP), ny = y + vy * dt
				if (vy > 0 && walk.stops(x, z, ny + 0.05, TALL, R * 0.6, 0)) vy = 0
				if (down) { if (f < y - 0.3) { down = false; vy = 0 } else y += (f - y) * (1 - Math.exp(-dt * 22)) } else if (ny <= f && vy <= 0) { if (vy < -9) sound.kick(); y = f; vy = 0; down = true } else y = ny
			}
		}
		const speed = Math.hypot(vx, vz), stride = speed < 2.6 ? 0.34 + speed * 0.09 : 0.55 + speed * 0.115
		phase += speed * dt / stride
		blinkT -= dt; if (blinkT < -0.13) blinkT = 2 + Math.random() * 5
		if (idle > 9 && washT <= 0 && Math.random() < dt * 0.12) washT = 4
		washT = idle > 1 ? Math.max(0, washT - dt) : 0
		sit += ((idle > 2.6 && down ? 1 : 0) - sit) * (1 - Math.exp(-dt * 5))
		if (down && !climb) { const a = floor(x + Math.sin(face) * 0.16, z - Math.cos(face) * 0.16, y + STEP), b = floor(x - Math.sin(face) * 0.16, z + Math.cos(face) * 0.16, y + STEP); slope += (clamp(Math.atan2(a - b, 0.32), -0.5, 0.5) - slope) * (1 - Math.exp(-dt * 10)) } else slope *= Math.exp(-dt * 5)
		cat.root.position.set(x, y, z); cat.root.rotation.order = 'YXZ'; cat.root.rotation.set(climb ? -1.15 * (1 - clamp((climb.t - 0.5) * 2, 0, 1)) : -slope * (1 - sit), Math.PI - face, 0)
		const lookYaw = idle > 0.4 ? clamp(turnBy(yaw, face), -1.1, 1.1) : 0
		cat.pose({ dt, time: performance.now() / 1000, phase, speed: climb ? 3 : speed, sit, crouch: creep && down ? 1 : 0, air: climb ? 0.4 : down ? null : clamp(vy / 5, -1, 1), look: [lookYaw * 0.9, idle > 0.4 ? clamp(-pitch * 0.5 + 0.1, -0.4, 0.4) : 0], night: env.night(), blinkAt: blinkT < 0 ? 1 : 0, wash: washT > 0 ? Math.min(1, washT, 4 - washT) : 0 })
		see(dt, speed)
		status.set('', y - ground(x, z) > 1.2 ? `${(y - ground(x, z)).toFixed(0)} m up` : '')
	}
	function see(dt, speed) {
		const want = 1.35 + speed * 0.07; far += (want - far) * (1 - Math.exp(-dt * 3))
		aim.set(x, y + 0.31, z); const c = Math.cos(pitch), dx = Math.sin(yaw) * c, dz = -Math.cos(yaw) * c, up = Math.sin(pitch) + 0.08
		let t = far; for (let d = 0.2; d <= far; d += 0.1) if (walk.stops(aim.x - dx * d, aim.z - dz * d, aim.y + up * d - 0.06, 0.12, 0.09, 0)) { t = Math.max(0.28, d - 0.16); break }
		eye.set(aim.x - dx * t, Math.max(aim.y + up * t, lowest(aim.x - dx * t, aim.z - dz * t) + 0.1), aim.z - dz * t)
		camAt.lerp(eye, 1 - Math.exp(-dt * 15)); if (camAt.distanceTo(eye) > 4) camAt.copy(eye)
		camera.position.copy(camAt); camera.rotation.order = 'YXZ'; camera.lookAt(aim.x + dx * 0.4, aim.y + 0.02, aim.z + dz * 0.4)
	}
	return {
		enter, exit, update, ahead: v => v.set(x + Math.sin(yaw) * 20, y, z - Math.cos(yaw) * 20),
		key(code) { if (code === 'KeyE') { sound.miaow(); idle = Math.min(idle, 1); return true } return false },
		get at() { return { x, y, z, vx, vz, speed: Math.hypot(vx, vz), yaw: face } }, get model() { return cat }, get down() { return down }, get sitting() { return sit },
	}
}
