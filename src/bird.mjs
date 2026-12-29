// A pigeon's Baku: fly between the roofs, dive down the towers, land on anything and walk about on it. The flight is
// birdCore.mjs'. W and S (or the mouse) nose down and up, A and D bank, Space beats the wings, Shift tucks them, E coos.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { flyStep, EASY } from './birdCore.mjs?v=1'
import { terrainMode } from './terrain.mjs?v=17'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), turnBy = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
const SIZE = 1.15, CEILING = 420, R = 0.2

// ---- the rock dove: looks along +z, up is y. Colour by vertex; the neck's green and violet come with the angle of view
function rings(list, n = 22) { // [z, y, half width, half height, colour(angle)]: a smooth skin round the rings
	const g = new THREE.BufferGeometry(), P = [], C = [], I = [], c = new THREE.Color()
	for (const [z, y, w, h, col] of list) for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; P.push(Math.sin(a) * w, y + Math.cos(a) * h, z); c.set(typeof col === 'function' ? col(Math.cos(a)) : col); C.push(c.r, c.g, c.b) }
	for (let j = 0; j < list.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2) }
	g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals()
	return g
}
function paint(g, col) { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); const c = new THREE.Color(col), n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3)); return g }
// one feather: a thin leaf, its shaft along +x from the origin; band: where along it the dark bar lies
function feather(l, w, col, tip = col) {
	const g = new THREE.BufferGeometry(), P = [], C = [], I = [], a = new THREE.Color(col), b = new THREE.Color(tip), n = 7
	for (let i = 0; i <= n; i++) { const u = i / n, h = w * Math.sqrt(Math.min(1, u * 7)) * (u > 0.72 ? Math.sqrt(Math.max(0.02, 1 - ((u - 0.72) / 0.28) ** 2)) : 1), c = u > 0.76 ? b : a; for (const s of [1, 0, -1]) { P.push(u * l, -0.012 * u * u - Math.abs(s) * h * 0.09, s * h * (s > 0 ? 0.42 : 0.58)); C.push(c.r * (s ? 1 : 0.8), c.g * (s ? 1 : 0.8), c.b * (s ? 1 : 0.8)) } }
	for (let i = 0; i < n; i++) for (const k of [0, 1]) { const q = i * 3 + k; I.push(q, q + 3, q + 1, q + 1, q + 3, q + 4) }
	g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals()
	return g
}
export function pigeon() {
	const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.scale.setScalar(SIZE)
	const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide }), gloss = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessMinimum: 240, iridescenceThicknessMaximum: 420, side: THREE.DoubleSide })
	const mesh = (g, m, to) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; to.add(o); return o }
	const G0 = 0x8e97a3, PALE = 0xb4bcc6, back = k => k > 0.2 ? G0 : PALE
	mesh(rings([[-0.135, 0.012, 0.004, 0.004, 0xd4d9dd], [-0.12, 0.012, 0.022, 0.018, 0xd4d9dd], [-0.1, 0.009, 0.033, 0.027, k => k > 0.3 ? 0xdfe3e6 : PALE], [-0.075, 0.004, 0.045, 0.037, back], [-0.04, 0, 0.055, 0.047, back], [0.01, -0.003, 0.061, 0.055, back], [0.055, 0, 0.056, 0.053, back], [0.09, 0.012, 0.043, 0.044, 0x707b8b]]), skin, body)
	const neck = new THREE.Group(); neck.position.set(0, 0.012, 0.075); body.add(neck)
	mesh(rings([[-0.03, -0.006, 0.026, 0.026, 0x6b7787], [-0.012, -0.002, 0.041, 0.041, 0x6b7787], [0.006, 0.008, 0.041, 0.042, 0x5c6a72], [0.024, 0.021, 0.032, 0.034, 0x4c6a66], [0.038, 0.033, 0.0245, 0.026, 0x56506e], [0.05, 0.042, 0.02, 0.021, 0x5b6675]]), gloss, neck)
	const head = new THREE.Group(); head.position.set(0, 0.043, 0.052); head.scale.setScalar(0.86); neck.add(head)
	mesh(mergeGeometries([paint(new THREE.SphereGeometry(0.0268, 20, 14).scale(0.86, 0.95, 1.12).translate(0, 0.006, 0.008), 0x66707f), paint(new THREE.ConeGeometry(0.0075, 0.024, 10).rotateX(Math.PI / 2 + 0.22).translate(0, 0.001, 0.045), 0x2a2a2c), paint(new THREE.SphereGeometry(0.0068, 10, 8).scale(1.1, 0.7, 1.1).translate(0, 0.006, 0.0365), 0xe9e6e0), ...[1, -1].flatMap(s => [paint(new THREE.SphereGeometry(0.0062, 12, 10).translate(s * 0.0185, 0.0105, 0.0185), 0xd8541c), paint(new THREE.SphereGeometry(0.0036, 10, 8).translate(s * 0.0224, 0.0108, 0.0202), 0x080808)])]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), head)
	// wings of an arm and a hand: five and ten feathers over their coverts, two dark bars across the arm
	const wings = [1, -1].map(s => {
		const arm = new THREE.Group(), hand = new THREE.Group(); arm.position.set(s * 0.043, 0.022, 0.045); hand.position.set(s * 0.115, 0, 0.012); body.add(arm); arm.add(hand)
		const lay = (l, w, col, tip, x, z, a, y = 0) => { const g = feather(l, w, col, tip).rotateY(a).translate(x, y, z); if (s < 0) { g.scale(-1, 1, 1); g.index.array.reverse() } return g }
		const A = [], H = []
		for (let i = 0; i < 9; i++) A.push(lay(0.125 - i * 0.002, 0.024, 0x98a1ad, 0x2b2e36, 0.01 + i * 0.0135, 0.0, Math.PI / 2 - 0.06 + i * 0.012, -0.002 + i * 0.0004))
		for (let i = 0; i < 8; i++) A.push(lay(0.072, 0.024, 0xa9b1bb, 0x30343c, 0.008 + i * 0.0145, 0.006, Math.PI / 2, 0.004)), A.push(lay(0.042, 0.022, 0xa9b1bb, 0xa9b1bb, 0.008 + i * 0.0145, 0.01, Math.PI / 2, 0.0075))
		for (let i = 0; i < 10; i++) H.push(lay(0.13 + 0.045 * Math.sin(i / 9 * 2.2), 0.019, 0x808894, 0x3a3e47, i * 0.0045, 0.0, Math.PI / 2 - 0.1 - i * 0.135, -0.001 + i * 0.0006))
		for (let i = 0; i < 7; i++) H.push(lay(0.06, 0.017, 0x98a1ad, 0x8b94a0, i * 0.006, 0.004, Math.PI / 2 - 0.1 - i * 0.18, 0.005))
		const bone = (l, x) => paint(new THREE.CapsuleGeometry(0.0085, l, 4, 10).rotateZ(Math.PI / 2).scale(1, 0.62, 1.25).translate(s * x, 0.002, 0.004), 0x98a1ad)
		A.push(bone(0.105, 0.055)); H.push(bone(0.03, 0.02))
		const flat = L => mergeGeometries(L.map(g => { const q = g.index ? g.toNonIndexed() : g; return q }))
		mesh(flat(A), skin, arm); mesh(flat(H), skin, hand)
		// folded it is another shape altogether: a shield of feathers along the flank, all pointing back, the bars across it
		const F = [], put = (l, w, col, tip, y, z, out, tilt) => { const g = feather(l, w, col, tip).rotateX(-Math.PI / 2 * 0.8).rotateY(Math.PI / 2 + 0.1).rotateX(tilt).translate(out, y, z); if (s < 0) { g.scale(-1, 1, 1); g.index.array.reverse() } F.push(g) }
		for (let i = 0; i < 6; i++) put(0.15 - i * 0.008, 0.02, 0x4a4f59, 0x23262c, 0.004 + i * 0.006, -0.018 - i * 0.004, 0.047 - i * 0.003, 0.05)
		for (let i = 0; i < 6; i++) put(0.105, 0.027, 0xa3abb6, 0x2a2d35, -0.02 + i * 0.013, 0.012 - i * 0.003, 0.0535 - Math.abs(i - 2) * 0.0035, 0.02)
		for (let i = 0; i < 6; i++) put(0.075, 0.026, 0xaab2bc, 0x2a2d35, -0.022 + i * 0.013, 0.036 - i * 0.002, 0.057 - Math.abs(i - 2) * 0.0036, 0.02)
		for (let i = 0; i < 5; i++) put(0.05, 0.026, 0xaab2bc, 0xaab2bc, -0.018 + i * 0.013, 0.058, 0.0575 - Math.abs(i - 2) * 0.004, 0.0)
		const shut = mesh(flat(F), skin, body)
		return { s, arm, hand, shut }
	})
	const tail = new THREE.Group(); tail.position.set(0, 0.012, -0.108); body.add(tail)
	const quills = Array.from({ length: 11 }, (_, i) => { const q = new THREE.Group(), u = i / 10 * 2 - 1; mesh(feather(0.118, 0.03, 0x9099a5, 0x24272e).rotateY(Math.PI / 2).translate(0, -Math.abs(u) * 0.003, 0), skin, q); tail.add(q); return { q, u } })
	const legs = [1, -1].map(s => {
		const hip = new THREE.Group(), shin = new THREE.Group(), foot = new THREE.Group(); hip.position.set(s * 0.024, -0.036, 0.005); shin.position.set(0, -0.03, -0.004); foot.position.set(0, -0.034, 0); body.add(hip); hip.add(shin); shin.add(foot)
		const red = 0xb8434a
		mesh(paint(new THREE.CapsuleGeometry(0.011, 0.02, 4, 10).translate(0, -0.013, 0), PALE), skin, hip); mesh(paint(new THREE.CylinderGeometry(0.0032, 0.0032, 0.036, 8).translate(0, -0.017, 0), red), skin, shin)
		mesh(mergeGeometries([[0, 0.026], [0.6, 0.022], [-0.6, 0.022], [Math.PI, 0.014]].map(([a, l]) => paint(new THREE.CylinderGeometry(0.0022, 0.0028, l, 6).rotateX(Math.PI / 2).translate(0, 0, l / 2).rotateY(a), red))), skin, foot)
		return { s, hip, shin, foot }
	})
	return { root, body, neck, head, wings, tail, quills, legs }
}

export function createBird({ scene, camera, world, walk, ground, input, sound, status, env }) {
	let P = null, mode = 'air', beat = 0, open = 1, pace = 0, bob = 0, cooT = 0, lookX = 0, lookY = 0, still = 9, stall = 0, perchT = 0, spread = 0, lastBeat = 0, peck = 0
	const b = { x: 0, y: 60, z: 0, yaw: 0, gamma: 0, roll: 0, v: EASY }, eye = new THREE.Vector3(), camAt = new THREE.Vector3(), camYaw = { v: 0 }, round = { v: 0, to: 0 }
	const lowest = (x, z) => { const g = ground(x, z), r = world().road(x, z, b.y); return Math.max(g + (env.paved?.(x, z) ?? 0.3), r ? r.y : -Infinity) }
	const floor = (x, z) => Math.max(lowest(x, z), walk.floor(x, z, b.y + 0.35, 0.05), world().carTop(x, z, b.y + 0.35) ?? -Infinity)
	function enter({ from, look, was, foot }) {
		if (!P) { P = pigeon(); terrainMode(P.root, 'off'); scene.add(P.root) }
		P.root.visible = true
		const high = from.y - ground(from.x, from.z), away = was === 'free' && high > 260, at = foot || (away ? look : from), dx = look.x - from.x, dz = look.z - from.z
		b.x = at.x; b.z = at.z; b.yaw = foot ? -foot.yaw : Math.atan2(dx, -dz); b.gamma = 0; b.roll = 0; b.v = EASY + 1
		b.y = Math.max(foot ? foot.y + 3 : away ? ground(at.x, at.z) + 90 : from.y, ground(b.x, b.z) + 7)
		for (let k = 0; walk.stops(b.x, b.z, b.y - 0.2, 0.5, 0.4, 0) && k < 60; k++) b.y += 4
		mode = 'air'; lookX = lookY = 0; camYaw.v = b.yaw
		camera.near = 0.06; camera.fov = 62; camera.updateProjectionMatrix(); camAt.set(b.x - Math.sin(b.yaw) * 1.7, b.y + 0.5, b.z + Math.cos(b.yaw) * 1.7)
	}
	function exit() { if (P) P.root.visible = false; camera.near = 1; camera.fov = 55; camera.updateProjectionMatrix(); camera.rotation.z = 0 }
	function takeoff() { mode = 'air'; b.v = 6.5; b.gamma = 0.5; b.roll = 0; b.y += 0.12; perchT = 0.6; beat = 0; sound.flap() }

	function update(dt) {
		const m = input.mouse(), k = input
		if (m.x || m.y) { lookX = clamp(lookX + m.x * 1.1, -1.6, 1.6); lookY = clamp(lookY + m.y * 1.1, -1.1, 1.1); still = 0 } else still += dt
		const side = clamp(k.axis('KeyD', 'ArrowRight') - k.axis('KeyA', 'ArrowLeft') + k.stick.x, -1, 1), fore = clamp(k.axis('KeyW', 'ArrowUp') - k.axis('KeyS', 'ArrowDown') + k.stick.y, -1, 1)
		perchT = Math.max(0, perchT - dt); peck = Math.max(0, peck - dt)
		if (mode === 'air') {
			// the mouse holds a heading: the bird banks to it
			const turn = clamp(side + lookX * 1.5, -1, 1), climb = clamp(-fore - lookY * 1.4, -1, 1), flap = k.has('Space') || k.has('KeyE') || (b.v < 7.5 && climb > -0.2) || (climb > 0.12 && !k.has('ShiftLeft')) ? 1 : 0, tuck = k.has('ShiftLeft') || k.has('ShiftRight') ? 1 : 0
			lookX *= Math.exp(-dt * 2.2); if (still > 0.5) lookY *= Math.exp(-dt * 0.8)
			const n = Math.max(1, Math.ceil(b.v * dt / 0.25)), h = dt / n
			for (let i = 0; i < n && mode === 'air'; i++) {
				const ox = b.x, oy = b.y, oz = b.z
				flyStep(b, h, { turn, climb, flap, tuck })
				const top = ground(b.x, b.z) + CEILING; if (b.y > top) { b.y = top; b.gamma = Math.min(b.gamma, 0) }
				if (walk.stops(b.x, b.z, b.y - 0.1, 0.24, R, 0)) {
					// a roof's edge or a sill just above: up onto it; else off the wall
					const lip = walk.floor(b.x, b.z, oy + 0.75, 0.05)
					if (lip > oy - 0.2 && !walk.stops(b.x, b.z, lip, 0.24, 0.1, 0.02)) { b.y = lip; land() }
					else {
						const free = [0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, Math.PI].find(a => { const y = b.yaw + a; return !walk.stops(ox + Math.sin(y) * 0.9, oz - Math.cos(y) * 0.9, oy - 0.1, 0.24, R, 0) }) ?? Math.PI
						b.x = ox; b.y = oy; b.z = oz; b.yaw += free; b.roll = Math.sign(free) * 0.6; if (b.v > 13) { stall = 0.5; sound.kick() } b.v = Math.max(5, b.v * 0.45); b.gamma = 0.15
					}
				} else { const f = floor(b.x, b.z); if (b.y <= f + 0.02 && !perchT) { b.y = f; land() } else if (b.y < f) b.y = f }
			}
			stall = Math.max(0, stall - dt)
			const rate = flap ? 5.2 + (climb > 0.2 ? 1.6 : 0) : 0, was = beat
			beat += dt * rate; if (flap && Math.floor(beat) !== Math.floor(was)) sound.flap()
			const lift = flap ? Math.sin(beat * Math.PI * 2) : 0.16 + 0.05 * Math.sin(performance.now() / 700)
			open += ((tuck ? 0.24 : 1) - open) * (1 - Math.exp(-dt * 8)); spread += ((climb > 0.3 || b.v < 7 ? 1 : Math.abs(b.roll) * 0.7) - spread) * (1 - Math.exp(-dt * 6))
			lastBeat += (lift - lastBeat) * (1 - Math.exp(-dt * 26)); pose(true, dt)
		} else {
			// on its feet: on a roof, a wall, a car or the square
			b.yaw += (side * 3.1 + lookX * 2.4) * dt * (1 + 0); lookX *= Math.exp(-dt * 6)
			const go = Math.max(0, fore) * (k.has('ShiftLeft') ? 1.3 : 0.62) - Math.max(0, -fore) * 0.2, nx = b.x + Math.sin(b.yaw) * go * dt, nz = b.z - Math.cos(b.yaw) * go * dt
			if (!walk.stops(nx, nz, b.y, 0.22, 0.07, 0.12)) { b.x = nx; b.z = nz }
			const f = floor(b.x, b.z); if (f < b.y - 0.35) { takeoff(); b.gamma = 0; b.v = 5 } else b.y += (f - b.y) * Math.min(1, dt * 18)
			pace += Math.abs(go) * dt / 0.085; bob = go; open += (0 - open) * (1 - Math.exp(-dt * 9)); spread *= Math.exp(-dt * 6); lastBeat *= Math.exp(-dt * 8); pose(false, dt)
		}
		see(dt)
		status.set(mode === 'air' ? String(Math.round(b.v * 3.6)) : '', mode === 'air' ? `${Math.max(0, Math.round(b.y - ground(b.x, b.z)))} m` : 'on foot')
	}
	function land() { mode = 'feet'; b.gamma = 0; b.roll = 0; sound.flap(); lookX = lookY = 0 }

	function pose(air, dt) {
		const { root, body, neck, head, wings, tail, quills, legs } = P, w = lastBeat, now = performance.now() / 1000
		const legLen = 0.1 * SIZE
		root.position.set(b.x, b.y + (air ? 0 : legLen - 0.004), b.z); root.rotation.order = 'YXZ'; root.rotation.set(-b.gamma * 0.9, Math.PI - b.yaw, b.roll)
		body.rotation.x = air ? -0.04 : -0.22 + (peck > 0 ? 0.75 * Math.sin(Math.min(1, peck / 0.7) * Math.PI) : 0); body.position.y = air ? -w * 0.012 * open : 0
		for (const { s, arm, hand, shut } of wings) {
			// folded they lie along the back, open they beat: the hand a little behind the arm
			const f = 1 - open; arm.visible = open > 0.12; shut.visible = open < 0.3
			arm.rotation.set(0, s * f * 0.5, s * (0.12 + w * 0.72) * open); hand.rotation.set(0, s * (f * 0.7 - 0.1), s * (w * 0.5 - 0.05) * open)
			arm.scale.x = 0.25 + 0.75 * open; hand.scale.x = 0.35 + 0.65 * open
		}
		for (const { q, u } of quills) q.rotation.y = -u * (0.17 + 0.5 * spread)
		tail.rotation.set(air ? 0.06 - spread * 0.35 : 0.1, 0, air ? -b.roll * 0.25 : 0)
		// on foot the head stays put in the air while the body walks on under it, then jerks ahead
		const step = pace % 1, jerk = !air && Math.abs(bob) > 0.05 ? (step < 0.6 ? 0.5 - step / 0.6 : (step - 0.6) / 0.4 - 0.5) : 0
		neck.rotation.x = air ? 0.6 : -0.42; neck.position.set(0, 0.012, 0.072 + jerk * 0.024); head.rotation.set(air ? -0.55 + b.gamma * 0.4 : 0.5, air ? clamp(lookX, -0.6, 0.6) * -0.6 : Math.sin(now * 0.9) * Math.sin(now * 0.37) * 0.8 * (Math.abs(bob) < 0.05 ? 1 : 0.1), 0)
		for (const { s, hip, shin, foot } of legs) { const t = pace * Math.PI + (s > 0 ? 0 : Math.PI), sw = Math.abs(bob) > 0.05 ? Math.sin(t) * 0.55 : 0; hip.rotation.x = air ? 1.35 : 0.22 - sw; shin.rotation.x = air ? 0.5 : Math.max(0, Math.cos(t)) * (Math.abs(bob) > 0.05 ? 0.7 : 0); foot.rotation.x = air ? 1.1 : -(hip.rotation.x + shin.rotation.x) + 0.22 }
	}
	function see(dt) {
		const air = mode === 'air', far = air ? 1.5 + b.v * 0.035 : 0.95, up = air ? 0.38 - b.gamma * 0.5 : 0.3
		camYaw.v += turnBy(camYaw.v, b.yaw) * (1 - Math.exp(-dt * (air ? 4.2 : 3.2)))
		// on foot by a wall there may be no room behind: look from the side with the most
		if (!air) { const room = o => { const a = camYaw.v + o, sx = -Math.sin(a), sz = Math.cos(a); let d = 0.12; while (d < far && !walk.stops(b.x + sx * d, b.z + sz * d, b.y + 0.12 + up * d, 0.16, 0.1, 0)) d += 0.1; return d }
			if (room(round.to) < 0.6) round.to = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6].map(o => [room(o) - Math.abs(o) * 0.05, o]).sort((p, q) => q[0] - p[0])[0][1]; else if (round.to && room(0) > far - 0.15) round.to = 0 } else round.to = 0
		round.v += (round.to - round.v) * (1 - Math.exp(-dt * 6))
		const dx = Math.sin(camYaw.v + round.v), dz = -Math.cos(camYaw.v + round.v), cg = Math.cos(b.gamma * 0.7)
		eye.set(b.x - dx * far * cg, b.y + (air ? 0.05 : 0.14) + up - Math.sin(b.gamma * 0.7) * far, b.z - dz * far * cg)
		if (!air) eye.y += lookY * 0.8
		let t = 1; for (let i = 2; i <= 8; i++) { const q = i / 8, x = b.x + (eye.x - b.x) * q, y = b.y + 0.15 + (eye.y - b.y - 0.15) * q, z = b.z + (eye.z - b.z) * q; if (walk.stops(x, z, y - 0.07, 0.14, 0.1, 0)) { t = (i - 1.3) / 8; break } }
		eye.set(b.x + (eye.x - b.x) * Math.max(0.3, t), b.y + 0.15 + (eye.y - b.y - 0.15) * t, b.z + (eye.z - b.z) * Math.max(0.3, t)); eye.y = Math.max(eye.y, ground(eye.x, eye.z) + 0.42)
		camAt.lerp(eye, 1 - Math.exp(-dt * 13)); if (camAt.distanceTo(eye) > 6) camAt.copy(eye)
		camera.position.copy(camAt); camera.rotation.order = 'YXZ'
		{ const on = 3 * Math.max(0, Math.cos(round.v)); camera.lookAt(b.x + Math.sin(b.yaw) * on * cg, b.y + 0.18 + Math.sin(b.gamma) * 2.4, b.z - Math.cos(b.yaw) * on * cg) }; camera.rotateZ(-b.roll * 0.3)
		const fov = 62 + clamp((b.v - 12) * 1.1, 0, 20) * (air ? 1 : 0); if (Math.abs(fov - camera.fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix() }
	}
	return {
		enter, exit, update, ahead: v => v.set(b.x + Math.sin(b.yaw) * 40, ground(b.x, b.z), b.z - Math.cos(b.yaw) * 40),
		key(code) { if (code === 'Space' && mode !== 'air') { takeoff(); return true } if (code === 'KeyE' && mode !== 'air') { sound.coo(); peck = 0.7; return true } return code === 'KeyE' },
		get at() { return { x: b.x, y: b.y, z: b.z, vx: 0, vz: 0, speed: mode === 'air' ? b.v : 0, yaw: b.yaw } }, get landed() { return mode !== 'air' }, get state() { return b }, get model() { return P },
	}
}
