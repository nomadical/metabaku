// The International Mugham Center on the boulevard, from photos on Wikimedia Commons, street panoramas from three
// sides and aerial imagery (looked at 2026-12-27, not copied or traced) on OSM's outline.
//
// Two drums shaped like the body of a tar, a big one with the concert hall and a small one, each with a point at one
// end, walls leaning in and a low grey dome. Copper-red panels with scattered window bands; the sides towards the glass
// hall and the sea are mostly glass. Between them a long glass hall, its door facing the avenue, and before the door
// seven white columns in an arc with carved slabs at their feet.
// Heights are measured from the panoramas, give or take a metre. The seaward side is a guess: no photo shows it whole.
import * as THREE from 'three'
import { Mesher } from './stadiumMall.mjs?v=18'

const COPPER = 0x9c5a41, GLASS = 0x2f6660, HALL = 0x2a5c55, ROOF = 0x5a7f88, DOME = 0x9b9c99, WHITE = 0xdcdcd6, SLAB = 0x8b8982, DARK = 0x3a4a48
const N = 96, ROWS = 8, FOOT = -4

// kind 1: glass in panes of 1.5 x 1.45 m. Kind 2: copper panels of the same size, whole panes of them windows, in bands
// at each floor and in runs of unlike length. u, v in metres; aEm the light at night
function material(uNight) {
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15, envMapIntensity: 0.6, side: THREE.DoubleSide })
	mat.onBeforeCompile = sh => {
		sh.uniforms.uNight = uNight
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', '#include <common>\nattribute vec3 aEm; attribute vec3 aW; varying vec3 vEm; varying vec3 vW;')
			.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEm = aEm; vW = aW;')
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', `#include <common>
				uniform float uNight; varying vec3 vEm; varying vec3 vW; float mgGlass;
				float mgR(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`)
			.replace('#include <color_fragment>', `#include <color_fragment>
				vec3 glow = vEm; mgGlass = 0.0;
				if (vW.x > 0.5) {
					vec2 q = vW.yz / vec2(1.5, 1.45), c = floor(q), f = abs(fract(q) - 0.5), px = fwidth(q), w = vec2(0.025);
					vec2 l = smoothstep(0.5 - w - px, 0.5 - w + px * 0.5, f) * min(vec2(1.0), (w * 2.0 + px) / (px * 2.0 + 0.001));
					l = mix(l, w * 2.0, smoothstep(0.3, 0.8, px)); // too fine to draw: their mean
					float bar = max(l.x, l.y), r = mgR(c);
					if (vW.x < 1.5) mgGlass = 1.0;
					else {
						float row = mod(c.y, 3.0), run = mgR(vec2(floor((c.x + c.y * 1.7) / 4.0), c.y));
						mgGlass = row > 0.5 && row < 1.5 ? step(0.55, run) : row > 1.5 ? step(0.9, run) : 0.0;
						if (mgGlass > 0.5) diffuseColor.rgb = vec3(0.03, 0.125, 0.11); else glow = vec3(0.0);
					}
					diffuseColor.rgb *= 0.93 + 0.14 * r * (1.0 - smoothstep(0.3, 0.8, max(px.x, px.y)));
					diffuseColor.rgb *= 1.0 - 0.4 * bar; glow *= (vW.x < 1.5 ? 0.45 + 0.15 * r : 0.6 + 0.8 * r) * (1.0 - 0.7 * bar);
				}`)
			.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (mgGlass > 0.5) roughnessFactor = 0.3;')
			.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow * uNight;')
	}
	return mat
}

// a closed outline through the points, read off at N directions from c
function outline(pts, c) {
	const P = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal').getPoints(pts.length * 8)
	return Array.from({ length: N }, (_, i) => {
		const a = i / N * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a)
		let best = 0
		for (let j = 0; j + 1 < P.length; j++) {
			const ex = P[j + 1].x - P[j].x, ey = P[j + 1].y - P[j].y, d = dx * ey - dy * ex, wx = P[j].x - c[0], wy = P[j].y - c[1]
			if (Math.abs(d) < 1e-9) continue
			const s = (wx * ey - wy * ex) / d, t = (wx * dy - wy * dx) / d
			if (t >= -1e-6 && t <= 1 + 1e-6) best = Math.max(best, s)
		}
		return [c[0] + dx * best, c[1] + dy * best]
	})
}

// all plans in metres east and north of spec.at
export function mughamCenter(spec, proj, uNight) {
	const [X, Z] = proj(spec.at[0], spec.at[1]), m = new Mesher()
	const at = (p, y) => [X + p[0], y, Z - p[1]], mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
	const LIT = [0.2, 0.19, 0.125]

	for (const { foot, roof, h, top, glass, band } of spec.drums) {
		const c = [0, 1].map(k => foot.reduce((s, p) => s + p[k], 0) / foot.length), F = outline(foot, c), R = outline(roof, c)
		const U = [0]
		for (let i = 0; i < N; i++) { const a = F[i], b = F[(i + 1) % N]; U.push(U[i] + Math.hypot(b[0] - a[0], b[1] - a[1])) }
		// the wall leans in more the higher it gets
		const y = r => h * r / ROWS, ring = (i, r) => mix(F[i % N], R[i % N], Math.pow(r / ROWS, 1.5))
		for (let i = 0; i < N; i++) {
			m.quad(at(F[i], FOOT), at(F[(i + 1) % N], FOOT), at(F[(i + 1) % N], 0), at(F[i], 0), COPPER)
			const deg = (i + 0.5) / N * 360
			for (let r = 0; r < ROWS; r++) {
				// glass between two directions (degrees from east, towards north), its edge stepped; or all of it but a band on top
				const stepped = (r * 5 % 3) * 5, pane = band ? y(r) < h - band : deg > glass[0] + stepped && deg < glass[1] - stepped
				m.quad(at(ring(i, r), y(r)), at(ring(i + 1, r), y(r)), at(ring(i + 1, r + 1), y(r + 1)), at(ring(i, r + 1), y(r + 1)), pane ? GLASS : COPPER,
					{ k: pane ? 1 : 2, uv: [[U[i], y(r)], [U[i + 1], y(r)], [U[i + 1], y(r + 1)], [U[i], y(r + 1)]], em: pane ? LIT.map(x => x * 0.6) : LIT })
			}
			// a flat rim, then the dome
			const D = t => j => mix(R[j % N], c, 0.05 + 0.95 * t), Y = t => h + 0.25 + (top - h - 0.25) * Math.sqrt(1 - (1 - t) ** 2)
			m.quad(at(R[i], h), at(R[(i + 1) % N], h), at(D(0)(i + 1), h + 0.25), at(D(0)(i), h + 0.25), WHITE, { face: 1 })
			for (const [a, b] of [[0, 0.12], [0.12, 0.35], [0.35, 0.65], [0.65, 1]]) m.quad(at(D(a)(i), Y(a)), at(D(a)(i + 1), Y(a)), at(D(b)(i + 1), Y(b)), at(D(b)(i), Y(b)), DOME, { face: 1 })
		}
	}

	// the glass hall
	const { plan, h, door } = spec.hall
	m.wall(plan.map(p => { const q = at(p, 0); return [q[0], q[2]] }), FOOT, h, HALL, { k: 1, em: LIT }, true)
	for (const t of THREE.ShapeUtils.triangulateShape(plan.map(p => new THREE.Vector2(...p)), [])) m.tri(...t.map(i => at(plan[i], h)), ROOF, { k: 1, uv: t.map(i => plan[i]), em: LIT.map(x => x * 0.5), face: 1 })
	// its door: a white frame standing a little out of the west end
	const [d0, d1] = door.line, L = Math.hypot(d1[0] - d0[0], d1[1] - d0[1]), a = [(d1[0] - d0[0]) / L, (d1[1] - d0[1]) / L], o = [-a[1], a[0]], s = o[0] < 0 ? 1 : -1
	const f = (u, n, y) => at([d0[0] + a[0] * u + o[0] * s * n, d0[1] + a[1] * u + o[1] * s * n], y), box = (u0, u1, y0, y1, n, col, em) => m.prism([f(u0, 0, 0), f(u1, 0, 0), f(u1, n, 0), f(u0, n, 0)].map(q => [q[0], q[2]]), y0, y1, col, { em })
	const u0 = (L - door.w) / 2, u1 = u0 + door.w
	box(u0, u0 + 0.4, FOOT, door.h, 0.9, WHITE); box(u1 - 0.4, u1, FOOT, door.h, 0.9, WHITE); box(u0, u1, door.h - 0.6, door.h, 0.9, WHITE)
	box(u0 + 0.4, u1 - 0.4, 0, door.h - 0.6, 0.3, DARK, [0.6, 0.55, 0.4])

	// columns: tapering, a collar and a flared top; a carved slab on the avenue's side of each
	const C = spec.columns, tube = (p, r0, r1, y0, y1) => {
		for (let i = 0; i < 14; i++) {
			const q = (j, r, y) => at([p[0] + Math.cos(j / 7 * Math.PI) * r, p[1] + Math.sin(j / 7 * Math.PI) * r], y)
			m.quad(q(i, r0, y0), q(i + 1, r0, y0), q(i + 1, r1, y1), q(i, r1, y1), WHITE, { em: [0.1, 0.1, 0.09] })
			if (y1 >= C.h) m.tri(q(i, r1, y1), q(i + 1, r1, y1), at(p, y1), WHITE, { face: 1 })
		}
	}
	for (const p of C.at) {
		tube(p, 0.5, 0.33, FOOT, C.h - 1.1); tube(p, 0.45, 0.45, C.h - 1.15, C.h - 0.95); tube(p, 0.33, 0.58, C.h - 0.95, C.h)
		const g = [p[0] - 0.75, p[1] - 0.45], w = 0.55
		m.prism([[-0.12, -w], [0.12, -w], [0.12, w], [-0.12, w]].map(q => { const v = at([g[0] + q[0], g[1] + q[1]], 0); return [v[0], v[2]] }), FOOT, 3.6, SLAB)
	}
	return m.mesh(material(uNight))
}
