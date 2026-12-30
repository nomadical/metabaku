// Moving traffic: private cars and taxis on the OSM road network around the camera. Each car keeps to a
// lane on its side of the road (traffic keeps right), follows the car or bus ahead, waits at red lights
// (signals.mjs phases, the same clock the buses obey) and for people at zebras, gives way at junctions and turns through them on a
// curve: trafficSim.mjs. Main roads carry most of them, residential streets few, and fewer still at night (a
// daily curve). Cars live within RADIUS of the camera: one that falls behind is placed again ahead. Headlights
// and tail lights at night. Models are the parked cars' (parkedCars.mjs); the taxis are yellow
// saloons, as in the 1990s.
import { inView } from './viewSieve.mjs?v=1'
import * as THREE from 'three'
import { carGeometry, carMaterial, PAINT as CAR_PAINT } from './parkedCars.mjs?v=27'
import { lanesOf, travelHwOf, medianLimits } from './streetsCore.mjs?v=8'
import { CYCLE, GREEN, AMBER } from './signalsCore.mjs?v=8'
import { createTraffic } from './trafficSim.mjs?v=5'

const TAXI = 0xf2b21f
const PAINT = [...CAR_PAINT, [TAXI, 9]]
const PAINT_SUM = PAINT.reduce((a, p) => a + p[1], 0)

export function buildTraffic(roadsDoc, proj, { elev = null, signalNodes = null, ground = () => 0, capacity = 1600, radius = 1400 } = {}) {
	const sim = createTraffic(roadsDoc.roads, proj, { lanesOf, travelHwOf, medianLimits, elev, signalNodes, zebraNodes: roadsDoc.crossings || [], tunnels: roadsDoc.tunnels || [], cycle: { CYCLE, GREEN, AMBER }, capacity, radius })
	const cars = sim.cars
	let seed = 11
	const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
	for (const c of cars) {
		let r = rnd() * PAINT_SUM
		c.col = PAINT[0][0]
		for (const [col, wt] of PAINT) { if ((r -= wt) < 0) { c.col = col; break } }
		c.kind = c.col === TAXI ? 0 : rnd() < 0.5 ? 0 : rnd() < 0.55 ? 1 : 2
	}

	// ---- drawing ----
	const group = new THREE.Group()
	group.name = 'traffic'
	const material = carMaterial()
	const PLAIN = 350 // m: beyond it a car is a few pixels, and drawn as two boxes like the parked ones
	const meshes = [0, 1, 2, 3, 4, 5].map(k => {
		const m = new THREE.InstancedMesh(carGeometry(k % 3, k > 2), material, capacity)
		m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
		m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true
		group.add(m)
		return m
	})
	// lamps: two heads, two tails per car, as additive points
	const lp = new Float32Array(capacity * 4 * 3), lc = new Float32Array(capacity * 4 * 3)
	const lg = new THREE.BufferGeometry()
	lg.setAttribute('position', new THREE.BufferAttribute(lp, 3).setUsage(THREE.DynamicDrawUsage))
	lg.setAttribute('color', new THREE.BufferAttribute(lc, 3).setUsage(THREE.DynamicDrawUsage))
	const lampMat = new THREE.ShaderMaterial({
		uniforms: { uNight: { value: 0 }, uScale: { value: 400 } },
		vertexShader: `
			#include <common>
			#include <logdepthbuf_pars_vertex>
			attribute vec3 color; varying vec3 vCol; uniform float uScale;
			void main() {
				vCol = color;
				vec4 mv = modelViewMatrix * vec4(position, 1.0);
				gl_Position = projectionMatrix * mv;
				gl_PointSize = max(1.6 * uScale / -mv.z, 1.4);
				#include <logdepthbuf_vertex>
			}`,
		fragmentShader: `
			#include <common>
			#include <logdepthbuf_pars_fragment>
			uniform float uNight; varying vec3 vCol;
			void main() {
				#include <logdepthbuf_fragment>
				float d = length(gl_PointCoord - 0.5) * 2.0;
				float a = smoothstep(1.0, 0.0, d); a *= a;
				gl_FragColor = vec4(vCol * (a * 1.2 + smoothstep(0.3, 0.0, d) * 2.0) * uNight, 1.0);
			}`,
		transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
	})
	const lamps = new THREE.Points(lg, lampMat)
	lamps.frustumCulled = false; lamps.renderOrder = 2
	group.add(lamps)

	const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), colr = new THREE.Color()

	// buses: see trafficSim's update
	function update(dt, { cam, sig, hour, night, viewportHeight, fwd, buses, finer = null, player = null }) {
		sim.update(dt, { cam, sig, hour, fwd, buses, player })
		// draw
		const n = [0, 0, 0, 0, 0, 0]
		let nl = 0, total = 0
		for (const c of cars) {
			if (!c.on || c.under) continue // in a tunnel: on its way, unseen
			const p = c // trafficSim keeps each car's place and heading on it
			const y = 0.3 + p.h
			if (!finer?.(c)) { // closeCars.mjs draws those close by
			total++
			const gy = ground(p.x, p.z) + y; if (!inView.sees(p.x, gy, p.z, 4)) continue // its lamps are out of sight with it
			const k = c.kind + (Math.hypot(p.x - cam.x, gy - cam.y, p.z - cam.z) > PLAIN ? 3 : 0), mesh = meshes[k], j = n[k]++
			mesh.setMatrixAt(j, m4.compose(v3.set(p.x, y, p.z), q.setFromAxisAngle(up, Math.atan2(p.dx, p.dz)), one))
			mesh.setColorAt(j, colr.setHex(c.col))
			}
			if (night > 0.02) {
				const g = ground(p.x, p.z) + y + 0.72, rx = p.dz * 0.62, rz = -p.dx * 0.62
				const braking = c.v < c.vmax * 0.5 ? 1.6 : 1
				for (const [along, s, cr, cg, cb] of [[2.08, 1, 1.7, 1.4, 0.85], [2.08, -1, 1.7, 1.4, 0.85], [-2.08, 1, 1.1 * braking, 0.06, 0.03], [-2.08, -1, 1.1 * braking, 0.06, 0.03]]) {
					lp[nl * 3] = p.x + p.dx * along + rx * s; lp[nl * 3 + 1] = g; lp[nl * 3 + 2] = p.z + p.dz * along + rz * s
					lc[nl * 3] = cr; lc[nl * 3 + 1] = cg; lc[nl * 3 + 2] = cb; nl++
				}
			}
		}
		meshes.forEach((m, k) => { m.count = n[k]; m.visible = n[k] > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true })
		lg.setDrawRange(0, nl)
		lg.attributes.position.needsUpdate = true; lg.attributes.color.needsUpdate = true
		lampMat.uniforms.uNight.value = night; lampMat.uniforms.uScale.value = viewportHeight / 2
		lamps.visible = night > 0.02
		return total
	}
	return { group, sim, update, get count() { return cars.reduce((a, c) => a + c.on, 0) } }
}
