// The Old City's cats: a few of them sitting where people pass (on the parapet by the Maiden Tower's door, at the
// foot of its stairs, by the rind at Kiçik Qala). A cat watches whoever comes near, and miaows at a walker who
// comes right up to it. Box figures like the people; each its own coat.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { terrainMode } from './terrain.mjs?v=11'

const WATCH = 9, NEAR = 2.2, REARM = 5, SHOWN = 250 // m

// sitting, 0.42 m to the ears, facing +z; coat: [body, chest and paws, tail tip]
function cat([coat, chest, tip]) {
	const part = (g, color) => { g = g.toNonIndexed(); g.deleteAttribute('uv'); const c = new THREE.Color(color), n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3)); return g }
	const box = (w, h, d, x, y, z, color, rx = 0) => part(new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y + h / 2, z), color)
	const ear = x => part(new THREE.ConeGeometry(0.035, 0.07, 4).translate(x, 0.44, 0.1), coat)
	return mergeGeometries([
		box(0.19, 0.2, 0.26, 0, 0, -0.03, coat), box(0.16, 0.2, 0.15, 0, 0.1, 0.03, coat, -0.35), // haunches, back
		box(0.1, 0.16, 0.03, 0, 0.1, 0.115, chest), // chest
		box(0.045, 0.2, 0.05, -0.05, 0, 0.1, chest), box(0.045, 0.2, 0.05, 0.05, 0, 0.1, chest), // forelegs
		box(0.15, 0.13, 0.13, 0, 0.28, 0.1, coat), box(0.07, 0.05, 0.03, 0, 0.285, 0.17, chest), // head, muzzle
		ear(-0.047), ear(0.047),
		box(0.025, 0.03, 0.01, -0.04, 0.345, 0.166, 0x9fd65a), box(0.025, 0.03, 0.01, 0.04, 0.345, 0.166, 0x9fd65a), // eyes
		box(0.035, 0.035, 0.2, 0.1, 0, -0.2, coat), box(0.035, 0.035, 0.08, 0.1, 0, -0.33, tip), // tail along the ground
	])
}
const COATS = [[0xc9772e, 0xf0e6d6, 0xf0e6d6], [0x6f6f72, 0x6f6f72, 0x3c3c40], [0x17171a, 0xf2f2f2, 0x17171a]] // ginger, grey, black and white

// spots: [{ x, y, z }] in the scene; onMiaow(i): cat i spoke. update(cam, dt, onFoot) once a frame
export function buildCats(spots, onMiaow) {
	const group = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })
	group.name = 'cats'
	const cats = spots.map((s, i) => {
		const m = new THREE.Mesh(cat(COATS[i % COATS.length]), mat)
		m.position.set(s.x, s.y, s.z); m.rotation.y = s.turn ?? i * 2.1
		m.castShadow = true
		group.add(m)
		return { m, armed: true }
	})
	terrainMode(group, 'off')
	function update(cam, dt, onFoot) {
		cats.forEach((c, i) => {
			const dx = cam.x - c.m.position.x, dz = cam.z - c.m.position.z, d = Math.hypot(dx, dz, cam.y - c.m.position.y)
			c.m.visible = d < SHOWN
			if (d > REARM) c.armed = true
			if (d > WATCH) return
			let turn = Math.atan2(dx, dz) - c.m.rotation.y // its eyes follow
			turn = Math.atan2(Math.sin(turn), Math.cos(turn))
			c.m.rotation.y += turn * Math.min(1, dt * 3)
			if (onFoot && c.armed && d < NEAR) { c.armed = false; onMiaow?.(i) }
		})
	}
	return { group, update }
}
