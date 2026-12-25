// The Palace of the Shirvanshahs, modelled: the residence with its dome and portal, the Divankhana in its arcaded
// court, the family tomb, the mosque with its minaret, Seyid Yahya Bakuvi's tomb, the ruins of the Key Gubad mosque
// and the bath-house, the east portal, and the courts and walls between them. Layout: shirvanshahsCore.mjs.
// One mesh at absolute heights (terrainMode 'off'), each part on its court's level.
import * as THREE from 'three'
import { Mesher } from './stadiumMall.mjs?v=12'
import { terrainMode } from './terrain.mjs?v=12'
import * as K from './shirvanshahsCore.mjs?v=1'

const STONE = 0xcdb68c, PALE = 0xd6c49d, TRIM = 0xc0a87c, ROOF = 0xb9a985, PAVE = 0xad9f82, WOOD = 0x4a3422, DARK = 0x2a231b, IRON = 0x33302c, WATER = 0x4d6f6a, GREEN = 0x6f7d4a, RUBBLE = 0xb7a27a
const EM = [0.2, 0.145, 0.075] // floodlit at night
const ASHLAR = { k: 1, em: EM }, LATTICE = { k: 2, em: [0.1, 0.07, 0.03] }, SLABS = { k: 3, em: [0.03, 0.024, 0.015] }, CARVED = { k: 4, em: EM }, STAR = { k: 5, em: EM }, PLAIN = { em: EM }, UNLIT = {}

function stone(uNight) {
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, envMapIntensity: 0.4, side: THREE.DoubleSide })
	mat.onBeforeCompile = sh => {
		sh.uniforms.uNight = uNight
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', '#include <common>\nattribute vec3 aEm; attribute vec3 aW; varying vec3 vEm; varying vec3 vW;')
			.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEm = aEm; vW = aW;')
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', `#include <common>
				uniform float uNight; varying vec3 vEm; varying vec3 vW;
				float pHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
				// a line pattern fades to its mean where it gets finer than a pixel
				float pLine(float f, float w, float fw) { float d = min(f, 1.0 - f); return (1.0 - smoothstep(w, w + max(fw, 0.01), d)) * clamp(1.5 - 3.0 * fw, 0.0, 1.0); }`)
			.replace('#include <color_fragment>', `#include <color_fragment>
				{
					float kind = floor(vW.x + 0.5); vec2 q = vW.yz, fw = fwidth(q);
					if (kind == 1.0) { // ashlar: 0.38 m courses, blocks of uneven length, each its own tone
						float row = floor(q.y / 0.38), len = 0.62 + 0.5 * pHash(vec2(row, 3.0)), c = q.x / len + pHash(vec2(row, 7.0)), far = clamp(1.4 - 2.0 * max(fw.x / len, fw.y / 0.38), 0.0, 1.0);
						vec3 tone = mix(vec3(0.86, 0.87, 0.9), vec3(1.08, 1.03, 0.95), pHash(vec2(row, floor(c))));
						diffuseColor.rgb *= mix(vec3(0.98), tone, far);
						diffuseColor.rgb *= 1.0 - 0.22 * max(pLine(fract(q.y / 0.38), 0.025, fw.y / 0.38), pLine(fract(c), 0.012, fw.x / len));
					} else if (kind == 2.0) { // a pierced stone screen (şəbəkə)
						vec2 g = q / 0.17; g.x += 0.5 * mod(floor(g.y), 2.0);
						float hole = 1.0 - smoothstep(0.28, 0.36, length(fract(g) - 0.5));
						diffuseColor.rgb = mix(diffuseColor.rgb * 0.95, vec3(0.03, 0.026, 0.02), mix(0.32, hole, clamp(1.6 - 2.0 * fw.y / 0.17, 0.0, 1.0)));
					} else if (kind == 3.0) { // paving slabs
						float row = floor(q.y / 0.7); vec2 c = vec2(q.x / 1.05 + pHash(vec2(row, 1.0)), q.y / 0.7);
						diffuseColor.rgb *= 0.9 + 0.16 * pHash(floor(c));
						diffuseColor.rgb *= 1.0 - 0.2 * max(pLine(fract(c.x), 0.015, fw.x / 1.05), pLine(fract(c.y), 0.02, fw.y / 0.7));
					} else if (kind == 4.0) { // carved arabesque, seen as a fine relief
						vec2 g = q * 8.5; float r = sin(g.x * 3.1 + 1.7 * sin(g.y * 2.3)) * sin(g.y * 3.3 + 1.7 * sin(g.x * 2.1));
						diffuseColor.rgb *= mix(0.9, 0.76 + 0.27 * smoothstep(-0.35, 0.35, r), clamp(1.5 - 12.0 * fw.x, 0.0, 1.0));
					} else if (kind == 5.0) { // the tomb's dome: stone stars, x round it in twelfths, y up it
						float a = abs(fract(q.x) - 0.5) * 2.0, z = fract(q.y * 3.0), w = abs(z - 0.5) * 2.0;
						diffuseColor.rgb *= 0.9 + 0.14 * step(a, w);
						diffuseColor.rgb *= 1.0 - 0.18 * (1.0 - smoothstep(0.03, 0.06, abs(a - w)));
					}
				}`)
			.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vEm * diffuseColor.rgb * 1.5 * uNight;')
	}
	mat.customProgramCacheKey = () => 'shirvanshahs'
	return mat
}

const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
// a pointed arch's height over its springing, t = -1..1 across it
const arch = t => { const a = Math.min(1, Math.abs(t)); return 0.8 * Math.sqrt(1 - a * a) + 0.2 * (1 - a) }

export function shirvanshahsPalace(proj, ground, uNight) {
	const m = new Mesher(), O = proj(49.85, 40.375), Y = K.levels(ground)
	const { upper: U, lower: L, bath: B } = Y

	// flat polygon, any shape, patterned in ground metres
	const flat = (P, y, col, o = UNLIT) => {
		for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(...p)), []))
			m.tri([P[a][0], y, P[a][1]], [P[b][0], y, P[b][1]], [P[c][0], y, P[c][1]], col, { ...o, uv: [P[a], P[b], P[c]], face: 1 })
	}
	const block = (P, y0, y1, col = STONE, o = ASHLAR, top = ROOF) => { m.wall(P, y0, y1, col, o, true); flat(P, y1, top, top === PAVE ? SLABS : PLAIN) }
	const outward = P => { let A = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1] }); return Math.sign(A) }
	const grow = (P, d) => { // each side moved out by d
		const s = outward(P), N = P.map((p, i) => { const q = P[(i + 1) % P.length], l = dist(p, q); return [(q[1] - p[1]) / l * s, -(q[0] - p[0]) / l * s] })
		return P.map((p, i) => { const a = N[(i + P.length - 1) % P.length], b = N[i], k = d / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k] })
	}
	const building = (P, y0, h) => { block(P, y0 - 1.2, y0 + h - 0.24); block(grow(P, 0.14), y0 + h - 0.24, y0 + h, TRIM, PLAIN) } // under a plain cornice
	const beam = (a, b, t, y0, y1, col, o) => { const l = dist(a, b) || 1, nx = -(b[1] - a[1]) / l * t / 2, nz = (b[0] - a[0]) / l * t / 2; block([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], y0, y1, col, o, col) }
	// a wall t thick with pointed openings cut through it: [middle, width, crown, sill = y0]
	const pierced = (a, b, t, y0, y1, arches, col = STONE, o = ASHLAR) => {
		const l = dist(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-u[1], u[0]], pt = (s, y, d) => [a[0] + u[0] * s + n[0] * d, y, a[1] + u[1] * s + n[1] * d]
		const face = (s0, s1, ya0, ya1, yb0, yb1) => { for (const d of [-t / 2, t / 2]) m.quad(pt(s0, ya0, d), pt(s1, yb0, d), pt(s1, yb1, d), pt(s0, ya1, d), col, { ...o, uv: [[s0, ya0], [s1, yb0], [s1, yb1], [s0, ya1]] }) }
		const thru = (s0, ya, s1, yb) => m.quad(pt(s0, ya, -t / 2), pt(s0, ya, t / 2), pt(s1, yb, t / 2), pt(s1, yb, -t / 2), col, PLAIN)
		let s = 0
		for (const [c, w, h, sill = y0] of arches) {
			const spring = h - w * 0.62, n = 10, at = i => { const k = -Math.cos(i / n * Math.PI); return [c + k * w / 2, spring + w * 0.62 * arch(k)] }
			face(s, c - w / 2, y0, y1, y0, y1)
			if (sill > y0) { face(c - w / 2, c + w / 2, y0, sill, y0, sill); thru(c - w / 2, sill, c + w / 2, sill) }
			thru(c - w / 2, sill, c - w / 2, spring); thru(c + w / 2, sill, c + w / 2, spring)
			for (let i = 0; i < n; i++) { const [s0, h0] = at(i), [s1, h1] = at(i + 1); face(s0, s1, h0, y1, h1, y1); thru(s0, h0, s1, h1) }
			s = c + w / 2
		}
		face(s, l, y0, y1, y0, y1)
		thru(0, y0, 0, y1); thru(l, y0, l, y1); thru(0, y1, l, y1)
	}
	// something set on a wall's face: a window screen, a slit, a door; d = out from the line a-b (its left)
	const panel = (a, b, s, w, y0, y1, d, col, o) => {
		const l = dist(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], p = (k, y) => [a[0] + u[0] * k + u[1] * d, y, a[1] + u[1] * k - u[0] * d]
		m.quad(p(s - w / 2, y0), p(s + w / 2, y0), p(s + w / 2, y1), p(s - w / 2, y1), col, { ...o, uv: [[0, 0], [w, 0], [w, y1 - y0], [0, y1 - y0]] })
	}
	// windows on side i of a ring: [part of the way along, sill, width, height, slit]
	const windows = (P, i, y, list) => {
		let a = P[i], b = P[(i + 1) % P.length]
		if (outward(P) < 0) [a, b] = [b, a]
		for (const [k, sill, w, h, slit] of list) panel(a, b, dist(a, b) * k, w, y + sill, y + sill + h, 0.05, slit ? DARK : PALE, slit ? UNLIT : LATTICE)
	}
	const turn = ([cx, cz], prof, col, o = ASHLAR, seg = 32, a0 = 0) => {
		let v = prof[0][1]
		for (let j = 0; j + 1 < prof.length; j++) {
			const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], v1 = v + Math.hypot(r1 - r0, y1 - y0), R = prof[0][0] || 1
			for (let i = 0; i < seg; i++) {
				const A = a0 + i / seg * 2 * Math.PI, A1 = a0 + (i + 1) / seg * 2 * Math.PI, p = (r, y, a) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r], uv = o.star ? [[i / seg * 12, j / (prof.length - 1)], [(i + 1) / seg * 12, (j + 1) / (prof.length - 1)]] : [[A * R, v], [A1 * R, v1]]
				m.quad(p(r0, y0, A), p(r0, y0, A1), p(r1, y1, A1), p(r1, y1, A), col, { ...o, uv: [uv[0], [uv[1][0], uv[0][1]], uv[1], [uv[0][0], uv[1][1]]] })
			}
			v = v1
		}
	}
	const domeProfile = (r, y, drum, rise, n = 9) => [[r, y], [r, y + drum], ...Array.from({ length: n }, (_, k) => { const a = (k + 1) / n * Math.PI / 2; return [r * Math.cos(a) * (1 - 0.06 * Math.sin(a)), y + drum + rise * (0.94 * Math.sin(a) + 0.06 * (k + 1) / n)] })]
	const dome = (at, r, y, drum, rise, o, seg) => { turn(at, domeProfile(r, y, drum, rise), PALE, o, seg); const t = y + drum + rise; turn(at, [[0.16, t - 0.1], [0.1, t + 0.15], [0.01, t + 0.4]], TRIM, PLAIN, 6) }
	// a column: base, eight-sided shaft, a stepped capital
	const column = (x, z, y0, y1, r) => {
		const sq = s => K.rect(x - s, z - s, x + s, z + s), cap = r * 1.5
		m.prism(sq(r * 1.45), y0, y0 + r, STONE, PLAIN)
		turn([x, z], [[r * 1.15, y0 + r], [r, y0 + r * 1.6], [r * 0.95, y1 - cap]], PALE, PLAIN, 8, Math.PI / 8)
		turn([x, z], [[r * 0.95, y1 - cap], [r * 1.5, y1 - cap * 0.35]], TRIM, PLAIN, 8, Math.PI / 8)
		m.prism(sq(r * 1.45), y1 - cap * 0.35, y1, STONE, PLAIN)
	}
	// a portal: a tall block, its niche under a pointed arch, tiers of stalactites and a fluted half-dome in its head
	const portal = ({ at, n, W, D, H, aw, ah, sill = 0, through, door, deep = through ? D : D * 0.5 }, y, { carved = true } = {}) => {
		const u = [-n[1], n[0]], q = (a, d) => [at[0] + u[0] * a - n[0] * d, at[1] + u[1] * a - n[1] * d], v = (a, d, h) => { const p = q(a, d); return [p[0], y + h, p[1]] }
		const box = (a0, a1, d0, d1) => [q(a0, d0), q(a1, d0), q(a1, d1), q(a0, d1)]
		pierced(q(-W / 2, deep / 2), q(W / 2, deep / 2), deep, y - 1.2, y + H - 0.25, [[W / 2, aw, y + ah, y + sill]])
		if (!through) block(box(-W / 2, W / 2, deep, D), y - 1.2, y + H - 0.25)
		block(box(-W / 2 - 0.12, W / 2 + 0.12, -0.12, D + 0.05), y + H - 0.25, y + H, TRIM, PLAIN)
		// a moulded frame, carved ground inside it over the arch
		const f = W / 2 - 0.32, top = H - 0.75, side = aw / 2 + 0.16
		for (const s of [-1, 1]) block(box(Math.min(s * f, s * (f + 0.18)), Math.max(s * f, s * (f + 0.18)), -0.09, 0.02), y, y + top + 0.18, TRIM, PLAIN, TRIM)
		block(box(-f, f, -0.09, 0.02), y + top, y + top + 0.18, TRIM, PLAIN, TRIM)
		if (carved) {
			const w = aw / 2 + 0.1, rise = aw * 0.62, spring = ah - rise, c = (a, h) => v(a, -0.05, h), N = 12
			for (let i = 0; i < N; i++) { const t0 = -Math.cos(i / N * Math.PI), t1 = -Math.cos((i + 1) / N * Math.PI), h0 = spring + rise * arch(t0) + 0.12, h1 = spring + rise * arch(t1) + 0.12; m.quad(c(t0 * w, h0), c(t1 * w, h1), c(t1 * w, top), c(t0 * w, top), PALE, { ...CARVED, uv: [[t0 * w, h0], [t1 * w, h1], [t1 * w, top], [t0 * w, top]] }) }
			if (f - side > 0.12) for (const s of [-1, 1]) m.quad(c(s * w, spring - 1.6), c(s * f, spring - 1.6), c(s * f, top), c(s * w, top), PALE, { ...CARVED, uv: [[0, 0], [f - w, 0], [f - w, top - spring + 1.6], [0, top - spring + 1.6]] })
		}
		if (through) return
		// in the niche: stalactites stepping out towards the face as they rise, the shell over them
		const spring = ah - aw * 0.62, tiers = 4, th = Math.min(0.42, spring * 0.09), y1 = spring + 0.05, y0 = y1 - tiers * th
		for (let t = 0; t < tiers; t++) {
			const reach = deep * 0.16 * (t + 1), cells = 9 - t, cw = aw / cells
			for (let i = 0; i < cells; i++) { const a = -aw / 2 + cw * i, back = deep, front = back - reach; block(box(a + cw * 0.08, a + cw * 0.92, front, back), y + y0 + t * th, y + y0 + (t + 0.92) * th, t % 2 ? PALE : STONE, PLAIN, TRIM) }
		}
		const flutes = 14, rows = 6, rx = aw / 2, rz = deep * 0.92, ry = aw * 0.6
		const shell = (i, j) => { const a = i / flutes * Math.PI, e = j / rows * Math.PI / 2, k = Math.cos(e) * (i % 2 ? 0.93 : 1); return v(-Math.cos(a) * rx * k, deep - 0.02 - (1 - Math.sin(a) * k) * rz, y1 + Math.sin(e) * ry) }
		for (let i = 0; i < flutes; i++) for (let j = 0; j < rows; j++) m.quad(shell(i, j), shell(i + 1, j), shell(i + 1, j + 1), shell(i, j + 1), i % 2 ? PALE : TRIM, PLAIN)
		// the door, a carved panel over it
		const dw = Math.min(1.5, aw * 0.5), dh = Math.min(2.5, (y0 - sill) * 0.55), dp = deep - 0.05, N = 8
		for (let i = 0; i < N; i++) { const t0 = -1 + 2 * i / N, t1 = -1 + 2 * (i + 1) / N; m.quad(v(t0 * dw / 2, dp, sill), v(t1 * dw / 2, dp, sill), v(t1 * dw / 2, dp, sill + dh - dw * 0.5 * (1 - arch(t1))), v(t0 * dw / 2, dp, sill + dh - dw * 0.5 * (1 - arch(t0))), WOOD) }
		if (y0 - sill - dh > 1 && !door) { const h0 = sill + dh + 0.25, h1 = y0 - 0.2; m.quad(v(-dw * 0.6, dp, h0), v(dw * 0.6, dp, h0), v(dw * 0.6, dp, h1), v(-dw * 0.6, dp, h1), PALE, { ...CARVED, uv: [[0, 0], [dw * 1.2, 0], [dw * 1.2, h1 - h0], [0, h1 - h0]] }) }
	}

	// ---------- the courts ----------
	const up = 0.24 // over the mapped footpaths, which run on the ground
	flat([[-1434.4, 933], [-1405.9, 933.3], [-1387.9, 956], [-1383.4, 978], [-1384, 1003], [-1392.5, 1012.2], [-1415.5, 1016.6], [-1423.2, 993.2], [-1429, 993], [-1434.4, 980.4]], U + up, PAVE, SLABS)
	flat([[-1466.9, 964.5], [-1439.2, 959.7], [-1439.2, 980.3], [-1446.2, 980.4], [-1446.3, 993.9], [-1459.7, 993.9], [-1463.4, 988]], L + up, PAVE, SLABS)
	block(K.PASSAGE, L - 1, U + up, STONE, ASHLAR, PAVE)
	for (const t of K.flightTreads(U - L)) block(t.P, L - 0.5, U + t.y, TRIM, PLAIN, PAVE)
	for (const w of K.WALLS) {
		const y = Y[w.on], T = K.thick(w), col = w.ruin ? RUBBLE : STONE
		w.p.slice(1).forEach((b, i) => {
			const a = w.p[i], l = dist(a, b), doors = i ? [] : (w.doors || [])
			pierced(a, b, T, y + w.y0, y + w.y1, doors.map(([s, dw, h]) => [s, dw, y + Math.min(h, w.y1 - 0.12), y]), col)
			if (w.ruin) return
			if (w.teeth) { const n = Math.floor(l / 0.75); for (let k = 0; k < n; k++) { const s = (k + 0.5) / n; beam(lerp(a, b, s - 0.24 / l), lerp(a, b, s + 0.24 / l), T * 0.7, y + w.y1, y + w.y1 + 0.55, STONE, PLAIN) } } else beam(a, b, T + 0.24, y + w.y1, y + w.y1 + 0.2, TRIM, PLAIN)
			if (w.slits) for (let s = 2; s < l - 1; s += 3.4) for (const d of [-1, 1]) panel(a, b, s, 0.16, y + 1.4, y + 2.3, d * (T / 2 + 0.04), DARK, UNLIT)
		})
	}
	for (const p of K.POOLS) {
		const y = Y[p.on], P = K.ngon(...p.at, p.r, 8), I = K.ngon(...p.at, p.r - 0.4, 8)
		m.wall(P, y, y + 0.7, STONE, ASHLAR, true); m.wall(I, y + 0.45, y + 0.7, TRIM, PLAIN, true); flat(I, y + 0.5, WATER)
		P.forEach((a, i) => { const j = (i + 1) % 8, h = y + 0.7; m.quad([a[0], h, a[1]], [P[j][0], h, P[j][1]], [I[j][0], h, I[j][1]], [I[i][0], h, I[i][1]], TRIM, { ...PLAIN, face: 1 }) })
	}
	// the pergola by the lower court's south wall
	for (const x of [-1457.5, -1454.3, -1451.1, -1447.9]) for (const z of [990, 993]) m.prism(K.rect(x - 0.1, z - 0.1, x + 0.1, z + 0.1), L, L + 2.8, WOOD)
	for (const z of [990, 993]) beam([-1458, z], [-1447.4, z], 0.16, L + 2.8, L + 3, WOOD, UNLIT)
	for (let x = -1457.8; x < -1447.4; x += 0.8) beam([x, 989.6], [x, 993.4], 0.1, L + 3, L + 3.12, WOOD, UNLIT)

	// ---------- the residence ----------
	const H = K.HOUSE
	building(H.P, U, H.h); building(K.ANNEXE.P, U, K.ANNEXE.h)
	const tall = k => [[k, 5.2, 0.85, 1.6], [k, 7.4, 0.7, 0.85]]
	const small = k => [k, 4.7, 0.6, 0.8], slit = k => [k, 1.5, 0.16, 0.95, 1]
	windows(H.P, 0, U, [small(0.42), small(0.62), small(0.82), slit(0.42), slit(0.64), slit(0.84)])
	windows(H.P, 1, U, [small(0.35), small(0.7)])
	for (const i of [4, 7, 9, 11]) windows(H.P, i, U, tall(0.5))
	for (const i of [6, 8, 10, 12]) windows(H.P, i, U, [...tall(0.55), slit(0.3)])
	for (const i of [14, 15, 16]) windows(H.P, i, U, tall(0.5))
	windows(H.P, 17, U, [[0.2, 6.2, 0.8, 1.3], [0.45, 6.2, 0.8, 1.3], [0.85, 6, 0.7, 1]])
	windows(K.ANNEXE.P, 4, U, [slit(0.3), slit(0.7)]); windows(K.ANNEXE.P, 2, U, [slit(0.5)])
	dome(K.HOUSE_DOME.at, K.HOUSE_DOME.r, U + H.h, 1.5, 4.5, ASHLAR, 40)
	{ const [x, z] = K.HOUSE_DOME.at, r = K.HOUSE_DOME.r + 0.06; for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2 + Math.PI / 4, c = [x + Math.cos(a) * r, z + Math.sin(a) * r], t = [-Math.sin(a) * 0.4, Math.cos(a) * 0.4]; panel([c[0] - t[0], c[1] - t[1]], [c[0] + t[0], c[1] + t[1]], 0.4, 0.7, U + H.h + 0.45, U + H.h + 1.25, 0.03, PALE, LATTICE) } }
	turn(K.VESTIBULE.at, [[2.3, U + H.h], [2.2, U + H.h + 0.5], [1.5, U + H.h + 1.15], [1, U + H.h + 1.3], [1, U + H.h + 1]], PALE, PLAIN, 16)
	flat(K.ngon(...K.VESTIBULE.at, 1, 16), U + H.h + 1.05, DARK)
	portal(K.HOUSE_PORTAL, U)
	// the Bayil stones: carved blocks from the sunken castle, racked along the south front
	for (const i of [10, 12, 14, 15]) {
		let a = H.P[i], b = H.P[i + 1]; if (outward(H.P) < 0) [a, b] = [b, a]
		const l = dist(a, b), n = Math.floor(l / 0.62)
		if (l < 2) continue
		for (let k = 0; k < n; k++) panel(a, b, (k + 0.5) * l / n, 0.5, U + 1.35, U + 2, 0.75, RUBBLE, CARVED)
		for (const k of [0.02, 0.35, 0.68, 0.98]) panel(a, b, l * k, 0.07, U, U + 2.5, 0.72, IRON, UNLIT)
	}

	// ---------- the Divankhana and its court ----------
	const A = K.ARCADE, [a, b, c, d] = A.out
	pierced(a, b, 0.8, U - 2, U + A.h, []); pierced(b, c, 0.8, U - 2, U + A.h, []); pierced(d, a, 0.8, U - 2, U + A.h, [[19.5, 1.6, U + 2.6, U]]); pierced(d, c, 0.8, U - 2, U + A.h, [[12, 1.8, U + 2.8, U]])
	const floors = [K.rect(a[0], a[1], A.x0 + 0.4, d[1]), K.rect(A.x0 + 0.4, a[1], A.x1 - 0.4, A.z0 + 0.4), K.rect(A.x1 - 0.4, b[1], b[0], c[1])]
	for (const P of floors) { block(P, U, U + A.floor, TRIM, PLAIN, PAVE); flat(P, U + A.h - 0.35, STONE, PLAIN); flat(P, U + A.h + 0.02, ROOF, PLAIN) }
	for (const [p, q, n] of K.arcadeLines()) {
		const l = dist(p, q), w = l / n
		pierced(p, q, 0.5, U + 2.15, U + A.h + 0.12, Array.from({ length: n }, (_, i) => [(i + 0.5) * w, w - 0.46, U + 3.75]))
		for (let i = 0; i <= n; i++) { const [x, z] = lerp(p, q, i / n); column(x, z, U + A.floor, U + 2.15, 0.2) }
		beam(p, q, 0.72, U + A.h + 0.12, U + A.h + 0.3, TRIM, PLAIN)
	}
	const R = K.HALL, sides = K.hallSides()
	block(sides.V, U - 0.5, U + R.floor, STONE, ASHLAR, PAVE)
	block(sides.H, U + R.floor, U + R.hallTop)
	for (let i = 0; i < 8; i++) { // the hall's own arched doorways, dark inside
		let p = sides.H[i], q = sides.H[(i + 1) % 8]; if (outward(sides.H) < 0) [p, q] = [q, p]
		const l = dist(p, q); panel(p, q, l / 2, 1.05, U + R.floor, U + R.floor + 1.9, 0.05, DARK, UNLIT); panel(p, q, l / 2, 1.5, U + R.floor + 1.95, U + R.floor + 2.3, 0.05, PALE, CARVED)
	}
	sides.all.forEach(([p, q], i) => {
		const l = dist(p, q), w = l / 2, y = U + R.col
		if (sides.open.includes(i)) {
			pierced(p, q, 0.6, y, U + R.top, [[w * 0.5, w - 0.6, U + 6, y], [w * 1.5, w - 0.6, U + 6, y]])
			for (const k of [0.5, 1]) column(...lerp(p, q, k), U + R.floor, y, k === 1 ? 0.3 : 0.26)
			if (i === sides.open[0]) column(...p, U + R.floor, y, 0.3)
		} else if (i !== 2) pierced(p, q, 0.6, U + R.floor, U + R.top, i === 1 ? [[w, 1.5, U + R.floor + 2.4, U + R.floor]] : [])
	})
	{ // the gallery's roof, round the hall
		const { V, H } = sides
		for (const y of [U + R.top - 0.6, U + R.top]) V.forEach((p, i) => { const j = (i + 1) % 8; m.quad([p[0], y, p[1]], [V[j][0], y, V[j][1]], [H[j][0], y, H[j][1]], [H[i][0], y, H[i][1]], ROOF, { ...PLAIN, face: 1 }) })
		const C = K.ngon(...R.at, R.out + 0.3, 8); C.forEach((p, i) => beam(p, C[(i + 1) % 8], 0.2, U + R.top, U + R.top + 0.18, TRIM, PLAIN))
	}
	dome(R.at, R.r, U + R.hallTop, 0.5, 2.7, ASHLAR, 32)
	for (let i = 0; i < 4; i++) block(K.rect(...K.ROTUNDA_STEPS, -1413.4 + i * 0.35, 954.6), U, U + R.floor - i * 0.4, TRIM, PLAIN, PAVE)
	portal(K.HALL_PORTAL, U)

	// ---------- the family tomb ----------
	const T = K.TOMB
	building(T.P, L, T.h)
	windows(T.P, 0, L, [[0.5, 4.2, 0.8, 1], [0.15, 2.6, 0.16, 0.7, 1], [0.85, 2.6, 0.16, 0.7, 1]])
	windows(T.P, 1, L, [[0.3, 4.2, 0.8, 1], [0.7, 4.2, 0.8, 1]]); windows(T.P, 3, L, [[0.25, 4.2, 0.8, 1], [0.8, 4.2, 0.8, 1]])
	dome(T.dome, T.r, L + T.h, 1.1, 3.1, { ...STAR, star: true }, 12)
	portal(K.TOMB_PORTAL, L)

	// ---------- the mosque ----------
	const M = K.MOSQUE
	building(M.P, L, M.h); building(M.P2, L, M.h2)
	{
		const W = 3, n = 0 // north front: the deep arch in its frame; west front: the plain door, screens
		panel(M.P[1], M.P[0], 6.6, W + 1.4, L, L + 6.2, -0.05, TRIM, CARVED)
		const p = (s, y) => [M.P[0][0] + s, y, M.P[0][1] - 0.1], at = 4.3, N = 10
		for (let i = 0; i < N; i++) { const t0 = -1 + 2 * i / N, t1 = t0 + 2 / N, h = t => L + 3.2 + 1.9 * arch(t); m.quad(p(at + t0 * W / 2, L + n), p(at + t1 * W / 2, L), p(at + t1 * W / 2, h(t1)), p(at + t0 * W / 2, h(t0)), DARK, UNLIT) }
	}
	windows(M.P, 3, L, [[0.24, 6, 0.75, 0.9], [0.66, 6, 0.75, 0.9], [0.64, 3.5, 0.65, 0.95]])
	{ const a = M.P[3], b = M.P[0]; panel(a, b, dist(a, b) * 0.77, 1.1, L, L + 2.2, outward(M.P) > 0 ? 0.05 : -0.05, WOOD, UNLIT) }
	windows(M.P2, 3, L, [[0.6, 4.6, 0.65, 0.9], [0.6, 1, 0.75, 1.5]]); windows(M.P2, 2, L, [[0.3, 4.6, 0.65, 0.9], [0.7, 4.6, 0.65, 0.9]]); windows(M.P2, 1, L, [[0.5, 4.6, 0.65, 0.9]])
	dome([M.small[0], M.small[1]], M.small[2], L + M.h, 0.2, 2, ASHLAR, 28); dome([M.big[0], M.big[1]], M.big[2], L + M.h2, 0.9, 2.9, ASHLAR, 32)
	{
		const r = M.r, y0 = L + M.h - 0.3, g = L + M.H - 4.3, top = L + M.H, C = M.minaret
		turn(C, [[r * 1.12, y0], [r, y0 + 0.9], [r * 0.95, g - 2.1]], STONE, ASHLAR, 24)
		turn(C, [[r * 0.97, g - 2.1], [r * 0.97, g - 1.5]], PALE, CARVED, 24) // the band of script
		for (let t = 0; t < 3; t++) for (let i = 0; i < 20; i++) { // stalactites under the balcony
			const a = (i + (t % 2) / 2) / 20 * 2 * Math.PI, w = 0.1, q = (rr, da) => [C[0] + Math.cos(a + da) * rr, C[1] + Math.sin(a + da) * rr], ro = r * 0.95 + 0.17 * (t + 1)
			block([q(r * 0.9, -w), q(ro, -w), q(ro, w), q(r * 0.9, w)], g - 1.5 + t * 0.4, g - 1.5 + (t + 1) * 0.4, t % 2 ? TRIM : PALE, PLAIN, TRIM)
		}
		turn(C, [[r * 0.95, g - 0.3], [r + 0.52, g - 0.3], [r + 0.52, g], [r * 0.7, g]], STONE, PLAIN, 24)
		for (const h of [0.5, 1.05]) turn(C, [[r + 0.46, g + h], [r + 0.46, g + h + 0.05]], IRON, UNLIT, 24)
		for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * Math.PI, x = C[0] + Math.cos(a) * (r + 0.46), z = C[1] + Math.sin(a) * (r + 0.46); m.prism(K.rect(x - 0.02, z - 0.02, x + 0.02, z + 0.02), g, g + 1.05, IRON) }
		turn(C, [[r * 0.76, g], [r * 0.74, top - 1], [r * 0.8, top - 1], [r * 0.8, top - 0.85], [r * 0.62, top - 0.4], [r * 0.32, top - 0.08], [0.01, top]], PALE, ASHLAR, 20)
	}

	// ---------- Seyid Yahya Bakuvi's tomb, and the Key Gubad mosque's remains ----------
	const Q = K.BAKUVI
	turn(Q.at, [[Q.r, U - 1], [Q.r, U + Q.h - 1.1], [Q.r + 0.14, U + Q.h - 1], [Q.r + 0.14, U + Q.h - 0.85], [Q.r, U + Q.h - 0.75], [Q.r, U + Q.h], [Q.r + 0.16, U + Q.h], [Q.r * 0.5, U + Q.h + (Q.top - Q.h) * 0.53], [0.06, U + Q.top], [0.01, U + Q.top + 0.3]], PALE, ASHLAR, 8, Math.PI / 8)
	{ const V = K.ngon(...Q.at, Q.r, 8); for (const i of [1, 3, 5, 7]) windows(V, i, U, [[0.5, 2.6, 0.4, 0.7, 1]]) }
	{
		const [k0, k1, k2, k3] = K.KEYGUBAD, at = (s, t) => lerp(lerp(k0, k1, s), lerp(k3, k2, s), t)
		for (const [s, t] of [[0.3, 0.3], [0.68, 0.62]]) column(...at(s, t), U + 0.2, U + 2.7, 0.28)
		pierced(at(0.62, 1), at(1, 1), 0.9, U, U + 3.6, [[2.1, 2.4, U + 3, U]], RUBBLE) // the one arch still up
		beam(at(1, 0.55), at(1, 1), 0.9, U, U + 2.2, RUBBLE, ASHLAR)
	}
	// the bath-house's one roofed room, two little domes on it
	building(K.rect(-1482, 966.5, -1476, 973), B, 2.2)
	for (const z of [968.2, 971.3]) turn([-1479, z], domeProfile(0.9, B + 2.2, 0.05, 0.6, 5), PALE, PLAIN, 14)
	flat([[-1488, 966], [-1470.4, 964], [-1465.8, 988.6], [-1477.1, 995], [-1481.6, 988.6]], B + 0.18, RUBBLE, SLABS)

	portal(K.EAST_PORTAL, U); portal(K.LANE_GATE, U, { carved: false })

	const mesh = m.mesh(stone(uNight))
	mesh.position.set(O[0], 0, O[1])
	mesh.name = 'shirvanshahs-palace'
	mesh.userData.noLift = true
	terrainMode(mesh, 'off')
	return mesh
}
