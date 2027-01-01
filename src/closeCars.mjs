// The cars nearest the camera, drawn with zhiguli.mjs' street shape in place of the toys of parkedCars.mjs: those in the
// traffic, the parked ones, and the ones knocked loose. The rest of the street keeps its light shapes.
import * as THREE from 'three'
import { carMaterial } from './parkedCars.mjs?v=30'
import { streetCar } from './zhiguli.mjs?v=1'

const REACH = 42, MOST = 26, AGAIN = 0.4 // m, of each kind, s between looks round the parked ones

// parked: buildParkedCars(); ground(x, z); world(): the playWorld once there is one (it knows which cars are taken)
export function createCloseCars({ parked, ground, spotsBy, gone }) {
	const group = new THREE.Group(), material = carMaterial(), n = [0, 0, 0]
	group.name = 'close cars'
	let meshes = null, here = new Set(), wait = 0
	const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), c = new THREE.Color()
	function build() {
		meshes = [0, 1, 2].map(k => { const m = new THREE.InstancedMesh(streetCar(k), material, MOST); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, c.setHex(0xffffff)); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; group.add(m); return m })
	}
	// y: over the ground, as the terrain lifts each by its origin
	function add(kind, x, y, z, yaw, col) {
		if (n[kind] >= MOST) return false
		const m = meshes[kind], j = n[kind]++
		m.setMatrixAt(j, m4.compose(v.set(x, y, z), q.setFromEuler(e.set(0, yaw, 0)), one)); m.setColorAt(j, c.setHex(col))
		return true
	}
	let cam = null
	return {
		group,
		// before the traffic draws: on: near enough the ground for it to matter
		begin(dt, camera, loose, on) {
			cam = on ? camera : null
			if (on && !meshes) build()
			if (!meshes) return
			n.fill(0)
			for (const l of loose) if (on && Math.hypot(l.body.x - cam.x, l.body.z - cam.z) < 400) add(l.kind, l.body.x, l.y - ground(l.body.x, l.body.z), l.body.z, Math.atan2(l.body.fx, l.body.fz), l.col)
			if ((wait -= dt) < 0) {
				wait = AGAIN
				const next = new Set(on ? spotsBy(cam.x, cam.z, REACH).filter(i => Math.hypot(parked.spots[i][0] - cam.x, parked.spots[i][1] - cam.z) < REACH) : []), full = [0, 0, 0]
				for (const i of next) if (++full[parked.spots[i][3]] > MOST - 8) next.delete(i)
				for (const i of here) if (!next.has(i) && !gone(i)) parked.show(i, true)
				for (const i of next) if (!here.has(i)) parked.show(i, false)
				here = next
			}
			for (const i of here) if (!gone(i)) { const [x, z, h, k] = parked.spots[i]; add(k, x, 0.3, z, h, parked.colour(i)) }
		},
		// a car of the traffic: true if drawn here
		finer: p => !!cam && Math.hypot(p.x - cam.x, p.z - cam.z) < REACH && add(p.kind, p.x, 0.3 + p.h, p.z, Math.atan2(p.dx, p.dz), p.col),
		end() { if (meshes) meshes.forEach((m, k) => { m.count = n[k]; m.visible = n[k] > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true }) },
	}
}
