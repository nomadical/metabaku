// Draws the crossing of Nizami and Rəsul Rza (layout and sources: nizamiCore.mjs): stone ground floors with shop windows
// and signs, the rooms behind the glass, the arcade with its bakery one can walk into, and the street's furniture.
// The rooms are not built: each window's shader follows the line of sight into a box of its own (interior mapping), with
// shelves on its walls and goods in the window. Signs are the places' names in plain lettering, no one's logo.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import earcut from 'https://esm.sh/earcut@2.2.4'
import { terrainMode } from './terrain.mjs?v=16'
import { surfaceKind } from './surfaceWeather.mjs?v=1'
import { paint, lathe, ball, box, tube, paving } from './fountainsSquare.mjs?v=1'
import { ORIGIN } from './fountainsSquareCore.mjs?v=1'
import * as N from './nizamiCore.mjs?v=1'

const STONE = 0xc9b48c, STONE2 = 0xd3c09a, TRIM = 0xdccba6, PLINTH = 0x9b8b70, IRON = 0x1d1d1e, WOOD = 0x5a3a22, UP = 0.2
const LOOKS = { dark: ['#1c1c1f', '#f4f1e8'], grey: ['#4b4d52', '#ffffff'], white: ['#f3f0e8', '#22201d'], green: ['#1f6b43', '#ffffff'], red: ['#a5231f', '#ffffff'], wood: ['#4a2d1a', '#f0d9a6'] }

function lettering(list) { // every sign once, in one picture: cells of 512 x 96
	const c = document.createElement('canvas'); c.width = 1024; c.height = 2 ** Math.ceil(Math.log2(Math.ceil(list.length / 2) * 96))
	const g = c.getContext('2d'), cells = {}; g.textAlign = 'center'; g.textBaseline = 'middle'
	list.forEach(([text, look], i) => {
		const x = (i % 2) * 512, y = Math.floor(i / 2) * 96, [back, ink] = LOOKS[look]
		g.fillStyle = back; g.fillRect(x, y, 512, 96); g.fillStyle = ink
		let px = 58; do g.font = `600 ${px}px "Helvetica Neue", Arial, sans-serif`; while (g.measureText(text).width > 460 && px-- > 12)
		g.fillText(text, x + 256, y + 50)
		cells[text + look] = [(x + 1) / 1024, 1 - (y + 95) / c.height, (x + 511) / 1024, 1 - (y + 1) / c.height]
	})
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
	return { t, cells }
}

// the glass: what is seen through it is worked out per pixel, in metres of the room behind
function glassMaterial(uGlow) {
	const m = new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 0.06, metalness: 0, envMapIntensity: 0.55 })
	m.onBeforeCompile = sh => {
		sh.uniforms.uGlow = uGlow
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aO; attribute vec4 aD; attribute vec2 aK; varying vec3 vO, vW; varying vec4 vD; varying vec2 vK;')
			.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = aO; vD = aD; vK = aK; vW = (modelMatrix * vec4(position, 1.0)).xyz;')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
			varying vec3 vO, vW; varying vec4 vD; varying vec2 vK; uniform float uGlow;
			float nzH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1)) + vK.y * 17.0) * 43758.5453); }
			float nzIn(vec2 p, vec2 a, vec2 b, float e) { vec2 q = smoothstep(a - e, a + e, p) * (1.0 - smoothstep(b - e, b + e, p)); return q.x * q.y; }
			vec3 nzHue(float h, int k) { // the goods' colours, by kind of shop
				if (k == 3) return mix(vec3(0.95), h < 0.3 ? vec3(0.2, 0.62, 0.4) : h < 0.5 ? vec3(0.25, 0.5, 0.85) : vec3(0.92, 0.9, 0.85), 0.7);
				if (k == 2) return h < 0.5 ? vec3(1.0, 0.86, 0.5) : vec3(0.92, 0.95, 1.0);
				if (k == 6) return mix(vec3(0.35, 0.16, 0.06), vec3(0.85, 0.6, 0.25), h);
				if (k == 8) return h < 0.35 ? vec3(0.85, 0.12, 0.2) : h < 0.6 ? vec3(0.95, 0.75, 0.8) : h < 0.8 ? vec3(0.95, 0.8, 0.2) : vec3(0.95);
				if (k == 0) return h < 0.3 ? vec3(0.08, 0.09, 0.13) : h < 0.5 ? vec3(0.2, 0.3, 0.5) : h < 0.65 ? vec3(0.6, 0.12, 0.12) : h < 0.85 ? vec3(0.75, 0.7, 0.62) : vec3(0.9);
				if (k == 1) return h < 0.4 ? vec3(0.1, 0.07, 0.06) : h < 0.7 ? vec3(0.42, 0.22, 0.11) : h < 0.85 ? vec3(0.7, 0.62, 0.5) : vec3(0.6, 0.1, 0.12);
				return 0.5 + 0.42 * cos(6.2832 * (h + vec3(0.0, 0.33, 0.67)));
			}
			// a wall of shelves (rails, for clothes): p metres along and up
			vec3 nzShelf(vec2 p, vec3 wall, int k, float e) {
				vec2 cell = k == 5 ? vec2(0.05, 0.36) : k == 0 ? vec2(0.09, 1.15) : k == 1 ? vec2(0.32, 0.36) : k == 4 ? vec2(0.2, 0.2) : k == 2 ? vec2(0.12, 0.34) : k == 3 ? vec2(0.13, 0.33) : k == 6 ? vec2(0.24, 0.42) : k == 8 ? vec2(0.3, 0.5) : vec2(0.28, 0.42);
				float lo = k == 6 ? 0.95 : 0.25, hi = k == 0 ? 2.5 : 2.45;
				if (p.y < lo || p.y > hi) return wall;
				vec2 i = floor(vec2(p.x, p.y - lo) / cell), f = fract(vec2(p.x, p.y - lo) / cell); float h = nzH(i), tall = k == 0 ? 0.55 + 0.3 * h : k == 1 ? 0.42 : k == 2 ? 0.16 + 0.22 * h : k == 4 ? 0.62 : 0.5 + 0.38 * h, gap = k == 5 || k == 0 ? 0.04 : 0.14;
				vec3 c = mix(wall * 0.72, k == 6 || k == 5 || k == 7 ? vec3(0.42, 0.27, 0.16) : wall * 0.9, 0.6);
				vec2 a = vec2(gap, k == 0 ? 0.94 - tall : k == 4 ? 0.4 : 0.08), b = vec2(1.0 - gap, k == 0 ? 0.94 : k == 4 ? 0.62 : 0.08 + tall);
				vec2 ee = e / cell; float in_ = smoothstep(a.x - ee.x, a.x + ee.x, f.x) * (1.0 - smoothstep(b.x - ee.x, b.x + ee.x, f.x)) * smoothstep(a.y - ee.y, a.y + ee.y, f.y) * (1.0 - smoothstep(b.y - ee.y, b.y + ee.y, f.y));
				if (h > 0.08) c = mix(c, nzHue(fract(h * 7.3), k), in_ * (1.0 - smoothstep(0.3, 0.9, ee.x)));
				if (h > 0.08) c = mix(c, mix(wall, nzHue(0.4, k), 0.5) * 0.8, 0.8 * smoothstep(0.3, 0.9, ee.x));
				return mix(c, k == 0 ? vec3(0.3) : wall, step(f.y, 0.06)); // the boards
			}
			// what stands in the window itself: alpha in w
			vec4 nzShow(vec2 p, float w, int k, float e) {
				vec4 o = vec4(0.0);
				if (k == 0) { // dummies
					float n = max(1.0, floor(w / 0.95)), i = clamp(floor(p.x / w * n), 0.0, n - 1.0), x = p.x - (i + 0.5) * w / n, h = nzH(vec2(i, 3.0)), y = p.y - 0.5;
					float torso = nzIn(vec2(abs(x), y), vec2(-1.0, 0.75), vec2(0.17 + 0.05 * smoothstep(1.15, 1.35, y), 1.42), e), skirt = h > 0.5 ? nzIn(vec2(abs(x), y), vec2(-1.0, 0.35), vec2(0.17 + 0.16 * (0.8 - y), 0.8), e) : nzIn(vec2(abs(abs(x) - 0.08), y), vec2(-1.0, 0.0), vec2(0.065, 0.8), e);
					float arm = nzIn(vec2(abs(abs(x) - 0.25), y), vec2(-1.0, 0.72), vec2(0.045, 1.38), e), head = 1.0 - smoothstep(0.1 - e, 0.1 + e, length(vec2(x, (y - 1.6) * 0.8))), leg = h > 0.5 ? nzIn(vec2(abs(abs(x) - 0.07), y), vec2(-1.0, 0.0), vec2(0.045, 0.4), e) : 0.0;
					o = mix(o, vec4(0.85, 0.8, 0.74, 1.0), max(head, leg)); o = mix(o, vec4(nzHue(nzH(vec2(i, 8.0)), 0), 1.0), skirt); o = mix(o, vec4(nzHue(nzH(vec2(i, 5.0)), 0), 1.0), max(torso, arm));
				} else if (k == 4) { float s = nzIn(p, vec2(0.25, 0.9), vec2(w - 0.25, 1.0), e); o = vec4(vec3(0.9), s); vec2 q = vec2(mod(p.x, 0.34) - 0.17, p.y - 1.08); float r = abs(length(vec2(abs(q.x) - 0.06, q.y)) - 0.045); o = mix(o, vec4(vec3(0.06), 1.0), (1.0 - smoothstep(0.008, 0.008 + e, r)) * step(0.25, p.x) * step(p.x, w - 0.25)); }
				else if (k == 6) { // tables, a lamp over each
					float n = max(1.0, floor(w / 1.5)), x = p.x - (floor(p.x / w * n) + 0.5) * w / n;
					o = vec4(0.32, 0.19, 0.1, max(nzIn(vec2(x, p.y), vec2(-0.42, 0.72), vec2(0.42, 0.78), e), nzIn(vec2(x, p.y), vec2(-0.03, 0.0), vec2(0.03, 0.75), e)));
					o = mix(o, vec4(0.93, 0.9, 0.85, 1.0), nzIn(vec2(abs(x) - 0.2, p.y), vec2(-0.045, 0.78), vec2(0.045, 0.87), e)); o = mix(o, vec4(0.1, 0.1, 0.1, 1.0), nzIn(vec2(x, p.y), vec2(-0.008, 2.2), vec2(0.008, 3.6), e)); o = mix(o, vec4(2.4, 1.8, 1.0, 1.0), 1.0 - smoothstep(0.12 - e, 0.12 + e, length(vec2(x, p.y - 2.12))));
				} else { // a stepped stand with goods on it
					float s = floor(clamp((p.y - 0.45) / 0.3, 0.0, 2.0)); vec2 g = vec2(k == 2 ? 0.16 : 0.34, 0.3), i = vec2(floor(p.x / g.x), s), f = vec2(fract(p.x / g.x), fract((p.y - 0.45) / 0.3)); float h = nzH(i + 11.0);
					float in_ = nzIn(p, vec2(0.2, 0.45), vec2(w - 0.2, 1.3), e); o = vec4(vec3(k == 2 ? 0.1 : 0.82), in_ * step(f.y, 0.12)); vec2 q = (f - vec2(0.5, 0.42)) * vec2(1.0, 1.1);
					o = mix(o, vec4(nzHue(h, k) * (k == 2 ? 1.5 : 1.0), 1.0), in_ * (1.0 - smoothstep(0.3 - 0.08 * h - e * 2.0, 0.3 - 0.08 * h + e * 2.0, k == 7 || k == 5 || k == 3 ? max(abs(q.x), abs(q.y)) : length(q * vec2(k == 1 ? 0.75 : 1.0, k == 1 ? 1.7 : 1.0)))));
					if (p.y < 0.45) o = vec4(vec3(k == 2 ? 0.12 : 0.55), nzIn(p, vec2(0.2, -1.0), vec2(w - 0.2, 0.46), e));
				}
				return o;
			}`)
			.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
			{
				vec3 V = normalize(vW - cameraPosition), P = vW - vO; vec3 r = vec3(vD.x, 0.0, vD.y), n = vec3(-vD.y, 0.0, vD.x); int k = int(vK.x + 0.5); float w = vD.z, d = vD.w, e = max(length(fwidth(P)) * 0.7, 0.001);
				vec3 p = vec3(dot(P, r), P.y, 0.0), v = vec3(dot(V, r), V.y, max(-dot(V, n), 1e-3)); v.xy += step(abs(v.xy), vec2(1e-4)) * 1e-4;
				const float H = 3.7; float x0 = -0.35, x1 = w + 0.35;
				float tx = ((v.x > 0.0 ? x1 : x0) - p.x) / v.x, ty = ((v.y > 0.0 ? H : 0.0) - p.y) / v.y, tz = d / v.z, t = min(tz, min(tx, ty)); vec3 q = p + v * t; float far = e * (1.0 + t * 0.5);
				vec3 wall = k == 0 ? mix(vec3(0.86, 0.84, 0.8), vec3(0.3, 0.29, 0.3), step(0.6, vK.y)) : k == 2 ? vec3(0.2, 0.17, 0.2) : k == 6 ? vec3(0.62, 0.42, 0.26) : k == 8 ? vec3(0.5, 0.62, 0.48) : vec3(0.88, 0.87, 0.84), c;
				if (t == tz) c = nzShelf(q.xy, wall, k, far);
				else if (t == tx) c = nzShelf(q.zy + vec2(9.0, 0.0), wall, k, far) * 0.82;
				else if (v.y > 0.0) { vec2 l = abs(mod(q.xz, vec2(1.2)) - 0.6); c = vec3(0.8) + 5.0 * (1.0 - smoothstep(0.07, 0.07 + far, length(l))); }
				else c = (k == 3 || k == 4 || k == 2 ? vec3(0.7) : vec3(0.45, 0.31, 0.2) * (0.85 + 0.3 * nzH(floor(q.xz * vec2(7.0, 0.9)))));
				c *= mix(1.0, 0.62, q.z / d) * (0.75 + 0.25 * smoothstep(0.0, 1.0, q.y));
				float ts = 0.7 / v.z; if (ts < t) { vec4 s = nzShow((p + v * ts).xy, w, k, e * (1.0 + ts * 0.5)); c = mix(c, s.rgb * (0.8 + 0.25 * smoothstep(0.3, 1.6, p.y + v.y * ts)), s.a); }
				totalEmissiveRadiance += c * c * uGlow * (k == 6 ? vec3(1.0, 0.85, 0.66) : vec3(1.0, 0.96, 0.9)); // squared: the colours above are as seen, not linear
			}`)
	}
	m.customProgramCacheKey = () => 'nizami-glass'
	return m
}

// -> { group, flat (to be draped), solids, lamps, update(seconds, night 0..1, hour 0..24) }
export function buildNizami(proj, ground, { small = false } = {}) {
	const at = p => proj(...N.toLonLat(p)), group = new THREE.Group(), flat = new THREE.Group(), level = new THREE.Group(); group.name = 'nizami'
	const parts = [], inner = [], panes = [], signs = [], heads = [], clear = [], lines = [], solids = [], lamps = []
	const M = new THREE.Matrix4(), uGlow = { value: 0.6 }
	// a wall's own axes: x along it to the right as one faces it, y up from the paving, z out into the street
	const frame = (a, b) => { const [p, q] = [at(a), at(b)], L = Math.hypot(q[0] - p[0], q[1] - p[1]), r = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], y = ground((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) + UP; return { L, r, p, y, m: new THREE.Matrix4().set(r[0], 0, -r[1], p[0], 0, 1, 0, y, r[1], 0, r[0], p[1], 0, 0, 0, 1) } }
	const put = (list, F, g) => list.push(g.applyMatrix4(F.m))
	const block = (F, x0, x1, y0, y1, z0, z1, hex, vary = 0.04, list = parts) => put(list, F, paint(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), hex, vary))
	// a stone panel with an arched opening of width w up to height top, z0..z1 thick
	const arched = (F, x0, x1, h, w, top, z0, z1, hex) => {
		const s = new THREE.Shape(), c = (x0 + x1) / 2, r = w / 2, rise = Math.min(r, 0.85), y = top - rise
		s.moveTo(x0, -0.6); s.lineTo(c - r, -0.6); s.lineTo(c - r, y); for (let i = 1; i <= 14; i++) { const a = Math.PI * (1 - i / 14); s.lineTo(c + Math.cos(a) * r, y + Math.sin(a) * rise) } s.lineTo(c + r, -0.6); s.lineTo(x1, -0.6); s.lineTo(x1, h); s.lineTo(x0, h)
		put(parts, F, paint(new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0), hex, 0.03))
		put(parts, F, paint(new THREE.BoxGeometry(0.34, 0.5, 0.12).translate(c, top + 0.16, z1 + 0.04), TRIM)) // the keystone
	}
	const pier = (F, x0, x1, h, z = 0.28) => { block(F, x0, x1, -0.6, 0.42, 0, z + 0.06, PLINTH); if (x1 - x0 < 0.12) return; for (let y = 0.42; y < h - 0.05; y += 0.52) { const t = Math.min(h, y + 0.52); block(F, x0, x1, y, t - 0.05, 0, z, (y * 7 | 0) % 2 ? STONE : STONE2, 0.05); block(F, x0 + 0.02, x1 - 0.02, t - 0.05, t, 0, z - 0.04, PLINTH) } }
	const names = new Map(); for (const H of N.HOUSES) for (const w of H.walls) for (const b of w.bays) if (b.name) names.set(b.name + b.look, [b.name, b.look])
	names.set('Çörək · Qəhvəwood', ['Çörək · Qəhvə', 'wood']); names.set('Fast fudred', ['Fast fud', 'red'])
	const type = lettering([...names.values()])
	const sign = (F, x0, x1, y0, y1, z, name, look) => { // lettering keeps its shape: 512 x 96
		block(F, x0, x1, y0, y1, 0.05, z, new THREE.Color(LOOKS[look][0]).getHex(), 0); if (!name) return
		const w = Math.min(x1 - x0, (y1 - y0) * 512 / 96), c = (x0 + x1) / 2, g = new THREE.PlaneGeometry(w, w * 96 / 512).translate(c, (y0 + y1) / 2, z + 0.012), [u0, v0, u1, v1] = type.cells[name + look], uv = g.attributes.uv
		for (let i = 0; i < 4; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i))
		put(signs, F, g)
	}
	let seed = 0
	const pane = (F, x0, x1, y0, y1, z, kind, depth, shape = null) => {
		const g = (shape || new THREE.PlaneGeometry(x1 - x0, y1 - y0).translate((x0 + x1) / 2, (y0 + y1) / 2, 0)).translate(0, 0, z).toNonIndexed(), n = g.attributes.position.count, fill = (k, v) => g.setAttribute(k, new THREE.Float32BufferAttribute(Array.from({ length: n }, () => v).flat(), v.length))
		g.deleteAttribute('uv'); const o = new THREE.Vector3(x0, 0, z).applyMatrix4(F.m)
		fill('aO', [o.x, o.y, o.z]); fill('aD', [F.r[0], F.r[1], x1 - x0, depth]); fill('aK', [N.KINDS.indexOf(kind), (++seed * 0.618) % 1]); put(panes, F, g)
	}
	const bars = (F, x0, x1, y0, y1, z, hex = IRON) => { for (const [a, b, c, d] of [[x0, x1, y0, y0 + 0.07], [x0, x1, y1 - 0.07, y1], [x0, x0 + 0.06, y0, y1], [x1 - 0.06, x1, y0, y1]]) block(F, a, b, c, d, z, z + 0.07, hex, 0) }
	const shopfront = (F, x0, x1, b, h, z, depth = 5) => { // glass set back between the piers, its sign over it
		const W = x1 - x0, side = Math.min(0.5, W * 0.12), a = x0 + side, c = x1 - side, top = 3.05
		pier(F, x0, a, h, z); pier(F, c, x1, h, z); block(F, a, c, 3.8, h, 0, z, STONE2)
		const dw = b.door ? Math.min(1.25, (c - a) * 0.42) : 0, m = c - dw
		if (m - a > 0.5) { block(F, a, m, -0.6, 0.42, 0, z - 0.02, PLINTH); pane(F, a, m, 0.42, top, 0.05, b.kind, depth); bars(F, a, m, 0.42, top, 0.05) }
		if (dw) { block(F, m, c, -0.6, 0.06, 0, z, PLINTH); pane(F, m, c, 0.06, top, 0.05, b.kind, depth); bars(F, m, c, 0.06, 2.45, 0.05); bars(F, m, c, 2.4, top, 0.05); block(F, m + 0.14, m + 0.18, 0.95, 1.45, 0.12, 0.18, 0xb8b8b8, 0) }
		sign(F, a, c, top, 3.8, z + 0.05, b.name, b.look)
	}
	const cornice = (F, x0, x1, h, z) => { block(F, x0, x1, h - 0.3, h - 0.12, 0, z + 0.08, TRIM); block(F, x0, x1, h - 0.12, h, 0, z + 0.2, TRIM) }

	for (const H of N.HOUSES) for (const w of H.walls) {
		const F = frame(w.a, w.b), D = F.L / w.bays.length, h = N.GH
		w.bays.forEach((b, i) => {
			const x0 = i * D, x1 = x0 + D, c = (x0 + x1) / 2
			if (b.t === 'shop') shopfront(F, x0, x1, b, h - 0.3, 0.28)
			else if (b.t === 'portal') { // a carved doorway, dark wood within
				const o = Math.min(1.9, D - 0.9); arched(F, x0, x1, h - 0.3, o, 3.35, 0, 0.28, STONE2); block(F, x0 + 0.1, c - o / 2 - 0.15, -0.6, 0.42, 0.28, 0.36, PLINTH); block(F, c + o / 2 + 0.15, x1 - 0.1, -0.6, 0.42, 0.28, 0.36, PLINTH)
				block(F, c - o / 2, c + o / 2, 0.02, 3.35, 0, 0.06, WOOD, 0); for (const s of [-1, 1]) for (const [y0, y1] of [[0.25, 1.05], [1.2, 2.3]]) block(F, c + s * o / 4 - o / 6, c + s * o / 4 + o / 6, y0, y1, 0.05, 0.1, 0x6d4729, 0)
				for (const s of [-1, 1]) block(F, c + s * (o / 2 + 0.18) - 0.13, c + s * (o / 2 + 0.18) + 0.13, 0.42, 3.0, 0.28, 0.38, TRIM)
			} else if (b.t === 'blank') { // a barred window in rusticated stone
				const o = 1.25; pier(F, x0, c - o / 2, h - 0.3); pier(F, c + o / 2, x1, h - 0.3); block(F, c - o / 2, c + o / 2, -0.6, 1.0, 0, 0.26, STONE); block(F, c - o / 2, c + o / 2, 3.05, h - 0.3, 0, 0.26, STONE2)
				block(F, c - o / 2, c + o / 2, 1, 3.05, 0, 0.05, 0x20262b, 0); for (let k = 1; k < 6; k++) block(F, c - o / 2 + k * o / 6 - 0.012, c - o / 2 + k * o / 6 + 0.012, 1, 3.05, 0.14, 0.17, IRON, 0); block(F, c - o / 2 - 0.12, c + o / 2 + 0.12, 0.92, 1.02, 0, 0.36, TRIM)
			} else { // the bakery's window: clear glass, a real room behind
				const a = x0 + 0.5, e = x1 - 0.5; pier(F, x0, a, h - 0.3); pier(F, e, x1, h - 0.3); block(F, a, e, 3.8, h - 0.3, 0, 0.28, STONE2); block(F, a, e, -0.6, 0.6, 0, 0.26, PLINTH)
				bars(F, a, e, 0.6, 3.05, 0.05); block(F, c - 0.03, c + 0.03, 0.6, 3.05, 0.05, 0.12, IRON, 0); put(clear, F, new THREE.PlaneGeometry(e - a, 2.45).translate(c, 1.825, 0.08)); sign(F, a, e, 3.05, 3.8, 0.33, 'Çörək · Qəhvə', 'wood')
			}
			if (b.rail) { for (const z of [1.25]) { for (const y of [0.12, 0.95]) block(F, x0 + 0.3, x1 - 0.3, y, y + 0.05, z, z + 0.05, IRON, 0); for (let x = x0 + 0.3; x <= x1 - 0.28; x += 0.16) block(F, x, x + 0.025, 0, 0.98, z + 0.01, z + 0.035, IRON, 0) } for (const x of [x0 + 0.3, x1 - 0.35]) block(F, x, x + 0.05, 0.9, 0.95, 0.3, 1.25, IRON, 0) }
		})
		cornice(F, 0, F.L, h, 0.28)
	}
	{ // the arcade: arches, a lit vault, shops at its back; the bakery beyond its west end
		const A = N.ARC, F = frame(A.o, A.to), W = A.end / A.arches, h = N.GH, rA = [F.r[0], F.r[1]]
		for (let i = 0; i < A.arches; i++) { arched(F, i * W, (i + 1) * W, h - 0.3, W - 1.56, 3.6, -A.wall, 0, i % 2 ? STONE2 : STONE); for (const s of [0, W - 0.6]) for (let y = 0.5; y < 3; y += 0.5) block(F, i * W + s + 0.06, i * W + s + 0.54, y, y + 0.42, 0, 0.09, STONE2) }
		block(F, A.end, F.L, -0.6, h - 0.3, -A.wall, 0, STONE); cornice(F, 0, F.L, h, 0.05)
		const K = frame([176, 199.3], [179.5, 198.5]); arched(K, 0, K.L, h - 0.3, 2.1, 3.5, -A.wall, 0, STONE2); cornice(K, 0, K.L, h, 0.05)
		// floor, ceiling and back wall; the floor covers the bakery too
		const ring = (P, y, up, hex, list) => { const R = P.map(at), I = earcut(R.flat()), pos = []; for (let i = 0; i < I.length; i += 3) { let [a, b, c] = [R[I[i]], R[I[i + 1]], R[I[i + 2]]]; if (((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) === up) [b, c] = [c, b]; for (const q of [a, b, c]) pos.push(q[0], F.y + y, q[1]) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); list.push(paint(g, hex)) }
		const p = A.depth, e1 = A.room[1], hall = [[176, 199.3], N.uv(0, 0), N.uv(A.end, 0), N.uv(A.end, p), N.uv(N.west(p), p)], room = [N.uv(N.west(p), p), N.uv(A.room[0], p), N.uv(A.room[0], e1), N.uv(N.west(e1), e1)]
		ring(hall, 0.02, true, 0x8d6f56, parts); ring(hall, 4.2, false, 0xe0cfa6, inner); ring(room, 0.03, true, 0x6e4a30, inner); ring(room, 4.15, false, 0xefe6d4, inner)
		block(F, A.end - 0.05, A.end + 0.02, 0, 4.2, -p, -A.wall, STONE2) // its east end
		const back = { ...F, m: F.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -p)) } // z = 0 at the back wall, out into the arcade
		const S = [{ t: 'shop', kind: 'food', name: 'Fast fud', door: 1, look: 'red' }, null, { t: 'shop', kind: 'houseware', name: '', door: 1, look: 'dark' }, null, { t: 'shop', kind: 'clothes', name: '', door: 0, look: 'dark' }], sw = (A.end - A.room[0]) / S.length
		S.forEach((b, i) => { const x0 = A.room[0] + i * sw, x1 = x0 + sw; if (b) shopfront(back, x0, x1, b, 4.2, 0.12, 4); else { block(back, x0, x1, 0, 4.2, 0, 0.1, STONE2); block(back, x0 + 0.4, x1 - 0.4, 0.9, 3.2, 0.1, 0.13, STONE) } })
		// the bakery's front to the arcade: a wall with a door and a wide window
		const wx = N.west(p) + 0.1, [d0, d1] = A.door, [w0, w1] = A.window, wall = (x0, x1, y0, y1) => { block(back, x0, x1, y0, y1, -0.08, 0.02, STONE2); block(back, x0, x1, y0, y1, -0.2, -0.08, 0xe9dcc2, 0.02, inner) }
		wall(wx, d0, 0, 4.2); wall(d0, d1, 2.5, 4.2); wall(d1, w0, 0, 4.2); wall(w0, w1, 0, 0.7); wall(w0, w1, 3, 4.2); wall(w1, A.room[0], 0, 4.2)
		bars(back, w0, w1, 0.7, 3, -0.06); put(clear, back, new THREE.PlaneGeometry(w1 - w0, 2.3).translate((w0 + w1) / 2, 1.85, -0.03)); bars(back, d0 - 0.05, d1 + 0.05, -0.1, 2.55, -0.1, WOOD); sign(back, d0 - 0.3, w1, 3.1, 3.75, 0.07, 'Çörək · Qəhvə', 'wood')
		{ const leaf = new THREE.BoxGeometry(d1 - d0, 2.4, 0.05).translate((d1 - d0) / 2, 1.25, 0).rotateY(1.45).translate(d0, 0, -0.2); put(inner, back, paint(leaf, 0x7a4c2a)) } // the door stands open
		// its walls inside
		const I = back, zb = -(e1 - p), room2 = (x0, x1, y0, y1, z0, z1, hex, v = 0.03) => block(I, x0, x1, y0, y1, z0, z1, hex, v, inner)
		room2(N.west(e1), A.room[0], 0, 4.2, zb, zb + 0.06, 0xe9dcc2, 0.02); room2(A.room[0] - 0.06, A.room[0], 0, 4.2, zb, -0.2, 0xd9c4a0, 0.02)
		{ const G = frame(N.uv(N.west(e1) + 0.36, e1), N.uv(N.west(p) + 0.36, p)), v0 = { ...G }; // the wall on the street, seen from inside: whole but for the window
			const FW = frame([159.5, 228.1], [176, 199.3]), D = FW.L / 8, a = 6 * D + 0.5, e = 7 * D - 0.5, top = FW.L - 2.0
			const seg = (x0, x1, y0, y1) => block(FW, x0, x1, y0, y1, -0.36, 0, 0xe9dcc2, 0.02, inner); const lo = FW.L - 12.2; seg(lo, a, 0, 4.2); seg(e, top, 0, 4.2); seg(a, e, 0, 0.6); seg(a, e, 3.05, 4.2) }
		// counter with a glazed case, shelves of bread, coffee machine, board
		const [c0, cv0, c1, cv1] = N.COUNTER, z = v => -(v - p), bread = [0xb9752f, 0xc98a42, 0xa8622a, 0xd9a55c]
		room2(c0, c1, 0, 0.95, z(cv1), z(cv0), 0x4e3220); room2(c0 - 0.06, c1 + 0.06, 0.95, 1.0, z(cv1) - 0.05, z(cv0) + 0.05, 0xd8d0c2, 0); for (let i = 0; i < 12; i++) room2(c0 + 0.15 + i * 0.29, c0 + 0.38 + i * 0.29, 0.06, 0.9, z(cv0), z(cv0) + 0.02, 0x68452c, 0.08)
		for (const y of [1.03, 1.24]) for (let i = 0; i < 9; i++) put(inner, I, paint(ball(0.075, c0 + 1.7 + i * 0.2, y + 0.03, z(9.62), 1.1, 0.6, 1.3, 8), bread[i % 4], 0.1)); room2(c0 + 1.55, c1 - 0.1, 1.2, 1.215, z(9.85), z(9.4), 0xdfe6e8, 0)
		put(clear, I, new THREE.BoxGeometry(c1 - c0 - 1.6, 0.45, 0.5).translate((c0 + 1.55 + c1 - 0.05) / 2, 1.23, z(9.6)))
		room2(c0 + 0.35, c0 + 1.05, 1, 1.42, z(9.9), z(9.45), 0xb9bcc0, 0); room2(c0 + 0.4, c0 + 1, 1.42, 1.47, z(9.9), z(9.45), 0x2a2a2c, 0); for (const x of [0.52, 0.72]) room2(c0 + x, c0 + x + 0.08, 1.12, 1.24, z(9.45), z(9.45) + 0.14, 0x1e1e20, 0)
		for (let s = 0; s < 4; s++) { const y = 1.15 + s * 0.5; room2(2.9, 7.3, y, y + 0.04, zb + 0.06, zb + 0.42, 0x6d4729); for (let i = 0; i < 15; i++) if ((i * 7 + s * 3) % 11) put(inner, I, paint(s % 2 ? ball(0.12, 3.1 + i * 0.28, y + 0.12, zb + 0.24, 1, 0.75, 1, 8) : new THREE.CapsuleGeometry(0.055, 0.24, 3, 7).rotateX(Math.PI / 2).translate(3.1 + i * 0.28, y + 0.1, zb + 0.24), bread[(i + s) % 4], 0.12)) }
		room2(-2.6, -0.4, 1.7, 2.8, zb + 0.06, zb + 0.1, 0x23302a, 0); for (let i = 0; i < 6; i++) { room2(-2.4, -1.5 + (i * 5 % 3) * 0.12, 2.55 - i * 0.14, 2.58 - i * 0.14, zb + 0.1, zb + 0.105, 0xe8e4d8, 0); room2(-0.85, -0.65, 2.55 - i * 0.14, 2.58 - i * 0.14, zb + 0.1, zb + 0.105, 0xe8e4d8, 0) }
		N.TABLES.forEach(([u, v], i) => {
			const g = [paint(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 20).translate(0, 0.74, 0), 0xcfc6b6), paint(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8).translate(0, 0.37, 0), IRON), paint(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 14).translate(0, 0.02, 0), IRON), paint(lathe([[0.02, 0.77], [0.035, 0.77], [0.045, 0.84], [0.04, 0.84], [0.02, 0.78]], 10).translate(0.12, 0, 0.08), 0xf2efe8), paint(ball(0.06, -0.12, 0.79, 0, 1.3, 0.6, 0.8, 7), bread[i % 4])]
			for (const s of [-1, 1]) for (const c of [paint(box(0.38, 0.04, 0.38, 0, 0.44, s * 0.62), 0x8a5c36), paint(box(0.38, 0.42, 0.03, 0, 0.5, s * 0.8), 0x8a5c36), ...[[-0.16, 0.46], [0.16, 0.46], [-0.16, 0.78], [0.16, 0.78]].map(([x, zz]) => paint(box(0.03, 0.44, 0.03, x, 0, s * zz), IRON))]) g.push(c)
			for (const q of g) put(inner, I, q.rotateY(i * 0.9).translate(u, 0.03, z(v)))
			put(inner, I, paint(new THREE.CylinderGeometry(0.008, 0.008, 1.7, 5).translate(u, 3.35, z(v)), IRON)); put(inner, I, paint(lathe([[0.2, 2.28], [0.16, 2.42], [0.05, 2.5], [0.02, 2.5]], 16).translate(u, 0, z(v)), 0x2a2a2a)); put(heads, I, ball(0.075, u, 2.32, z(v), 1, 1, 1, 10))
		})
		for (let i = 0; i < A.arches; i++) { put(parts, F, paint(new THREE.CylinderGeometry(0.01, 0.01, 0.6, 5).translate((i + 0.5) * W, 3.9, -2.2), IRON)); put(heads, F, ball(0.13, (i + 0.5) * W, 3.55, -2.2, 1, 1.2, 1, 10)); if (i % 2 === 0) { const q = at(N.uv((i + 0.5) * W, 2.2)); lamps.push([q[0], F.y - UP, q[1], 3.6, 0.75, 1]) } }
	}
	// ---- the street ----
	const stand = (s, list, gs) => { const [x, z] = at(s.p), y = ground(x, z) + UP; for (const g of gs) list.push(g.rotateY(s.yaw).translate(x, y, z)) }
	for (const s of N.street()) {
		if (s.k === 'lamp') { // a black pole out of a slatted planter, a glass tulip held by two horns
			stand(s, parts, [paint(box(0.62, 0.62, 0.62), 0xb7a57e, 0.03), ...[-0.31, 0.31].flatMap(e => [paint(box(0.05, 0.68, 0.05, e, 0, -0.31), IRON), paint(box(0.05, 0.68, 0.05, e, 0, 0.31), IRON)]), paint(box(0.68, 0.05, 0.68, 0, 0.62), IRON), paint(new THREE.CylinderGeometry(0.05, 0.075, 3.3, 10).translate(0, 2.2, 0), IRON), ...[-1, 1].map(e => paint(tube([[0, 3.75, 0], [0.12 * e, 3.95, 0], [0.23 * e, 4.25, 0], [0.2 * e, 4.62, 0]], 0.022, 10, 5), IRON)), paint(lathe([[0.2, 4.6], [0.17, 4.7], [0.05, 4.77], [0.02, 4.77]], 14), IRON)])
			stand(s, heads, [lathe([[0.05, 3.95], [0.1, 4.05], [0.17, 4.35], [0.19, 4.6]], 14)]); const [x, z] = at(s.p); lamps.push([x, ground(x, z) + UP, z, 4.3, 0.75, 1])
		} else if (s.k === 'bench') for (const e of [-1, 1]) { // red slats bent into an S, two back to back
			const P = [[0.02, 0.9], [0.08, 0.66], [0.2, 0.46], [0.42, 0.4], [0.66, 0.44], [0.8, 0.5]]; for (let i = 0; i < 12; i++) { const t = i / 11 * 5, k = Math.min(4, Math.floor(t)), f = t - k; stand(s, parts, [paint(box(1.7, 0.03, 0.055, 0, P[k][1] + (P[k + 1][1] - P[k][1]) * f, e * (P[k][0] + (P[k + 1][0] - P[k][0]) * f)), 0x7a2c1e, 0.08)]) }
			stand(s, parts, [-0.75, 0.75].map(x => paint(tube([[x, 0.02, e * 0.7], [x, 0.36, e * 0.45], [x, 0.42, e * 0.2], [x, 0.86, 0]], 0.022, 8, 5), IRON)))
		} else if (s.k === 'column') { // the poster column under its cap
			stand(s, parts, [paint(new THREE.CylinderGeometry(0.68, 0.74, 0.85, 24).translate(0, 0.42, 0), 0x4a2a1e), ...Array.from({ length: 18 }, (_, i) => paint(box(0.06, 0.75, 0.05, 0, 0.05, 0.72).rotateY(i / 18 * Math.PI * 2), 0x5b3626)), paint(lathe([[0.8, 2.75], [0.78, 2.95], [0.6, 3.1], [0.5, 3.42], [0.3, 3.6], [0.06, 3.68], [0.02, 3.8]], 28), 0x4a2a1e)])
			for (let i = 0; i < 6; i++) stand(s, parts, [paint(new THREE.CylinderGeometry(0.62, 0.62, 1.9, 5, 1, true, i / 6 * Math.PI * 2, Math.PI / 3 - 0.05).translate(0, 1.8, 0), [0xd8d2c4, 0x2f6f8f, 0xb8432f, 0xe0b84a, 0x4c7a4a, 0x6a4a80][i])])
		} else stand(s, parts, [paint(new THREE.CylinderGeometry(0.05, 0.06, 3.6, 10).translate(0, 1.8, 0), IRON), paint(ball(0.08, 0, 3.64, 0), IRON), ...[[0.35, 3.3], [1.95, 3.02], [3.5, 2.74], [5.1, 2.46]].map(([a, y]) => paint(box(1.05, 0.2, 0.03, 0.6, y).rotateY(a), 0x1f2f4a))])
	}
	// chandeliers of lights over Nizami, garlands from house to house
	for (const [a, b] of [[[195, 191.7], [189, 202]], [[211, 196.9], [205, 207.5]], [[227, 202.1], [222, 213.4]], [[162, 178.6], [153.5, 192.4]]]) {
		const [p, q] = [at(a), at(b)], c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], y = ground(...c), L = (u, v) => lines.push(...u, ...v), H = 9.2
		const shape = [[0.12, 0], [0.16, -0.7], [0.4, -1.5], [0.95, -2.1], [0.9, -2.6], [0.55, -3], [0.1, -3.15]]
		for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2, t2 = (i + 1) / 16 * Math.PI * 2, P = (t, [r, h]) => [c[0] + Math.cos(t) * r, y + H + h, c[1] + Math.sin(t) * r]; for (let k = 1; k < shape.length; k++) L(P(t, shape[k - 1]), P(t, shape[k])); for (const k of [3, 4]) L(P(t, shape[k]), P(t2, shape[k])) }
		for (const e of [p, q]) for (let i = 0; i < 12; i++) { const at2 = t => [e[0] + (c[0] - e[0]) * t, y + H - 1.6 * Math.sin(Math.PI * t) * (0.6 + 0.4 * t), e[1] + (c[1] - e[1]) * t]; L(at2(i / 12), at2((i + 1) / 12)) }
	}
	// ---- the paving ----
	{
		const R = N.PAVED.map(at), I = earcut(R.flat()), pos = []; for (let i = 0; i < I.length; i += 3) { let [a, b, c] = [R[I[i]], R[I[i + 1]], R[I[i + 2]]]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) [b, c] = [c, b]; for (const q of [a, b, c]) pos.push(q[0], UP, q[1]) }
		const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals()
		const m = new THREE.Mesh(g, paving(proj(...ORIGIN))); m.receiveShadow = true; surfaceKind(m.material, 'pave'); flat.add(m); group.add(flat)
	}
	const merge = (list, mat, shade = true) => { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = shade; m.receiveShadow = shade; level.add(m); return m }
	const plain = g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g }
	const stone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, envMapIntensity: 0.35, side: THREE.DoubleSide })
	const lit = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, envMapIntensity: 0.15, side: THREE.DoubleSide }), uIn = { value: 0.4 } // the bakery is lit by its own lamps, day and night
	lit.onBeforeCompile = sh => { sh.uniforms.uIn = uIn; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uIn;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.86, 0.68) * uIn * (0.75 + 0.25 * abs(normalize(vNormal).y));') }
	lit.customProgramCacheKey = () => 'nizami-room'
	const headMat = new THREE.MeshStandardMaterial({ color: 0xf6eedc, emissive: 0xffd9a0, emissiveIntensity: 0.3 }), signMat = new THREE.MeshStandardMaterial({ map: type.t, emissive: 0xffffff, emissiveMap: type.t, emissiveIntensity: 0, roughness: 0.6 })
	const glass = new THREE.MeshStandardMaterial({ color: 0xdfe8ea, transparent: true, opacity: 0.16, roughness: 0.05, envMapIntensity: 1, depthWrite: false, side: THREE.DoubleSide }), wire = new THREE.LineBasicMaterial({ color: 0xc9c4b4 })
	surfaceKind(glass, 'off'); surfaceKind(lit, 'off')
	merge(parts, stone); merge(inner, lit); merge(panes, glassMaterial(uGlow), false); merge(signs, signMat, false); merge(heads.map(plain), headMat, false); merge(clear.map(plain), glass, false)
	{ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); level.add(new THREE.LineSegments(g, wire)) }
	terrainMode(level, 'off'); group.add(level)
	for (const s of N.solids()) { const Q = s.P.map(at), y = ground(...Q[0]) + UP; solids.push({ P: Q, holes: [], bottom: y + s.bottom, top: y + s.top }) }
	const day = new THREE.Color(0xc9c4b4), gold = new THREE.Color(3, 2.1, 0.9)
	return {
		group, flat, solids, lamps,
		update(night, hour) { // shops shut at 22 and open at 9: a few lamps stay on
			const open = hour >= 9 && hour < 22 ? 1 : 0.18
			uGlow.value = (0.5 + 0.55 * night) * open; uIn.value = 0.36 + 0.2 * night; headMat.emissiveIntensity = 0.4 + 2 * night; signMat.emissiveIntensity = 0.75 * night; wire.color.copy(day).lerp(gold, night)
		},
	}
}
