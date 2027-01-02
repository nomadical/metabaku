// People in the streets: on the Seaside Boulevard, and around the camera in the rest of the city (cityWalkCore.mjs:
// pavements, footpaths, yard lanes; further down, `city`). The boulevard: the OSM footpaths inside the paved parks (green k 3) and the
// promenade along the sea balustrade, joined where a path ends near it. Walkers go alone or in twos and
// threes side by side, keep to the right of the path, mostly carry straight on at junctions, now and then
// stop for a while. How many are out follows the hour (the boulevard is fullest on summer-style evenings,
// nearly empty before dawn). The whole boulevard is simulated (a few thousand walkers, cheap); only those
// within NEAR of the camera are drawn. The walk cycle (legs and arms swinging, a little bob) is in the
// vertex shader; the figures are a few boxes each, two builds (trousers, dress) and children scaled down.
// One regular keeps to the promenade by the sea at an easy pace, alone: Eyyub Yaqubov, 1.92 m, in a light
// grey jacket over a navy shirt and dark trousers: Murad Nabiyev's head-and-shoulders scan (Sketchfab, see
// the credits), simplified, with a body grown from it (data/models/eyyub.glb, scripts/build_eyyub.mjs),
// ~5,400 triangles in all. Until it has loaded, or if it fails, he is a box figure like the rest.
// With the cheat code (index.html: eyyubyagubovich, setFaces) everyone else has his face too (being Eyyub
// Yaqubov): within FACE of the camera the walkers are his head scan on smooth bodies (data/models/crowd.glb,
// scripts/build_crowd.mjs, loaded only then): men, women in dresses with long hair, boys and girls with the
// head a third bigger, all in their own colours, broader or slighter. Further out, until that has loaded, and
// without the code, they are the box figures.
import { inView } from './viewSieve.mjs?v=1'
import * as THREE from 'three'
import { surfaceKind } from './surfaceWeather.mjs?v=4'
import { lampLit } from './lampLight.mjs?v=5'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { loadGLB, solidify } from './glb.mjs?v=24'
import { toonU, rim } from './toon.mjs?v=8'
import { loadPeople, REACH } from './people.mjs?v=5'
import { cityPaths, walking } from './cityWalkCore.mjs?v=7'

const NEAR = 320, CALM = 140 // drawn within NEAR m; walkers only come and go further away than CALM
const FACE = 110 // his face (the crowd's builds) within this many m, box figures beyond
const PEAK = 7 // people per 100 m of path at the busiest hour
const STRIDE = 1.45 // m per gait cycle (two steps)
const PROM_IN = 3.5 // the promenade: this far inland of the balustrade
// share of the busiest hour's walkers out, by hour (Baku time)
const DAY = [0.4, 0.25, 0.14, 0.07, 0.05, 0.06, 0.12, 0.2, 0.24, 0.27, 0.3, 0.34, 0.38, 0.4, 0.4, 0.42, 0.5, 0.62, 0.78, 0.92, 1.0, 1.0, 0.85, 0.6]
// the same in the city's streets: errands and work by day, the evening walk after
const CITY_DAY = [0.16, 0.09, 0.05, 0.04, 0.05, 0.1, 0.22, 0.48, 0.7, 0.72, 0.75, 0.82, 0.9, 0.92, 0.88, 0.88, 0.92, 1.0, 1.0, 0.95, 0.85, 0.68, 0.45, 0.28]
const at24 = (day, hour) => { const h = Math.floor(mod(hour, 24)); return day[h] + (day[(h + 1) % 24] - day[h]) * mod(hour, 1) }
// no greys or whites: the regular is the only one in a grey jacket, so he can be told from the rest
const TOPS = [0x2f6f8f, 0x1b1d22, 0x2c3e66, 0x8a1c1c, 0xa0522d, 0xc9b79c, 0x3f6b4a, 0xd4883a, 0x7c3f7a, 0x9fb8d0, 0xe0c341, 0x4b3a6b]
const LOWS = [0x1f2a44, 0x23262b, 0x2e3a59, 0x6b5b45, 0x2e3a59, 0x8b6f47, 0x15171a]
// what people really have on, for those drawn as people (people.mjs); still no light grey jackets
// the colour of what w (people.mjs) has on: above (0) or below (1), by chance own (0..1)
export const wornBy = (w, k, own) => { const L = WORN[k ? w.low === 'trousers' ? 1 : 3 : w.sex === 'woman' ? 2 : 0]; return L[Math.floor((own * (k ? 31.7 : 1)) % 1 * L.length)] }
export const WORN = [[0xe9e6df, 0x1c1e24, 0x2b3a5c, 0x9fb8d0, 0x6d7f96, 0xcbb898, 0x3b4a3c, 0x5b2b2f, 0x1c1e24, 0xe9e6df, 0x33414f, 0xa8604a], [0x232c42, 0x17191d, 0x35466a, 0x3a3d42, 0x232c42, 0x8a7657], [0xf0ece4, 0x1b1c20, 0xd9b7b0, 0x7a2432, 0x2c3e66, 0xcdbb9d, 0x5f7f78, 0xf0ece4, 0xc98a4e, 0x8c6a86], [0x17181c, 0x2a3350, 0x17181c, 0x6b5a48, 0x5a2230, 0x3d4a40, 0xb8a88c]]
const DRESS = [0x8a1c1c, 0x1b1d22, 0x2c3e66, 0xc9b79c, 0x7c3f7a, 0x3f6b4a, 0xc46a3a, 0xb34d6b]

function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const mod = (a, n) => ((a % n) + n) % n
const inRing = (x, z, P) => {
	let c = false
	for (let i = 0, j = P.length - 1; i < P.length; j = i++)
		if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c
	return c
}

// ---------- the figure (1 m units, feet at the origin, facing +z) ----------
// part: 0 still, 1/2 left/right leg (hip pivot), 3/4 left/right arm (shoulder pivot)
// slot: 0 skin, 1 top (instance colour), 2 trousers or dress (aLow), 3 shoes, 4 hair, 5 tights, 6 shirt,
// 7 fringe and beard
function box(w, h, d, x, y, z, part, slot, taper = 1) {
	const g = new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z)
	if (taper !== 1) { // the top face scaled by taper (a torso wider at the shoulders, a flared dress)
		const p = g.attributes.position
		for (let i = 0; i < p.count; i++) if (p.getY(i) > y + h / 2) { p.setX(i, x + (p.getX(i) - x) * taper); p.setZ(i, z + (p.getZ(i) - z) * Math.sqrt(taper)) }
		g.computeVertexNormals()
	}
	g.deleteAttribute('uv')
	const n = g.attributes.position.count
	g.setAttribute('part', new THREE.Float32BufferAttribute(new Float32Array(n).fill(part), 1))
	g.setAttribute('slot', new THREE.Float32BufferAttribute(new Float32Array(n).fill(slot), 1))
	return g
}
// a rounded part: any indexed three.js geometry
function part(g, part, slot) {
	g.deleteAttribute('uv')
	const n = g.attributes.position.count
	g.setAttribute('part', new THREE.Float32BufferAttribute(new Float32Array(n).fill(part), 1))
	g.setAttribute('slot', new THREE.Float32BufferAttribute(new Float32Array(n).fill(slot), 1))
	return g
}
const turned = (P, seg = 9) => new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), seg)
const HIP = 0.62, SHOULDER = 1.1 // m: where the box figures' legs and arms turn (the scanned builds': 0.88 and 1.39)
// A cartoon person, as tall as a real one (1.7 m) but a quarter of it head: big round head with eyes, plump body,
// short legs in big shoes. kind: 0 trousers, 1 dress, 2 the regular's stand-in until his own mesh loads, 3 sitting
// (in trousers, on a seat SEAT high once the whole figure is lowered by SUNK)
export const SEAT = 0.48, SUNK = 0.07
export function figure(kind) {
	const dress = kind === 1, P = []
	if (kind === 3) for (const s of [-1, 1]) {
		P.push(part(new THREE.CylinderGeometry(0.09, 0.08, 0.36, 7, 1, true).rotateX(-Math.PI / 2).translate(0.1 * s, SEAT + SUNK + 0.08, 0.18), 0, 2))
		P.push(part(new THREE.SphereGeometry(0.082, 7, 5).translate(0.1 * s, SEAT + SUNK + 0.08, 0.36), 0, 2))
		P.push(part(new THREE.CylinderGeometry(0.08, 0.07, 0.45, 7, 1, true).translate(0.1 * s, SUNK + 0.33, 0.36), 0, 2))
		P.push(part(new THREE.SphereGeometry(1, 8, 5).scale(0.088, 0.075, 0.155).translate(0.1 * s, SUNK + 0.075, 0.405), 0, 3))
	} else for (const [s, p] of [[-1, 1], [1, 2]]) {
		P.push(part(new THREE.CylinderGeometry(dress ? 0.06 : 0.09, dress ? 0.05 : 0.075, 0.56, 7, 1, true).translate(0.095 * s, 0.36, 0), p, dress ? 5 : 2))
		P.push(part(new THREE.SphereGeometry(1, 8, 5).scale(0.088, 0.075, 0.155).translate(0.095 * s, 0.07, 0.045), p, 3))
	}
	for (const [s, p] of [[-1, 3], [1, 4]]) {
		P.push(part(new THREE.CylinderGeometry(0.062, 0.055, 0.4, 7, 1, true).translate(0.235 * s, 0.92, 0), p, 1))
		P.push(part(new THREE.SphereGeometry(0.063, 7, 4).translate(0.235 * s, SHOULDER, 0), p, 1))
		P.push(part(new THREE.SphereGeometry(0.064, 7, 5).translate(0.235 * s, 0.69, 0.005), p, 0))
	}
	if (dress) P.push(part(turned([[0.29, 0.36], [0.24, 0.55], [0.16, 0.82]]).scale(1, 1, 0.85), 0, 2), part(turned([[0.165, 0.8], [0.185, 0.98], [0.17, 1.12], [0.07, 1.19]]).scale(1, 1, 0.8), 0, 1))
	else P.push(part(turned([[0.02, 0.55], [0.17, 0.57], [0.19, 0.68]]).scale(1, 1, 0.8), 0, 2), part(turned([[0.2, 0.65], [0.205, 0.85], [0.2, 1.06], [0.15, 1.15], [0.07, 1.19]]).scale(1, 1, 0.8), 0, 1))
	const Y = 1.42 // the middle of the head
	P.push(part(new THREE.SphereGeometry(1, 12, 9).scale(0.215, 0.235, 0.205).translate(0, Y, 0), 0, 0))
	for (const s of [-1, 1]) {
		P.push(part(new THREE.SphereGeometry(1, 6, 4).scale(0.026, 0.04, 0.02).translate(0.078 * s, Y + 0.01, 0.188), 0, 3)) // eyes
		P.push(part(new THREE.SphereGeometry(0.045, 6, 4).translate(0.21 * s, Y - 0.01, -0.01), 0, 0)) // ears
	}
	P.push(part(new THREE.SphereGeometry(0.03, 6, 4).translate(0, Y - 0.035, 0.21), 0, 0)) // nose
	P.push(part(new THREE.SphereGeometry(1, 11, 5, 0, Math.PI * 2, 0, Math.PI * (kind === 2 ? 0.42 : 0.52)).rotateX(-0.42).scale(0.236, 0.255, 0.23).translate(0, Y + 0.015, -0.008), 0, 4)) // hair
	if (dress) P.push(part(new THREE.SphereGeometry(1, 8, 6).scale(0.2, 0.27, 0.1).translate(0, Y - 0.12, -0.15), 0, 4)) // long, down the back
	return mergeGeometries(P)
}

// map: a textured figure (the regular's own; its colours from the texture), else the box figures' colour slots.
// crowd: textured and coloured: slot 8 shows the texture as it is (his head, his hands), the other slots sample
// a white swatch and take the person's colours as the box figures do
export function material(map = null, crowd = false) {
	const mat = new THREE.MeshStandardMaterial(map && !crowd ? { map, roughness: 0.8, metalness: 0 } : { map, vertexColors: true, roughness: 0.85, metalness: 0 })
	surfaceKind(mat, 'off')
	lampLit(mat) // not rained on (they'd turn glossy), but lit by the lamps they walk under
	const own = !map // the cartoon figures: their own hips and shoulders, and something to do while they stand
	mat.onBeforeCompile = sh => {
		if (own) { Object.assign(sh.uniforms, { uToon: toonU.uToon }); rim(sh, 0.22) }
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', `#include <common>
${own ? 'uniform float uToon;' : ''}
attribute float part; attribute float slot; attribute vec4 aLow; attribute vec2 aWalk;
// swing about the x axis through height py (a positive angle takes what hangs below backwards)
vec3 pedSwing(vec3 p, float a, float py) { float c = cos(a), s = sin(a); p.y -= py; return vec3(p.x, py + c * p.y - s * p.z, s * p.y + c * p.z); }
// the pose: legs from the hip, arms from the shoulder; shins (5/6) also bend at the knee, most while the leg
// swings forward, and forearms (7/8) at the elbow, a little always and more as the arm comes forward.
// k = 1 for positions, 0 for normals (rotation only).
vec3 pedPose(vec3 p, float k) {
	float sw = sin(aWalk.x) * aWalk.y, cw = cos(aWalk.x) * aWalk.y;
	if (part < 0.5) return p;
	if (part < 2.5) return pedSwing(p, part < 1.5 ? sw : -sw, ${own ? HIP : 0.88} * k);
${own ? `	if (part < 4.5) {
		// standing: a third look at a phone, some wave, some talk with both hands, the rest let their arms hang
		float w = part < 3.5 ? -1.0 : 1.0, who = fract(aLow.w * 17.31), t = uToon + aLow.w * 40.0, g = 0.06 * sin(t * 1.3);
		if (who < 0.3) g = w > 0.0 ? -1.5 + 0.05 * sin(t * 2.0) : g;
		else if (who < 0.4) g = w > 0.0 ? -2.75 + 0.3 * sin(t * 7.0) : g;
		else if (who < 0.7) g = -0.75 + 0.45 * sin(t * 2.3 + w * 0.9) * sin(t * 0.9);
		return pedSwing(p, 0.9 * w * sw + g * (1.0 - min(1.0, aWalk.y * 2.5)), ${SHOULDER} * k);
	}` : '	if (part < 4.5) return pedSwing(p, part < 3.5 ? -0.8 * sw : 0.8 * sw, 1.39 * k);'}
	if (part < 6.5) { bool l = part < 5.5; return pedSwing(pedSwing(p, max(0.0, l ? -cw : cw) * 1.6, 0.47 * k), l ? sw : -sw, 0.88 * k); }
	bool l = part < 7.5; float a = l ? -0.8 * sw : 0.8 * sw;
	return pedSwing(pedSwing(p, -(0.2 + max(0.0, -a) * 0.8), 1.044 * k), a, 1.39 * k);
}`)
			.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
	objectNormal = pedPose(objectNormal, 0.0);`)
			// a waddle: the whole figure rocks over the foot it stands on, and breathes when it stands still
			.replace('#include <project_vertex>', (own ? `{ float r = 0.07 * aWalk.y * sin(aWalk.x); transformed.xy = vec2(transformed.x + r * transformed.y, transformed.y); transformed.y *= 1.0 + 0.008 * sin(uToon * 1.9 + aLow.w * 30.0) * (1.0 - aWalk.y); }\n` : '') + '#include <project_vertex>')
			.replace('#include <begin_vertex>', `#include <begin_vertex>
	transformed = pedPose(transformed, 1.0);
	transformed.y += ${own ? '0.09' : '0.06'} * aWalk.y * (abs(cos(aWalk.x)) - 0.6); // lowest with the legs apart`)
		if (!map || crowd) sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', `vColor = vec4(1.0);
	vec3 skin = vec3(0.48, 0.22, 0.12); // his (crowd.glb's skin swatch, linear), so no one's skin changes at FACE
	vec3 hair = mix(vec3(0.04, 0.03, 0.025), vec3(0.32, 0.2, 0.11), fract(aLow.w * 7.0) * fract(aLow.w * 3.0));
#ifdef USE_INSTANCING_COLOR
	vec3 top = instanceColor.rgb;
#else
	vec3 top = vec3(0.8);
#endif
	vColor.rgb = slot < 0.5 ? skin : slot < 1.5 ? top : slot < 2.5 ? aLow.rgb : slot < 3.5 ? vec3(0.06) : slot < 4.5 ? hair : slot < 5.5 ? vec3(0.1, 0.085, 0.08) : slot < 6.5 ? vec3(0.018, 0.04, 0.12) : slot < 7.5 ? vec3(0.13, 0.11, 0.1) : vec3(1.0);`)
		// the regular's texture has the scan's light baked in: a per-vertex gain evens it out. The daytime lift
		// (solidify: the texture as emissive) only where the texture shows, not on the crowd's coloured clothes
		if (map) {
			sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float gain; varying float vGain; varying float vTex;')
				.replace('#include <begin_vertex>', `#include <begin_vertex>\n\tvGain = gain; vTex = ${crowd ? 'step(7.5, slot)' : '1.0'};`)
			sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGain; varying float vTex;')
				.replace('#include <map_fragment>', '#include <map_fragment>\n\tdiffuseColor.rgb *= vGain;')
				.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance *= vGain * vTex;')
		}
	}
	mat.customProgramCacheKey = () => crowd ? 'pedestrian-crowd' : map ? 'pedestrian-textured' : 'pedestrian'
	return mat
}

// a loaded primitive as plain floats (meshopt leaves attributes quantised), its _PART, _SLOT and _GAIN renamed
// for the shader, in its node's placement
function plainGeometry(src) {
	const g = new THREE.BufferGeometry()
	for (const [name, A] of Object.entries(src.geometry.attributes)) {
		const f = new Float32Array(A.count * A.itemSize)
		for (let i = 0; i < A.count; i++) for (let c = 0; c < A.itemSize; c++) f[i * A.itemSize + c] = A.getComponent(i, c)
		if (name === '_part' || name === '_slot') for (let i = 0; i < f.length; i++) f[i] = Math.round(f[i])
		g.setAttribute({ _part: 'part', _slot: 'slot', _gain: 'gain' }[name] ?? name, new THREE.BufferAttribute(f, A.itemSize))
	}
	if (!g.attributes.gain) g.setAttribute('gain', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1))
	g.setIndex(src.geometry.index)
	g.applyMatrix4(src.matrixWorld)
	return g
}
const CROWD = ['man', 'woman', 'boy', 'girl'] // the crowd's builds: mesh kinds 3-6
// crowd.glb's builds: { geos: { man, woman, boy, girl }, map }
export async function loadCrowd(url) {
	const root = await loadGLB(url)
	if (!root) return null
	root.updateMatrixWorld(true)
	const geos = {}
	let map = null
	root.traverse(o => { if (o.isMesh && CROWD.includes(o.name)) { geos[o.name] = plainGeometry(o); map = o.material.map } })
	if (CROWD.some(n => !geos[n]?.attributes.slot)) return null
	return { geos, map }
}

// ---------- the network ----------
// paths: roadsDoc.paths ({p: [[lon, lat]...], b: bridge}); parks: green parks; rail: the balustrade lines
// ([[lon, lat]...]); sea: the sea ring ([[lon, lat]...])
function buildNetwork({ paths, parks, rail = [], sea = null, proj }) {
	const nodes = [], key = new Map(), adj = [], edges = []
	const node = (x, z, k) => {
		let i = k != null ? key.get(k) : undefined
		if (i === undefined) { i = nodes.length; nodes.push([x, z]); adj.push([]); if (k != null) key.set(k, i) }
		return i
	}
	const edge = (a, b, prom = false) => {
		if (a === b) return
		const [ax, az] = nodes[a], [bx, bz] = nodes[b], L = Math.hypot(bx - ax, bz - az)
		if (L < 0.05) return
		const e = edges.length
		edges.push({ a, b, L, dx: (bx - ax) / L, dz: (bz - az) / L, prom })
		adj[a].push(e); adj[b].push(e)
	}
	// the boulevard: paved parks that reach the balustrade (or all paved parks, if there is no balustrade)
	const railP = rail.map(l => l.map(([lon, lat]) => proj(lon, lat)))
	const nearRail = (x, z, d) => railP.some(l => l.some(([px, pz]) => Math.abs(px - x) < d && Math.abs(pz - z) < d))
	const rings = parks.filter(p => p.k === 3).map(p => p.r.map(([lon, lat]) => proj(lon, lat)))
		.filter(R => !railP.length || R.some(([x, z]) => nearRail(x, z, 250)))
	const boxes = rings.map(R => R.reduce((b, [x, z]) => [Math.min(b[0], x), Math.min(b[1], z), Math.max(b[2], x), Math.max(b[3], z)], [Infinity, Infinity, -Infinity, -Infinity]))
	const inside = (x, z) => rings.some((R, i) => { const b = boxes[i]; return x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3] && inRing(x, z, R) })
	for (const p of paths) {
		if (p.b || p.p.length < 2) continue
		const Q = p.p.map(([lon, lat]) => proj(lon, lat))
		for (let i = 1; i < Q.length; i++) {
			const mx = (Q[i][0] + Q[i - 1][0]) / 2, mz = (Q[i][1] + Q[i - 1][1]) / 2
			if (!inside(mx, mz) && !nearRail(mx, mz, 30)) continue
			edge(node(...Q[i - 1], p.p[i - 1].join()), node(...Q[i], p.p[i].join()))
		}
	}
	// the promenade: each balustrade line moved inland (the side away from the sea), resampled every 10 m
	const seaP = sea ? sea.map(([lon, lat]) => proj(lon, lat)) : null
	const prom = []
	for (const L of railP) {
		if (L.length < 2) continue
		const S = [L[0]]
		for (let i = 1; i < L.length; i++) {
			const [ax, az] = L[i - 1], [bx, bz] = L[i], k = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 10))
			for (let j = 1; j <= k; j++) S.push([ax + (bx - ax) * j / k, az + (bz - az) * j / k])
		}
		if (S.length < 2) continue
		const m = Math.floor(S.length / 2), a = S[Math.max(0, m - 1)], b = S[Math.min(S.length - 1, m + 1)]
		const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l
		const side = seaP && inRing(S[m][0] + nx * 15, S[m][1] + nz * 15, seaP) ? -1 : 1
		let prev = -1
		for (let i = 0; i < S.length; i++) {
			const p = S[Math.max(0, i - 1)], q = S[Math.min(S.length - 1, i + 1)], ll = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
			const n = node(S[i][0] - (q[1] - p[1]) / ll * PROM_IN * side, S[i][1] + (q[0] - p[0]) / ll * PROM_IN * side)
			prom.push(n)
			const e0 = edges.length
			if (prev >= 0) edge(prev, n, true)
			if (edges.length > e0) edges[e0].sea = [(q[1] - p[1]) / ll * side, -(q[0] - p[0]) / ll * side] // towards the balustrade
			prev = n
		}
	}
	// paths that end near the promenade lead onto it
	if (prom.length) for (let i = 0; i < nodes.length; i++) {
		if (adj[i].length !== 1 || prom.includes(i)) continue
		const [x, z] = nodes[i]
		let best = -1, bd = 15
		for (const j of prom) { const d = Math.hypot(nodes[j][0] - x, nodes[j][1] - z); if (d < bd) { bd = d; best = j } }
		if (best >= 0) edge(i, best)
	}
	// drop scraps: components under 40 m of path
	const comp = new Int32Array(nodes.length).fill(-1), compLen = []
	for (let s = 0; s < nodes.length; s++) {
		if (comp[s] >= 0 || !adj[s].length) continue
		const c = compLen.length, st = [s]; let len = 0
		comp[s] = c
		while (st.length) {
			const i = st.pop()
			for (const e of adj[i]) { const E = edges[e], o = E.a === i ? E.b : E.a; if (E.a === i) len += E.L; if (comp[o] < 0) { comp[o] = c; st.push(o) } }
		}
		compLen.push(len)
	}
	const live = edges.map(E => compLen[comp[E.a]] >= 40)
	return { nodes, adj, edges, live, mine: (x, z) => inside(x, z) || nearRail(x, z, 30), length: edges.reduce((a, E, i) => a + (live[i] ? E.L : 0), 0) }
}

export function buildPedestrians({ paths, parks, rail, sea, proj, small = false, seed = 7, people: persons = null, regularUrl = null, crowdUrl = null, city = null, lift = null }) // lift(x, z): metres above the ground there, on steps and terraces
	 {
	const net = buildNetwork({ paths, parks, rail, sea, proj })
	const { edges, live } = net
	net.open = e => live[e]
	const group = new THREE.Group()
	group.name = 'pedestrians'
	const rnd = mulberry(seed)
	const pickR = a => a[Math.floor(rnd() * a.length)]

	// walkers: groups of 1-3 sharing a route; spread over the paths by length
	const people = Math.round(net.length / 100 * PEAK * (small ? 0.45 : 1))
	const cum = [], liveIdx = []
	let tot = 0
	edges.forEach((E, i) => { if (live[i]) { tot += E.L; cum.push(tot); liveIdx.push(i) } })
	const walkers = []
	let nPeople = 0
	// a group of one to three on edge e of a network, somewhere along it
	const party = (net, e, side) => {
		const r = rnd(), n = r < 0.5 ? 1 : r < 0.85 ? 2 : 3
		const v0 = 1.05 + rnd() * 0.45
		const members = []
		for (let k = 0; k < n; k++) {
			const kidOk = n > 1 && k === n - 1 && rnd() < 0.35
			const dress = rnd() < (kidOk ? 0.45 : 0.42)
			members.push({
				kind: dress ? 1 : 0, face: 3 + (dress ? 1 : 0) + (kidOk ? 2 : 0),
				scale: kidOk ? 0.55 + rnd() * 0.2 : (dress ? 0.9 : 0.95) + rnd() * 0.15,
				wide: kidOk ? 0.95 + rnd() * 0.1 : 0.86 + rnd() * rnd() * 0.5, // broader or slighter
				top: pickR(TOPS), low: dress ? pickR(DRESS) : pickR(LOWS), tone: Math.min(1, rnd() * rnd() * 1.6),
				x: 0, z: 0, h: 0, ph: rnd() * 6.28, placed: false,
			})
		}
		return {
			net, e, dir: rnd() < 0.5 ? 0 : 1, s: rnd() * net.edges[e].L, v: v0, v0, vt: v0, n, members,
			off: side(n), wait: 0, nextStop: 20 + rnd() * 200, r: rnd(), on: false,
		}
	}
	while (tot > 0 && nPeople < people) {
		const t = rnd() * tot
		let lo = 0, hi = cum.length - 1
		while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < t) lo = m + 1; else hi = m }
		const w = party(net, liveIdx[lo], () => 0.5 + rnd() * 0.8)
		walkers.push(w)
		nPeople += w.n
	}
	// the regular on the promenade: always out, never in a hurry, stops now and then to look at the sea
	const promIdx = liveIdx.filter(i => edges[i].prom)
	if (promIdx.length) {
		const e = pickR(promIdx)
		walkers.push({
			net, e, dir: rnd() < 0.5 ? 0 : 1, s: rnd() * edges[e].L, v: 0.95, v0: 0.95, vt: 0.95, n: 1, special: true,
			members: [{ kind: 2, face: 2, scale: 1.13, wide: 1, top: 0xc8c8c2, low: 0x2a2d33, tone: 0.3, x: 0, z: 0, h: 0, ph: 0, placed: false }],
			off: 0.9, wait: 0, nextStop: 40 + rnd() * 120, r: -1, on: false,
		})
		nPeople++
	}

	// drawing: one mesh per build, instance colour = top, aLow = trousers or dress + skin tone, aWalk =
	// gait phase and swing
	const cityCap = city ? small ? 220 : 700 : 0
	const cap = Math.min(nPeople + cityCap, small ? 900 : 2400), faceCap = Math.min(nPeople + cityCap, small ? 250 : 600)
	const mat = material()
	const caps = [cap, cap, 1, faceCap, faceCap, faceCap / 2, faceCap / 2]
	const meshes = [0, 1, 2, 3, 4, 5, 6].map(kind => {
		const geo = kind < 3 ? figure(kind) : new THREE.BufferGeometry(), c = caps[kind]
		const low = new THREE.InstancedBufferAttribute(new Float32Array(c * 4), 4).setUsage(THREE.DynamicDrawUsage)
		const walk = new THREE.InstancedBufferAttribute(new Float32Array(c * 2), 2).setUsage(THREE.DynamicDrawUsage)
		geo.setAttribute('aLow', low); geo.setAttribute('aWalk', walk)
		const m = new THREE.InstancedMesh(geo, mat, Math.max(c, 1))
		m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
		m.setColorAt(0, new THREE.Color()) // allocates instanceColor
		m.instanceColor.setUsage(THREE.DynamicDrawUsage)
		m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true
		m.userData = { low, walk }
		m.userData.ready = kind < 3 // the crowd's builds once loaded; drawn only with someone in them (update)
		group.add(m)
		return m
	})
	// the crowd's faces: off until setFaces(true) (the cheat code), which loads crowd.glb the first time
	let faces = false, wantFaces = false, crowd = null
	const setFaces = (on = !wantFaces) => {
		wantFaces = on
		if (on && !crowd && crowdUrl) crowd = loadCrowd(crowdUrl).catch(() => null).then(c => { if (c) dressCrowd(c); return c })
		faces = on && meshes[3].userData.ready
		return on
	}
	const dressCrowd = c => {
		const cmat = material(c.map, true)
		CROWD.forEach((name, i) => {
			const m = meshes[3 + i], g = c.geos[name]
			g.setAttribute('aLow', m.userData.low); g.setAttribute('aWalk', m.userData.walk)
			m.geometry.dispose(); m.geometry = g; m.material = cmat; m.userData.ready = true
		})
		solidify(meshes[3]) // the daytime lift, as the regular's (the material is shared)
		faces = wantFaces
	}

	// people close by as people (people.mjs), not on phones; box figures until they have loaded, and if they fail
	let real = null, coming = !!(persons && !small) // on their way: no box figures close by meanwhile, they would only flash up
	const guests = [] // people put somewhere by hand: what people.mjs' add takes, and who
	if (coming) loadPeople(persons).then(r => { real = r; group.add(r.group) }).catch(e => console.warn('people:', e.message)).finally(() => { coming = false })

	// the regular in full (regularUrl): his own mesh sharing his instance (matrix, colour, gait); the box
	// figure stands in until it has loaded. In the figure's units already, with a part attribute for the gait.
	const reg = meshes[2]
	const own = new THREE.InstancedMesh(new THREE.BufferGeometry(), mat, 1)
	own.instanceMatrix = reg.instanceMatrix; own.instanceColor = reg.instanceColor
	own.count = 0; own.visible = false; own.frustumCulled = false; own.castShadow = true; own.receiveShadow = true
	group.add(own)
	if (regularUrl) loadGLB(regularUrl).then(root => {
		let src = null
		root?.updateMatrixWorld(true)
		root?.traverse(o => { if (o.isMesh && !src) src = o })
		if (!src) return
		// to plain floats: meshopt leaves attributes quantised (normalised integers)
		const g = plainGeometry(src)
		if (!g.attributes.part) return
		g.setAttribute('aLow', reg.userData.low); g.setAttribute('aWalk', reg.userData.walk)
		own.geometry.dispose()
		own.geometry = g
		own.material = material(src.material.map)
		solidify(own) // the daytime lift of the other downloaded models (the scan's texture has its own shading)
		own.userData.ready = true; reg.userData.ready = false
	})

	const advance = walking(rnd, city?.crossings)

	// The rest of the city, 2,900 km of street, is not walked all at once: people are kept up only around the
	// camera, as many as its pavements hold at this hour. They come and go between CALM and NEAR, out of close
	// sight; after a jump of the camera, anywhere. The network is built a few milliseconds a frame.
	const strollers = [], LEAVE = NEAR + 40
	let cityNet = null, job = city && cityPaths(city.doc, proj, { ...city, keep: (x, z) => !net.mine(x, z), zebras: city.crossings && new Set(city.crossings.keys()) })
	let near = [], nearSum = 0, nearAt = null, tick = 0, nCity = 0
	const work = ms => { // the network, then what the satellite houses close (addHouses)
		const t = performance.now()
		while (job && performance.now() - t < ms) { const r = job.next(); if (r.done) { if (!cityNet) { cityNet = r.value; for (const S of city.busy || []) cityNet.busy(S) } while (drawTo.length) cityNet.draw(drawTo.shift()); near = []; nearAt = null; job = queue.length ? cityNet.closeUnder(queue.shift()) : null } }
	}
	// where people are drawn to (cityWalkCore.mjs, draw): [{ x, z, v }], e.g. the metro's doors; kept until the network is built
	const drawTo = []
	const addDraws = points => { if (!city) return; if (cityNet) { cityNet.draw(points); near = []; nearAt = null } else drawTo.push(points) }
	const queue = []
	const addHouses = houses => { if (!city) return; queue.push(houses); if (!job) job = cityNet.closeUnder(queue.shift()) }
	const spot = w => { const E = w.net.edges[w.e], s = w.dir === 0 ? w.s : E.L - w.s, a = w.net.nodes[E.a]; return [a[0] + E.dx * s, a[1] + E.dz * s] }
	function populate(dt, cam, hour, far) {
		if (job) work(cityNet ? 4 : 10) // quicker until there is a network to walk on
		if (!cityNet || (tick -= dt) > 0) return
		tick = 0.4
		if (far) { strollers.length = 0; nCity = 0; nearAt = null; return }
		const jump = !nearAt || Math.hypot(cam.x - nearAt[0], cam.z - nearAt[1]) > 100
		if (jump || Math.hypot(cam.x - nearAt[0], cam.z - nearAt[1]) > 20) {
			nearAt = [cam.x, cam.z]; near = []; nearSum = 0
			for (const e of cityNet.near(cam.x, cam.z, NEAR)) if (cityNet.open(e) && !cityNet.edges[e].zebra) { const E = cityNet.edges[e]; nearSum += E.L * E.on / 100; near.push([e, nearSum]) }
		}
		const want = Math.min(cityCap, nearSum * at24(CITY_DAY, hour) * (small ? 0.45 : 1))
		for (let i = strollers.length - 1; i >= 0; i--) {
			const w = strollers[i], [x, z] = spot(w), d = Math.hypot(x - cam.x, z - cam.z)
			if (d > LEAVE || !cityNet.open(w.e) || (nCity > want + 3 && d > CALM)) { nCity -= w.n; strollers[i] = strollers[strollers.length - 1]; strollers.pop() }
		}
		for (let tries = 0; nCity < want - 1 && near.length && tries < (jump ? 4000 : 60); tries++) {
			const t = rnd() * nearSum
			let lo = 0, hi = near.length - 1
			while (lo < hi) { const m = (lo + hi) >> 1; if (near[m][1] < t) lo = m + 1; else hi = m }
			const w = party(cityNet, near[lo][0], n => (rnd() - 0.5) * (n > 2 ? 0.3 : 0.9)) // a pavement is narrow: about its middle
			const [x, z] = spot(w), d = Math.hypot(x - cam.x, z - cam.z)
			if (d > NEAR || (!jump && d < CALM)) continue
			w.on = true
			strollers.push(w); nCity += w.n
		}
	}

	// on a walking street everyone has a lane; whoever comes up behind someone slower, or standing, goes round
	const lane = (w, E) => {
		const on = E.wide.way * (w.dir === 0 ? 1 : -1), L = E.wide.lanes[on > 0 ? 0 : 1]
		if (w.lane?.on !== on) { const r = L[Math.floor(rnd() * L.length)], half = (w.n - 1) * 0.31; w.lane = { on, lo: Math.min(r[0] + half, (r[0] + r[1]) / 2), hi: Math.max(r[1] - half, (r[0] + r[1]) / 2) }; w.lane.at = w.lane.lo + rnd() * (w.lane.hi - w.lane.lo) }
		return w.lane
	}
	let street = [], before = []
	function pass(w, E, x, z, dt) {
		const l = lane(w, E), s = w.dir === 0 ? 1 : -1, hx = E.dx * s, hz = E.dz * s
		let slow = Infinity
		for (const o of before) {
			if (o.w === w || o.on !== l.on) continue
			const dx = o.x - x, dz = o.z - z, a = dx * hx + dz * hz, b = o.at - l.at, room = 0.7 + (o.n + w.n - 2) * 0.31
			if (a < 0 || a > 3.5 || Math.abs(b) > room || (a < 0.05 && w.r < o.w.r)) continue
			if (w.v > 0.2) l.at = Math.min(l.hi, Math.max(l.lo, l.at + (b > 0 ? -1 : 1) * 0.6 * dt))
			if (a < 1.3 && o.v < w.v) slow = Math.min(slow, Math.max(o.v, 0.45))
		}
		street.push({ w, x, z, on: l.on, at: l.at, n: w.n, v: w.v })
		return slow
	}

	// out of the way of a car that comes at them: aside, the faster the later they see it, and back to their path after
	function makeWay(m, car, dt) {
		const v = Math.hypot(car.vx, car.vz), dx = m.x - car.x, dz = m.z - car.z
		if (Math.abs(dx) > 30 || Math.abs(dz) > 30) return
		const ux = v > 0.5 ? car.vx / v : 0, uz = v > 0.5 ? car.vz / v : 0, a = dx * ux + dz * uz, b = dz * ux - dx * uz, room = car.hw + 0.75
		if (a < -2.8 || a > 3 + v * 1.3 || Math.abs(b) > room || (v <= 0.5 && Math.hypot(dx, dz) > 2.3)) return
		const s = b < 0 ? -1 : 1, go = Math.min(room - Math.abs(b), (a < 3.5 ? 9 : 4) * dt + (a < 2.4 ? room - Math.abs(b) : 0))
		if (v > 0.5) { m.x -= uz * s * go; m.z += ux * s * go }
	}

	const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color()
	const FACE2 = FACE * FACE
	let drawn = 0, aside = null

	function update(dt, { cam, hour, y = 0.08, above = 0, car = null }) { // above: the camera over the ground, m; car: the player's, { x, z, vx, vz, hw }
		dt = Math.min(Math.max(dt, 0), 0.25)
		const share = at24(DAY, hour)
		const cx = cam.x, cz = cam.z, far = cam.y > NEAR * 1.5 // too high up to see anyone
		const n = [0, 0, 0, 0, 0, 0, 0]
		populate(dt, cam, hour, far)
		real?.begin(dt)
		before = street; street = []
		for (const crowd of [walkers, strollers]) for (const w of crowd) {
			const { nodes, edges } = w.net, E0 = edges[w.e], s0 = w.dir === 0 ? w.s : E0.L - w.s
			const px = nodes[E0.a][0] + E0.dx * s0, pz = nodes[E0.a][1] + E0.dz * s0
			const d2 = (px - cx) ** 2 + (pz - cz) ** 2
			// out or home with the hour, but never in sight of the camera
			const want = w.net !== net || w.r < share
			if (want !== w.on && (far || d2 > CALM * CALM)) { w.on = want; for (const m of w.members) m.placed = false }
			if (!w.on) continue
			// stroll, now and then stand a while
			if (w.next) w.vt = 0 // at the kerb, waiting to cross
			else if (E0.zebra) w.vt = Math.max(w.v0, 1.25)
			else if (w.wait > 0) { w.wait -= dt; w.vt = 0 }
			else { w.vt = w.v0; w.nextStop -= w.v * dt; if (w.nextStop < 0) { w.wait = 4 + rnd() * 25; w.nextStop = 60 + rnd() * 300 } }
			if (E0.wide && !far) w.vt = Math.min(w.vt, pass(w, E0, px, pz, dt))
			w.v += Math.sign(w.vt - w.v) * Math.min(Math.abs(w.vt - w.v), 1.2 * dt)
			w.s += w.v * dt
			advance(w, dt)
			if (far || d2 > NEAR * NEAR) { for (const m of w.members) m.placed = false; continue }
			// draw: side by side across the path, to the right of the way they walk
			const E = edges[w.e], s = w.dir === 0 ? w.s : E.L - w.s
			const hx = w.dir === 0 ? E.dx : -E.dx, hz = w.dir === 0 ? E.dz : -E.dz
			const bx = nodes[E.a][0] + E.dx * s, bz = nodes[E.a][1] + E.dz * s
			const k = Math.min(1, dt * 3), side = E.wide ? lane(w, E).at * lane(w, E).on : w.off // to the right of the way they walk
			if (!w.members[0].placed) w.o = side
			else w.o += Math.sign(side - w.o) * Math.min(Math.abs(side - w.o), 0.6 * dt)
			// standing still: a group turns in to talk (each to the group's middle, the middle one of three to one of
			// the others), someone alone on the promenade to the sea
			const still = w.wait > 0 && w.v < 0.3
			const o0 = w.o - (w.n - 1) * 0.31, o1 = w.o + (w.n - 1) * 0.31, past = aside && aside(bx - hz * o0, bz + hx * o0, bx - hz * o1, bz + hx * o1) // round a bus shelter
			w.members.forEach((m, i) => {
				const o = w.o + (i - (w.n - 1) / 2) * 0.62
				const tx = bx - hz * o + (past ? past[0] : 0), tz = bz + hx * o + (past ? past[1] : 0)
				if (!m.placed) { m.x = tx; m.z = tz; m.h = Math.atan2(hx, hz); m.placed = true }
				else {
					// eased, so the corners of the paths are rounded off
					const ox = m.x, oz = m.z
					m.x += (tx - m.x) * k; m.z += (tz - m.z) * k
					const mx = m.x - ox, mz = m.z - oz
					let th = null
					if (w.next) { const F = edges[w.next[0]], a = nodes[F.a], b = nodes[F.b], f = w.next[1] ? -1 : 1; th = Math.atan2((b[0] - a[0]) * f, (b[1] - a[1]) * f) } // towards the other side
					else if (still) {
						if (w.n > 1) { const side = i - (w.n - 1) / 2 || 0.5; th = Math.atan2(hz * side, -hx * side) } // across the path, to the others
						else if (E.sea) th = Math.atan2(E.sea[0], E.sea[1])
					} else if (mx * mx + mz * mz > 1e-6) th = Math.atan2(mx, mz)
					if (th !== null) { const dh = mod(th - m.h + Math.PI, 2 * Math.PI) - Math.PI; m.h += dh * Math.min(1, dt * (still || w.next ? 1.5 : 6)) }
				}
				if (car) makeWay(m, car, dt)
				const d = Math.hypot(m.x - cx, m.z - cz, above), child = m.face > 4, own = m.tone * 97.31 % 1
				let who = -1
				if (real && !faces && m.kind < 2 && d < REACH) who = m.who ??= real.pick(m.kind ? 'woman' : 'man', child, m.tone * 613.7 % 1)
				const size = child ? 0.86 + (m.scale - 0.55) * 1.6 : 0.95 + (m.scale * 7.3 % 1) * 0.09
				const stride = who < 0 ? STRIDE * m.scale : real.who[who].clips.stride * size
				m.ph += w.v * dt / stride * 2 * Math.PI
				if (who >= 0) {
					const worn = k => wornBy(real.who[who], k, own)
					if (real.add(who, { x: m.x, y: (E.y ?? y) + (lift ? lift(m.x, m.z, E.y ?? y) : 0), z: m.z, h: m.h, size, wide: 0.97 + (m.wide - 0.86) * 0.12, top: child ? m.top : worn(0), low: worn(1), tone: m.tone, ph: m.ph, go: Math.min(1, w.v / 0.7), talks: still && w.n > 1 && i % 2 === 0, own }, d)) return
				}
				if (coming && !faces && d < REACH) return
				if (!inView.sees(m.x, cam.y - above, m.z, 12)) return // (12 m: the ground is not level)
				m.near = d2 < (m.near ? FACE2 * 1.1 : FACE2 * 0.9) // a margin, so no one flickers between the two at FACE
				let kind = faces && m.face > 2 && m.near ? m.face : m.kind
				if (n[kind] >= caps[kind]) kind = m.kind // the face builds full: a box figure
				const mesh = meshes[kind], j = n[kind]
				if (j >= caps[kind]) return
				n[kind]++
				mesh.setMatrixAt(j, m4.compose(v3.set(m.x, (E.y ?? y) + (lift ? lift(m.x, m.z, E.y ?? y) : 0), m.z), q.setFromAxisAngle(up, m.h), sc.set(m.scale * m.wide, m.scale, m.scale * (0.4 + 0.6 * m.wide))))
				mesh.setColorAt(j, col.setHex(m.top))
				col.setHex(m.low)
				mesh.userData.low.setXYZW(j, col.r, col.g, col.b, m.tone)
				mesh.userData.walk.setXY(j, m.ph, Math.min(1, w.v / 0.9) * (m.kind === 1 ? 0.34 : 0.42)) // shorter steps in a dress
			})
		}
		// an instanced mesh with no instances still costs a draw and a shadow draw
		meshes.forEach((m, i) => {
			m.count = n[i]; m.visible = n[i] > 0 && m.userData.ready
			m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true
			m.userData.low.needsUpdate = true; m.userData.walk.needsUpdate = true
		})
		if (real) for (const g of guests) real.add(g.who, g, Math.hypot(g.x - cx, g.z - cz, above))
		const seen = real?.end() ?? 0
		own.count = n[2]; own.visible = n[2] > 0 && own.userData.ready === true
		drawn = n.reduce((a, b) => a + b, seen)
		return drawn
	}
	return {
		group, update, net, guests, get real() { return real }, get coming() { return coming }, setFaces, addHouses, addDraws, stepAside(f) { aside = f },
		get city() { return { net: cityNet, people: nCity, strollers } },
		get faces() { return wantFaces },
		get count() { return walkers.reduce((a, w) => a + (w.on ? w.n : 0), 0) },
		get drawn() { return drawn },
		total: nPeople,
		// where the regular is (for finding him from the console): [x, z]
		get regular() { const w = walkers.find(w => w.special); if (!w) return null; const E = net.edges[w.e], s = w.dir === 0 ? w.s : E.L - w.s; return [net.nodes[E.a][0] + E.dx * s, net.nodes[E.a][1] + E.dz * s] },
	}
}
