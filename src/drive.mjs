// At the wheel: the player's Zhiguli (zhiguli.mjs) on its springs and tyres (carBody.mjs), what it hits (playWorld.mjs),
// three views, the engine's note and the lamps. Arrows or WASD drive, Space is the handbrake, C changes the view, H the horn.
import * as THREE from 'three'
import { CarBody, CARS } from './carBody.mjs?v=1'
import { ROAD } from './playWorld.mjs?v=1'
import { buildCar } from './zhiguli.mjs?v=1'
import { terrainMode } from './terrain.mjs?v=18'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, turnBy = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
const GEARS = [0.25, 0.46, 0.7, 1.0], IDLE = 850, RED = 5600, VIEWS = ['chase', 'seat', 'bonnet']
const PLATES = ['10-BK-106', '90-AZ-240', '77-QA-018', '99-ZH-612']

// the engine of four cylinders: two notes a turn, rough when idling, louder under load
function engineSound(A) {
	const { ctx } = A, out = ctx.createGain(), low = A.filter('lowpass', 700, 0.8), shape = ctx.createWaveShaper(), curve = new Float32Array(257)
	for (let i = 0; i < 257; i++) curve[i] = Math.tanh((i / 128 - 1) * 2.4)
	shape.curve = curve; out.gain.value = 0
	const osc = [[1, 0.5, 'sawtooth'], [0.5, 0.42, 'triangle'], [2.01, 0.16, 'square']].map(([k, g, type]) => { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; v.gain.value = g; o.connect(v); v.connect(shape); o.start(); return { o, k } })
	shape.connect(low); low.connect(out); out.connect(A.master)
	const tyres = A.layer(A.white, [A.filter('bandpass', 520, 0.5)], A.master), squeal = A.layer(A.white, [A.filter('bandpass', 1150, 14)], A.master)
	const to = (p, v, s = 0.06) => p.setTargetAtTime(v, ctx.currentTime, s)
	return {
		set({ rpm, load, speed, slip, inside }) {
			const f = rpm / 30
			for (const { o, k } of osc) to(o.frequency, f * k * (1 + (rpm < 1100 ? 0.03 * Math.sin(ctx.currentTime * 41) : 0)))
			to(out.gain, (0.05 + 0.1 * load + 0.05 * rpm / RED) * (inside ? 0.8 : 1)); to(low.frequency, 380 + rpm * 0.14 + load * 900)
			to(tyres.gain, clamp(speed / 30, 0, 1) * 0.16); to(tyres.freq, 380 + speed * 12); to(squeal.gain, clamp((slip - 1.6) / 5, 0, 1) * 0.9)
		},
		off() { for (const p of [out.gain, tyres.gain, squeal.gain]) to(p, 0, 0.08) },
	}
}

export function createDrive({ scene, camera, world, walk, ground, input, sound, toast, status, env }) {
	let car = null, body = null, y = 0, view = 0, on = false, gear = 0, rpm = IDLE, engine = null, cut = 0, look = { yaw: 0, pitch: 0, still: 9 }, blows = 0, parked = null, blink = 0
	const built = new Map(), at = new THREE.Vector3(), aim = new THREE.Vector3(), eye = new THREE.Vector3(), camAt = new THREE.Vector3(), shake = { v: 0 }, swing = { x: 0, z: 0, vx: 0, vz: 0 }
	let camYaw = 0, last = { vx: 0, vz: 0 }
	const bus = { x: 0, z: 0, dx: 0, dz: 1, h: 0 } // the traffic takes it for a small bus and queues behind it
	// the pool of light the head lamps throw on the road
	const pool = (() => {
		const c = document.createElement('canvas'); c.width = c.height = 128
		const x = c.getContext('2d'), I = x.createImageData(128, 128)
		for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const u = (i - 64) / 64, v = 1 - j / 128, w = 0.16 + v * 0.75, b = [-0.16, 0.16].reduce((a, s) => a + Math.exp(-(((u - s) / w) ** 2) * 3), 0) * Math.min(1, v * 9) * (1 - v) ** 1.6; I.data.set([255, 226, 170, Math.min(255, b * 170)], (j * 128 + i) * 4) }
		x.putImageData(I, 0, 0)
		const g = new THREE.PlaneGeometry(12, 26, 6, 26).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0, 13), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false }))
		m.renderOrder = 3; m.visible = false; m.frustumCulled = false
		terrainMode(m, 'off'); scene.add(m)
		return { m, flat: g.attributes.position.array.slice() }
	})()
	function model(kind, col) {
		let c = built.get(kind)
		if (!c) { c = buildCar(kind, col, { plate: PLATES[kind] }); terrainMode(c.root, 'off'); scene.add(c.root); built.set(kind, c) }
		for (const o of built.values()) o.root.visible = o === c
		c.materials.paint.color.setHex(col)
		return c
	}
	// into a car standing at x, z looking along dx, dz
	function board({ x, z, dx, dz, kind, col, y: h = null }) {
		const W = world()
		body = new CarBody(CARS[kind]); body.place(x, z, Math.atan2(dx, -dz)); body.steer = 0
		y = h ?? W.road(x, z, walk.at.y + 1)?.y ?? ground(x, z) + ROAD; body.y = y
		car = model(kind, col); car.col = col; camYaw = body.yaw; cut = 1; rpm = IDLE; gear = 0; blows = 0
	}
	function enter({ look: to, foot, by }) {
		const W = world()
		if (by) board(W.claim(by))
		else {
			const from = foot || to, near = foot && W.carBy(foot.x, foot.z, foot.y, 6)
			if (near) board(W.claim(near))
			else { const p = W.lane(from.x, from.z, 160) || W.lane(from.x, from.z, 700) || { x: from.x, z: from.z, yaw: 0, y: ground(from.x, from.z) + ROAD }; board({ x: p.x, z: p.z, dx: Math.sin(p.yaw), dz: -Math.cos(p.yaw), kind: 0, col: 0xe9dcc0, y: p.y }) }
		}
		on = true; look = { yaw: 0, pitch: 0, still: 9 }
		camera.near = 0.06; camera.fov = 55; camera.updateProjectionMatrix()
	}
	// the car stays where it was left, for whoever comes by
	function exit() {
		if (!on) return
		on = false; engine?.off(); pool.m.visible = false; car.root.visible = false
		const l = world().free(body.x, body.z, body.fx, body.fz, body.spec === CARS[1] ? 1 : body.spec === CARS[2] ? 2 : 0, car.col, 0)
		l.y = y; l.body.vx = body.vx; l.body.vz = body.vz; l.kept = true
		if (parked) parked.kept = false
		parked = l
		camera.near = 1; camera.fov = 55; camera.updateProjectionMatrix(); camera.rotation.z = 0
	}
	// where one stands having got out: by the driver's door
	const door = () => ({ x: body.x + body.fx * 0.1 + body.fz * 1.45, z: body.z + body.fz * 0.1 - body.fx * 1.45, y: y - ROAD + 0.02, yaw: Math.atan2(-body.fx, -body.fz) })

	function update(dt) {
		const W = world(), k = input, night = env.night()
		const go = clamp(k.axis('KeyW', 'ArrowUp') + Math.max(0, k.stick.y), 0, 1), back = clamp(k.axis('KeyS', 'ArrowDown') + Math.max(0, -k.stick.y), 0, 1)
		const steer = clamp(k.axis('KeyD', 'ArrowRight') - k.axis('KeyA', 'ArrowLeft') + k.stick.x, -1, 1), hold = k.has('Space')
		last = { vx: body.vx, vz: body.vz }
		const wet = env.wet()
		body.drive(dt, { go: go * (cut > 1 ? 0 : 1), brake: back, steer, hold }, { under: W.under(body, y), wet })
		y = Number.isFinite(body.ride?.y) ? body.ride.y : y
		W.settle(body, y, (blow, what) => {
			blows++; shake.v = Math.min(1, shake.v + blow / 9); swing.vx += (Math.random() - 0.5) * blow
			if (blow > 1.2) { sound.kick(); if (blow > 4) sound.thud() }
			status.blow?.(blow, what)
		})
		if (!Number.isFinite(body.x + body.z + body.yaw)) { const p = W.lane(camera.position.x, camera.position.z, 400); if (p) { body.place(p.x, p.z, p.yaw); y = p.y } }
		W.update(dt, body.x, body.z)

		// gears and revs, for the ear and the dial
		const v = Math.abs(body.v), share = v / body.spec.top
		if (gear < 3 && share > GEARS[gear] * (go > 0.2 ? 0.94 : 0.66)) { gear++; cut = 1.18 } else if (gear && share < GEARS[gear - 1] * (go > 0.2 ? 0.66 : 0.48)) { gear--; cut = 1.08 }
		cut = Math.max(0, cut - dt)
		const slip = body.wheels.reduce((a, w) => Math.max(a, w.slip || 0), 0), want = Math.max(IDLE + (v < 1.5 ? go * 2400 : 0), share / GEARS[gear] * RED * 0.96) + Math.min(900, slip * 60) * (go > 0.3 ? 1 : 0)
		rpm += (clamp(want, IDLE, RED + 300) - rpm) * (1 - Math.exp(-dt * (cut > 0 ? 9 : 7)))
		if (sound.on) { engine ??= engineSound(sound.graph); engine.set({ rpm, load: cut > 0 && cut < 1 ? 0 : go, speed: v, slip, inside: VIEWS[view] !== 'chase' }) } else engine?.off()

		// the car as it stands on its springs
		const r = body.ride, root = car.root
		root.position.set(body.x, y, body.z); root.rotation.set(0, Math.atan2(body.fx, body.fz), 0)
		root.rotation.order = 'YXZ'; root.rotation.x = -(r?.pitch ?? 0); root.rotation.z = r?.lean ?? 0
		car.body.position.y = body.heave || 0; car.body.rotation.set(-(body.pitch || 0), 0, body.lean || 0)
		// carBody counts front left, front right, rear left, rear right
		body.wheels.forEach((w, i) => { const q = car.wheels[i]; q.steer.rotation.y = -(w.steer || 0); q.spin.rotation.x = w.turn || 0; q.steer.position.y = car.radius ??= q.steer.position.y })
		// the bead on its cord swings against what the car does
		const ax = (body.vx - last.vx) / Math.max(dt, 1e-3), az = (body.vz - last.vz) / Math.max(dt, 1e-3), fore = clamp(ax * body.fx + az * body.fz, -12, 12), side = clamp(-ax * body.fz + az * body.fx, -12, 12)
		for (const [a, va, f] of [['x', 'vx', side], ['z', 'vz', fore]]) { swing[va] += (-90 * swing[a] - 2.2 * swing[va] + f * 7) * dt; swing[a] = clamp(swing[a] + swing[va] * dt, -0.9, 0.9) }
		const lights = night > 0.25
		blink = Math.abs(steer) > 0.9 && v < 7 && go < 0.6 ? Math.sign(steer) : 0
		car.set({ speed: v * 3.6, rev: rpm / 8000, steer: body.steer || 0, night, lights, brake: body.v > 0.3 ? back : 0, reverse: body.v < -0.2, blink: blink && performance.now() % 700 < 350 ? 1 : 0, swing: [swing.x, swing.z] })
		pool.m.visible = lights
		if (lights) {
			pool.m.material.opacity = Math.min(1, night * 1.2); pool.m.position.set(0, 0, 0)
			const P = pool.m.geometry.attributes.position, F = pool.flat, near = W.segsBy(body.x + body.fx * 15, body.z + body.fz * 15, 16)
			for (let i = 0; i < P.count; i++) { const a = F[i * 3 + 2] + 2.1, b = F[i * 3], x = body.x + body.fx * a - body.fz * -b, z = body.z + body.fz * a + body.fx * -b; P.setXYZ(i, x, (W.road(x, z, y + 1.5, near)?.y ?? ground(x, z) + ROAD) + 0.04, z) }
			P.needsUpdate = true
		}
		bus.x = body.x; bus.z = body.z; bus.dx = body.fx; bus.dz = body.fz; bus.h = Math.max(0, y - ROAD - ground(body.x, body.z))
		see(dt, r)
		status.set(`${Math.round(v * 3.6)}`, body.v < -0.3 ? 'R' : v < 0.4 && !go ? 'N' : String(gear + 1))
	}

	function see(dt, r) {
		const m = input.mouse()
		if (m.x || m.y) { look.yaw += m.x; look.pitch = clamp(look.pitch + m.y, -0.5, 0.9); look.still = 0 } else look.still += dt
		const fast = Math.min(1, body.speed / 34), kind = VIEWS[view]
		if (look.still > 1.4 && body.speed > 2) { const k = Math.exp(-dt * 2.4); look.yaw = turnBy(0, look.yaw) * k; look.pitch *= k }
		shake.v *= Math.exp(-dt * 5)
		const s = shake.v * 0.05, jx = (Math.random() - 0.5) * s, jy = (Math.random() - 0.5) * s
		camera.rotation.order = 'YXZ'
		if (kind === 'chase') {
			// behind the way it goes rather than the way it looks, so that a slide shows
			const drift = body.speed > 4 && body.v > 0 ? clamp(Math.atan2(body.slide, Math.abs(body.v)), -0.5, 0.5) * 0.55 : 0, back = body.v < -1.5 && look.still > 1.4 ? Math.PI : 0
			camYaw += turnBy(camYaw, body.yaw + drift + back) * (1 - Math.exp(-dt * (back ? 3 : 4.6)))
			const yaw = camYaw + look.yaw, far = mix(5.9, 7.2, fast), up = 1.75 + 0.25 * fast + look.pitch * 4.5, dx = Math.sin(yaw), dz = -Math.cos(yaw)
			aim.set(body.x + dx * 0.6, y + 1.02, body.z + dz * 0.6)
			at.set(body.x - dx * far, y + up, body.z - dz * far)
			let t = 1; for (let i = 3; i <= 12; i++) { const q = i / 12, x = mix(aim.x, at.x, q), z = mix(aim.z, at.z, q), h = mix(aim.y, at.y, q); if (walk.stops(x, z, h - 0.15, 0.3, 0.25, 0)) { t = (i - 1.2) / 12; break } }
			at.lerpVectors(aim, at, Math.max(0.2, t))
			{ const near = clamp((3.4 - Math.hypot(at.x - body.x, at.z - body.z)) / 1.6, 0, 1); at.y = Math.max(at.y, y + 2.75 * near) } // a wall close behind: over the roof, not into the car
			at.y = Math.max(at.y, ground(at.x, at.z) + 0.75)
			if (cut >= 0.99 && camAt.distanceTo(at) > 30) camAt.copy(at)
			camAt.lerp(at, 1 - Math.exp(-dt * 16)); if (camAt.distanceTo(at) > 12) camAt.copy(at)
			camera.position.copy(camAt); camera.lookAt(aim.x + dx * 6, aim.y + 0.1 - look.pitch * 1.5, aim.z + dz * 6)
			camera.position.x += jx; camera.position.y += jy
		} else {
			car.root.updateMatrixWorld(true)
			if (kind === 'seat') eye.copy(car.eye); else eye.set(0, 1.12, 0.75)
			car.body.localToWorld(eye); camera.position.copy(eye)
			camera.rotation.set((r?.pitch ?? 0) * 0.8 + (body.pitch || 0) * 0.6 - 0.05 - look.pitch + jy, -body.yaw - look.yaw - (kind === 'seat' ? clamp(body.steer || 0, -0.5, 0.5) * 0.35 : 0) + jx, -(r?.lean ?? 0) * 0.5 - (body.lean || 0) * 0.35)
		}
		const fov = (kind === 'chase' ? 55 : kind === 'seat' ? 68 : 62) + 11 * fast * fast
		if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 5); camera.updateProjectionMatrix() }
	}
	// set down somewhere else, standing
	const put = (x, z, yaw, h = null) => { body.place(x, z, yaw); y = h ?? world().road(x, z)?.y ?? ground(x, z) + ROAD; camAt.set(x, y + 2, z); camYaw = yaw }
	return {
		put, enter, exit, update, door, bus,
		key(code) {
			if (code === 'KeyC') { view = (view + 1) % VIEWS.length; look = { yaw: 0, pitch: 0, still: 9 }; return true }
			if (code === 'KeyH') { sound.beep?.(); return true }
			if (code === 'KeyB') { const p = world().lane(body.x, body.z, 300); if (p) { put(p.x, p.z, p.yaw, p.y); toast('back on the road') } return true }
		},
		ahead: v => v.set(body.x + body.fx * 30, y, body.z + body.fz * 30),
		set view(v) { view = VIEWS.indexOf(v) }, get view() { return VIEWS[view] },
		get at() { return body && { x: body.x, y, z: body.z, vx: body.vx, vz: body.vz, hw: body.hw, speed: body.speed, yaw: body.yaw } }, get body() { return body }, get car() { return car }, get on() { return on }, get blows() { return blows },
	}
}
