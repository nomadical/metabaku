// The Bibi-Heybat Mosque (the Old City's Juma Mosque: jumaMosque.mjs, Taza Pir: statelyHalls.mjs), from Wikimedia Commons photos and Esri
// aerial imagery (reference only), built on the Heydar Mosque's parts (ribbed dome on a drum, minaret, arched portal):
// - Bibi-Heybat (rebuilt 1998-2008): not mapped as a building; the hall traced on the aerial imagery, three
//   fluted domes in a row along it, two minarets at the ends of the facade facing the plaza, a tall portal.
import * as THREE from 'three'
import { Mesher, material } from './stadiumMall.mjs?v=16'
import { orientedBox } from './footprint.mjs?v=1'
import { STONE, TRIM, LIT, lathe, dome, minaret, portal } from './heydarMosque.mjs?v=12'

const ring = (r, proj) => r.slice(0, -1).map(([lon, lat]) => proj(lon, lat))
const centre = P => P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0])

// a hall on an outline: walls with a stone window grid, cornice, flat roof, merlons along the edge
function hall(m, P, H, { merlons = true, col = STONE } = {}) {
	m.wall(P, 0, H, col, { k: 5, em: LIT }, true)
	m.wall(P, H, H + 0.6, TRIM, { em: LIT }, true)
	const tris = THREE.ShapeUtils.triangulateShape(P.map(([x, z]) => new THREE.Vector2(x, z)), [])
	for (const [a, b, c] of tris) m.tri([P[a][0], H + 0.6, P[a][1]], [P[b][0], H + 0.6, P[b][1]], [P[c][0], H + 0.6, P[c][1]], TRIM, { face: 1 })
	if (!merlons) return
	const C = centre(P)
	for (let i = 0; i < P.length; i++) {
		const p = P[i], q = P[(i + 1) % P.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L
		// inward normal: towards the centre
		let nx = -uz, nz = ux
		if ((C[0] - p[0]) * nx + (C[1] - p[1]) * nz < 0) { nx = -nx; nz = -nz }
		for (let s = 1; s + 0.8 < L; s += 2.4) {
			const a = [p[0] + ux * s, p[1] + uz * s]
			m.prism([a, [a[0] + ux * 0.9, a[1] + uz * 0.9], [a[0] + ux * 0.9 + nx * 0.5, a[1] + uz * 0.9 + nz * 0.5], [a[0] + nx * 0.5, a[1] + nz * 0.5]], H + 0.6, H + 1.7, TRIM, { em: LIT })
		}
	}
}
export function bibiHeybat(spec, proj, uNight) {
	const m = new Mesher(), P = ring(spec.ring, proj), box = orientedBox(P), C = [box.cx, box.cz]
	hall(m, P, spec.hallH)
	for (const [lon, lat, r, top] of spec.domes) {
		const D = proj(lon, lat)
		dome(m, D, r, spec.hallH, spec.hallH + r * 0.7, top - spec.hallH - r * 0.7 - 0.9 - r * 0.34, { ribs: 28 })
	}
	const ang = Math.atan2(box.uz, box.ux)
	for (const [lon, lat, h] of spec.minarets) minaret(m, proj(lon, lat), ang, h, spec.hallH)
	portal(m, C, P, box, proj(...spec.front), spec.portal, { W: 6, Dp: 2.5, aw: 3.8, steps: 4 })
	return m.mesh(material(uNight))
}
