// The fire sights on the Absheron side of the map:
// - Ateşgah, the fire temple at Suraxanı (17th-18th c.): a pentagon of one-storey limestone cells round a
//   courtyard, the gate with its upper room (balakhana) on the west, and in the middle the altar, a square
//   open pavilion under a small dome with fires in its four corner chimneys and on the hearth beneath.
//   The courtyard is OSM (w218848941, ODbL); the ring of cells, the gate and the altar's place are traced on
//   Esri aerial imagery (reference only), forms from photos, approximate.
// - Yanar Dağ, the burning hillside: yanarDag.mjs.
import * as THREE from 'three'
import { wear } from './surfaceScan.mjs?v=2'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { yanarDag } from './yanarDag.mjs?v=7'
import { NOISE } from './surfaceDetail.mjs?v=28'

// courtyard: OSM's ring without the little notch of the gate passage
const COURT = [[50.0087492, 40.4156705], [50.0087939, 40.4153589], [50.0086575, 40.4152688], [50.0083005, 40.4155097], [50.0084288, 40.4156315]]
const CELLS_W = 8.5, CELLS_H = 4.4
const ALTAR = [50.008564, 40.4155546], GATE = [50.0083387, 40.415575]

const area = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1] } return a / 2 }
// polygon pushed out by d metres (mitred corners)
function offset(P, d) {
	const s = area(P) > 0 ? 1 : -1, n = P.length
	const nrm = i => { const p = P[i], q = P[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [s * (q[1] - p[1]) / l, -s * (q[0] - p[0]) / l] }
	return P.map((p, i) => {
		const a = nrm((i - 1 + n) % n), b = nrm(i), m = [a[0] + b[0], a[1] + b[1]], k = d / (1 + a[0] * b[0] + a[1] * b[1])
		return [p[0] + m[0] * k, p[1] + m[1] * k]
	})
}
const shapeOf = P => new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z)))
const prism = (shape, y0, h) => new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 16 }).rotateX(-Math.PI / 2).translate(0, y0, 0)
const box = (w, h, d, x, y, z, ry = 0) => new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y + h / 2, z)
const clean = g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g }
export const inPoly = ([x, y], P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) s = !s } return s }

// Absheron limestone in courses; with uC set, the walls facing it (into the courtyard) get the cells' arched doors
function limestone(centre, floorY = 0) {
	const mat = wear(new THREE.MeshStandardMaterial({ color: 0xc4ad84, roughness: 0.92 }), 'limestone')
	mat.onBeforeCompile = sh => {
		sh.uniforms.uC = { value: new THREE.Vector2(...(centre || [1e9, 1e9])) }
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', '#include <common>\nvarying vec3 oW; varying vec3 oN;')
			.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\noW = (modelMatrix * vec4(transformed, 1.0)).xyz; oN = normalize(mat3(modelMatrix) * objectNormal);')
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', `#include <common>\nuniform vec2 uC; varying vec3 oW; varying vec3 oN;\n${NOISE}`)
			.replace('#include <color_fragment>', `#include <color_fragment>
				{
					vec2 tg = normalize(vec2(-oN.z, oN.x) + 1e-5);
					float u = dot(oW.xz, tg), y = oW.y, wall = 1.0 - step(0.6, abs(oN.y));
					float row = floor(y / 0.42), uu = u / 0.9 + 0.5 * mod(row, 2.0);
					float joint = max(1.0 - smoothstep(0.0, 0.08, fract(y / 0.42)), 1.0 - smoothstep(0.0, 0.06, fract(uu))) * wall;
					diffuseColor.rgb *= (0.86 + 0.2 * sdHash(vec2(row, floor(uu)))) * (1.0 - 0.3 * joint) * (0.92 + 0.12 * sdNoise(oW.xz * 0.3 + oW.y));
					float inner = step(0.3, dot(oN.xz, normalize(uC - oW.xz))) * wall * step(uC.x, 1e8);
					// a pointed-arch door into each cell, 3.4 m apart
					vec2 q = vec2(fract(u / 3.4) - 0.5, 0.0);
					float gy = y - (${floorY.toFixed(2)});
					float door = step(abs(q.x), 0.17) * step(0.0, gy) * step(gy, 2.0) + step(2.0, gy) * step(length(vec2(abs(q.x) + 0.12, gy - 2.0)), 0.3);
					diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.1, 0.08), clamp(door, 0.0, 1.0) * inner);
				}`)
	}
	mat.customProgramCacheKey = () => 'limestone-' + (centre ? 'cells' + floorY.toFixed(2) : 'plain')
	return mat
}

// fire: clusters of additive cones, flickering, with a warm light
function fires(spots, group, anim, light) {
	const mat = new THREE.MeshBasicMaterial({ color: 0xff9a3a, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })
	const core = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })
	spots.forEach(([x, y, z, s], i) => {
		for (let k = 0; k < 2; k++) {
			const h = s * (k ? 1.2 : 2), m = new THREE.Mesh(new THREE.ConeGeometry(s * (k ? 0.3 : 0.5), h, 9, 1, true), k ? core : mat)
			m.position.set(x, y + h / 2, z); group.add(m)
			const f = 7 + ((i * 7.3 + k * 3.1) % 5), ph = i * 1.9 + k
			anim.push(t => { const a = 1 + 0.22 * Math.sin(t * f + ph) + 0.1 * Math.sin(t * 23 + ph * 3); m.scale.set(1 / Math.sqrt(a), a, 1 / Math.sqrt(a)); m.position.y = y + h * a / 2; m.rotation.y = t * (1 + k) + ph })
		}
	})
	if (light) {
		const [x, y, z, r, p] = light, l = new THREE.PointLight(0xff8a30, 0, r, 2)
		l.position.set(x, y, z); group.add(l)
		anim.push((t, night) => { l.intensity = (1 + 0.15 * Math.sin(t * 11) + 0.1 * Math.sin(t * 29)) * p * (0.15 + night) })
	}
}

function ateshgah(proj, ground, group, anim) {
	const court = COURT.map(p => proj(...p)), outer = offset(court, CELLS_W)
	const [cx, cz] = proj(...ALTAR), g0 = ground(cx, cz)
	// the cells: a ring with the courtyard as its hole, and a plain parapet round the roof
	const ring = shapeOf(outer); ring.holes.push(new THREE.Path(court.map(([x, z]) => new THREE.Vector2(x, -z))))
	const cells = prism(ring, g0 - 1.5, CELLS_H + 1.5)
	const par = shapeOf(offset(outer, -0.01)); par.holes.push(new THREE.Path(offset(outer, -0.6).map(([x, z]) => new THREE.Vector2(x, -z))))
	const parapet = prism(par, g0 + CELLS_H, 0.7)
	const roof = new THREE.Mesh(prism(ring, g0 + CELLS_H - 0.01, 0.02), new THREE.MeshStandardMaterial({ color: 0x8d8373, roughness: 1 }))
	roof.receiveShadow = true
	// the gate and its upper room, on the west side over the ring
	const [gx, gz] = proj(...GATE)
	const gd = [gx - cx, gz - cz], gl = Math.hypot(...gd), ga = Math.atan2(gd[0], gd[1])
	const gc = [gx + gd[0] / gl * CELLS_W / 2, gz + gd[1] / gl * CELLS_W / 2]
	const gate = [box(8, CELLS_H + 3.6, CELLS_W + 1, gc[0], g0 - 1, gc[1], ga), box(8.6, 0.5, CELLS_W + 1.6, gc[0], g0 + CELLS_H + 2.6, gc[1], ga)]
	// the altar: four piers under a slab, a drum and small dome, four corner chimneys
	const A = 6.4, P = 1.3, AH = 4.6, alt = []
	const ax = [Math.cos(-ga), Math.sin(-ga)], az = [-ax[1], ax[0]]
	const at = (u, v) => [cx + ax[0] * u + az[0] * v, cz + ax[1] * u + az[1] * v]
	alt.push(box(A + 1.2, 0.6, A + 1.2, cx, g0, cz, ga)) // plinth
	const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(a * (A / 2 - P / 2), b * (A / 2 - P / 2)))
	for (const [x, z] of corners) { alt.push(box(P, AH, P, x, g0 + 0.6, z, ga)); alt.push(box(P * 0.8, 1.5, P * 0.8, x, g0 + 0.6 + AH + 0.7, z, ga)) }
	alt.push(box(A, 0.7, A, cx, g0 + 0.6 + AH, cz, ga))
	alt.push(new THREE.CylinderGeometry(1.9, 1.9, 1.2, 20).translate(cx, g0 + 0.6 + AH + 0.7 + 0.6, cz))
	alt.push(new THREE.SphereGeometry(1.9, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(cx, g0 + 0.6 + AH + 1.9, cz))
	const plain = new THREE.Mesh(mergeGeometries([parapet, ...gate, ...alt].map(clean)), limestone(null))
	const cellMesh = new THREE.Mesh(cells, limestone([cx, cz], g0))
	for (const m of [plain, cellMesh]) { m.castShadow = true; m.receiveShadow = true }
	// courtyard paving
	const floor = new THREE.Mesh(prism(shapeOf(court), g0 - 0.5, 0.56), new THREE.MeshStandardMaterial({ color: 0xa8987c, roughness: 0.95 }))
	floor.receiveShadow = true
	group.add(cellMesh, plain, roof, floor)
	// fires: the hearth under the canopy and the four chimneys
	const chim = g0 + 0.6 + AH + 0.7 + 1.5
	fires([[cx, g0 + 0.6, cz, 1.4], ...corners.map(([x, z]) => [x, chim, z, 0.7])], group, anim, [cx, g0 + 4, cz, 40, 60])
	return outer
}

export function buildOutlyingSights(proj, ground, uNight) {
	const group = new THREE.Group(), anim = []
	group.name = 'outlying-sights'
	ateshgah(proj, ground, group, anim)
	group.add(yanarDag(proj, ground, uNight, anim))
	const t0 = performance.now()
	return { group, update(night) { const t = (performance.now() - t0) / 1000; for (const f of anim) f(t, night) } }
}

// the temple's ring of cells in lon/lat, to clear the satellite-traced houses that stand for it
export const ATESHGAH_COURT = COURT
