// Parked cars along the kerbs: one every ~6 m in the parking strips streets.mjs draws (secondary,
// tertiary and residential streets, or wherever OSM's parking:* tags put cars on both sides), not near
// junctions, driveways, crossings or signals, not on bridges and their ramps, and not where the strip
// was pulled in against the other half of a dual carriageway. Fuller in the inner city.
// Instanced in 500 m tiles: two boxes beyond LOD, hidden beyond FAR, shadows only within SHADOW.
import * as THREE from 'three'
import { rim } from './toon.mjs?v=8'
import { travelHwOf, sideOf, hwOf } from './streets.mjs?v=39'
import { lodOf, updateLod } from './tiles.mjs?v=11'

const SLOT = 6.0, PARK_MIN = 2, CELL = 24
const TILE = 500, LOD = 300, FAR = 900, SHADOW = 320
const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v) }
const segDist = (x, z, a, b) => {
	const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz
	const t = l2 ? Math.min(Math.max(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0), 1) : 0
	return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)
}
class Grid {
	constructor() { this.m = new Map() }
	add(x0, z0, x1, z1, item) {
		for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++)
			for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
				const k = i * 100003 + j; let a = this.m.get(k); if (!a) this.m.set(k, a = []); a.push(item)
			}
	}
	near(x, z, f) {
		const a = this.m.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL))
		if (a) for (const it of a) if (f(it)) return true
		return false
	}
}

// the colours of the Zhiguli years: ivory, beige, sky blue, cherry, red, navy, bottle green, mustard, brown
export const PAINT = [[0xf3ecd8, 24], [0xdcc698, 16], [0x8fb0bb, 10], [0x7c2430, 12], [0xbd3f2b, 10], [0x2d4468, 9], [0x3d6048, 8], [0xcf9a35, 7], [0x6d4b35, 4]]
const PAINT_SUM = PAINT.reduce((a, p) => a + p[1], 0)
function paint(r) { for (const [c, w] of PAINT) { if ((r -= w / PAINT_SUM) < 0) return c } return PAINT[0][0] }

// returns [[x, z, heading, kind]]; kind 0 = saloon (a Zhiguli), 1 = its estate, 2 = the short 4x4 (a Niva)
// centre: [x, z]; density falls from `full` near it to `sparse` at `reach` m and beyond (no cars further)
export function parkedCarSpots(roadsDoc, proj, { centre, reach = 9000, full = 0.78, sparse = 0.35, elev = null } = {}) {
	const roads = roadsDoc.roads.filter(r => r.p.length > 1)
	const P = roads.map(r => r.p.map(([lon, lat]) => proj(lon, lat)))
	const rgrid = new Grid()
	const addSeg = (a, b, hw, ri, pad) => {
		const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
		rgrid.add(Math.min(a[0], b[0]) - pad, Math.min(a[1], b[1]) - pad, Math.max(a[0], b[0]) + pad, Math.max(a[1], b[1]) + pad, { a, b, hw, ri, dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l })
	}
	roads.forEach((r, ri) => { const hw = hwOf(r); for (let i = 1; i < P[ri].length; i++) addSeg(P[ri][i - 1], P[ri][i], hw, ri, hw + 8) })
	for (const m of roadsDoc.minor || []) {
		const Q = m.p.map(([lon, lat]) => proj(lon, lat))
		for (let i = 1; i < Q.length; i++) addSeg(Q[i - 1], Q[i], 2.2, -1, 8)
	}
	const stops = new Grid()
	for (const c of [...(roadsDoc.crossings || []), ...(roadsDoc.signals || [])]) { const [x, z] = proj(c[0], c[1]); stops.add(x - 9, z - 9, x + 9, z + 9, [x, z]) }

	const out = []
	roads.forEach((r, ri) => {
		if (r.n || r.m || r.b || sideOf(r) < PARK_MIN) return
		const Q = P[ri], E = elev?.of(r), off = travelHwOf(r) + sideOf(r) / 2
		const dc = Math.hypot(Q[0][0] - centre[0], Q[0][1] - centre[1])
		if (dc > reach) return
		const fill = full + (sparse - full) * Math.min(dc / reach, 1)
		let u0 = 0
		for (const side of [-1, 1]) {
			let d = SLOT * (0.5 + hash(ri, side)), run = 0
			for (let i = 1; i < Q.length; i++) {
				const a = Q[i - 1], b = Q[i], L = Math.hypot(b[0] - a[0], b[1] - a[1])
				if (L < 1e-6) continue
				const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L
				for (; d < L; d += SLOT) {
					const x = a[0] + tx * d - tz * off * side, z = a[1] + tz * d + tx * off * side
					// gaps come in runs, like real kerbs: an empty stretch, then a row of cars
					if (run <= 0) run = (hash(x * 0.3, z * 0.3) < fill ? 1 : -1) * (1 + Math.floor(hash(z, x) * 5))
					const take = run > 0
					run += run > 0 ? -1 : 1
					if (!take) continue
					if (E && E.h(u0 + d) > 0.05) continue
					if (stops.near(x, z, ([sx, sz]) => Math.hypot(x - sx, z - sz) < 9)) continue
					// clear of every other carriageway (the other half of a dual one included) and of cross
					// streets and driveways by a car length; the street's own continuation doesn't count
					if (rgrid.near(x, z, s => s.ri !== ri && segDist(x, z, s.a, s.b) < s.hw + (s.ri >= 0 && Math.abs(s.dx * tx + s.dz * tz) > 0.95 ? 0.8 : 4))) continue
					// a car points along the traffic of its side (both ways parked on one-way streets)
					const forward = r.o ? hash(x, z * 3) < 0.8 : side > 0
					const kr = hash(x * 3, z), kind = kr < 0.5 ? 0 : kr < 0.78 ? 1 : 2
					out.push([x + tx * (hash(z, 7) - 0.5) * 0.6, z + tz * (hash(z, 7) - 0.5) * 0.6, Math.atan2(forward ? tx : -tx, forward ? tz : -tz), kind])
				}
				d -= L; u0 += L
			}
			u0 = 0
		}
	})
	return out
}

// One low-poly car per kind, along +z, 1 m units: paint (instance colour) on the body, dark glass and
// tyres (150 vertices); lod: body, cabin and roof only (90)
export function carGeometry(kind, lod = false) {
	const L = [4.1, 4.1, 3.75][kind], W = [1.62, 1.62, 1.68][kind], H = [1.42, 1.44, 1.62][kind]
	const pos = [], col = [], pnt = [], idx = []
	const quad = (a, b, c, d, rgb, p) => {
		const n = pos.length / 3
		for (const v of [a, b, c, d]) { pos.push(...v); col.push(...rgb); pnt.push(p) }
		idx.push(n, n + 1, n + 2, n, n + 2, n + 3)
	}
	// a box with its top face shrunk to [tz0, tz1] x [-tw, tw]: the body (straight) and the cabin (tapered)
	const prism = (y0, y1, z0, z1, w, tz0, tz1, tw, side, front, back, top, p) => {
		const b = [[-w, y0, z0], [w, y0, z0], [w, y0, z1], [-w, y0, z1]], t = [[-tw, y1, tz0], [tw, y1, tz0], [tw, y1, tz1], [-tw, y1, tz1]]
		quad(t[0], t[3], t[2], t[1], top, p)
		quad(b[0], b[1], t[1], t[0], back, p) // rear
		quad(b[2], b[3], t[3], t[2], front, p) // front
		quad(b[1], b[2], t[2], t[1], side, p)
		quad(b[3], b[0], t[0], t[3], side, p)
	}
	const W2 = W / 2, z0 = -L / 2, z1 = L / 2, white = [1, 1, 1], glass = [0.05, 0.06, 0.07]
	const sill = 0.32, belt = kind === 2 ? 1.0 : 0.88
	if (!lod) return toyCar(kind, L, W, H, belt, prism, quad, { pos, col, pnt, idx })
	// lower body: rear panel and front fascia carry tail and head lamps as a darker/brighter tint
	prism(lod ? 0.12 : sill, belt, z0, z1, W2, z0 + 0.05, z1 - 0.12, W2 - 0.02, white, [0.9, 0.9, 0.88], [0.8, 0.78, 0.78], white, 1)
	// cabin: glass all round, painted roof
	const [c0, c1, r0, r1] = cabinOf(kind, z0, z1)
	prism(belt, H - 0.06, c0, c1, W2 - 0.04, r0, r1, W2 - 0.16, glass, glass, glass, glass, 0)
	prism(H - 0.06, H, r0, r1, W2 - 0.16, r0 + 0.04, r1 - 0.04, W2 - 0.2, white, white, white, white, 1)
	return finish({ pos, col, pnt, idx })
}
function finish({ pos, col, pnt, idx }) {
	let g = new THREE.BufferGeometry()
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
	g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
	g.setAttribute('paint', new THREE.Float32BufferAttribute(pnt, 1))
	g.setIndex(idx)
	g = g.toNonIndexed() // flat shading: every face its own normal
	g.computeVertexNormals()
	return g
}

// the cabin's foot (c0, c1) and roof (r0, r1), from the tail to the nose
const cabinOf = (kind, z0, z1) => kind === 0 ? [z0 + 0.82, z1 - 1.2, z0 + 1.2, z1 - 1.72] : kind === 1 ? [z0 + 0.06, z1 - 1.2, z0 + 0.3, z1 - 1.72] : [z0 + 0.06, z1 - 1.12, z0 + 0.34, z1 - 1.52]

// A toy of the same car, as long and as wide: the square three-box cars every yard in Baku had. A boot and a bonnet as
// flat as tables, tall thin-posted glass, a chrome bumper at each end, a black grille with round lamps in it, small wheels
// under square arches. ~700 vertices; lod's block stands for it from afar
function toyCar(kind, L, W, H, belt, prism, quad, out) {
	const W2 = W / 2, z0 = -L / 2, z1 = L / 2, white = [1, 1, 1], glass = [0.13, 0.19, 0.21], shine = [0.3, 0.38, 0.38], dark = [0.035, 0.032, 0.035], trim = [0.12, 0.11, 0.11], chrome = [0.78, 0.76, 0.7]
	const body = (y0, y1, a, b, w, ta, tb, tw, c = white, p = 1) => prism(y0, y1, a, b, w, ta, tb, tw, c, c, c, c, p)
	const niva = kind === 2, lift = niva ? 0.08 : 0, mid = 0.64 + lift
	body(0.22 + lift, 0.34 + lift, z0 + 0.12, z1 - 0.12, W2 - 0.08, z0 + 0.06, z1 - 0.06, W2 - 0.03, trim, 0) // sills
	body(0.34 + lift, mid, z0 + 0.05, z1 - 0.05, W2 - 0.03, z0 + 0.02, z1 - 0.02, W2)
	body(mid, belt, z0 + 0.02, z1 - 0.02, W2, z0 + 0.07, z1 - 0.1, W2 - 0.06) // a crease along the side, then flat decks
	body(mid - 0.015, mid + 0.015, z0 + 0.3, z1 - 0.3, W2 + 0.012, z0 + 0.3, z1 - 0.3, W2 + 0.012, niva ? trim : chrome, 0) // the moulding
	for (const [a, b] of [[z1 - 0.06, z1 + 0.09], [z0 - 0.09, z0 + 0.06]]) body(0.4 + lift, 0.51 + lift, a, b, W2 + 0.01, a, b, W2 + 0.01, chrome, 0) // bumpers
	const [c0, c1, r0, r1] = cabinOf(kind, z0, z1), g1 = H - 0.09
	prism(belt, g1, c0, c1, W2 - 0.08, r0, r1, W2 - 0.17, glass, shine, shine, glass, 0)
	body(g1, H - 0.02, r0 - 0.05, r1 + 0.06, W2 - 0.14, r0 + 0.01, r1 - 0.02, W2 - 0.17)
	body(H - 0.02, H, r0 + 0.01, r1 - 0.02, W2 - 0.17, r0 + 0.12, r1 - 0.14, W2 - 0.3)
	// painted posts: the corners and between the doors
	const wx = t => W2 - 0.08 - 0.09 * t + 0.012
	for (const s of [-1, 1]) for (const [a, b, w] of [[c0 + 0.03, r0 + 0.02, 0.07], [c1 - 0.03, r1 - 0.02, 0.05], [(r0 + r1) / 2 - 0.1, (r0 + r1) / 2 - 0.1, 0.045], ...(kind === 1 ? [[r0 + 0.72, r0 + 0.72, 0.045]] : [])])
		quad([s * wx(0), belt, a - w], [s * wx(0), belt, a + w], [s * wx(1), g1, b + w], [s * wx(1), g1, b - w], white, 1)
	const disc = (x, y, z, r, axis, c, n = 8) => { for (let i = 0; i < n; i += 2) { const p = j => { const a = j / n * Math.PI * 2, u = Math.cos(a) * r, v = Math.sin(a) * r; return axis ? [x + u, y + v, z] : [x, y + v, z + u] }; quad([x, y, z], p(i), p(i + 1), p(i + 2), c, 0) } }
	const R = niva ? 0.35 : 0.3
	for (const zc of [z0 + 0.82, z1 - 0.72]) for (const s of [-1, 1]) {
		const xo = s * (W2 + 0.025), xi = s * (W2 - 0.2), n = 10
		for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, P = (x, t) => [x, R + Math.sin(t) * R, zc + Math.cos(t) * R]; quad(P(xi, a), P(xo, a), P(xo, b), P(xi, b), dark, 0) }
		disc(xo, R, zc, R, 0, dark, 10); disc(xo + s * 0.012, R, zc, R * 0.6, 0, chrome)
	}
	const face = (x0, x1, y0, y1, z, c) => quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c, 0)
	const F = z1 + 0.004, B = z0 - 0.004, y0 = mid - 0.05, y1 = belt - 0.05
	face(-W2 + 0.1, W2 - 0.1, y0, y1, F, trim) // the grille, across the whole nose
	for (const s of [-1, 1]) {
		const lamp = [1.5, 1.35, 0.95]
		disc(s * (W2 - 0.23), (y0 + y1) / 2, F + 0.012, 0.095, 1, lamp)
		if (!niva) disc(s * (W2 - 0.43), (y0 + y1) / 2, F + 0.012, 0.08, 1, lamp) // twin lamps, as the 2106 has
		const a = s * (W2 - 0.12), b = s * (W2 - 0.44)
		face(Math.min(a, b), Math.max(a, b), y0, y1 - 0.02, B, [0.7, 0.05, 0.03]); face(Math.min(a, a - s * 0.09), Math.max(a, a - s * 0.09), y0, y1 - 0.02, B - 0.006, [0.95, 0.42, 0.05])
	}
	face(-0.26, 0.26, 0.4 + lift, 0.51 + lift, z1 + 0.1, [0.9, 0.89, 0.84]); face(-0.26, 0.26, 0.55 + lift, 0.66 + lift, B - 0.03, [0.9, 0.89, 0.84])
	if (kind === 1) { // the estate's roof rack
		for (const x of [-0.5, 0.5]) body(H + 0.06, H + 0.09, r0 + 0.2, r1 - 0.25, 0.015, r0 + 0.2, r1 - 0.25, 0.015, chrome, 0), shift(out, x, 20)
		for (let k = 0; k < 4; k++) { const z = r0 + 0.25 + k * (r1 - r0 - 0.55) / 3; body(H, H + 0.07, z - 0.015, z + 0.015, 0.52, z - 0.015, z + 0.015, 0.52, chrome, 0) }
	}
	return finish(out)
}
// the last n vertices moved by x
function shift(out, x, n) { for (let i = out.pos.length - n * 3; i < out.pos.length; i += 3) out.pos[i] += x }

export function carMaterial() {
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.42, metalness: 0.25, envMapIntensity: 0.6 })
	mat.onBeforeCompile = sh => {
		rim(sh, 0.12)
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', '#include <common>\nattribute float paint;')
			// the instance colour paints the body only; glass, tyres and lamps keep their own colour
			.replace('#include <color_vertex>', `vColor = vec4(color.rgb, 1.0);
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= mix(vec3(1.0), instanceColor.rgb, paint);
#endif`)
	}
	mat.customProgramCacheKey = () => 'parked-car'
	return mat
}

// y: the street surface (the cars are instanced, so the terrain lifts each by its origin)
export function buildParkedCars(spots, { y = 0.3 } = {}) {
	const group = new THREE.Group(), material = carMaterial(), geos = [0, 1, 2].map(k => carGeometry(k)), lods = [0, 1, 2].map(k => carGeometry(k, true))
	const tiles = new Map()
	spots.forEach((s, i) => {
		const k = Math.floor(s[0] / TILE) + ',' + Math.floor(s[1] / TILE) + ',' + s[3]
		let t = tiles.get(k); if (!t) tiles.set(k, t = []); t.push(i)
	})
	const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), none = new THREE.Vector3(0, 0, 0), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color()
	const list = [], place = []
	for (const [k, idx] of tiles) {
		const [tx, tz, kind] = k.split(',').map(Number)
		const mesh = new THREE.InstancedMesh(geos[kind], material, idx.length)
		idx.forEach((i, j) => {
			const [x, z, h] = spots[i]
			mesh.setMatrixAt(j, m.compose(v.set(x, y, z), q.setFromAxisAngle(up, h), one))
			const col = paint(hash(x * 1.7, z * 0.9))
			mesh.setColorAt(j, c.setHex(col)); place[i] = { mesh, j, col, x, z, h }
		})
		mesh.receiveShadow = true
		mesh.computeBoundingSphere()
		const lod = lodOf(mesh, lods[kind])
		group.add(mesh, lod)
		list.push({ near: mesh, lod, x: (tx + 0.5) * TILE, z: (tz + 0.5) * TILE })
	}
	return {
		mesh: group, count: spots.length, material, spots, colour: i => place[i].col,
		// spot i's car is not drawn (someone took it, or it is drawn finer close by, closeCars.mjs), or is again
		show(i, on) { const p = place[i]; p.mesh.setMatrixAt(p.j, m.compose(v.set(p.x, y, p.z), q.setFromAxisAngle(up, p.h), on ? one : none)); p.mesh.instanceMatrix.needsUpdate = true },
		// true when the set of shadow casters changed (the cached shadow map is stale)
		// (LOD as the crow flies: updateLod's own grows with height, and from above every car in sight was drawn in full, 4 pixels long)
		update: cam => { const y = Math.max(cam.y, 0); return updateLod(list, cam, Math.sqrt(Math.max(LOD * LOD - y * y, 0)) - y * 0.5, FAR, SHADOW) },
	}
}
