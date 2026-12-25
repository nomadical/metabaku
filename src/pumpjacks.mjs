// Nodding donkeys at Bibiheybət: pumpjacks on the open ground between the Salyan road and the bay, north of the
// mosque, where the field still pumps. Each one works: the crank turns, the pitman arms pull the walking beam's
// tail, the horsehead nods and the rod goes down the well. A few stand idle, as some always do.
// The spots are free ground picked clear of the mapped buildings, roads and the coastline.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { terrainMode } from './terrain.mjs?v=12'

const SPOTS = [
	[49.822337, 40.309977], [49.822707, 40.310237], [49.822493, 40.310478], [49.822126, 40.310649], [49.821754, 40.310752],
	[49.822378, 40.310943], [49.822069, 40.311144], [49.822141, 40.312432], [49.821954, 40.313738], [49.821784, 40.314021],
	[49.822104, 40.314191], [49.822626, 40.314395], [49.823245, 40.314433], [49.821714, 40.314525], [49.822958, 40.314643],
]
const PIVOT = 4, TAIL = -2.6, HEAD = 3.15, SHAFT_Y = 1.35, CRANK = 0.9, WELL_Z = 3.42, WELL_Y = 0.9 // m, in a pumpjack's own frame (horsehead towards +z)
const SHOWN = 2500, WORKING = 1200, NEAR = 40, REARM = 300 // m

const paint = (g, color) => { g = g.toNonIndexed(); g.deleteAttribute('uv'); const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }
const box = (w, h, d, x, y, z, color, rx = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), color)

const GREEN = 0x2f4a3a, DARK = 0x1d1f21, RUST = 0x7a3b22, STEEL = 0x74787a, CONCRETE = 0x8d8a82
// what stands still: the skid on its pad, the samson post, the gearbox and its motor, the wellhead
function frame() {
	const lean = Math.atan(1.1 / PIVOT), leg = Math.hypot(PIVOT, 1.1), parts = [
		box(2.4, 0.5, 8.4, 0, -0.05, -0.5, CONCRETE), box(1.6, 0.22, 7.4, 0, 0.31, -0.6, DARK),
		box(1.3, 0.3, 0.5, 0, PIVOT - 0.1, 0, DARK), // the saddle bearing
		box(1.0, 1.1, 1.2, 0, 0.95, TAIL, GREEN), box(1.5, 0.16, 0.16, 0, SHAFT_Y, TAIL, STEEL), // gearbox, crankshaft
		box(0.6, 0.6, 0.8, 0, 0.72, -3.8, RUST), box(0.08, 0.5, 1.2, 0.56, 0.9, -3.2, DARK), // motor, belt guard
		paint(new THREE.CylinderGeometry(0.16, 0.2, WELL_Y, 10).translate(0, WELL_Y / 2, WELL_Z), RUST), box(0.9, 0.14, 0.14, 0.3, 0.55, WELL_Z, RUST), // wellhead, flow line
	]
	for (const x of [-0.5, 0.5]) for (const s of [-1, 1]) parts.push(box(0.2, leg, 0.2, x, PIVOT / 2, s * 0.55, GREEN, -s * lean)) // the legs meet at the bearing
	return mergeGeometries(parts)
}
// about the saddle bearing: the walking beam and its horsehead
const beam = () => mergeGeometries([
	box(0.3, 0.38, HEAD - TAIL, 0, 0.2, (HEAD + TAIL) / 2, GREEN), box(1.5, 0.2, 0.2, 0, 0.2, TAIL, DARK),
	box(0.34, 1.5, 0.5, 0, -0.3, HEAD + 0.1, RUST), box(0.34, 0.5, 0.3, 0, -0.1, HEAD + 0.42, RUST),
])
// about the crankshaft, the pin towards +z: two crank arms and their counterweights
const crank = () => mergeGeometries([-0.72, 0.72].flatMap(x => [box(0.12, 0.3, 1.5, x, 0, 0.45, DARK), box(0.2, 0.95, 0.75, x * 1.12, 0, -0.55, RUST)]))
// one metre up from the crank pins: the pitman arms, stretched to the beam's tail each frame
const pitman = () => mergeGeometries([-0.72, 0.72].map(x => box(0.09, 1, 0.09, x, 0.5, 0, STEEL)))
const rod = () => box(0.05, 1, 0.05, 0, 0.5, 0, STEEL)

// onNear(): someone has come up to the field. update(cam, dt) once a frame
export function buildPumpjacks(proj, ground, onNear) {
	const group = new THREE.Group(); group.name = 'pumpjacks'
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.1 }), n = SPOTS.length
	const inst = g => { const m = new THREE.InstancedMesh(g, mat, n); m.castShadow = true; m.frustumCulled = false; group.add(m); return m }
	const mFrame = inst(frame()), mBeam = inst(beam()), mCrank = inst(crank()), mPit = inst(pitman()), mRod = inst(rod())
	const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }
	const jacks = SPOTS.map((q, i) => {
		const [x, z] = proj(q[0], q[1])
		// the pad sits on the lowest ground under it
		let y = Infinity; for (const [u, v] of [[0, 0], [3, 3], [-3, 3], [3, -3], [-3, -3]]) y = Math.min(y, ground(x + u, z + v))
		const base = new THREE.Matrix4().makeRotationY(rnd(i) * Math.PI * 2).setPosition(x, y + 0.3, z)
		mFrame.setMatrixAt(i, base)
		return { base, x, z, a: rnd(i + 40) * Math.PI * 2, w: i % 5 === 3 ? 0 : 0.7 + rnd(i + 80) * 0.45 } // rad, rad/s (one in five idle)
	})
	const cx = jacks.reduce((s, j) => s + j.x, 0) / n, cz = jacks.reduce((s, j) => s + j.z, 0) / n
	const M = new THREE.Matrix4(), R = new THREE.Matrix4(), S = new THREE.Matrix4()
	const pose = () => jacks.forEach((j, i) => {
		const phi = Math.asin(CRANK * Math.sin(j.a) / -TAIL), sp = Math.sin(phi), cp = Math.cos(phi) // the beam's tilt, its tail following the crank pin
		mBeam.setMatrixAt(i, M.copy(j.base).multiply(R.makeRotationX(phi).setPosition(0, PIVOT, 0)))
		mCrank.setMatrixAt(i, M.copy(j.base).multiply(R.makeRotationX(-j.a).setPosition(0, SHAFT_Y, TAIL)))
		const py = SHAFT_Y + CRANK * Math.sin(j.a), pz = TAIL + CRANK * Math.cos(j.a), ty = PIVOT - TAIL * sp + 0.2 * cp, tz = TAIL * cp + 0.2 * sp
		mPit.setMatrixAt(i, M.copy(j.base).multiply(R.makeRotationX(Math.atan2(tz - pz, ty - py)).setPosition(0, py, pz)).multiply(S.makeScale(1, Math.hypot(ty - py, tz - pz), 1)))
		const top = PIVOT - HEAD * sp - 0.9 * cp // the horsehead's lower end
		mRod.setMatrixAt(i, M.copy(j.base).multiply(R.makeTranslation(0, WELL_Y, WELL_Z)).multiply(S.makeScale(1, Math.max(top - WELL_Y, 0.1), 1)))
	})
	pose()
	for (const m of [mFrame, mBeam, mCrank, mPit, mRod]) { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere() }
	terrainMode(group, 'off')
	let armed = true
	function update(cam, dt) {
		const far = Math.hypot(cam.x - cx, cam.z - cz)
		group.visible = far < SHOWN
		if (far > WORKING) { if (far > REARM + WORKING) armed = true; return }
		for (const j of jacks) j.a += j.w * dt
		pose()
		for (const m of [mBeam, mCrank, mPit, mRod]) m.instanceMatrix.needsUpdate = true
		let d = Infinity; for (const j of jacks) d = Math.min(d, Math.hypot(cam.x - j.x, cam.z - j.z))
		if (d > REARM) armed = true
		else if (armed && d < NEAR && cam.y < 80) { armed = false; onNear?.() }
	}
	return { group, update, jacks }
}
