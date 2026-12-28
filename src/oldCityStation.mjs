// The glass entrance of İçərişəhər metro station by the Old City's walls, from Street View panoramas from the
// south-east and the west and aerial imagery (looked at 2026-12-27, not copied or traced) on OSM's outline.
//
// A triangle on the ground. One glass slope rises from the long side, towards the garden, to a point over the corner
// by the walls; the two other sides are upright glass. White glazing bars all over, two broad white bands across the
// slope, a white rim, a low stone plinth. The way in is half along the low side, under a slanting canopy hung on masts.
// The ground falls 2.5 m from the north corner to the south one: each corner stands on its own.
// The point's height is measured from both panoramas (14 m); the canopy's place is from the aerial image, its height by eye.
import * as THREE from 'three'
import { Mesher } from './stadiumMall.mjs?v=18'
import { baseOf } from './terrain.mjs?v=17'

const SLOPE = 0x7f939a, WALL = 0x24443f, WHITE = 0xd3d6d4, STONE = 0xc2b394, DECK = 0xa7abab, DARK = 0x23292b

// kind 1: glass in panes of 1.8 x 1.35 m (u, v in metres), each a shade of its own, with white bars; aEm its light at night
function material(uNight) {
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.3, envMapIntensity: 0.6, side: THREE.DoubleSide })
	mat.onBeforeCompile = sh => {
		sh.uniforms.uNight = uNight
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', '#include <common>\nattribute vec3 aEm; attribute vec3 aW; varying vec3 vEm; varying vec3 vW;')
			.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEm = aEm; vW = aW;')
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', '#include <common>\nuniform float uNight; varying vec3 vEm; varying vec3 vW;')
			.replace('#include <color_fragment>', `#include <color_fragment>
				vec3 glow = vEm;
				if (vW.x > 0.5) {
					vec2 q = vW.yz / vec2(1.8, 1.35), f = abs(fract(q) - 0.5), px = fwidth(q);
					vec2 w = vec2(0.03, 0.04), l = smoothstep(0.5 - w - px, 0.5 - w + px * 0.5, f) * min(vec2(1.0), (w * 2.0 + px) / (px * 2.0 + 0.001));
					vec2 mean = w * 2.0; l = mix(l, mean, smoothstep(0.3, 0.8, px)); // too fine to draw: their mean
					float bar = max(l.x, l.y), r = fract(sin(dot(floor(q), vec2(12.9898, 78.233))) * 43758.5453);
					diffuseColor.rgb *= 0.92 + 0.16 * r * (1.0 - smoothstep(0.3, 0.8, max(px.x, px.y)));
					diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.63, 0.62), bar * 0.85); glow *= (0.75 + 0.5 * r) * (1.0 - 0.7 * bar);
				}`)
			.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (vW.x > 0.5) roughnessFactor = 0.14;')
			.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow * uNight;')
	}
	return mat
}

// ground(x, z): the terrain; the page stands the model on the lowest ground under its ring (index.html)
export function oldCityStation(spec, proj, uNight, ground = null) {
	const [A, B, E] = spec.ring.slice(0, 3).map(([lon, lat]) => proj(lon, lat)), m = new Mesher(), { h, plinth, door } = spec
	// u along the low side from its north end, n in from it towards the point
	const len = Math.hypot(B[0] - A[0], B[1] - A[1]), a = [(B[0] - A[0]) / len, (B[1] - A[1]) / len], s = (E[0] - A[0]) * -a[1] + (E[1] - A[1]) * a[0] > 0 ? 1 : -1, o = [-a[1] * s, a[0] * s]
	const nE = (E[0] - A[0]) * o[0] + (E[1] - A[1]) * o[1], uE = (E[0] - A[0]) * a[0] + (E[1] - A[1]) * a[1]
	const at = (u, n, y) => [A[0] + a[0] * u + o[0] * n, y, A[1] + a[1] * u + o[1] * n], base = ground ? baseOf(ground, [A, B, E]) : 0, [gA, gB, gE] = [A, B, E].map(p => ground ? ground(...p) - base : 0)
	// the ground, a plane through its height at the three corners; the slope, one through the plinth's top at two and the point
	const foot = (u, n) => gA + (gB - gA) * u / len + (gE - gA - (gB - gA) * uE / len) * n / nE, H = gE + h
	const top = (u, n) => foot(u, n) + plinth + (h - plinth) * n / nE
	const run = Math.hypot(nE, h - plinth), left = n => uE * n / nE, right = n => len + (uE - len) * n / nE // the slope's two rims at n
	const FOOT = -4, out = 0.5

	// plinth, a little outside the glass
	const c = [(A[0] + B[0] + E[0]) / 3, (A[1] + B[1] + E[1]) / 3], P = [A, B, E].map(p => { const l = Math.hypot(p[0] - c[0], p[1] - c[1]); return [p[0] + (p[0] - c[0]) / l * out * 2, p[1] + (p[1] - c[1]) / l * out * 2] })
	const Y = [gA, gB, gE].map(g => g + plinth)
	for (let i = 0; i < 3; i++) { const j = (i + 1) % 3, p = P[i], q = P[j]; m.quad([p[0], FOOT, p[1]], [q[0], FOOT, q[1]], [q[0], Y[j], q[1]], [p[0], Y[i], p[1]], STONE, { em: [0.05, 0.04, 0.03] }) }
	m.tri(...P.map((p, i) => [p[0], Y[i], p[1]]), STONE, { face: 1 })

	// the slope, open where the way in cuts it, and its two bands
	const LIT = [0.085, 0.11, 0.095], [d0, d1] = door.u, dn = door.n[1]
	const pane = (u0, u1, n0, v0, v1, n1, col, k, lift = 0) => { const p = (u, n) => at(u, n, top(u, n) + lift), uv = (u, n) => [u, n / nE * run]; m.quad(p(u0, n0), p(u1, n0), p(v1, n1), p(v0, n1), col, { k, uv: [uv(u0, n0), uv(u1, n0), uv(v1, n1), uv(v0, n1)], em: k ? LIT : [0.12, 0.13, 0.13], face: 1 }) }
	pane(left(0), d0, 0, left(dn), d0, dn, SLOPE, 1)
	pane(d1, right(0), 0, d1, right(dn), dn, SLOPE, 1)
	pane(left(dn), right(dn), dn, uE, uE, nE, SLOPE, 1)
	for (const t of [0.34, 0.66]) { const n = nE * t; pane(left(n), right(n), n, left(n + 0.55), right(n + 0.55), n + 0.55, WHITE, 0, 0.06) }

	// the two upright sides: a grid as level as the floors
	for (const [p, len2] of [[[0, 0], Math.hypot(uE, nE)], [[len, 0], Math.hypot(uE - len, nE)]]) {
		const y0 = foot(p[0], 0) + plinth, yE = gE + plinth
		m.tri(at(p[0], 0, y0), at(uE, nE, yE), at(uE, nE, H), WALL, { k: 1, uv: [[0, y0], [len2, yE], [len2, H]], em: [0.09, 0.14, 0.105] })
		// the white rim over it
		const e = (n, u, y) => { const q = at(u, n, y); return q }, w = 0.45
		const q0 = [e(0, p[0], y0), e(nE, uE, H)], side = p[0] ? -1 : 1
		m.quad(q0[0], q0[1], e(nE, uE + side * w * 0.6, H + 0.12), e(0, p[0] + side * w, y0 + 0.12), WHITE, { face: 1, em: [0.16, 0.17, 0.17] })
		m.quad(q0[0], q0[1], [q0[1][0], H - 0.4, q0[1][2]], [q0[0][0], y0 - 0.4, q0[0][2]], WHITE, { em: [0.16, 0.17, 0.17] })
	}

	// the way in: glass cheeks, dark inside with lit doors, the canopy rising outwards, its masts and stays
	const [o0, o1] = door.n, gD = foot((d0 + d1) / 2, 0), roof = n => gD + door.y[1] + (door.y[0] - door.y[1]) * (n - o0) / (o1 - o0), T = 0.3
	for (const u of [d0, d1]) m.quad(at(u, 0, gD), at(u, dn, gD), at(u, dn, roof(dn) - T), at(u, 0, roof(0) - T), WALL, { k: 1, uv: [[0, 0], [dn, 0], [dn, 4], [0, 4]], em: LIT })
	m.quad(at(d0, 1.2, gD + 0.1), at(d1, 1.2, gD + 0.1), at(d1, 1.2, gD + 2.7), at(d0, 1.2, gD + 2.7), DARK, { k: 1, uv: [[0, 0], [d1 - d0, 0], [d1 - d0, 1.3], [0, 1.3]], em: [0.6, 0.52, 0.38] })
	m.quad(at(d0, 1.2, gD + 2.7), at(d1, 1.2, gD + 2.7), at(d1, 1.2, roof(1.2) - T), at(d0, 1.2, roof(1.2) - T), DARK, { em: [0.1, 0.1, 0.09] })
	const D = [[d0 - 0.4, o0], [d1 + 0.4, o0], [d1 + 0.4, o1], [d0 - 0.4, o1]], up = D.map(([u, n]) => at(u, n, roof(n))), dn2 = D.map(([u, n]) => at(u, n, roof(n) - T))
	m.quad(...up, DECK, { face: 1 }); m.quad(...dn2, DECK, { face: -1, em: [0.3, 0.29, 0.25] })
	for (let i = 0; i < 4; i++) m.quad(up[i], up[(i + 1) % 4], dn2[(i + 1) % 4], dn2[i], WHITE)
	for (const u of [d0 + 0.8, d1 - 0.8]) {
		m.strut(at(u, o0 + 1.6, FOOT), at(u, o0 + 1.6, roof(o0 + 1.6)), 0.2, WHITE)
		m.strut(at(u, 0.2, FOOT), at(u, 0.2, roof(0.2) + 2.6), 0.2, WHITE)
		for (const n of [o0 + 0.6, o1 - 0.6]) m.strut(at(u, 0.2, roof(0.2) + 2.4), at(u, n, roof(n)), 0.05, WHITE)
	}
	return m.mesh(material(uNight))
}
