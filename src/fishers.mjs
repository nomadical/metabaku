// Fishermen on the boulevard pier below the Maiden Tower: three of them sitting on its north edge, legs over the
// side, floats bobbing off the end of their lines (the seal's rock is thirty metres further north, which is why
// the seal is there). Come up to one and his float goes under; he strikes and swings the catch onto the deck.
// Mostly it is a kütüm, the Caspian's prize fish. Sometimes it is a boot.
// The men are box figures, nobody in particular.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { terrainMode } from './terrain.mjs?v=12'

const EDGE = [[49.838, 40.362338], [49.8386, 40.362266]] // the deck's north edge, measured off the pier as drawn
const ALONG = [0.12, 0.47, 0.83], COATS = [0x4a5a3c, 0x3d4f6b, 0x6b4a3a]
const DECK = 1.4, INSET = 0.08, OUT = 3.6 // the deck above the water, m; how far in from the edge they sit; the float, m out
const ROD = 3.2, REST = 0.45, STRUCK = 1.25 // the rod's length, m; its pitch waiting and struck, rad
const SHOWN = 500, LIVE = 120, NEAR = 9, REARM = 22, BITE = 1.2, STRIKE = 0.9, LANDED = 6 // m, m, m, m, s, s, s

const paint = (g, color) => { g = g.toNonIndexed(); g.deleteAttribute('uv'); const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }
const box = (w, h, d, x, y, z, color, rx = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), color)

// sitting on the deck's edge at the origin, facing +z (the sea), shins over the side; and his bucket
const man = coat => mergeGeometries([
	box(0.3, 0.13, 0.42, 0, 0.07, 0.08, 0x33343a), box(0.28, 0.42, 0.12, 0, -0.2, 0.32, 0x33343a), box(0.28, 0.07, 0.22, 0, -0.44, 0.36, 0x1c1a18), // thighs, shins, boots
	box(0.36, 0.52, 0.22, 0, 0.4, -0.1, coat, 0.12), box(0.09, 0.09, 0.42, -0.2, 0.5, 0.12, coat, 0.35), box(0.09, 0.09, 0.42, 0.2, 0.5, 0.12, coat, 0.35), // coat, arms to the rod
	box(0.2, 0.2, 0.2, 0, 0.8, -0.05, 0xc79a74), box(0.24, 0.07, 0.26, 0, 0.93, -0.05, 0x2a2a2e), box(0.2, 0.02, 0.1, 0, 0.9, 0.11, 0x2a2a2e), // head, flat cap and its peak
	paint(new THREE.CylinderGeometry(0.15, 0.12, 0.26, 10).translate(0.55, 0.13, -0.25), 0x3f7f8c),
])
// lying on y = 0, head towards +x
const fish = () => mergeGeometries([
	paint(new THREE.SphereGeometry(1, 10, 6).scale(0.21, 0.07, 0.04).translate(0, 0.05, 0), 0xb9c2c6), box(0.16, 0.012, 0.045, 0.02, 0.118, 0, 0x5f6b70), // body, dark back
	box(0.02, 0.14, 0.03, -0.23, 0.05, 0, 0x7d8a8f), box(0.015, 0.015, 0.045, 0.15, 0.065, 0, 0x101010), // tail, eye
])
const boot = () => mergeGeometries([box(0.3, 0.1, 0.11, 0, 0.05, 0, 0x2b2520), box(0.11, 0.26, 0.11, -0.1, 0.2, 0, 0x2b2520), box(0.3, 0.025, 0.12, 0, 0.01, 0, 0x14110e)])

// on(what): 'bite' as the float goes under, then 'fish' or 'boot' as it lands. update(cam, dt) once a frame
export function buildFishers(proj, on) {
	const group = new THREE.Group(); group.name = 'fishers'
	const [ax, az] = proj(...EDGE[0]), [bx, bz] = proj(...EDGE[1]), L = Math.hypot(bx - ax, bz - az), ex = (bx - ax) / L, ez = (bz - az) / L, nx = ez, nz = -ex // along the edge; out over the water
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), UP = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3()
	const gRod = box(0.028, 0.028, ROD, 0, 0, ROD / 2, 0x5b4630), gLine = box(0.008, 1, 0.008, 0, 0.5, 0, 0xe8e8e8), gFloat = mergeGeometries([paint(new THREE.SphereGeometry(0.045, 8, 6), 0xd93a2b), box(0.012, 0.14, 0.012, 0, 0.08, 0, 0xf2f2ee)]), gFish = fish(), gBoot = boot()
	const men = ALONG.map((t, i) => {
		const g = new THREE.Group(), x = ax + (bx - ax) * t - nx * INSET, z = az + (bz - az) * t - nz * INSET
		g.position.set(x, DECK, z); g.rotation.y = Math.atan2(nx, nz)
		const body = new THREE.Mesh(man(COATS[i]), mat), rod = new THREE.Mesh(gRod, mat), line = new THREE.Mesh(gLine, mat), float = new THREE.Mesh(gFloat, mat), aFish = new THREE.Mesh(gFish, mat), aBoot = new THREE.Mesh(gBoot, mat)
		rod.position.set(0, 0.62, 0.3); body.castShadow = rod.castShadow = true
		aFish.visible = aBoot.visible = false
		g.add(body, rod, line, float, aFish, aBoot); group.add(g)
		return { g, x, z, rod, line, float, aFish, aBoot, state: 'wait', t: 0, armed: true, phase: i * 2.1, got: null, n: i }
	})
	terrainMode(group, 'off')
	const tip = new THREE.Vector3(), end = new THREE.Vector3(), rest = new THREE.Vector3(-0.7, 0.02, -0.15) // where a catch lies on the deck
	let clock = 0, caught = 0
	function update(cam, dt) {
		const far = Math.hypot(cam.x - men[1].x, cam.z - men[1].z)
		group.visible = far < SHOWN
		if (far > LIVE) return
		clock += dt
		for (const m of men) {
			m.t += dt
			const near = Math.hypot(cam.x - m.x, cam.z - m.z, cam.y - DECK - 1)
			if (near > REARM) m.armed = true
			let pitch = REST + 0.015 * Math.sin(clock * 0.9 + m.phase), k = 0
			end.set(0, -DECK + 0.02 + 0.025 * Math.sin(clock * 2.2 + m.phase), OUT) // the float, riding the swell
			if (m.state === 'wait') { if (m.armed && near < NEAR) { m.armed = false; m.state = 'bite'; m.t = 0; on?.('bite') } }
			else if (m.state === 'bite') { // under, up, under
				end.y -= 0.12 * Math.abs(Math.sin(m.t * 9)); pitch -= 0.04 * Math.abs(Math.sin(m.t * 9))
				if (m.t > BITE) { m.state = 'strike'; m.t = 0; m.got = caught++ % 3 === 2 ? m.aBoot : m.aFish; m.got.visible = true } // every third catch is a boot
			} else if (m.state === 'strike') { // the rod comes up and the catch swings in an arc onto the deck
				k = Math.min(m.t / STRIKE, 1); pitch = REST + (STRUCK - REST) * Math.sin(k * Math.PI / 2)
				end.lerp(rest, k); end.y += 2.4 * Math.sin(k * Math.PI)
				m.got.position.copy(end); m.got.rotation.set(0, 0, k * 5)
				if (k === 1) { m.state = 'landed'; m.t = 0; on?.(m.got === m.aBoot ? 'boot' : 'fish') }
			} else if (m.state === 'landed') { // a fish flaps; a boot does not
				pitch = STRUCK - (STRUCK - REST) * Math.min(m.t / 1.5, 1); end.copy(rest)
				m.got.position.copy(rest); m.got.rotation.set(m.got === m.aFish && m.t < 4 ? Math.sin(m.t * 14) * 0.5 * (1 - m.t / 4) : 0, 0.6, 0)
				if (m.t > LANDED) { m.got.visible = false; m.state = 'wait'; m.t = 0 }
			}
			m.float.visible = m.state === 'wait' || m.state === 'bite'
			m.float.position.copy(end)
			m.rod.rotation.x = -pitch
			tip.set(0, 0.62 + ROD * Math.sin(pitch), 0.3 + ROD * Math.cos(pitch))
			m.line.visible = m.state !== 'landed' || m.t < 1.5
			m.line.position.copy(end); d.subVectors(tip, end); m.line.scale.set(1, d.length(), 1); m.line.quaternion.setFromUnitVectors(UP, d.normalize())
		}
	}
	return { group, update, men }
}
