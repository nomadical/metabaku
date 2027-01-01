// Baku in 1898: the town of the printed plan of 1898-1900 (scripts/build_1898.py, data/baku1898.json), drawn in the
// same scene as today's and shown in its place, whole or right of a line across the screen (createTimeSplit).
// From the plan: which plots were built on, streets, gardens, the shore, the jetties, the line of the horse tram.
// Ours: how plots divide into houses, storeys (one or two mostly, as in photographs of the 1890s), fronts and colours,
// and the ships, which photographs show in numbers but not in these places. The Old City is today's.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import earcut from '../lib/earcut-2.2.4.mjs'
import { BuildingWriter } from './buildingGeo.mjs?v=15'
import { standOn } from './stand.mjs?v=2'
import { buildTown } from './town1898.mjs?v=2'
import { buildEmbankment } from './embankment1898.mjs?v=4'
import { terrainMode } from './terrain.mjs?v=18'

const OLD_STONE = 8 // the facade class of the centre's old stone houses (surfaceDetail.mjs)
const NO_WINDOWS = 5
const STOREYS = [2.7, 4.7, 9.2, 13.4]
const pairs = q => { const o = []; for (let i = 0; i < q.length; i += 2) o.push([q[i], q[i + 1]]); return o }
const rnd = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x) }
const paint = (g, c) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }

function housesMesh(doc, ground, material, solids, [cx, cz]) { // cx, cz: the cathedral, whose own outline is a built plot too
	const w = new BuildingWriter(), wall = new THREE.Color(), roof = new THREE.Color(), stand = [] // each house's floor and height, for what is on it (town1898.mjs)
	doc.houses.forEach(([st, q], i) => {
		const P = pairs(q); if (P.some(([x, z]) => Math.hypot(x - cx, z - cz) < 30)) return
		const h = STOREYS[st] + rnd(i + 0.3) * (st ? 0.9 : 0.4), s = standOn(ground, P, h)
		if (s.foot < -9) return // a cliff under it: the plan and today's ground disagree there
		w.base = s.base; w.foot = s.foot
		stand[i] = [s.base, h]
		const wash = rnd(i + 0.7) // Absheron limestone, bare and weathered; or limewashed, white or tinted
		if (wash < 0.62) wall.setHSL(0.075 + rnd(i) * 0.02, 0.3 + rnd(i + 0.5) * 0.16, 0.33 + rnd(i + 0.2) * 0.2)
		else if (wash < 0.8) wall.setHSL(0.085, 0.24, 0.54 + rnd(i + 0.2) * 0.1)
		else wall.setHSL([0.07, 0.09, 0.055, 0.1][Math.floor(rnd(i + 0.4) * 4)], 0.36, 0.42 + rnd(i + 0.2) * 0.1)
		const works = q[0] > 1150 && q[1] < 0 && wash < 0.7 // among the refineries: sheds and stores without windows, black with soot
		if (works) wall.setHSL(0.07, 0.22, 0.14 + rnd(i + 0.2) * 0.16)
		roof.setHSL(0.075, 0.2, works ? 0.1 : 0.12 + rnd(i + 0.9) * 0.13) // flat, coated in kir (asphalt and earth)
		w.building(P, [], h, 0, st && !works ? OLD_STONE : NO_WINDOWS, 1 + rnd(i + 0.1), wall, // a seed over 1: timber shutters (surfaceDetail.mjs)
			 { kind: 'flat', colour: roof })
		solids.push({ P, holes: [], bottom: s.base + s.foot, top: s.base + h })
	})
	const kir = new THREE.Color(0x8f8063)
	doc.walls.forEach(([ax, az, bx, bz], i) => { // between the yards; cut in lengths so that they go down a slope in steps
		const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 9), nx = -(bz - az) / l * 0.2, nz = (bx - ax) / l * 0.2
		for (let k = 0; k < n; k++) {
			const p = t => [ax + (bx - ax) * t, az + (bz - az) * t], a = p(k / n), b = p((k + 1) / n), P = [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], g = [ground(...a), ground(...b)], h = 2.2 + rnd(i) * 0.5
			w.base = Math.max(...g); w.foot = Math.min(...g) - w.base - 0.2
			wall.setHSL(0.095, 0.24, 0.5 + rnd(i + 0.2) * 0.14)
			w.building(P, [], h, 0, NO_WINDOWS, rnd(i), wall, { kind: 'flat', colour: kir })
			solids.push({ P, holes: [], bottom: w.base + w.foot, top: w.base + h })
		}
	})
	const m = new THREE.Mesh(w.geometry(), material)
	m.castShadow = m.receiveShadow = true
	terrainMode(m, 'base')
	return { mesh: m, stand }
}

// the Old City's roofs: its walls are shown in both years (oldHouses.mjs), but today's roofs are part of today's city, hidden
// here. The same shapes and parapets, all coated in kir
function oldCityRoofs(houses) {
	const w = new BuildingWriter(), roof = new THREE.Color()
	houses.forEach((b, i) => {
		w.base = b.base; w.foot = b.foot
		roof.setHSL(0.075, 0.2, 0.14 + rnd(i + 0.9) * 0.13)
		try { w.building(b.P, b.holes, b.h, b.from, 9, rnd(i), b.wall, { kind: 'flat', colour: roof }, null, null, true, b.step) } catch { /* an outline that crosses itself has none today either */ }
	})
	return w.geometry()
}

// the stone edge of the shore: from the water up to the ground behind it
function quay(coast, ground, mat) {
	const pos = [], P = pairs(coast)
	let area = 0
	for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; area += a[0] * b[1] - b[0] * a[1] }
	const o = area > 0 ? 1 : -1
	for (let i = 0; i < P.length; i++) {
		const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.5) continue
		const nx = (b[1] - a[1]) / l * o, nz = -(b[0] - a[0]) / l * o
		if (ground((a[0] + b[0]) / 2 + nx * 10, (a[1] + b[1]) / 2 + nz * 10) < 0.05) continue // the sheet's own edge, out at sea
		const n = Math.ceil(l / 12)
		for (let k = 0; k < n; k++) {
			const p = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], u = p(k / n), v = p((k + 1) / n), yu = Math.max(0.5, ground(...u) + 0.25), yv = Math.max(0.5, ground(...v) + 0.25)
			pos.push(u[0], -1, u[1], v[0], -1, v[1], v[0], yv, v[1], u[0], -1, u[1], v[0], yv, v[1], u[0], yu, u[1])
		}
	}
	const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals()
	return new THREE.Mesh(g, mat)
}

function flat(rings, y, thick, colour) { // plank decks: a top and its sides
	const out = []
	for (const q of rings) {
		const s = new THREE.Shape(pairs(q).map(([x, z]) => new THREE.Vector2(x, -z)))
		out.push(paint(new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y - thick, 0), colour))
	}
	return mergeGeometries(out)
}

function shipGeometry() { // a two-masted Caspian schooner with its sails furled
	const hull = new THREE.CylinderGeometry(1, 0.55, 2.6, 10).scale(3.1, 1, 12).translate(0, 0.9, 0), W = 0x3a2a1e, MAST = 0x6b4c30, SAIL = 0xcfc0a0
	const parts = [paint(hull, W), paint(new THREE.CylinderGeometry(0.16, 0.24, 17, 5).translate(0, 10, 4), MAST), paint(new THREE.CylinderGeometry(0.16, 0.24, 19, 5).translate(0, 11, -3), MAST), paint(new THREE.CylinderGeometry(0.1, 0.14, 8, 4).rotateX(Math.PI / 2 - 0.3).translate(0, 3.4, 14.5), MAST)]
	for (const [z, l] of [[1, 6.5], [-6.6, 7.5]]) parts.push(paint(new THREE.CylinderGeometry(0.32, 0.32, l, 5).rotateX(Math.PI / 2).translate(0, 4.4, z), SAIL))
	return mergeGeometries(parts)
}

function ships(coast, n = 70) {
	const P = pairs(coast), at = [], inside = (x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c }
	const off = (x, z) => P.reduce((d, p) => Math.min(d, Math.hypot(p[0] - x, p[1] - z)), 1e9)
	for (let i = 1; at.length < n && i < 9000; i++) { const x = -1450 + rnd(i) * 3200, z = -300 + rnd(i + 0.4) * 2500; if (inside(x, z) && off(x, z) > 45 && !at.some(q => Math.hypot(q[0] - x, q[1] - z) < 45)) at.push([x, z]) }
	const m = new THREE.InstancedMesh(shipGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), at.length), o = new THREE.Object3D()
	at.forEach(([x, z], i) => { o.position.set(x, -0.2, z); o.rotation.y = 0.9 + rnd(i + 0.2) * 0.8; o.scale.setScalar(0.75 + rnd(i + 0.6) * 0.6); o.updateMatrix(); m.setMatrixAt(i, o.matrix) })
	m.castShadow = true
	terrainMode(m, 'off')
	return m
}

// The Alexander Nevsky cathedral (1888-1898, pulled down in 1936), from photographs of 1898 and 1899: a tall octagonal
// tent on a stepped octagon, a ring of small onion domes about its foot, a broad body with an arcade, a lesser tent
// tower beside it. Its place and width are the plan's (no. 3); heights are read off the photographs' proportions.
export const CATHEDRAL = [49.83198, 40.36959]
function cathedral() {
	const STONE = 0xc9b48c, PALE = 0xdccba6, GOLD = 0xd8a232, DARK = 0x4a3d30, parts = []
	const add = (g, x, y, z, c) => parts.push(paint(g.translate(x, y, z), c)), box = (w, h, d, x, y, z, c) => add(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, c)
	const oct = (r0, r1, h, x, y, z, c) => add(new THREE.CylinderGeometry(r1, r0, h, 8).rotateY(Math.PI / 8), x, y + h / 2, z, c)
	const onion = (r, x, y, z) => {
		add(new THREE.LatheGeometry([[0.62, 0], [0.95, 0.35], [1, 0.75], [0.8, 1.2], [0.4, 1.65], [0.1, 2.05], [0, 2.3]].map(([a, b]) => new THREE.Vector2(a * r, b * r)), 14), x, y, z, GOLD)
		box(r * 0.09, r * 1.1, r * 0.09, x, y + r * 2.2, z, GOLD); box(r * 0.5, r * 0.09, r * 0.09, x, y + r * 2.85, z, GOLD)
	}
	const arches = (w, y, h, at, turn, n) => { for (let i = 0; i < n; i++) { const g = new THREE.BoxGeometry(w * 0.55 / n, h, 0.3).translate((i + 0.5) / n * w - w / 2, y + h / 2, at + 0.08); parts.push(paint(g.rotateY(turn), DARK)) } }
	box(47, 1.6, 47, 0, 0, 0, PALE)
	box(44, 9, 30, 0, 1.6, 0, STONE); box(30, 9, 44, 0, 1.6, 0, STONE) // the cross, lower storey
	box(32, 9, 24, 0, 10.6, 0, STONE); box(24, 9, 32, 0, 10.6, 0, STONE)
	for (let k = 0; k < 4; k++) { const t = k * Math.PI / 2; arches(28, 3.4, 5.4, 22, t, 7); arches(22, 12.4, 5, 16, t, 5) }
	for (const [w, d, y] of [[45, 31, 10.2], [31, 45, 10.2], [33, 25, 19.2], [25, 33, 19.2]]) box(w, 0.8, d, 0, y, 0, PALE)
	for (const [x, z] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) { oct(4, 4, 11, x, 10.6, z, STONE); oct(4.4, 4.4, 0.7, x, 21.4, z, PALE); oct(3.8, 0.9, 8, x, 22, z, PALE); onion(1.5, x, 29.8, z) }
	oct(12.5, 12.5, 11, 0, 19.6, 0, STONE); oct(13.2, 13.2, 0.9, 0, 30.4, 0, PALE)
	for (let k = 0; k < 8; k++) {
		const a = k * Math.PI / 4, g = new THREE.BoxGeometry(2, 6.5, 0.4).translate(0, 25.6, 11.7).rotateY(a); parts.push(paint(g, DARK))
		const h = new THREE.BoxGeometry(1.5, 7, 0.4).translate(0, 36.5, 8.75).rotateY(a); parts.push(paint(h, DARK))
		onion(1.7, Math.sin(a) * 10.6, 31.2, Math.cos(a) * 10.6) // the ring of small domes
	}
	oct(9.4, 9.4, 11, 0, 31, 0, STONE); oct(10, 10, 0.9, 0, 41.8, 0, PALE)
	oct(8.6, 2, 27, 0, 42.6, 0, PALE) // the tent
	oct(2.1, 2.1, 3, 0, 69.6, 0, STONE); onion(3, 0, 72.4, 0)
	const m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.4 }))
	m.castShadow = m.receiveShadow = true
	return m
}

// the ground's own material learns what the plan shows: under the sea of 1898 it is cut away (the shore has moved out
// since), and streets, gardens and the tram's line are coloured. uPast 0 leaves today's ground as it was
export function patchGround(mat, map, box) {
	const uPast = { value: 0 }, prev = mat.onBeforeCompile, key = mat.customProgramCacheKey()
	mat.onBeforeCompile = (sh, r) => {
		prev?.call(mat, sh, r)
		Object.assign(sh.uniforms, { uPast, uPastMap: { value: map }, uPastBox: { value: new THREE.Vector4(...box) } })
		if (!sh.fragmentShader.includes('varying vec3 sdW;')) throw new Error('baku1898: the ground material has changed (detailGround first)')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPast; uniform sampler2D uPastMap; uniform vec4 uPastBox;')
			.replace('#include <roughnessmap_fragment>', `if (uPast > 0.5) {
				vec2 pq = (sdW.xz - uPastBox.xy) / (uPastBox.zw - uPastBox.xy);
				if (all(greaterThan(pq, vec2(0.0))) && all(lessThan(pq, vec2(1.0)))) {
					vec3 pm = texture2D(uPastMap, pq).rgb;
					if (pm.r > 0.5) discard;
					float lum = dot(diffuseColor.rgb, vec3(0.4));
					diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.40, 0.47, 0.22) * (0.5 + lum), pm.g * 0.75);
					// open land: dry scrub in patches; streets: trodden earth, greyer, with ruts and puddle stains; oil on the refineries' ground
					float scrub = smoothstep(0.42, 0.72, sdFbm(sdW.xz / 60.0)) * (1.0 - pm.g), road = smoothstep(0.12, 0.42, pm.b), worn = sdNoise(sdW.xz / 2.2), stain = sdFbm(sdW.xz / 26.0 + 5.0);
					diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.35, 0.20) * (0.5 + lum), scrub * 0.45 * (1.0 - road));
					diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.40, 0.34, 0.26) * (0.5 + lum) * (0.86 + 0.18 * worn + 0.1 * stain), road * 0.8);
					diffuseColor.rgb *= 1.0 - 0.5 * smoothstep(0.38, 0.68, stain) * smoothstep(1100.0, 1300.0, sdW.x) * smoothstep(3000.0, 2700.0, sdW.x) * smoothstep(60.0, -60.0, sdW.z);
					diffuseColor.rgb *= 1.0 - 0.45 * smoothstep(0.7, 0.95, pm.b);
				}
			}
			#include <roughnessmap_fragment>`)
	}
	mat.customProgramCacheKey = () => key + '-1898'
	mat.needsUpdate = true
	return uPast
}

export async function buildBaku1898({ proj, ground, buildingMat, seaMat, groundMat, onTram, oldCity = [], phone = false, url = './data/' }) {
	const [doc, map, plan] = await Promise.all([fetch(url + 'baku1898.json?v=5').then(r => { if (!r.ok) throw new Error('baku1898.json ' + r.status); return r.json() }), new THREE.TextureLoader().loadAsync(url + 'baku1898_ground.png?v=5'), fetch(url + 'baku1898_town.json?v=1').then(r => { if (!r.ok) throw new Error('baku1898_town.json ' + r.status); return r.json() })])
	map.flipY = false; map.generateMipmaps = false; map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true
	const group = new THREE.Group(); group.name = 'baku1898'
	const solids = [] // what a walker bumps into (walk.mjs)
	const houses = housesMesh(doc, ground, buildingMat, solids, proj(...CATHEDRAL))
	group.add(houses.mesh)
	if (oldCity.length) {
		const m = new THREE.Mesh(oldCityRoofs(oldCity), buildingMat); m.name = 'old-city-roofs-1898'
		m.castShadow = m.receiveShadow = true
		terrainMode(m, 'base'); group.add(m)
	}
	const P = doc.coast, tris = earcut(P), n = P.length / 2, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3)
	for (let i = 0; i < n; i++) { pos[i * 3] = P[i * 2]; pos[i * 3 + 2] = P[i * 2 + 1]; nor[i * 3 + 1] = 1 }
	const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(tris)
	const water = new THREE.Mesh(g, seaMat); water.position.y = -0.2; water.renderOrder = -1; water.userData.noLift = true
	const stone = new THREE.MeshStandardMaterial({ color: 0xa3916f, roughness: 1, side: THREE.DoubleSide }), wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })
	const edge = quay(P, ground, stone), decks = new THREE.Mesh(flat(doc.jetties, 1.5, 0.5, 0x7a6246), wood)
	decks.castShadow = decks.receiveShadow = edge.receiveShadow = true
	terrainMode(edge, 'off'); terrainMode(decks, 'off')
	const church = cathedral(), [cx, cz] = proj(...CATHEDRAL)
	church.position.set(cx, Math.min(...[[-22, -22], [22, -22], [22, 22], [-22, 22]].map(([a, b]) => ground(cx + a, cz + b))), cz); church.rotation.y = 0.28 // square to its place's streets
	terrainMode(church, 'off')
	group.add(water, edge, decks, ships(P), church)
	{
		const c = Math.cos(church.rotation.y), s = Math.sin(church.rotation.y), y = church.position.y
		for (const [a, b] of [[22, 15], [15, 22]]) solids.push({ P: [[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, z]) => [cx + x * c + z * s, cz - x * s + z * c]), holes: [], bottom: y - 2, top: y + 60 })
	}
	for (const q of doc.jetties) solids.push({ P: pairs(q), holes: [], bottom: 0.5, top: 1.5 })
	// off the quay one stands in the shallows, not on the land that has since been made there
	const S = pairs(P), box = S.reduce((b, [x, z]) => [Math.min(b[0], x), Math.min(b[1], z), Math.max(b[2], x), Math.max(b[3], z)], [1e9, 1e9, -1e9, -1e9])
	const atSea = (x, z) => { if (x < box[0] || z < box[1] || x > box[2] || z > box[3]) return false; let c = false; for (let i = 0, j = S.length - 1; i < S.length; j = i++) if ((S[i][1] > z) !== (S[j][1] > z) && x < (S[j][0] - S[i][0]) * (z - S[i][1]) / (S[j][1] - S[i][1]) + S[i][0]) c = !c; return c }
	const boxed = solids.map(c => ({ P: c.P, x0: Math.min(...c.P.map(p => p[0])), x1: Math.max(...c.P.map(p => p[0])), z0: Math.min(...c.P.map(p => p[1])), z1: Math.max(...c.P.map(p => p[1])) })).filter(b => b.x1 > -1350 && b.x0 < -950 && b.z1 > 880 && b.z0 < 1380 && b.x1 - b.x0 > 2)
	const inRing = (x, z, R) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[i][1] > z) !== (R[j][1] > z) && x < (R[j][0] - R[i][0]) * (z - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c }
	const embankment = buildEmbankment({ ground, solids, onTram, sea: atSea, built: (x, z) => boxed.some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && inRing(x, z, b.P)) })
	const town = buildTown({ plan, ground, solids, stand: houses.stand, phone })
	group.add(embankment.group, town.group)
	group.visible = false
	return { embankment, town, shores: [[...S, S[0]]], solids, ground: (x, z) => atSea(x, z) ? -1.1 : ground(x, z), group, church, uPast: patchGround(groundMat, map, doc.box), houses: doc.houses.length }
}

// Two years through one camera: the scene pass runs once for each side of the line, each time with the other year's
// things hidden. What both years share (sky, lights, ground, sea, the Old City) has userData.past.
// enter, leave: what else to change for the time the past is drawn, and to put back
export function createTimeSplit({ scene, pass, composer, renderer, past, enter: also, leave: undo }) {
	const hidden = [], draw = pass.render
	let split = 0 // the share of the screen, from the right, that is 1898
	const hideIn = parent => { for (const o of parent.children) { if (o === past.group || o.isLight || o.userData.past === true || !o.visible) continue; if (o.userData.past === 'some') hideIn(o); else { o.visible = false; hidden.push(o) } } }
	const enter = () => { hideIn(scene); past.group.visible = true; past.uPast.value = 1; also?.() }
	const leave = () => { for (const o of hidden) o.visible = true; hidden.length = 0; past.group.visible = false; past.uPast.value = 0; undo?.() }
	const inPast = f => { enter(); try { f() } finally { leave() } }
	pass.render = function (...a) {
		if (split <= 0) return draw.apply(this, a)
		if (split >= 1) return inPast(() => draw.apply(this, a))
		const rt = composer.readBuffer, x = Math.round(rt.width * (1 - split))
		rt.scissorTest = true
		try {
			renderer.shadowMap.needsUpdate = true; rt.scissor.set(x, 0, rt.width - x, rt.height); inPast(() => draw.apply(this, a))
			renderer.shadowMap.needsUpdate = true; rt.scissor.set(0, 0, x, rt.height); draw.apply(this, a)
		} finally { rt.scissorTest = false; rt.scissor.set(0, 0, rt.width, rt.height); renderer.shadowMap.needsUpdate = true }
	}
	return { get value() { return split }, set value(v) { split = Math.min(1, Math.max(0, v)); renderer.shadowMap.needsUpdate = true } }
}
