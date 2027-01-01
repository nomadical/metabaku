// Parts for the Old City's stone monuments (shirvanshahs.mjs, oldMonuments.mjs): ashlar walls with pointed openings cut
// through them, screens, domes, columns, portals, and the floodlit stone they are drawn in.
import * as THREE from 'three'
import { wear, PALE_STONE } from './surfaceScan.mjs?v=2'
import { ngon, rect } from './shirvanshahsCore.mjs?v=2'

const K = { ngon, rect }

export const STONE = 0xcdb68c, PALE = 0xd6c49d, TRIM = 0xc0a87c, ROOF = 0xb9a985, PAVE = 0xad9f82, WOOD = 0x4a3422, DARK = 0x2a231b, IRON = 0x33302c, WATER = 0x4d6f6a, GREEN = 0x6f7d4a, RUBBLE = 0xb7a27a
export const EM = [0.2, 0.145, 0.075] // floodlit at night
export const ASHLAR = { k: 1, em: EM }, LATTICE = { k: 2, em: [0.1, 0.07, 0.03] }, SLABS = { k: 3, em: [0.03, 0.024, 0.015] }, CARVED = { k: 4, em: EM }, STAR = { k: 5, em: EM }, PLAIN = { em: EM }, UNLIT = {}
export const RUSTIC = { k: 6, em: EM }, MASONRY = { k: 7, em: EM }, SCRIPT = { k: 8, em: EM }

export function stone(uNight) {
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
					} else if (kind == 6.0) { // grooved ashlar: deep level joints every 0.46 m, fine upright ones
						float v = q.y / 0.46, row = floor(v), f = fract(v), c = q.x / 1.15 + 0.5 * mod(row, 2.0), far = clamp(1.4 - 2.0 * fw.y / 0.46, 0.0, 1.0);
						diffuseColor.rgb *= mix(1.0, 0.95 + 0.1 * pHash(vec2(row, floor(c))), far);
						diffuseColor.rgb *= 1.0 - 0.5 * pLine(f, 0.03, fw.y / 0.46) - 0.2 * pLine(fract(c), 0.008, fw.x / 1.15);
						diffuseColor.rgb *= 1.0 + 0.1 * far * smoothstep(0.1, 0.04, abs(f - 0.09)); // the lit edge over a joint
					} else if (kind == 7.0) { // weathered dome stones in pale mortar
						float row = floor(q.y / 0.36), c = q.x / 0.62 + pHash(vec2(row, 5.0)), far = clamp(1.4 - 2.0 * max(fw.x / 0.62, fw.y / 0.36), 0.0, 1.0);
						diffuseColor.rgb *= mix(1.0, 0.86 + 0.26 * pHash(vec2(row, floor(c))), far);
						diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.25 + 0.05, 0.7 * max(pLine(fract(q.y / 0.36), 0.035, fw.y / 0.36), pLine(fract(c), 0.02, fw.x / 0.62)));
					} else if (kind == 8.0) { // a carved line of script: tall strokes over long low curves
						vec2 g = q * vec2(7.0, 1.0); float i = floor(g.x), up = step(0.35, pHash(vec2(i, 2.0))), f = fract(q.y * 1.6);
						float stem = up * (1.0 - smoothstep(0.1, 0.2, abs(fract(g.x) - 0.5))), curve = 1.0 - smoothstep(0.05, 0.11, abs(f - 0.4 - 0.22 * sin(q.x * 9.0 + 2.0 * sin(q.x * 3.7))));
						diffuseColor.rgb *= mix(0.88, 0.74 + 0.3 * max(stem, curve), clamp(1.5 - 9.0 * fw.x, 0.0, 1.0));
					}
				}`)
			.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vEm * diffuseColor.rgb * 1.5 * uNight;')
	}
	mat.customProgramCacheKey = () => 'shirvanshahs'
	return mat
}

// the same for the old monuments, worn by the weather: close by it has the grain of a scanned rock (surfaceScan.mjs)
// `much` less than 1 for the finely dressed fronts of the 19th century
export const oldStone = (uNight, much = 1) => wear(stone(uNight), 'limestone', `${much.toFixed(2)} * ${PALE_STONE}`)

export const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
export const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
// a pointed arch's height over its springing, t = -1..1 across it
export const arch = t => { const a = Math.min(1, Math.abs(t)); return 0.8 * Math.sqrt(1 - a * a) + 0.2 * (1 - a) }

// the parts, drawing into a Mesher
export function stoneKit(m) {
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
			const rise = o.round ? 0.5 : 0.62, spring = h - w * rise, n = 10, at = i => { const k = -Math.cos(i / n * Math.PI); return [c + k * w / 2, spring + w * rise * (o.round ? Math.sqrt(Math.max(0, 1 - k * k)) : arch(k))] }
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
	return { flat, block, outward, grow, building, beam, pierced, panel, windows, turn, domeProfile, dome, column, portal }
}
