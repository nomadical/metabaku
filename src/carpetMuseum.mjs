// Azerbaijan Carpet Museum (Franz Janz, 2014) on the boulevard, from Wikimedia Commons photos, Street View panoramas at
// both ends and aerial imagery (looked at 2026-12-27, not copied or traced) on OSM's outline.
//
// A half unrolled carpet. Seen from the end it is a spiral: the inner lip, round the north side, over the top, down
// the south side and flat along the floor. At both ends the loose end runs on north from under the roll: to the east it
// slopes down over the lawn, to the west it rises into the canopy over the entrance. The edge is five thin gold lines;
// behind it, inside a plain gold collar, the ends are glazed. The skin is silver panels, each with a gold
// eight-pointed star. Between the two loose ends stand a glass gallery and a low restaurant terrace.
// Width and length are the outline's; heights are read off the photos by eye against doors and people.
import * as THREE from 'three'
import { Mesher } from './stadiumMall.mjs?v=18'

const SILVER = 0xb4b1a8, GOLD = 0x8a7038, BROWN = 0x64492a, CONCRETE = 0x77756f, DARK = 0x33322f, GLASS = 0x34505c, WHITE = 0xbdbab2, TERRACE = 0x8f8b82
const FLOOR = 5.6, TOP = 21, W = 21.7, LIP = 1.3 // the floor the carpet lies on, the top of the roll, its width, the edge's thickness

// kinds: 1 carpet panels (u, v in panels), 2 the edge's gold lines (v 0..1 across it), 3 the ends' slanting glazing, 4 plain curtain glass
function material(uNight) {
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.25, envMapIntensity: 0.7, side: THREE.DoubleSide })
	mat.onBeforeCompile = sh => {
		sh.uniforms.uNight = uNight
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', '#include <common>\nattribute vec3 aEm; attribute vec3 aW; varying vec3 vEm; varying vec3 vW;')
			.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEm = aEm; vW = aW;')
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', '#include <common>\nuniform float uNight; varying vec3 vEm; varying vec3 vW;')
			.replace('#include <color_fragment>', `#include <color_fragment>
				float kind = floor(vW.x + 0.5); vec2 q = vW.yz; vec3 glow = vEm;
				if (kind == 1.0) {
					vec2 f = fract(q) - 0.5, a = abs(f);
					float px = max(fwidth(q.x), fwidth(q.y)), e = max(px, 0.01);
					float d = min(max(a.x, a.y), (a.x + a.y) * 0.7071); // two squares, one turned: an eight-pointed star
					float r = length(f), petal = abs(sin(4.0 * atan(f.y, f.x + 1e-5)));
					float star = 1.0 - smoothstep(0.27 - e, 0.27 + e, d);
					float line = smoothstep(0.215 - e, 0.215 + e, d) * (1.0 - smoothstep(0.235 - e, 0.235 + e, d));
					float leaf = (1.0 - smoothstep(0.15 - e, 0.15 + e, r)) * smoothstep(0.45, 0.75, petal) * smoothstep(0.03, 0.06, r);
					float seam = smoothstep(0.475 - e, 0.475 + e, max(a.x, a.y)) + 0.5 * smoothstep(0.43 - e, 0.43, max(a.x, a.y)) * (1.0 - smoothstep(0.44, 0.44 + e, max(a.x, a.y)));
					float g = clamp(star - 0.7 * line - 0.6 * leaf, 0.0, 1.0);
					float far = smoothstep(0.25, 0.7, px); // too small to draw: its mean tone
					diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.33, 0.19, 0.06), mix(g * 0.85, 0.24, far));
					diffuseColor.rgb *= 1.0 - 0.45 * min(seam, 1.0) * (1.0 - far);
				} else if (kind == 2.0) {
					float px = fwidth(q.y * 5.0), l = smoothstep(0.42 - px, 0.42 + px, abs(fract(q.y * 5.0) - 0.5) * 2.0);
					diffuseColor.rgb = mix(vec3(0.05, 0.043, 0.03), diffuseColor.rgb * 1.5, mix(l, 0.55, smoothstep(0.5, 1.2, px)));
				} else if (kind == 3.0) {
					float px = max(fwidth(q.x), fwidth(q.y)), row = floor(q.y / 2.9), w = 0.05 + px;
					float x = q.x + (fract(row * 0.37) - 0.5) * 0.5 * q.y + fract(row * 0.61) * 2.0;
					float m = 1.0 - smoothstep(w * 0.6, w * 1.2, min(abs(fract(x / 2.6) - 0.5) * 2.6, abs(fract((q.y + q.x * 0.09) / 2.9) - 0.5) * 2.9));
					diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62), m * 0.8); glow *= 1.0 - m;
				} else if (kind == 4.0) {
					float px = fwidth(q.x), m = (1.0 - step(0.04, fract(q.x / 1.8))) * (1.0 - smoothstep(0.1, 0.5, px));
					diffuseColor.rgb *= 1.0 - 0.6 * m; glow *= 1.0 - 0.6 * m;
				}`)
			.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += (glow + (kind == 1.0 ? diffuseColor.rgb * 0.3 : vec3(0.0))) * uNight;')
	}
	return mat
}

// the spiral as [n, y]: n metres north of the south side. lip: the inner end; roll: the skin; flat: along the floor
const C = W / 2, arc = (a0, a1, n, cy, b, c = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [C + (C - c) * Math.cos(a), cy + (b - c) * Math.sin(a)] })
const HI = [TOP - 5.8, 5.8], LO = [(TOP + FLOOR) / 2, (TOP - FLOOR) / 2] // centre height and half height of the north and south halves; they meet at the top
export function spiral(c = 0) { // c: metres in from the skin
	const north = arc(-80, 90, 26, ...HI, c), south = arc(90, 270, 26, ...LO, c).slice(1)
	const [n0, y0] = north[0], tip = [5.5 + c * 0.6, 11.3 + c * 0.35]
	const lip = [0, 0.33, 0.67].map(t => [tip[0] + (n0 - tip[0]) * t, tip[1] + (y0 - tip[1]) * (1 - (1 - t) ** 1.6)])
	return { lip, roll: [...north, ...south], flat: [[C + 4, FLOOR + c], [W - 1, FLOOR + c]] }
}

export function carpetMuseum(spec, proj, uNight) {
	const P = spec.ring.slice(0, -1).map(([lon, lat]) => proj(lon, lat)), m = new Mesher()
	// the roll lies along the outline's longest side; s runs along it from its east end, n north from it
	const L = P.map((p, i) => { const q = P[(i + 1) % P.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) }), k = L.indexOf(Math.max(...L)), len = L[k]
	let A = P[k], B = P[(k + 1) % P.length]; if (A[0] < B[0]) [A, B] = [B, A]
	const a = [(B[0] - A[0]) / len, (B[1] - A[1]) / len], o = a[0] < 0 ? [-a[1], a[0]] : [a[1], -a[0]] // o: north is -z
	const at = (s, n, y) => [A[0] + a[0] * s + o[0] * n, y, A[1] + a[1] * s + o[1] * n]
	const S = spiral(), I = spiral(LIP), PANEL = 3.72, COLLAR = 4.6
	const run = Q => { const d = [0]; for (let i = 1; i < Q.length; i++) d.push(d[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); return d }
	const box = (s0, s1, n0, n1, y0, y1, col, o = {}, top = col) => m.prism([[s0, n0], [s1, n0], [s1, n1], [s0, n1]].map(([s, n]) => { const p = at(s, n, 0); return [p[0], p[2]] }), y0, y1, col, o, top)

	// the skin: panels between the two gold collars; a whole number of rows round the roll
	const d = run(S.roll), rows = Math.round(d.at(-1) / PANEL), cols = Math.round((len - 2 * COLLAR) / PANEL)
	for (let i = 0; i + 1 < S.roll.length; i++) {
		const [p, q] = [S.roll[i], S.roll[i + 1]], v0 = d[i] / d.at(-1) * rows, v1 = d[i + 1] / d.at(-1) * rows
		m.quad(at(COLLAR, ...p), at(len - COLLAR, ...p), at(len - COLLAR, ...q), at(COLLAR, ...q), SILVER, { k: 1, uv: [[0, v0], [cols, v0], [cols, v1], [0, v1]] })
		for (const [s0, s1] of [[0, COLLAR], [len - COLLAR, len]]) m.quad(at(s0, ...p), at(s1, ...p), at(s1, ...q), at(s0, ...q), GOLD, { em: [0.14, 0.09, 0.03] })
	}
	// the long window high on the north side
	const w = S.roll.findIndex(p => p[1] > 17.6), [e, g] = [S.roll[w], S.roll[w + 3]]
	m.quad(at(47, e[0] + 0.25, e[1]), at(70, e[0] + 0.25, e[1]), at(70, g[0] + 0.25, g[1] + 0.2), at(47, g[0] + 0.25, g[1] + 0.2), DARK, { em: [0.3, 0.23, 0.12] })

	// each end: the gold-lined edge of the whole spiral, the brown reveal behind it, the glazing 3 m in
	const out = [...S.lip, ...S.roll, ...S.flat], inn = [...I.lip, ...I.roll, ...I.flat]
	const hole = [...S.roll, [W - 1, FLOOR]], fan = [C, 13]
	for (const [s, dir] of [[0, 1], [len, -1]]) {
		for (let i = 0; i + 1 < out.length; i++) {
			m.quad(at(s, ...out[i]), at(s, ...out[i + 1]), at(s, ...inn[i + 1]), at(s, ...inn[i]), GOLD, { k: 2, uv: [[0, 0], [0, 0], [0, 1], [0, 1]], em: [0.2, 0.14, 0.05] })
			m.quad(at(s, ...inn[i]), at(s, ...inn[i + 1]), at(s + dir * 3, ...inn[i + 1]), at(s + dir * 3, ...inn[i]), BROWN, { em: [0.16, 0.1, 0.04] })
			if (i < S.lip.length) m.quad(at(s, ...out[i]), at(s, ...out[i + 1]), at(s + dir * 3, ...out[i + 1]), at(s + dir * 3, ...out[i]), BROWN)
		}
		for (let i = 0; i < hole.length; i++) { const p = hole[i], q = hole[(i + 1) % hole.length]; m.tri(at(s + dir * 3, ...fan), at(s + dir * 3, ...p), at(s + dir * 3, ...q), GLASS, { k: 3, uv: [fan, p, q], em: [0.2, 0.145, 0.075] }) }
	}

	// the loose ends: floor height eased to y1 at n1; panels inside a gold border, the lined edge all round, dark below
	const flap = (s0, s1, n1, y1) => {
		const N = 14, n0 = W - 1, b = 2.4, h = i => { const t = Math.max(0, (n0 + (n1 - n0) * i / N - W) / (n1 - W)); return FLOOR + LIP + (y1 - FLOOR - LIP) * t * t * (3 - 2 * t) }, nn = i => n0 + (n1 - n0) * i / N
		const cols = Math.round((s1 - s0 - 2 * b) / PANEL), last = n1 - b
		for (let i = 0; i < N; i++) {
			const p = (s, j, dy = 0) => at(s, nn(j), h(j) + dy), v = j => (last - nn(j)) / PANEL
			for (const [q0, q1, gold] of [[s0, s0 + b, 1], [s0 + b, s1 - b, 0], [s1 - b, s1, 1]]) m.quad(p(q0, i), p(q1, i), p(q1, i + 1), p(q0, i + 1), gold || nn(i + 1) > last + 0.1 ? GOLD : SILVER, gold || nn(i + 1) > last + 0.1 ? { face: 1, em: [0.12, 0.08, 0.03] } : { face: 1, k: 1, uv: [[0, v(i)], [cols, v(i)], [cols, v(i + 1)], [0, v(i + 1)]] })
			m.quad(p(s0, i, -LIP), p(s1, i, -LIP), p(s1, i + 1, -LIP), p(s0, i + 1, -LIP), DARK, { face: -1, em: [0.1, 0.075, 0.04] })
			for (const s of [s0, s1]) m.quad(p(s, i), p(s, i + 1), p(s, i + 1, -LIP), p(s, i, -LIP), GOLD, { k: 2, uv: [[0, 0], [0, 0], [0, 1], [0, 1]], em: [0.2, 0.14, 0.05] })
		}
		m.quad(at(s0, n1, y1), at(s1, n1, y1), at(s1, n1, y1 - LIP), at(s0, n1, y1 - LIP), GOLD, { k: 2, uv: [[0, 0], [0, 0], [0, 1], [0, 1]], em: [0.2, 0.14, 0.05] })
	}
	const FOOT = -4, { east, west } = spec
	flap(0, east.w, east.n, east.y)
	flap(len - west.w, len, west.n, west.y)
	// under them: a low concrete base to the east; to the west the entrance hall, its glass leaning out
	box(5, east.w - 2, 18, east.n - 8, FOOT, east.y - LIP - 0.1, CONCRETE)
	const hall = [[len - west.w + 3, 18], [len - west.w + 3, west.n - 9], [len - 5, west.n - 9], [len - 5, 18]], mid = [len - west.w / 2, 18]
	for (let i = 0; i < 3; i++) {
		const [p, q] = [hall[i], hall[i + 1]], lean = r => [r[0] + (r[0] - mid[0]) * 0.1, r[1] + (r[1] > 19 ? 2.4 : 0)], u = Math.hypot(q[0] - p[0], q[1] - p[1])
		m.quad(at(...p, FOOT), at(...q, FOOT), at(...q, 0), at(...p, 0), DARK)
		m.quad(at(...p, 0), at(...q, 0), at(...lean(q), 6.2), at(...lean(p), 6.2), GLASS, { k: 4, uv: [[0, 0], [u, 0], [u, 6], [0, 6]], em: [0.24, 0.18, 0.095] })
	}

	// the base under the roll, a strip of glass above it on the north side; the gallery; the terrace; the steps between
	box(2.5, len - 2.5, 2.6, W - 3, FOOT, FLOOR + 0.05, CONCRETE)
	const f0 = at(4, W - 4, 0), f1 = at(len - 4, W - 4, 0)
	m.wall([[f0[0], f0[2]], [f1[0], f1[2]]], FLOOR, 10, GLASS, { k: 4, em: [0.2, 0.15, 0.08] })
	const G = spec.gallery, T = spec.terrace
	box(G.s[0] + 1, G.s[1] - 1, W - 4, G.n[1] - 1.2, FOOT, 4.9, DARK)
	box(G.s[0], G.s[1], W - 4, G.n[1], 4.9, 5.6, WHITE)
	box(G.s[0] + 0.3, G.s[1] - 0.3, W - 4, G.n[1] - 0.3, 5.6, 7.9, GLASS, { k: 4, em: [0.28, 0.21, 0.11] })
	box(G.s[0], G.s[1], W - 4, G.n[1], 7.9, 8.5, WHITE)
	box(T.s[0], T.s[1], W - 4, T.n[1], FOOT, 2.6, CONCRETE)
	box(T.s[0] - 0.8, T.s[1] + 0.8, W - 4, T.n[1] + 0.8, 2.6, 3.9, GOLD, { em: [0.1, 0.07, 0.025] }, TERRACE)
	const [s0, s1] = [G.s[1] + 0.5, T.s[0] - 1.2]
	for (let i = 0; i < 8; i++) box(s0, s1, W - 4, W + 2 + i * 2.2, FOOT, 3.8 - i * 0.45, WHITE)
	return m.mesh(material(uNight))
}
