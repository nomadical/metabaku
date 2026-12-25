// A Caspian seal (Xəzər suitisi, Pusa caspica: the sea's only mammal, and an endangered one) basking on a rock
// a few metres off the boulevard below the Maiden Tower. Come too near and it slides into the water, then
// comes up further out and watches, head above the swell, until it is left alone; then it is back on its rock.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { terrainMode } from './terrain.mjs?v=12'

const ROCK = [49.837712, 40.362727], OUT = [49.838066, 40.3628] // the rock, 14 m off the shore and clear of the pier; where it surfaces, 30 m further out
const SEA = 0, TOP = 0.44 // the water's level; the rock's top above it
const SHOWN = 700, SPOOK = 16, CALM = 40, PATIENCE = 6, SLIDE = 1.1, UNDER = 3 // m, m, m, s, s, s

const paint = (g, color, mottle = 0) => {
	g = g.toNonIndexed(); g.deleteAttribute('uv')
	const c = new THREE.Color(color), p = g.attributes.position, a = new Float32Array(p.count * 3)
	for (let i = 0; i < p.count; i += 3) { // by the face: a darker blotch here and there, and a paler belly
		const h = Math.sin(p.getX(i) * 91.7 + p.getY(i) * 47.3 + p.getZ(i) * 73.1) * 43758.5453, k = (h - Math.floor(h) < mottle ? 0.62 : 1) * (mottle && p.getY(i) < 0.12 ? 1.25 : 1)
		for (let j = 0; j < 3; j++) a.set([c.r * k, c.g * k, c.b * k], (i + j) * 3)
	}
	g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals()
	return g
}
const blob = (rx, ry, rz, x, y, z, color, mottle) => paint(new THREE.SphereGeometry(1, 12, 8).scale(rx, ry, rz).translate(x, y, z), color, mottle)
const box = (w, h, d, x, y, z, color, ry = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z), color)

// lying on y = 0, nose towards +z; about 1.4 m long
function seal() {
	const COAT = 0x8b908c, DARK = 0x4c504e, PALE = 0xb9b7ac, BLACK = 0x101010
	return mergeGeometries([
		blob(0.27, 0.21, 0.62, 0, 0.2, 0, COAT, 0.22), blob(0.15, 0.14, 0.17, 0, 0.31, 0.62, COAT, 0.15), blob(0.08, 0.07, 0.09, 0, 0.27, 0.77, PALE),
		blob(0.025, 0.02, 0.02, 0, 0.29, 0.86, BLACK), blob(0.025, 0.025, 0.02, -0.09, 0.36, 0.72, BLACK), blob(0.025, 0.025, 0.02, 0.09, 0.36, 0.72, BLACK), // nose, eyes
		box(0.24, 0.035, 0.13, -0.3, 0.05, 0.26, DARK, 0.5), box(0.24, 0.035, 0.13, 0.3, 0.05, 0.26, DARK, -0.5), // fore flippers
		box(0.11, 0.035, 0.3, -0.08, 0.1, -0.72, DARK, 0.25), box(0.11, 0.035, 0.3, 0.08, 0.1, -0.72, DARK, -0.25), // hind flippers
	])
}

// on(what): 'spooked' as it takes to the water, 'splash' each time it breaks the surface. update(cam, dt) once a frame
export function buildSeal(proj, on) {
	const group = new THREE.Group(); group.name = 'seal'
	const [rx, rz] = proj(...ROCK), [ox, oz] = proj(...OUT), sx = (ox - rx) / Math.hypot(ox - rx, oz - rz), sz = (oz - rz) / Math.hypot(ox - rx, oz - rz) // seaward
	const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3).scale(1.25, 0.4, 0.95), new THREE.MeshStandardMaterial({ color: 0x4f4b45, roughness: 0.95, flatShading: true }))
	rock.position.set(rx, SEA - 0.06, rz); rock.rotation.y = 0.5; rock.name = 'seal rock'
	const body = new THREE.Mesh(seal(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })); body.castShadow = true
	const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf2f7fa, transparent: true, depthWrite: false })); ring.visible = false
	group.add(rock, body, ring)
	terrainMode(group, 'off')
	const HOME = Math.atan2(-sz, sx) // lying across the rock, side on to the shore
	let state = 'bask', t = 0, clock = 0, alone = 0, rip = 9
	const ripple = (x, z) => { ring.position.set(x, SEA + 0.04, z); rip = 0; on?.('splash') }
	function update(cam, dt) {
		const far = Math.hypot(cam.x - rx, cam.z - rz)
		group.visible = far < SHOWN
		if (!group.visible) return
		clock += dt; t += dt
		const near = far < SPOOK && cam.y < SEA + 30
		if (state === 'bask') {
			body.visible = true
			body.position.set(rx, SEA + TOP, rz); body.rotation.set(Math.sin(clock * 0.31) > 0.93 ? -0.12 : 0, HOME, 0) // a look round now and then
			body.scale.set(1, 1 + 0.035 * Math.sin(clock * 1.6), 1) // breathing
			if (near) { state = 'slide'; t = 0; on?.('spooked') }
		} else if (state === 'slide') { // off the rock nose first
			const k = Math.min(t / SLIDE, 1), e = k * k
			body.rotation.set(0.9 * e, Math.atan2(sx, sz), 0); body.position.set(rx + sx * 2.6 * e, SEA + TOP - (TOP + 0.7) * e, rz + sz * 2.6 * e)
			if (k === 1) { state = 'under'; t = 0; body.visible = false; ripple(rx + sx * 2.6, rz + sz * 2.6) }
		} else if (state === 'under') {
			if (t > UNDER) { state = 'watch'; t = 0; alone = 0; body.visible = true; ripple(ox, oz) }
		} else if (state === 'watch') { // upright in the water, only its head out, turned to whoever is there
			body.position.set(ox, SEA - 0.52 + 0.05 * Math.sin(clock * 1.9), oz); body.rotation.set(-1.25, Math.atan2(cam.x - ox, cam.z - oz), 0, 'YXZ'); body.scale.setScalar(1)
			alone = far > CALM ? alone + dt : 0
			if (alone > PATIENCE) { state = 'home'; t = 0; body.visible = false; ripple(ox, oz) }
		} else if (t > UNDER) { state = 'bask'; t = 0; ripple(rx + sx * 1.8, rz + sz * 1.8) } // 'home': under again, then up onto the rock
		if (rip < 1.6) { rip += dt; const k = rip / 1.6; ring.visible = true; ring.scale.setScalar(0.4 + 3.2 * k); ring.material.opacity = 0.7 * (1 - k) } else ring.visible = false
	}
	return { group, update, get state() { return state } }
}
