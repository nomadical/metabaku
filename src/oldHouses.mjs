// The Old City's houses (layout: oldHousesCore.mjs): walls with their windows and doors cut into them, stone
// surrounds, string courses and cornices, one mesh a tile; and the fittings, one instanced mesh a kind and tile,
// drawn only near: iron balconies, şüşəbənd (the glazed timber boxes of old Baku), steps, downpipes, lamps, AC
// boxes, flower pots, roof tanks and dishes. Frames, panes, door panels and window bars are drawn by the shader.
// Beyond WALLS a tile shows its walls whole, each window a flat pane laid on them; beyond PLAIN railings have few bars.
import * as THREE from 'three'
import earcut from '../lib/earcut-2.2.4.mjs'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { terrainMode } from './terrain.mjs?v=18'
import { NOISE } from './surfaceDetail.mjs?v=28'
import * as K from './oldHousesCore.mjs?v=7'
import { drawKit } from './facadeKit.mjs?v=2'

const TILE = 120, IN = 0.2, OUT = 0.05, BAND = 0.16 // m: panes set back, surrounds stood out, a surround's width
const NEAR = { step: 420, balcony: 900, canopy: 900, box: 1100, pipe: 380, lamp: 420, ac: 420, column: 700, balus: 420, bracket: 700, archlet: 420, pot: 260, tank: 900, dish: 600 }, SHADE = 300
const WALLS = 300, PLAIN = 110 // m from a tile's edge

// an opening's outline from its bottom left, anticlockwise: [u, y]
function outline(o, grow = 0) {
	const a = o.w / 2 + grow, y0 = o.y0 - grow, R = [[o.u - a, y0], [o.u + a, y0]]
	if (!o.arch) return R.concat([[o.u + a, o.y1 + grow], [o.u - a, o.y1 + grow]])
	const N = 7, c = o.y1 - o.w / 2
	if (o.point) { // two arcs meeting in a point
		const h = o.w / 2, q = h * 1.25, y = o.y1 - Math.sqrt(q * q - (q - h) * (q - h)), r = q + grow, A = Math.acos((q - h) / r)
		for (let i = 0; i <= 4; i++) R.push([o.u - (q - h) + Math.cos(A * i / 4) * r, y + Math.sin(A * i / 4) * r])
		for (let i = 3; i >= 0; i--) R.push([o.u + (q - h) - Math.cos(A * i / 4) * r, y + Math.sin(A * i / 4) * r])
		return R
	}
	for (let i = 0; i <= N; i++) { const t = Math.PI * i / N; R.push([o.u + Math.cos(t) * a, c + Math.sin(t) * a]) }
	return R
}

class Shell {
	constructor() { this.pos = []; this.nrm = []; this.col = []; this.a = []; this.b = []; this.idx = [] }
	v(p, n, c, a, b) { this.pos.push(p[0], p[1], p[2]); this.nrm.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); this.col.push(c[0] * 255, c[1] * 255, c[2] * 255, 255); this.a.push(...a); this.b.push(...b); return this.pos.length / 3 - 1 }
	// a triangle, turned to face along f
	tri(i, j, k, f) {
		const P = this.pos, g = (a, b) => P[a * 3 + b], ux = g(j, 0) - g(i, 0), uy = g(j, 1) - g(i, 1), uz = g(j, 2) - g(i, 2), vx = g(k, 0) - g(i, 0), vy = g(k, 1) - g(i, 1), vz = g(k, 2) - g(i, 2)
		if ((uy * vz - uz * vy) * f[0] + (uz * vx - ux * vz) * f[1] + (ux * vy - uy * vx) * f[2] < 0) this.idx.push(i, k, j)
		else this.idx.push(i, j, k)
	}
	quad(a, b, c, d, f) { this.tri(a, b, c, f); this.tri(a, c, d, f) }
	geometry(o) {
		const g = new THREE.BufferGeometry(), P = new Float32Array(this.pos.length)
		for (let i = 0; i < P.length; i += 3) { P[i] = this.pos[i] - o[0]; P[i + 1] = this.pos[i + 1]; P[i + 2] = this.pos[i + 2] - o[1] }
		g.setAttribute('position', new THREE.BufferAttribute(P, 3))
		g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.nrm), 4, true))
		g.setAttribute('color', new THREE.BufferAttribute(Uint8ClampedArray.from(this.col), 4, true))
		g.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(this.a), 4))
		g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(this.b), 2))
		g.setIndex(this.pos.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.idx), 1) : new THREE.BufferAttribute(new Uint16Array(this.idx), 1))
		return g
	}
}
const mul = (c, k) => c.map(v => Math.min(1, v * k)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b] }
// a pane's lot, drawn again until its frame has the colour wanted (the shader reads it from there)
const framed = (v, f) => { const fr = x => x - Math.floor(x), is = v => fr(v * 11) > 0.72 ? 'white' : fr(v * 7) >= 0.5 ? 'dark' : 'brown'; while (f && is(v) !== f) v = fr(v + 0.1373); return v }
const STONE = [0.5, 0.35, 0.185], CREAMS = [[0.6, 0.48, 0.32], [0.54, 0.39, 0.22], [0.62, 0.53, 0.4], [0.5, 0.35, 0.2]] // sand and honey, as photographed

function shell(m, house, lay, add, far = false) {
	const { style: S, walls } = lay, r = house.r, base = house.base, own = [house.wall.r, house.wall.g, house.wall.b]
	const col = S.col ? rgb(S.col) : S.kind === K.PLASTER ? CREAMS[Math.floor(r * 977) % CREAMS.length] : mix(own, STONE, S.kind === K.ASHLAR ? 0.7 : 0.55)
	const trim = S.kind === K.PLASTER ? mul(mix(col, STONE, 0.35), 1.02) : mul(col, 1.12)
	const S2 = [S.fh, house.h]
	for (const w of walls) {
		const { p, t, n } = w, at = (u, y, d) => [p[0] + t[0] * u + n[0] * d, y, p[1] + t[1] * u + n[1] * d], f = [n[0], 0, n[1]]
		const A = (u, y, k) => [u + (w.i % 7) * 3.1, y - base, k, S.rough ? r + 1 : r], face = S.clean ? 23 : 20 + S.kind // clean: a modern one, its plaster not worn
		if (far) { // the wall whole, on it the surrounds and the panes, flat
			const flat = (R, d, cl, a, s) => { const s0 = m.pos.length / 3; for (const q of R) m.v(at(q[0], q[1], d), f, cl, a(q), s); for (let i = 1; i < R.length - 1; i++) m.tri(s0, s0 + i, s0 + i + 1, f) }
			flat([[0, w.y0], [w.L, w.y0], [w.L, w.y1], [0, w.y1]], 0, col, q => A(q[0], q[1], face), S2)
			for (const o of w.openings) {
				if (S.kind !== K.RUBBLE) flat(K.plainOutline(o, BAND), 0.04, trim, q => A(q[0], q[1], 23), S2)
				flat(K.plainOutline(o), 0.08, [1, 1, 1], q => [q[0] - o.u, q[1] - o.y0, 10 + o.type + (o.arch ? 0.5 : 0), framed((r * 91.7 + o.u * 1.37 + o.y0 * 0.73) % 1, S.frame)], [o.w, o.y1 - o.y0])
			}
			continue
		}
		// the wall with its openings left out
		const flat = [0, w.y0, w.L, w.y0, w.L, w.y1, 0, w.y1], holes = []
		for (const o of w.openings) { holes.push(flat.length / 2); for (const q of outline(o)) flat.push(q[0], q[1]) }
		const at0 = m.pos.length / 3
		for (let i = 0; i < flat.length; i += 2) m.v(at(flat[i], flat[i + 1], 0), f, col, A(flat[i], flat[i + 1], face), S2)
		const T = earcut(flat, holes.length ? holes : null)
		for (let i = 0; i < T.length; i += 3) m.tri(at0 + T[i], at0 + T[i + 1], at0 + T[i + 2], f)
		for (const o of w.openings) {
			const R = outline(o), c = [o.u, (o.y0 + o.y1) / 2], N = R.length, dressed = S.kind !== K.RUBBLE, IN2 = o.deep || IN, lip = dressed ? OUT : 0, H = o.y1 - o.y0
			const ring = (P, d, cl, k) => { const s = m.pos.length / 3; for (const q of P) m.v(at(q[0], q[1], d), f, cl, A(q[0], q[1], k), S2); return s }
			const side = (a, b, into) => { for (let i = 0; i < N; i++) { const j = (i + 1) % N, e = [(R[i][0] + R[j][0]) / 2 - c[0], (R[i][1] + R[j][1]) / 2 - c[1]], s = into ? -1 : 1, l = into ? 0 : 2; m.quad(a + i, a + j, b + j, b + i, [t[0] * e[0] * s + n[0] * l, e[1] * s, t[1] * e[0] * s + n[1] * l]) } }
			const front = ring(R, lip, dressed ? trim : col, 23), back = ring(R, -IN2, mul(col, o.deep ? 0.55 : 0.8), 23)
			if (dressed) side(ring(outline(o, BAND), 0, trim, 23), front, false) // the surround, sloped out to the opening's edge
			side(front, back, true)
			const k = 10 + o.type + (o.arch ? 0.5 : 0), s0 = m.pos.length / 3
			for (const q of R) m.v(at(q[0], q[1], -IN2), f, [1, 1, 1], [q[0] - o.u, q[1] - o.y0, k, framed((r * 91.7 + o.u * 1.37 + o.y0 * 0.73) % 1, S.frame)], [o.w, H])
			for (let i = 1; i < N - 1; i++) m.tri(s0, s0 + i, s0 + i + 1, f)
		}
	}
	if (lay.kit.length) drawKit(m, lay.kit, { base, r, S2, trim, col, rgb }, add)
	// string courses and the cornice, mitred round the corners
	if (S.kind === K.RUBBLE) return
	const bands = S.kind === K.ASHLAR ? [[house.h - 0.42, house.h - 0.02, 0.2]] : [[house.h - 0.2, house.h - 0.02, 0.1]]
	if (S.kind === K.ASHLAR) for (let i = 1; i < S.floors; i++) bands.push([S.levels[i] + 0.1, S.levels[i] + 0.34, 0.07])
	const outer = walls.filter(w => !w.ring), M = outer.length
	outer.forEach((w, i) => {
		if (!w.open) return
		const mitre = (a, b, d) => { const k = d / Math.max(1 + a.n[0] * b.n[0] + a.n[1] * b.n[1], 0.4); return [(a.n[0] + b.n[0]) * k, (a.n[1] + b.n[1]) * k] }
		const P = outer[(i + M - 1) % M], Q = outer[(i + 1) % M], q = [w.p[0] + w.t[0] * w.L, w.p[1] + w.t[1] * w.L], f = [w.n[0], 0, w.n[1]]
		for (const [y0, y1, d] of bands) {
			const a = base + y0, b = base + y1
			const through = w.openings.filter(o => o.y0 - BAND < b && o.y1 + BAND > a)
			if (through.some(o => o.type < K.GLASS && !(o.y1 - o.y0 > 4.5))) continue // a door on a slope stands through it
			if (through.length) { // what runs over several storeys breaks it
				let u = 0; for (const o of [...through.sort((a, b) => a.u - b.u), { u: w.L + 9, w: 18 }]) {
					const v = o.u - o.w / 2 - BAND, z = Math.min(w.L, Math.max(u, v)); if (z - u > 0.2) { const P = (x, y, k) => at2(w, x, y, k), c4 = (A, nn) => { const s = A.map(q => m.v(q, nn, trim, [u, q[1] - base, 23, r], S2)); m.quad(...s, nn) }; c4([P(u, a, d), P(z, a, d), P(z, b, d), P(u, b, d)], f); for (const [y, up] of [[b, 1], [a, -1]]) c4([P(u, y, 0), P(z, y, 0), P(z, y, d), P(u, y, d)], [0, up, 0]) }
					u = o.u + o.w / 2 + BAND
				}
				continue
			}
			const e = mitre(P, w, d), g = mitre(w, Q, d), pt = (c, m2, y) => [c[0] + m2[0], y, c[1] + m2[1]], O = [0, 0]
			const v = (x, u, nn) => m.v(x, nn, trim, [u, x[1] - base, 23, r], S2)
			const fr = [v(pt(w.p, e, a), 0, f), v(pt(q, g, a), w.L, f), v(pt(q, g, b), w.L, f), v(pt(w.p, e, b), 0, f)]
			m.quad(...fr, f)
			for (const [y, up] of [[b, 1], [a, -1]]) { const nn = [0, up, 0]; m.quad(v(pt(w.p, O, y), 0, nn), v(pt(q, O, y), w.L, nn), v(pt(q, g, y), w.L, nn), v(pt(w.p, e, y), 0, nn), nn) }
		}
	})
}

const at2 = (w, u, y, d) => [w.p[0] + w.t[0] * u + w.n[0] * d, y, w.p[1] + w.t[1] * u + w.n[1] * d]

function material({ uNight, uLit, flood }) {
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, flatShading: true, envMapIntensity: 0.35 })
	mat.onBeforeCompile = sh => {
		sh.uniforms.uNight = uNight; sh.uniforms.uLit = uLit; sh.uniforms.uFlood = { value: new THREE.Vector3(...(flood || [0, 0, 0.001])) }
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', '#include <common>\nattribute vec4 aA; attribute vec2 aS; varying vec4 vA; varying vec2 vS; varying vec2 vFl;')
			.replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = aA; vS = aS; vFl = (modelMatrix * vec4(position, 1.0)).xz;')
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', `#include <common>
				uniform float uNight; uniform vec2 uLit; uniform vec3 uFlood; varying vec4 vA; varying vec2 vS; varying vec2 vFl;
				${NOISE}
				// a bar w wide round each whole p, fading to its mean where it is finer than a pixel
				float ohBar(float p, float w) { float fw = fwidth(p), d = abs(fract(p + 0.5) - 0.5); return mix(1.0 - smoothstep(w * 0.5 - fw * 0.5, w * 0.5 + fw * 0.5, d), min(w, 1.0), clamp(fw * 2.0 - 0.4, 0.0, 1.0)); }
				float ohIn(float d) { return clamp(d / max(fwidth(d), 1e-4) + 0.5, 0.0, 1.0); } // 1 where d > 0
				float ohLit = 0.0; vec3 ohLamp = vec3(0.0);`)
			.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
				if (vA.z > 19.5) { // stone and plaster: u along the wall, y over the floor
					float kind = floor(vA.z - 19.5), y = vA.y, u = vA.x, r = fract(vA.w), far = smoothstep(50.0, 260.0, length(vViewPosition));
					float blotch = sdFbm(vec2(u, y) / 2.8 + r * 71.0), grain = sdNoise(vec2(u, y) * 5.0 + r * 31.0);
					vec3 c = diffuseColor.rgb;
					if (vA.w > 0.9999 && kind < 1.5 && y < vS.x) { kind = 2.0; c = vec3(0.34, 0.27, 0.18); } // a plastered house on a rubble ground floor
					if (kind < 0.5) { // banded ashlar: deep joints on the ground floor
						float H = 0.42, row = floor(y / H), len = 0.85, ground = 1.0 - step(vS.x, y);
						float j = ohBar(y / H, mix(0.035, 0.1, ground)), v = ohBar(u / len + 0.5 * mod(row, 2.0), 0.02) * (1.0 - ground);
						c *= 0.92 + 0.14 * sdHash(vec2(row, floor(u / len + 0.5 * mod(row, 2.0))) + r * 13.0) * (1.0 - far);
						c *= 1.0 - max(j * mix(0.25, 0.5, ground), v * 0.25);
						c *= 0.84 + 0.3 * blotch;
					} else if (kind < 1.5) { // plaster, worn through to the stone in patches
						float worn = smoothstep(0.62, 0.66, blotch + 0.1 * grain - 0.05 * min(y, 3.0));
						vec3 st = vec3(0.47, 0.37, 0.25) * (0.85 + 0.25 * grain) * (1.0 - 0.3 * max(ohBar(y / 0.25, 0.08), ohBar(u / 0.5 + 0.5 * mod(floor(y / 0.25), 2.0), 0.05)));
						c = mix(c * (0.88 + 0.18 * blotch + 0.05 * grain), st, worn * step(fract(r * 53.0), 0.6));
					} else if (kind < 2.5) { // rough low courses, no two stones alike
						float row = floor(y / 0.24 + 0.25 * sdNoise(vec2(u * 0.6, r * 9.0))), len = 0.35 + 0.3 * sdHash(vec2(row, r)), q = u / len + sdHash(vec2(row, r + 3.0));
						c *= mix(0.72 + 0.5 * sdHash(vec2(row, floor(q)) + r), 0.96, far);
						c *= (1.0 - 0.35 * max(ohBar(y / 0.24 + 0.25 * sdNoise(vec2(u * 0.6, r * 9.0)), 0.12), ohBar(q, 0.07))) * (0.85 + 0.3 * blotch);
					} else if (kind > 3.5) c *= (0.92 + 0.12 * blotch) * (1.0 - 0.3 * ohBar(u / 0.55, 0.09)) * (1.0 - 0.1 * ohBar(y / 1.8, 0.03)); // sheet metal, its standing seams
					else c *= 0.9 + 0.16 * grain * (1.0 - far);
					c *= 1.0 - 0.22 * (1.0 - smoothstep(0.0, 1.3, y)) * (0.6 + 0.6 * blotch); // damp at the foot
					c *= 1.0 - 0.16 * smoothstep(vS.y - 1.4, vS.y - 0.4, y) * sdNoise(vec2(u * 2.2, r * 40.0)); // streaks under the eaves
					diffuseColor.rgb = c;
				} else { // what fills an opening: x from its middle, y from its foot, w x h
					float k = floor(vA.z - 9.99 + 0.0) , x = vA.x, y = vA.y, w = vS.x, h = vS.y, r = vA.w;
					float arch = step(0.25, fract(vA.z)), cy = h - w * 0.5;
					float edge = arch > 0.5 && y > cy ? w * 0.5 - length(vec2(x, y - cy)) : min(min(w * 0.5 - abs(x), y), arch > 0.5 ? 9.0 : h - y);
					vec3 wood = mix(vec3(0.2, 0.11, 0.06), vec3(0.1, 0.075, 0.06), step(0.5, fract(r * 7.0)));
					if (k < 1.5 && fract(r * 11.0) > 0.72) wood = vec3(0.6, 0.58, 0.54); // some have white frames now
					float transom = arch > 0.5 ? cy : h * 0.72, glass = ohIn(edge - 0.08) * (1.0 - ohIn(0.035 - abs(x))) * (1.0 - ohIn(0.04 - abs(y - transom)));
					vec3 pane = vec3(0.045, 0.055, 0.065) + vec3(0.05, 0.06, 0.07) * smoothstep(0.0, h, y);
					float curtain = step(0.55, fract(r * 23.0)) * ohIn(abs(x) - w * (0.12 + 0.3 * fract(r * 31.0)));
					pane = mix(pane, vec3(0.38, 0.35, 0.3), curtain * 0.55);
					vec3 c;
					if (k > 1.5 && k < 2.5) { // a panelled double door, a fanlight over it
						vec2 q = vec2(abs(x) - w * 0.25, mod(y, 0.95) - 0.475); float panel = ohIn(min(w * 0.25 - 0.1 - abs(q.x), 0.38 - abs(q.y)));
						c = wood * (0.85 + 0.35 * panel) * (0.9 + 0.2 * sdNoise(vec2(x * 40.0, y * 3.0))) * (1.0 - 0.7 * ohIn(0.012 - abs(x)));
						float fan = ohIn(y - transom - 0.05) * ohIn(edge - 0.08) * step(2.6, h); c = mix(c, pane, fan); glass = fan;
					} else {
						if (k > 4.5) { // a glazed wall, or the back of a loggia: a grid of frames
							float n = max(2.0, floor(w / 0.85 + 0.5)), m = max(2.0, floor(h / 1.05 + 0.5));
							glass = ohIn(edge - 0.06) * (1.0 - ohBar(x / w * n + 0.5 * mod(n, 2.0), 0.07 * n / w)) * (1.0 - ohBar(y / h * m, 0.06 * m / h));
							if (k < 5.5) { pane = vec3(0.05, 0.045, 0.045) + vec3(0.09, 0.07, 0.055) * sdNoise(vec2(x, y) * 0.8 + r * 20.0) ; wood = vec3(0.45, 0.42, 0.38); } else { pane *= 0.6; wood *= 1.3; }
						}
						if (k > 2.5 && k < 3.5) glass *= ohIn(y - 0.6); // a shop: timber to the knee
						c = mix(wood, pane, glass);
						if (k > 0.5 && k < 1.5) c = mix(c, vec3(0.05), max(ohBar(x / 0.13, 0.13), ohBar(y / 0.45, 0.05)) * 0.9); // bars
					}
					diffuseColor.rgb = c; roughnessFactor = mix(0.7, 0.14, glass); metalnessFactor = 0.25 * glass;
					float on = step(0.45, fract(r * 57.0)) * step(fract(r * 97.0), uLit.x); if (k > 2.5 && k < 3.5) on = 1.0;
					ohLit = on * glass; ohLamp = mix(vec3(1.0, 0.7, 0.38), vec3(0.8, 0.88, 1.0), step(0.9, fract(r * 41.0))) * (0.35 + 0.5 * fract(r * 19.0)) * (1.0 - 0.4 * curtain);
				}`)
			.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += ohLamp * ohLit * uNight;\n{ float y = max(vA.y, 0.0), up = 1.0 - fract((y - 0.4) / 4.4); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.7, 0.36) * uNight * (0.1 + 0.42 * up * up) * smoothstep(2.0, 5.0, y) * (1.0 - smoothstep(uFlood.z * 0.85, uFlood.z, distance(vFl, uFlood.xy))); }') // floodlit from each cornice, round uFlood: Nizami (nizami.mjs)
	}
	mat.customProgramCacheKey = () => 'oldhouses'
	return mat
}

// ---- the fittings: x along the wall, y up, z out of it ----
export const paint = (g, c) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }
export const box = (x0, x1, y0, y1, z0, z1, c) => paint(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), c)
export const cyl = (r0, r1, h, x, y, z, c, seg = 8) => paint(new THREE.CylinderGeometry(r0, r1, h, seg).translate(x, y + h / 2, z), c)
export const IRON = [0.035, 0.032, 0.03], TIMBER = [1, 1, 1], PANE = [0.05, 0.065, 0.08]
// a panelled underside sloping back to the wall, 1 m wide
function soffit(d, y, drop, c) {
	const g = box(-0.5, 0.5, y - drop, y, 0, d, c), P = g.attributes.position
	for (let i = 0; i < P.count; i++) if (P.getY(i) < y - 0.01 && P.getZ(i) > 0.1) P.setZ(i, 0.12)
	g.computeVertexNormals()
	return g
}
function rail(d, h, bars, c) {
	const o = [box(-0.5, 0.5, h - 0.05, h, d - 0.05, d, c), box(-0.5, 0.5, 0.08, 0.11, d - 0.04, d - 0.01, c)]
	for (let i = 0; i <= bars; i++) { const x = -0.495 + 0.99 * i / bars; o.push(box(x - 0.0035, x + 0.0035, 0, h - 0.05, d - 0.035, d - 0.015, c)) }
	for (const s of [-1, 1]) { const a = s * 0.5, b = s * 0.49; o.push(box(Math.min(a, b), Math.max(a, b), h - 0.05, h, 0, d - 0.05, c)); for (let i = 1; i < 7; i++) o.push(box(Math.min(a, b), Math.max(a, b), 0, h - 0.05, d * i / 7 - 0.01, d * i / 7 + 0.01, c)) }
	return o
}
const DARK = [0.075, 0.055, 0.045]
const PARTS = {
	balcony: (n = 20) => [box(-0.5, 0.5, -0.1, 0.02, 0, K.BALCONY, DARK), soffit(K.BALCONY - 0.03, -0.1, 0.38, DARK), ...rail(K.BALCONY, 1, n, IRON)],
	canopy: (n = 20) => { const p = [...PARTS.balcony(n)], d = K.BALCONY; for (const s of [-1, 1]) { p.push(box(s * 0.48 - 0.012, s * 0.48 + 0.012, 1, 2.6, d - 0.06, d - 0.01, DARK)); for (let i = 0; i < 4; i++) p.push(box(s * (0.46 - i * 0.055) - 0.004, s * (0.46 - i * 0.055) + 0.004, 2.25 + i * 0.08, 2.6, d - 0.045, d - 0.025, DARK)) } p.push(box(-0.5, 0.5, 2.55, 2.62, d - 0.06, d, DARK)); const r = box(-0.53, 0.53, 2.62, 2.68, 0, d + 0.15, DARK), P = r.attributes.position; for (let i = 0; i < P.count; i++) if (P.getZ(i) < 0.1) P.setY(i, P.getY(i) + 0.22); r.computeVertexNormals(); p.push(r); return p },
	// the şüşəbənd is 1 m high here: a panelled foot, two rows of panes, a cornice
	box: (n = 5) => {
		const d = K.BOX, p = [box(-0.5, 0.5, 0, 0.3, 0, d, TIMBER), soffit(d - 0.03, 0, 0.16, TIMBER), box(-0.49, 0.49, 0.3, 0.94, 0, d - 0.04, PANE), box(-0.52, 0.52, 0.94, 1, 0, d + 0.08, TIMBER)]
		for (let i = 0; i <= n; i++) { const x = -0.488 + 0.976 * i / n, e = 0.06 / n; p.push(box(x - e, x + e, 0.3, 0.94, d - 0.05, d, TIMBER)) }
		for (const y of [0.3, 0.68, 0.915]) p.push(box(-0.5, 0.5, y, y + 0.022, d - 0.05, d + 0.005, TIMBER))
		for (const s of [-1, 1]) { const a = Math.min(s * 0.5, s * 0.488), b = Math.max(s * 0.5, s * 0.488); for (const z of [0.02, d * 0.5]) p.push(box(a, b, 0.3, 0.94, z, z + 0.05, TIMBER)); for (const y of [0.3, 0.68, 0.915]) p.push(box(a, b, y, y + 0.022, 0, d - 0.05, TIMBER)) }
		return p
	},
	// a half-column 1 m high here, its base and capital wider
	column: () => [cyl(0.21, 0.24, 0.86, 0, 0.05, 0.06, [0.5, 0.38, 0.23], 10), box(-0.29, 0.29, 0, 0.05, 0, 0.36, [0.46, 0.35, 0.21]), cyl(0.31, 0.21, 0.07, 0, 0.91, 0.06, [0.52, 0.4, 0.25], 10), box(-0.32, 0.32, 0.975, 1, 0, 0.38, [0.5, 0.38, 0.23])],
	// what the richer fronts repeat (facadeKit.mjs), 1 m of it: white, tinted with the house's stone
	balus: () => [0, 1, 2, 3].flatMap(i => { const x = -0.375 + i * 0.25; return [cyl(0.045, 0.075, 0.34, x, 0, 0, TIMBER, 6), cyl(0.075, 0.045, 0.2, x, 0.3, 0, TIMBER, 6), cyl(0.05, 0.05, 0.5, x, 0.5, 0, TIMBER, 6)] }),
	bracket: () => { const g = box(-0.13, 0.13, -0.95, 0, 0, 1, TIMBER), P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) < -0.5 && P.getZ(i) > 0.5) P.setXYZ(i, P.getX(i), -0.3, 1); g.computeVertexNormals(); return [g] },
	archlet: () => [-0.25, 0.25].flatMap(x => { const o = [box(x + 0.17, x + 0.25, -1, 0, 0, 0.13, TIMBER), box(x - 0.25, x - 0.17, -1, 0, 0, 0.13, TIMBER)]; for (const [a, h] of [[0.12, 0.62], [0.04, 0.35], [-0.04, 0.35], [-0.12, 0.62]]) o.push(box(x + a - 0.045, x + a + 0.045, -h, 0, 0, 0.13, TIMBER)); return o }),
	// wide ones have more bars and panes
	balconyw: () => PARTS.balcony(46), canopyw: () => PARTS.canopy(46), boxw: () => PARTS.box(11),
	step: () => [box(-0.5, 0.5, -0.9, -0.01, 0, 0.36, [0.36, 0.28, 0.18]), box(-0.58, 0.58, -1, -0.14, 0, 0.68, [0.32, 0.25, 0.16])],
	pipe: () => [cyl(0.05, 0.05, 1, 0, 0, 0.08, [0.55, 0.49, 0.38], 7)],
	// a scrolled bracket, the lantern standing on its end
	lamp: () => [box(-0.02, 0.02, -0.28, 0.12, 0, 0.03, IRON), box(-0.014, 0.014, -0.05, -0.02, 0, 0.62, IRON), ...hoop(0.13, 0, -0.18, 0.17), ...hoop(0.07, 0, -0.11, 0.38), ...lantern(0, -0.02, 0.56)],
	ac: () => [box(-0.4, 0.4, 0, 0.56, 0.06, 0.36, [0.74, 0.74, 0.71]), paint(new THREE.CircleGeometry(0.21, 12).translate(-0.1, 0.28, 0.366), [0.12, 0.12, 0.12])],
	pot: () => [cyl(0.2, 0.14, 0.34, 0, -0.04, 0, [0.42, 0.2, 0.11], 8), paint(new THREE.IcosahedronGeometry(0.34, 1).scale(1, 1.25, 1).translate(0, 0.66, 0), [0.1, 0.19, 0.06])],
	tank: () => [box(-0.55, 0.55, 0, 0.35, -0.35, 0.35, [0.2, 0.17, 0.15]), paint(new THREE.CylinderGeometry(0.45, 0.45, 1.3, 12).rotateZ(Math.PI / 2).translate(0, 0.8, 0), [0.45, 0.47, 0.48])],
	dish: () => [cyl(0.03, 0.03, 0.9, 0, 0, 0, [0.35, 0.35, 0.35], 5), paint(new THREE.CylinderGeometry(0.45, 0.12, 0.14, 14).rotateX(Math.PI / 2.8).translate(0, 1.05, 0.12), [0.62, 0.62, 0.6])],
}
// the same beyond PLAIN: as much iron in fewer, broader bars, flat ones
const strip = (x, w, y0, y1, z, c) => paint(new THREE.PlaneGeometry(w, y1 - y0).translate(x, (y0 + y1) / 2, z), c)
const farBalcony = () => { const d = K.BALCONY, o = [box(-0.5, 0.5, -0.1, 0.02, 0, d, DARK), soffit(d - 0.03, -0.1, 0.38, DARK), box(-0.5, 0.5, 0.95, 1, d - 0.05, d, IRON)]
	for (let i = 0; i < 6; i++) o.push(strip(-0.42 + 0.168 * i, 0.0245, 0, 0.95, d - 0.025, IRON))
	for (const s of [-0.5, 0.5]) { o.push(strip(0, 0.05, 0.95, 1, 0, IRON).rotateY(Math.PI / 2).scale(1, 1, d / 0.05).translate(s, 0, d / 2)); for (let i = 1; i < 4; i++) o.push(strip(0, 0.034, 0, 0.95, 0, IRON).rotateY(Math.PI / 2).translate(s, 0, d * i / 4)) }
	return o }
const FAR = {
	balcony: farBalcony,
	canopy: () => { const d = K.BALCONY, o = PARTS.canopy(1), n = PARTS.balcony(1).length; return [...farBalcony(), ...o.slice(n).filter(g => { g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()); return Math.max(s.x, s.y, s.z) > 0.6 })] },
	balus: () => [0, 1, 2, 3].map(i => paint(new THREE.CylinderGeometry(0.055, 0.06, 1, 4, 1, true).translate(-0.375 + i * 0.25, 0.5, 0), TIMBER)),
}
// a ring of iron standing out from the wall
function hoop(r, x, y, z) { return [paint(new THREE.TorusGeometry(r, 0.012, 4, 14).rotateY(Math.PI / 2).translate(x, y, z), IRON)] }
// a four-sided lantern widening upwards, its lid and spike; its foot at y
export function lantern(x, y, z, s = 1) {
	const four = (r0, r1, h, at, c) => paint(new THREE.CylinderGeometry(r0 * s, r1 * s, h * s, 4).rotateY(Math.PI / 4).translate(x, y + (at + h / 2) * s, z), c), o = [four(0.05, 0.03, 0.06, 0, IRON), four(0.165, 0.09, 0.3, 0.06, [0.9, 0.86, 0.72]), four(0.05, 0.21, 0.13, 0.36, IRON), four(0.004, 0.02, 0.1, 0.49, IRON)]
	for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const e = 0.0085 * s, p = new THREE.CylinderGeometry(e, e, 0.31 * s, 4); p.translate(0, 0.155 * s, 0); const P = p.attributes.position; for (let i = 0; i < P.count; i++) { const k = (0.07 + 0.06 * P.getY(i) / (0.31 * s)) * s; P.setXYZ(i, P.getX(i) + a * k, P.getY(i), P.getZ(i) + b * k) } o.push(paint(p.translate(x, y + 0.06 * s, z), IRON)) }
	return o
}
const TIMBERS = [[0.13, 0.095, 0.075], [0.26, 0.12, 0.06], [0.075, 0.07, 0.066], [0.2, 0.13, 0.08], [0.16, 0.22, 0.21]]

// houses: [{ id, P, holes, h, base, foot, wall }]; roofs: every building there, [{ id, P, top }]
// more({ houses, roofs }): what else stands in the lanes, asked once the houses are laid out; its `lamps` hang on the houses too
export function buildOldHouses(houses, roofs, ground, { uNight, uLit, small = false, more = null, flood = null, covered = null, lift = null }) {
	const group = new THREE.Group(), index = K.roofIndex(roofs), tiles = new Map(), mat = material({ uNight, uLit, flood })
	const fitMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.05, flatShading: true, envMapIntensity: 0.35, side: THREE.DoubleSide })
	const lampMat = fitMat.clone(); lampMat.emissive = new THREE.Color(0xffb866)
	lampMat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= step(0.5, vColor.r);') } // its glass alone
	lampMat.customProgramCacheKey = () => 'oldhouses-lamp'
	// behind the panes of a glazed box, a lamp in two of five
	const boxMat = fitMat.clone()
	boxMat.onBeforeCompile = sh => {
		sh.uniforms.uNight = uNight; sh.uniforms.uLit = uLit
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlass; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlass * fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; uniform vec2 uLit; varying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += step(0.6, vGlow) * step(fract(vGlow * 37.0), uLit.x) * vec3(0.55, 0.36, 0.18) * uNight;')
	}
	boxMat.customProgramCacheKey = () => 'oldhouses-box'
	group.name = 'old-houses'
	const laid = []
	for (const house of houses) {
		house.r = K.seedOf(house.P)
		const lay = K.layHouse(house, ground, index), i = Math.floor(house.P[0][0] / TILE), j = Math.floor(house.P[0][1] / TILE), oc = !!house.id?.oc, key = i + ',' + j + (oc ? '' : ',new') // the Old City's apart from the rest: only they are shown in 1898 (baku1898.mjs)
		if (!tiles.has(key)) tiles.set(key, { o: [(i + 0.5) * TILE, (j + 0.5) * TILE], m: new Shell(), far: new Shell(), fits: {}, oc })
		const tl = tiles.get(key)
		shell(tl.m, house, lay, (part, f) => (tl.fits[part] ||= []).push({ ...f, wood: f.tint }))
		shell(tl.far, house, lay, () => {}, true)
		const wood = lay.style.wood ? rgb(lay.style.wood) : TIMBERS[Math.floor(house.r * 331) % TIMBERS.length]
		laid.push({ P: house.P, r: house.r, lay, tl, h: house.h, base: house.base, id: house.id, from: house.from, front: house.front })
		for (const f of lay.fits) { const part = f.w > 4.2 && PARTS[f.part + 'w'] ? f.part + 'w' : f.part; (tl.fits[part] ||= []).push({ ...f, wood, of: house.id }) }
	}
	const life = more && more({ houses: laid, roofs: index })
	for (const l of life?.lamps || []) (l.house.tl.fits.lamp ||= []).push(l)
	const HANGS = ['balcony', 'pipe', 'ac', 'step'], hung = new Map() // what comes off a house while it stands in relief (streetFronts.mjs)
	const kin = p => p.replace(/w$/, ''), geos = {}, list = [], M = new THREE.Matrix4(), c = new THREE.Color(), count = {}
	for (const tl of tiles.values()) {
		const mesh = new THREE.Mesh(tl.m.geometry(tl.o), mat), far = new THREE.Mesh(tl.far.geometry(tl.o), mat)
		tl.m = tl.far = null // the lists they were put together in, ~35 MB over all tiles
		far.position.set(tl.o[0], 0, tl.o[1]); far.castShadow = far.receiveShadow = true; far.visible = false
		far.name = 'old-houses-walls-far'; far.userData.past = tl.oc; group.add(far)
		mesh.position.set(tl.o[0], 0, tl.o[1]); mesh.castShadow = mesh.receiveShadow = true
		mesh.name = 'old-houses-walls'; mesh.userData.past = tl.oc; group.add(mesh)
		const parts = []
		for (const [part, all] of Object.entries(tl.fits)) {
			const F = covered && part === 'pot' ? all.filter(f => !covered(f.x, f.z)) : all; if (!F.length) continue // no pots where stairs are
			if (small && (part === 'pot' || part === 'dish')) continue
			geos[part] ||= mergeGeometries(PARTS[part]())
			if (kin(part) === 'box' && !geos[part].attributes.aGlass) { const C = geos[part].attributes.color; geos[part].setAttribute('aGlass', new THREE.BufferAttribute(Float32Array.from({ length: C.count }, (_, i) => +(C.getX(i) < 0.5)), 1)) }
			const im = new THREE.InstancedMesh(geos[part], part === 'lamp' ? lampMat : kin(part) === 'box' ? boxMat : fitMat, F.length)
			F.forEach((f, k) => {
				const sx = f.w || f.s || 1, sy = f.h || f.s || 1, sz = f.s || (f.d ? f.d / K.BALCONY : 1)
				M.set(f.nz * sx, 0, f.nx * sz, f.x - tl.o[0], 0, sy, 0, f.y + (lift && part === 'pot' ? lift(f.x, f.z) : 0), -f.nx * sx, 0, f.nz * sz, f.z - tl.o[1], 0, 0, 0, 1)
				im.setMatrixAt(k, M)
				im.setColorAt(k, kin(part) === 'box' ? c.setRGB(...f.wood) : Array.isArray(f.tint) ? c.setRGB(...f.tint) : c.setScalar(part === 'ac' || part === 'pot' ? 0.8 + 0.3 * ((k * 0.618) % 1) : 1))
			})
			if (HANGS.includes(kin(part))) F.forEach((f, k) => { if (f.of && !f.of.oc) { if (!hung.has(f.of)) hung.set(f.of, []); hung.get(f.of).push([im, k, im.instanceMatrix.array.slice(k * 16, k * 16 + 16)]) } })
			im.position.set(tl.o[0], 0, tl.o[1]); im.receiveShadow = true; im.name = 'old-houses-' + part; im.userData.past = tl.oc && !['ac', 'dish', 'tank'].includes(part)
			im.computeBoundingSphere(); group.add(im); parts.push([part, im])
			if (FAR[kin(part)]) { im.userData.near = geos[part]; im.userData.plain = geos[part + '-far'] ||= mergeGeometries(FAR[kin(part)]()) }
			count[part] = (count[part] || 0) + F.length
		}
		list.push({ o: tl.o, parts, mesh, far })
	}
	group.traverse(m => { m.userData.noLift = true })
	terrainMode(group, 'off')
	return {
		laid, // as they stand, for streetFronts.mjs
		roofs: index, // (x, z) -> the highest roof there, -Infinity in the open
		bare(id, on) { for (const [im, k, m] of hung.get(id) || []) { if (on) im.instanceMatrix.array.fill(0, k * 16, k * 16 + 15); else im.instanceMatrix.array.set(m, k * 16); im.instanceMatrix.needsUpdate = true } },
		group, count, houses: houses.length, life, walls: list.map(tl => tl.mesh),
		// where the lanterns' light is: [x, y, z, height over the ground]
		lamps: laid.flatMap(h => h.lay.fits.filter(f => f.part === 'lamp')).concat(life?.lamps || []).map(f => { const x = f.x + f.nx * 0.56, z = f.z + f.nz * 0.56, y = f.y + 0.2; return [x, y, z, y - ground(x, z)] }),
		update(cam) {
			lampMat.emissiveIntensity = uNight.value * 1.4
			let changed = false
			for (const tl of list) {
				const d = Math.hypot(tl.o[0] - cam.x, tl.o[1] - cam.z, Math.max(cam.y - 40, 0)) - TILE * 0.7
				// while its walls wait in the worker (awayShapes.mjs) the plain ones stand in
				const whole = d < WALLS * (small ? 0.6 : 1) && !tl.mesh.userData.away
				if (tl.mesh.visible !== whole || tl.far.visible === whole) { tl.mesh.visible = whole; tl.far.visible = !whole; changed = true }
				for (const [part, im] of tl.parts) {
					if (im.userData.plain) { const g = d < PLAIN ? im.userData.near : im.userData.plain; if (im.geometry !== g) { im.geometry = g; changed = true } }
					const cast = d < SHADE && part !== 'pipe'
					if (im.castShadow !== cast) changed = true
					im.visible = d < NEAR[kin(part)] * (small ? 0.5 : 1); im.castShadow = cast
				}
			}
			return changed
		},
	}
}
