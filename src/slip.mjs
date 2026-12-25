// A watermelon rind on the pavement at Kiçik Qala 8 in the Old City, where «Бриллиантовая рука» (1968) was shot:
// its Istanbul was Baku, and here, by the chemist's, the hero slips and falls ("Чёрт побери!"). Whoever walks
// over the rind goes down too (walk.mjs' slip). The spot: OSM's node for the place (n4161318789), moved out of
// the house into the open before it, clear of the cars parked along the wall.
import * as THREE from 'three'
import { terrainMode } from './terrain.mjs?v=10'

export const SLIP_AT = [49.8332364, 40.3640506]
const REACH = 0.45, REARM = 3 // m: trodden on within REACH; ready again once REARM away

// onSlip(): called when someone went down. update(cam, walk) once a frame while on foot
export function buildSlip(proj, ground, onSlip) {
	const [x, z] = proj(SLIP_AT[0], SLIP_AT[1])
	// a slice's rind lying on its back: green outside, pale inside, a line of red left along it
	const arc = (r, len, color) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 14, 1, true, -1.1, 2.2).rotateZ(Math.PI / 2).rotateX(Math.PI / 2),
		new THREE.MeshStandardMaterial({ color, roughness: 0.6, side: THREE.DoubleSide }))
	const rind = new THREE.Group()
	rind.add(arc(0.15, 0.05, 0x2f6b2a), arc(0.142, 0.046, 0xe9efc9), arc(0.136, 0.02, 0xd8413a))
	rind.name = 'watermelon rind'
	rind.position.set(x, ground(x, z) + 0.38, z) // on the asphalt, laid a hand over the bare ground (streetsCore.mjs' ROAD_Y)
	rind.rotation.y = 0.7
	rind.traverse(o => { o.castShadow = true })
	terrainMode(rind, 'off')
	let armed = true
	function update(cam, walk) {
		const d = Math.hypot(cam.x - x, cam.z - z)
		if (d > REARM) armed = true
		else if (armed && d < REACH && walk.grounded && walk.speed > 1 && walk.slip()) { armed = false; onSlip?.() }
	}
	return { rind, update, at: [x, z] }
}
