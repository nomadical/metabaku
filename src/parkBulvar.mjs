// Park Bulvar, the mall on the boulevard, from photos on Wikimedia Commons, street panoramas of the avenue, the
// seaward side and the east end, and aerial imagery (looked at 2026-12-27, not copied or traced) on OSM's outline.
//
// Four silver shells, two to the avenue and two to the sea. Each springs from one point on the ground: from there its
// edge climbs to a white pylon on one side and rolls over into a lip at the building's end on the other. Under them
// stand white blocks with dark strips on a green glass ground floor. A glass egg fills each end; between the pylons
// is a curved glass front to the avenue, and balconies under an eave to the sea.
// Heights are from the panoramas, whose places are only roughly known: give or take two metres. The west end is drawn
// like the east one, which the photos show. The name over the avenue door is not drawn.
import * as THREE from 'three'
import { Mesher } from './stadiumMall.mjs?v=18'

const SILVER = 0x8f9497, UNDER = 0x5b6165, WHITE = 0xd9d8d2, STRIP = 0x2c3134, GREEN = 0x22524d, GLASS = 0x6a9a90, DARK = 0x26383c, SLAB = 0xb9b4aa, SKY = 0x1f2f45, PILLAR = 0x3f6b60
const EGG = [0x3c7a7c, 0x568f91, 0x2d6668, 0x7fa9a9]
const FOOT = -4

// kind 1: glass in panes of 1.8 x 1.9 m with pale bars. Kind 2: metal with seams every 0.6 m of u. Kind 3: one
// triangle of the egg with pale edges (u, v two of its barycentric weights). aEm: the light at night
function material(uNight) {
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2, envMapIntensity: 0.6, side: THREE.DoubleSide })
	mat.onBeforeCompile = sh => {
		sh.uniforms.uNight = uNight
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', '#include <common>\nattribute vec3 aEm; attribute vec3 aW; varying vec3 vEm; varying vec3 vW;')
			.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEm = aEm; vW = aW;')
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', '#include <common>\nuniform float uNight; varying vec3 vEm; varying vec3 vW;')
			.replace('#include <color_fragment>', `#include <color_fragment>
				vec3 glow = vEm;
				if (vW.x > 2.5) {
					vec3 b = vec3(vW.yz, 1.0 - vW.y - vW.z), px = fwidth(b);
					vec3 l = 1.0 - smoothstep(vec3(0.03), vec3(0.03) + px * 1.5, b);
					float bar = max(l.x, max(l.y, l.z)) * (1.0 - 0.75 * smoothstep(0.1, 0.5, px.x));
					diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.68, 0.68), bar * 0.45); glow *= 1.0 - 0.7 * bar;
				} else if (vW.x > 1.5) {
					float q = vW.y / 0.6, px = fwidth(q);
					diffuseColor.rgb *= 1.0 - 0.16 * (1.0 - smoothstep(0.06, 0.06 + px * 1.5, abs(fract(q) - 0.5))) * (1.0 - smoothstep(0.25, 0.7, px));
				} else if (vW.x > 0.5) {
					vec2 q = vW.yz / vec2(1.8, 1.9), f = abs(fract(q) - 0.5), px = fwidth(q), w = vec2(0.03);
					vec2 l = smoothstep(0.5 - w - px, 0.5 - w + px * 0.5, f) * min(vec2(1.0), (w * 2.0 + px) / (px * 2.0 + 0.001));
					l = mix(l, w * 2.0, smoothstep(0.3, 0.8, px)); // too fine to draw: their mean
					float bar = max(l.x, l.y), r = fract(sin(dot(floor(q), vec2(12.9898, 78.233))) * 43758.5453);
					diffuseColor.rgb = mix(diffuseColor.rgb * (0.93 + 0.14 * r), vec3(0.6, 0.66, 0.65), bar * 0.6); glow *= (0.8 + 0.2 * r) * (1.0 - 0.7 * bar);
				}`)
			.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (vW.x > 2.5 || (vW.x > 0.5 && vW.x < 1.5)) roughnessFactor = 0.25;')
			.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow * uNight;')
	}
	return mat
}

// plans in metres: u along the building towards the east end, v across it towards the avenue
export function parkBulvar(spec, proj, uNight) {
	const [X, Z] = proj(spec.at[0], spec.at[1]), t0 = spec.turn * Math.PI / 180, cu = Math.cos(t0), su = Math.sin(t0), m = new Mesher()
	const at = (u, v, y) => [X + u * cu - v * su, y, Z - u * su - v * cu], mix = (a, b, t) => a + (b - a) * t
	const LIT = [0.26, 0.24, 0.17], SOFT = LIT.map(x => x * 0.3)
	const uvw = (a, b, y0, y1) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [[0, y0], [L, y0], [L, y1], [0, y1]] }
	// walls round a plan, their top moved out along u by lean(u) metres; a flat top
	const ring = (P, y0, y1, col, o = {}, l0 = () => 0, l1 = l0) => P.forEach((a, i) => {
		const b = P[(i + 1) % P.length]
		m.quad(at(a[0] + l0(a[0]), a[1], y0), at(b[0] + l0(b[0]), b[1], y0), at(b[0] + l1(b[0]), b[1], y1), at(a[0] + l1(a[0]), a[1], y1), col, { ...o, uv: uvw(a, b, y0, y1) })
	})
	const lid = (P, y, col, o = {}, l = () => 0) => { for (const t of THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(...p)), [])) m.tri(...t.map(i => at(P[i][0] + l(P[i][0]), P[i][1], y)), col, { face: 1, ...o }) }

	// the blocks: green glass below, then white bands and dark strips
	for (const { plan, h, lean } of spec.blocks) {
		const far = Math.max(...plan.map(p => Math.abs(p[0]))), near = Math.min(...plan.map(p => Math.abs(p[0]))), side = Math.sign(plan[0][0])
		const tilt = y => u => side * lean * Math.max(0, y - 3.8) / (h - 3.8) * Math.max(0, (Math.abs(u) - near) / (far - near))
		ring(plan, FOOT, 0, STRIP); ring(plan, 0, 3.8, GREEN, { k: 1, em: LIT })
		const n = Math.round((h - 3.8) / 2.6), step = (h - 3.8) / n
		for (let i = 0; i < n; i++) {
			const y = 3.8 + i * step
			ring(plan, y, y + step - 0.45, WHITE, {}, tilt(y), tilt(y + step - 0.45))
			ring(plan, y + step - 0.45, y + step, STRIP, { em: [0.05, 0.05, 0.04] }, tilt(y + step - 0.45), tilt(y + step))
		}
		lid(plan, h, SLAB, {}, tilt(h))
	}
	// dark glass set back above them, the roof between the shells and its white beams
	for (const { plan, y } of spec.upper) { ring(plan, y[0], y[1], DARK, { k: 1, em: SOFT }); lid(plan, y[1], SLAB) }
	for (const [u0, u1, v0, v1, y] of spec.beams) for (let u = u0; u <= u1; u += 2.4) m.prism([[u, v0], [u + 0.5, v0], [u + 0.5, v1], [u, v1]].map(p => { const q = at(...p, 0); return [q[0], q[2]] }), y, y + 0.7, WHITE)
	// the flat slab in the middle with its skylight
	ring(spec.slab, 19, spec.slabH, WHITE); lid(spec.slab, spec.slabH, SLAB); lid(spec.sky, spec.slabH + 0.12, SKY, { em: [0.1, 0.1, 0.08] })

	// a shell: across from its inner edge (vi) over the crown and down to the ground at vo; along from the pylon to the end
	const NA = 22, NL = 16
	for (const { vi, vo, h, pylon, end, foot, edge } of spec.shells) {
		const s = Math.sign(end)
		const pt = (i, j, inner) => {
			const a = mix(-0.12, Math.PI / 2, i / NA), W = Math.abs(vo - vi) - (inner ? 0.7 : 0), H = h - (inner ? 0.8 : 0)
			const y = a < 0 ? H + a * 6 : H * Math.pow(Math.max(0, Math.cos(a)), 0.6), v = vi + Math.sign(vo - vi) * W * (a < 0 ? a : Math.pow(Math.sin(a), 0.9))
			const low = Math.max(0, 1 - y / edge), drop = Math.max(0, 1 - y / h) // how far below the pylon edge, and below the crown
			const p = mix(pylon, foot - s * 2, low), e = mix(end, foot + s * 2, Math.pow(drop, 1.5)) - (a < 0.25 ? s * (0.25 - a) * 14 : 0)
			return [mix(p, e, j / NL), v, y]
		}
		for (let i = 0; i < NA; i++) for (let j = 0; j < NL; j++) for (const inner of [false, true]) {
			const q = [pt(i, j, inner), pt(i, j + 1, inner), pt(i + 1, j + 1, inner), pt(i + 1, j, inner)]
			m.quad(...q.map(p => at(...p)), inner ? UNDER : SILVER, inner ? { em: [0.05, 0.05, 0.04] } : { k: 2, uv: q.map(p => [p[0], 0]) })
		}
		for (let i = 0; i < NA; i++) for (const j of [0, NL]) m.quad(at(...pt(i, j)), at(...pt(i + 1, j)), at(...pt(i + 1, j, true)), at(...pt(i, j, true)), SILVER)
		for (let j = 0; j < NL; j++) m.quad(at(...pt(0, j)), at(...pt(0, j + 1)), at(...pt(0, j + 1, true)), at(...pt(0, j, true)), SILVER)
		m.prism([[-3, -1.2], [3, -1.2], [3, 1], [-3, 1]].map(([a, b]) => { const q = at(foot + a, vo + b, 0); return [q[0], q[2]] }), FOOT, 0.9, WHITE)
	}

	// pylons: folded white slabs, each corner with a height of its own, three dark lines under the top
	for (const { plan, tops } of spec.pylons) {
		const c = [0, 1].map(k => plan.reduce((a, p) => a + p[k], 0) / plan.length)
		plan.forEach((a, i) => {
			const j = (i + 1) % plan.length, b = plan[j], out = p => [p[0] + (p[0] - c[0]) * 0.015, p[1] + (p[1] - c[1]) * 0.015], A = out(a), B = out(b)
			m.quad(at(...a, FOOT), at(...b, FOOT), at(...b, tops[j]), at(...a, tops[i]), WHITE, { em: [0.05, 0.05, 0.045] })
			for (const d of [2.6, 3.4, 4.2]) m.quad(at(...A, tops[i] - d - 0.2), at(...B, tops[j] - d - 0.2), at(...B, tops[j] - d), at(...A, tops[i] - d), STRIP)
			m.tri(at(...a, tops[i]), at(...b, tops[j]), at(...c, tops.reduce((s, t) => s + t, 0) / tops.length), WHITE, { face: 1 })
		})
	}

	// the avenue front: glass from the ground to the canopy, over it a curved glass roof up to the slab
	{
		const { u, wall, canopy, top } = spec.front, bow = t => 4 * t * (1 - t)
		m.quad(at(u[0], wall, 0), at(u[1], wall, 0), at(u[1], wall, canopy), at(u[0], wall, canopy), GREEN, { k: 1, uv: [[0, 0], [u[1] - u[0], 0], [u[1] - u[0], canopy], [0, canopy]], em: LIT })
		m.quad(at(u[0], wall, FOOT), at(u[1], wall, FOOT), at(u[1], wall, 0), at(u[0], wall, 0), STRIP)
		const g = t => [mix(top[0], wall + 1.5, Math.sin(t * Math.PI / 2)), mix(canopy, top[1], Math.pow(Math.cos(t * Math.PI / 2), 0.8))]
		for (let i = 0; i < 10; i++) { const a = g(i / 10), b = g((i + 1) / 10); m.quad(at(u[0], ...a), at(u[1], ...a), at(u[1], ...b), at(u[0], ...b), GLASS, { k: 1, uv: [[0, i * 2.4], [u[1] - u[0], i * 2.4], [u[1] - u[0], i * 2.4 + 2.4], [0, i * 2.4 + 2.4]], em: SOFT }) }
		const N = 14, lip = i => [mix(u[0], u[1], i / N), wall + 2.5 + 5 * bow(i / N)]
		for (let i = 0; i < N; i++) {
			const a = lip(i), b = lip(i + 1)
			m.quad(at(a[0], wall, canopy + 1.2), at(b[0], wall, canopy + 1.2), at(...b, canopy + 0.9), at(...a, canopy + 0.9), SILVER, { face: 1 })
			m.quad(at(...a, canopy - 0.2), at(...b, canopy - 0.2), at(...b, canopy + 0.9), at(...a, canopy + 0.9), WHITE)
			m.quad(at(a[0], wall, canopy - 0.6), at(b[0], wall, canopy - 0.6), at(...b, canopy - 0.2), at(...a, canopy - 0.2), WHITE, { face: -1, em: LIT })
		}
		const d = (u[0] + u[1]) / 2, door = [[d - 2.6, wall + 0.2], [d + 2.6, wall + 0.2]]
		m.quad(at(...door[0], 0), at(...door[1], 0), at(...door[1], 4), at(...door[0], 4), WHITE)
		m.quad(at(d - 2.1, wall + 0.3, 0), at(d + 2.1, wall + 0.3, 0), at(d + 2.1, wall + 0.3, 3.2), at(d - 2.1, wall + 0.3, 3.2), DARK, { em: [0.6, 0.54, 0.4] })
	}

	// the seaward front: two bowed balconies with glass rails under an eave, green pillars, tall glass below
	{
		const { u, wall, edge, bow, floors, eave } = spec.sea, N = 14, e = (i, d = 0) => { const t = i / N; return [mix(u[0], u[1], t), edge - bow * 4 * t * (1 - t) + d] }
		const face = (y0, y1, v, col, o) => m.quad(at(u[0], v, y0), at(u[1], v, y0), at(u[1], v, y1), at(u[0], v, y1), col, { uv: [[0, y0], [u[1] - u[0], y0], [u[1] - u[0], y1], [0, y1]], ...o })
		face(FOOT, 0, wall, STRIP); face(0, floors[0], wall, GREEN, { k: 1, em: LIT }); face(floors[0], eave, wall + 4, DARK, { k: 1, em: LIT })
		for (const y of floors) for (let i = 0; i < N; i++) {
			const a = e(i), b = e(i + 1)
			m.quad(at(a[0], wall + 4, y + 1), at(b[0], wall + 4, y + 1), at(...b, y + 1), at(...a, y + 1), SLAB, { face: 1 })
			m.quad(at(a[0], wall + 4, y), at(b[0], wall + 4, y), at(...b, y), at(...a, y), WHITE, { face: -1, em: SOFT })
			m.quad(at(...a, y), at(...b, y), at(...b, y + 1), at(...a, y + 1), WHITE)
			m.quad(at(...a, y + 1), at(...b, y + 1), at(...b, y + 2), at(...a, y + 2), GLASS, { em: [0.05, 0.06, 0.06] })
		}
		for (let i = 0; i < N; i++) {
			const a = e(i, -0.6), b = e(i + 1, -0.6)
			m.quad(at(a[0], wall + 11, eave + 1.8), at(b[0], wall + 11, eave + 1.8), at(...b, eave + 0.8), at(...a, eave + 0.8), SILVER, { face: 1, k: 2, uv: [[a[0], 0], [b[0], 0], [b[0], 0], [a[0], 0]] })
			m.quad(at(...a, eave), at(...b, eave), at(...b, eave + 0.8), at(...a, eave + 0.8), SILVER)
			m.quad(at(a[0], wall + 4, eave), at(b[0], wall + 4, eave), at(...b, eave), at(...a, eave), UNDER, { face: -1, em: SOFT })
		}
		for (const t of [0.12, 0.38, 0.62, 0.88]) { const c = mix(u[0], u[1], t); m.prism([[c - 1, wall - 1], [c + 1, wall - 1], [c + 1, wall + 1], [c - 1, wall + 1]].map(p => { const q = at(...p, 0); return [q[0], q[2]] }), FOOT, eave, PILLAR) }
	}

	// the eggs: triangles of glass in different shades, a door under a small canopy on the outer side
	for (const { at: [eu, ev], r, h } of spec.eggs) {
		const N = 16, R = 9, s = Math.sign(eu), low = 0.28 * h
		const p = (i, j) => { const f = Math.max(0, (j - 2) / (R - 2)) * Math.PI / 2, y = j < 2 ? low * j / 2 : low + (h - low) * Math.sin(f), q = j < 2 ? 1 - 0.1 * (1 - j / 2) ** 2 : Math.cos(f), a = (i + j / 2) / N * 2 * Math.PI; return at(eu + Math.cos(a) * r * q, ev + Math.sin(a) * r * q, y) }
		const shade = (i, j, k) => { const x = Math.sin(i * 12.9898 + j * 78.233 + k * 37.7) * 43758.5453; return EGG[Math.floor((x - Math.floor(x)) * EGG.length)] }
		const B = [[1, 0], [0, 1], [0, 0]]
		for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) {
			m.tri(p(i, j), p(i + 1, j), p(i, j + 1), shade(i, j, 0), { k: 3, uv: B, em: [0.12, 0.17, 0.17] })
			if (j < R - 1) m.tri(p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), shade(i, j, 1), { k: 3, uv: B, em: [0.12, 0.17, 0.17] })
		}
		for (let i = 0; i < N; i++) { const a = p(i, 0), b = p(i + 1, 0); m.quad([a[0], FOOT, a[2]], [b[0], FOOT, b[2]], b, a, STRIP) }
		const box = (u0, u1, v0, v1, y0, y1, col, em) => m.prism([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(q => { const w = at(eu + s * q[0], ev + q[1], 0); return [w[0], w[2]] }), y0, y1, col, { em })
		box(r - 2, r + 3, -4, 4, 4, 4.6, WHITE); box(r - 2, r + 0.6, -3, 3, FOOT, 4, DARK, [0.5, 0.46, 0.35])
	}
	return m.mesh(material(uNight))
}
