// The məhəllə's tır-tır: an old moped with a crate on the back, puttering up and down Novruzov qardaşları
// street at Papanin (OSM w178592461) past the nard table, turning round at each end. Every neighbourhood has
// one, heard before it is seen. The moped and its rider are ours: box figures, nobody in particular.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { terrainMode } from './terrain.mjs?v=12'

const WAY = [[49.828768, 40.397779], [49.828452, 40.398676], [49.828436, 40.398728], [49.828389, 40.398927], [49.828377, 40.39901], [49.828174, 40.399638], [49.827774, 40.400635]]
const SPEED = 5.5, LANE = 1.3, ENDS = 14, TURN = 2.2 // m/s; m right of the centre line; m kept clear of each end; s to turn round
const ROAD = 0.24, SHOWN = 400, HEARD = 70, NEAR = 7, REARM = 40 // m

const paint = (g, color) => { g = g.toNonIndexed(); g.deleteAttribute('uv'); const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }
const box = (w, h, d, x, y, z, color, rx = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), color)
const wheel = z => paint(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 14).rotateZ(Math.PI / 2).translate(0, 0.24, z), 0x151515)

// faces +z; wheels on y = 0
function moped() {
	const body = 0x3f7f8c, steel = 0x8a8d90, coat = 0x4a4f3c, skin = 0xc79a74
	return mergeGeometries([
		wheel(0.55), wheel(-0.5),
		box(0.05, 0.62, 0.05, 0, 0.55, 0.47, steel, -0.35), box(0.5, 0.04, 0.04, 0, 0.88, 0.37, steel), box(0.1, 0.1, 0.06, 0, 0.8, 0.44, 0xe8e2c0), // fork, bars, lamp
		box(0.14, 0.16, 0.5, 0, 0.6, 0.12, body), box(0.2, 0.2, 0.26, 0, 0.36, 0, 0x2b2b2b), box(0.05, 0.05, 0.6, 0.12, 0.26, -0.3, steel), // tank, engine, exhaust
		box(0.22, 0.07, 0.42, 0, 0.72, -0.25, 0x1e1a18), box(0.16, 0.03, 0.4, 0, 0.5, -0.5, body), // seat, mudguard
		box(0.4, 0.26, 0.32, 0, 0.9, -0.66, 0x9a6b3a), box(0.34, 0.08, 0.26, 0, 1.06, -0.66, 0x4f8a3a), // crate, greens in it
		box(0.3, 0.5, 0.22, 0, 1.08, -0.2, coat, 0.2), box(0.2, 0.2, 0.2, 0, 1.46, -0.1, skin), box(0.24, 0.07, 0.26, 0, 1.59, -0.1, 0x2a2a2e), box(0.2, 0.02, 0.1, 0, 1.56, 0.06, 0x2a2a2e), // rider, head, flat cap and its peak
		box(0.08, 0.08, 0.5, -0.19, 1.1, 0.12, coat, -0.45), box(0.08, 0.08, 0.5, 0.19, 1.1, 0.12, coat, -0.45), // arms to the bars
		box(0.1, 0.42, 0.12, -0.15, 0.58, -0.05, 0x33343a, -0.5), box(0.1, 0.42, 0.12, 0.15, 0.58, -0.05, 0x33343a, -0.5), // legs
	])
}

// onPass(): it went by someone on foot. update(cam, dt, onFoot) once a frame → how loud it is heard (0–1)
export function buildTirtir(proj, ground, onPass) {
	const P = WAY.map(q => proj(q[0], q[1])), cum = [0]
	for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
	const LEN = cum[cum.length - 1] - 2 * ENDS
	const mesh = new THREE.Mesh(moped(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }))
	mesh.name = 'tirtir'; mesh.castShadow = true
	terrainMode(mesh, 'off')
	const at = s => { // the way's centre line s metres along → [x, z, dx, dz]
		let i = 1; while (i < cum.length - 1 && cum[i] < s) i++
		const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1]), dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], l = Math.hypot(dx, dz)
		return [P[i - 1][0] + dx * t, P[i - 1][1] + dz * t, dx / l, dz / l]
	}
	let s = LEN * 0.3, dir = 1, turn = 0, clock = 0, armed = true // turn: seconds left of turning round at an end
	function update(cam, dt, onFoot) {
		clock += dt
		if (turn > 0) { turn -= dt; if (turn <= 0) dir = -dir }
		else { s += dir * SPEED * dt; if (s > LEN || s < 0) { s = Math.min(Math.max(s, 0), LEN); turn = TURN } }
		const [cx, cz, dx, dz] = at(s + ENDS)
		// across the street while turning: from this side's lane round to the other's
		const k = turn > 0 ? Math.cos(Math.PI * (1 - turn / TURN)) : 1, side = LANE * dir * k
		const x = cx - dz * side, z = cz + dx * side
		const head = Math.atan2(dx * dir, dz * dir) + (turn > 0 ? -Math.PI * (1 - turn / TURN) : 0)
		mesh.position.set(x, ground(x, z) + ROAD + Math.abs(Math.sin(clock * 31)) * 0.008, z) // it shakes
		mesh.rotation.set(0, head, Math.sin(clock * 2.3) * 0.03 + (turn > 0 ? 0.18 : 0))
		const d = Math.hypot(cam.x - x, cam.z - z, cam.y - mesh.position.y)
		mesh.visible = d < SHOWN
		if (d > REARM) armed = true
		else if (onFoot && armed && d < NEAR) { armed = false; onPass?.() }
		return d < HEARD ? (1 - d / HEARD) ** 2 : 0
	}
	return { mesh, update }
}
