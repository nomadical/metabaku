// The Old City's stairs (OSM highway=steps): broad treads of limestone set level into the lane, one for every
// RISE metres the ground falls, so a gentle flight has deep treads. How many steps each really has is not mapped.
// lines: [[lon, lat], ...] each; ground(x, z): the terrain. Placed at absolute heights (terrainMode 'off').
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { terrainMode } from './terrain.mjs?v=11'

const RISE = 0.16, WIDTH = 2.4, OVER = 0.2, DEEP = 0.7 // OVER: above the lane's own paving (streetsCore PATH_Y)

export function oldCitySteps(lines, proj, ground) {
	const treads = []
	for (const line of lines) {
		const P = line.map(p => proj(...p))
		for (let i = 0; i < P.length - 1; i++) {
			const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L
			if (L < 0.3) continue
			const at = s => ground(ax + ux * s, az + uz * s)
			for (let s = 0; s < L;) {
				let e = s, lo = at(s), hi = lo
				while (e < L) { const n = Math.min(L, e + 0.1), g = at(n); if (Math.max(hi, g) - Math.min(lo, g) > RISE && e > s) break; lo = Math.min(lo, g); hi = Math.max(hi, g); e = n }
				const m = (s + e) / 2, g = new THREE.BoxGeometry(e - s, DEEP, WIDTH)
				g.rotateY(-Math.atan2(uz, ux))
				g.translate(ax + ux * m, hi + OVER - DEEP / 2, az + uz * m)
				treads.push(g)
				s = e
			}
		}
	}
	if (!treads.length) return null
	const mesh = new THREE.Mesh(mergeGeometries(treads), new THREE.MeshStandardMaterial({ color: 0xa89b80, roughness: 0.95, envMapIntensity: 0.3 }))
	mesh.castShadow = mesh.receiveShadow = true
	terrainMode(mesh, 'off')
	return mesh
}
