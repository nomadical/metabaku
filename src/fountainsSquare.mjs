// Draws Fountains Square (layout and sources: fountainsSquareCore.mjs): fish-scale granite paving, raised beds in marble
// walls, the great bowl fountain with the colonnade round it, the onyx steps with their stone hippos, the steel balls,
// the carousel, hooped lamps and iron benches. The scale paving is drawn in the shader, in real metres.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import earcut from '../lib/earcut-2.2.4.mjs'
import { terrainMode } from './terrain.mjs?v=17'
import { wear } from './surfaceScan.mjs?v=2'
import { surfaceKind } from './surfaceWeather.mjs?v=3'
import { NOISE, detailGrass } from './surfaceDetail.mjs?v=28'
import * as S from './fountainsSquareCore.mjs?v=1'

const PAVE_Y = 0.2, WALL_H = 0.55
const MARBLE = 0xa89c88, MARBLE_TOP = 0xb9ae9b, GRANITE = 0x9c998c, WHITE = 0xe2dfd6, ONYX = [0xc39256, 0xb9824a, 0xcda570, 0xc08a58], HIPPO = 0x8f8674
const POST = 0x7f8a80, HOOP = 0xc9b53a, RED = 0xc23420, IRON = 0x24221f, WOOD = 0x6b4326

const col = new THREE.Color()
export function paint(g, hex, vary = 0) { // non-indexed, coloured, ready to merge
	g = g.index ? g.toNonIndexed() : g
	for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k)
	const n = g.attributes.position.count, a = new Float32Array(n * 3)
	col.set(hex)
	for (let i = 0; i < n; i += 3) { const k = 1 + vary * (Math.sin(i * 12.9898) * 43758.5453 % 1); for (let j = 0; j < 3; j++) a.set([col.r * k, col.g * k, col.b * k], (i + j) * 3) }
	g.setAttribute('color', new THREE.BufferAttribute(a, 3))
	return g
}
export const lathe = (pts, n = 48) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n)
export const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1, n = 12) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)).scale(sx, sy, sz).translate(x, y, z)
export const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z)
export const tube = (pts, r, n = 10, k = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, k)
function fluted(r0, r1, h, n, deep = 0.06, curve = 1) { // a column's or foot's shaft in n flutes
	const g = new THREE.CylinderGeometry(1, 1, h, n * 4, 10, true).translate(0, h / 2, 0), p = g.attributes.position
	for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), r = (r1 + (r0 - r1) * (1 - p.getY(i) / h) ** curve) * (1 - deep * (0.5 + 0.5 * Math.cos(a * n))); p.setX(i, Math.cos(a) * r); p.setZ(i, Math.sin(a) * r) }
	g.computeVertexNormals()
	return g
}
function hippo() { // 0.8 m long, mouth wide open towards +z
	const jaw = (y, z, tilt) => ball(0.17, 0, 0, 0, 0.95, 0.42, 1.35).rotateX(tilt).translate(0, y, z)
	return mergeGeometries([ball(0.23, 0, 0.23, -0.2, 1, 0.92, 1.35), ball(0.19, 0, 0.36, 0.08), jaw(0.47, 0.22, -0.95), jaw(0.15, 0.27, 0.12),
		ball(0.045, 0.15, 0.5, 0.0), ball(0.045, -0.15, 0.5, 0.0), ball(0.03, 0.1, 0.52, 0.12), ball(0.03, -0.1, 0.52, 0.12), ball(0.05, 0, 0.3, -0.52, 0.7, 0.7, 1.4),
		...[[-1, -0.36], [1, -0.36], [-1, 0.06], [1, 0.06]].map(([s, z]) => ball(0.1, s * 0.15, 0.08, z, 1, 0.8, 1.2))].map(g => paint(g, HIPPO, 0.1))).scale(0.72, 0.72, 0.72)
}

export function paving(O, dark = false) { // dark: Nizami's, near black and worn smooth, the pale bands narrow and wider apart
	const [R, BAND, SETT] = dark ? ['2.1', '0.15', 0x51463a] : ['1.5', '0.24', 0x625e58]
	// zones and pattern by place; v is in metres east and north of the square's origin
	const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, envMapIntensity: 0.35 })
	const c = h => { const k = new THREE.Color(h); return `vec3(${k.r.toFixed(4)}, ${k.g.toFixed(4)}, ${k.b.toFixed(4)})` }
	const tri = S.NE_ZONE.map(p => `vec2(${p.map(v => v.toFixed(1))})`)
	m.onBeforeCompile = sh => {
		sh.uniforms.fsO = { value: new THREE.Vector2(...O) }
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 fsO; varying vec2 fsP;')
			.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n{ vec4 w = modelMatrix * vec4(transformed, 1.0); fsP = vec2(w.x - fsO.x, fsO.y - w.z); }')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
			varying vec2 fsP; ${NOISE}
			float fsJoint(float d, float px) { return (1.0 - smoothstep(0.006, 0.006 + px, d)) * clamp(0.02 / px, 0.0, 1.0); } // d: metres to a joint
			// setts in rings round c: x tone, y joint
			vec2 fsRings(vec2 q, float w, float l, float px) {
				float r = length(q), k = floor(r / w), n = max(6.0, floor(6.2832 * (k + 0.5) * w / l)), a = (atan(q.y, q.x) / 6.2832 + 0.5) * n + 0.5 * mod(k, 2.0), f = fract(a), e = min(r - k * w, (k + 1.0) * w - r), s = min(f, 1.0 - f) * 6.2832 * r / n;
				return vec2(sdHash(vec2(floor(a), k * 7.0 + 3.0)), fsJoint(min(e, s), px));
			}
			vec2 fsBrick(vec2 p, vec2 b, float px) { p.x += 0.5 * b.x * mod(floor(p.y / b.y), 2.0); vec2 f = fract(p / b) * b, e = min(f, b - f); return vec2(sdHash(floor(p / b)), fsJoint(min(e.x, e.y), px)); }
			float fsSide(vec2 p, vec2 a, vec2 b) { return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x); }`)
			.replace('#include <color_fragment>', `#include <color_fragment>
			{
				vec2 p = fsP; float px = max(length(fwidth(p)), 1e-4); vec3 c; vec2 t;
				vec2 st = p - vec2(${S.STEPPED.at.map(v => v.toFixed(2))}); float sr = length(st);
				bool ne = ${tri.map((a, i) => `fsSide(p, ${a}, ${tri[(i + 1) % tri.length]}) < 0.0`).join(' && ')};
				if (sr < 7.4 || (sr < 13.5 && p.x > 4.5 && p.y > 13.0)) { // coloured rings round the onyx steps
					t = fsRings(st, 0.2, 0.22, px);
					c = sr < 7.4 ? ${c(0xc79d58)} : sr < 7.65 ? ${c(0xd8d2c2)} : sr < 9.8 ? ${c(0x7e9fb4)} : sr < 10.0 ? ${c(0xd8d2c2)} : ${c(0xb9827c)};
				} else if (length(p - vec2(120.2, 171.6)) < 33.0) { // the head of Nizami: plain grey setts, pale rings round its fountain
					float r = length(p - vec2(120.2, 171.6)); t = r < 12.0 ? fsRings(p - vec2(120.2, 171.6), 0.2, 0.3, px) : fsBrick(p, vec2(0.3, 0.2), px);
					float ring = max(step(abs(r - 7.4), 0.2), max(step(abs(r - 11.8), 0.25), step(abs(length(p - vec2(143.0, 180.0)) - 4.5), 0.15)));
					c = mix(${c(0x7b756e)}, ${c(0xc4bcae)}, ring);
				} else if (ne) {
					t = fsBrick(p, vec2(0.22, 0.11), px); float d = length(p - vec2(${S.PALM_DRUM.at.map(v => v.toFixed(1))})), e = length(p - vec2(61.5, 70.5));
					c = e < 9.0 ? ${c(0xa892a6)} : d < 5.6 ? ${c(0x8f9468)} : ${c(0xd6c6ab)};
				} else { // scales 3 m wide in offset rows: dark granite setts in arcs, a pale band round each
					const float R = ${R}; float j = floor(p.y / R); vec2 q;
					for (int i = 0; i < 2; i++) { float o = mod(j, 2.0) * R; q = vec2(mod(p.x + o, 2.0 * R) - R, p.y - j * R); if (length(q) < R) break; j += 1.0; }
					float r = length(q), band = smoothstep(R - ${BAND} - px * 0.5, R - ${BAND} + px * 0.5, r);
					t = band > 0.5 ? vec2(0.5, fsJoint(min(abs(r - R + ${BAND}), abs(fract(atan(q.y, q.x) * 4.6) - 0.5) / 4.6 * R), px)) : fsRings(q, 0.21, 0.3, px);
					band = mix(band, ${dark ? '0.14' : '0.27'}, smoothstep(0.5, 2.0, px)); // too far to tell them apart: their average
					c = mix(${c(SETT)}, ${c(0xd3cab6)}, band);
				}
				c *= mix(0.84 + 0.3 * t.x, 1.0, smoothstep(0.1, 0.6, px)) * (1.0 - 0.5 * t.y) * mix(0.88, 1.08, sdFbm(p / 5.0));
				diffuseColor.rgb = c;
			}`)
	}
	if (dark) { m.roughness = 0.6; m.envMapIntensity = 0.2 }
	m.customProgramCacheKey = () => 'fountains-square' + dark
	return m
}

// -> { group, flat (to be draped finely), lamps: [[x, z]], solids, update(seconds, night 0..1) }
export function buildFountainsSquare(proj, ground, { small = false } = {}) {
	const O = proj(...S.ORIGIN), at = p => proj(...S.toLonLat(p))
	const group = new THREE.Group(), flat = new THREE.Group(); group.name = 'fountains-square'
	const solids = [], solid = (P, up, y = null) => { const R = P.map(at), b = y ?? Math.min(...R.map(([x, z]) => ground(x, z))); solids.push({ P: R, holes: [], bottom: b - 1, top: b + up }) }
	const sheet = (P, y) => {
		const R = P.map(at), I = earcut(R.flat()), pos = []
		for (let i = 0; i < I.length; i += 3) { let [a, b, c] = [R[I[i]], R[I[i + 1]], R[I[i + 2]]]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) [b, c] = [c, b]; pos.push(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1]) }
		const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g
	}
	// ---- the ground, the beds and their walls: they follow the slope ----
	const pave = new THREE.Mesh(sheet(S.SQUARE, PAVE_Y), paving(O)); surfaceKind(pave.material, 'pave')
	const lawn = new THREE.Mesh(mergeGeometries(S.BEDS.map(b => paint(sheet(b, WALL_H - 0.1), 0x39552a))), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.3 }))
	detailGrass(lawn.material); surfaceKind(lawn.material, 'soft'); wear(lawn.material, 'grass')
	const stream = new THREE.Mesh(sheet(S.CHANNEL, 0.36), new THREE.MeshStandardMaterial({ color: 0x4f8a86, roughness: 0.1, metalness: 0.15, envMapIntensity: 0.8 })); surfaceKind(stream.material, 'off')
	pave.receiveShadow = lawn.receiveShadow = stream.receiveShadow = true
	flat.add(pave, lawn, stream); group.add(flat)
	const drape = [], W = 0.38
	const kerb = (P, h, w, side, top) => P.forEach((a, i) => { // a wall along each edge in short lengths, so it follows the ground
		const [p, q] = [at(a), at(P[(i + 1) % P.length])], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 2.5)), yaw = Math.atan2(q[0] - p[0], q[1] - p[1])
		for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, x = p[0] + (q[0] - p[0]) * u, z = p[1] + (q[1] - p[1]) * u
			for (const g of [paint(box(w, h + 0.4, L / n + (k === n - 1 ? w * 0.5 : 0), 0, -0.4), side, 0.05), paint(box(w + 0.1, 0.07, L / n + (k === n - 1 ? w * 0.5 : 0), 0, h), top, 0.04)]) drape.push(g.rotateY(yaw).translate(x, 0, z)) }
	})
	const corners = (P, h, w) => P.forEach(a => { const [x, z] = at(a); drape.push(paint(new THREE.CylinderGeometry(w / 2, w / 2, h + 0.4, 10).translate(x, (h - 0.4) / 2, z), MARBLE), paint(new THREE.CylinderGeometry(w / 2 + 0.05, w / 2 + 0.05, 0.07, 10).translate(x, h + 0.035, z), MARBLE_TOP)) })
	for (const b of S.BEDS) { corners(b, WALL_H, W); kerb(b, WALL_H, W, MARBLE, MARBLE_TOP); solid(b, WALL_H + 0.07) }
	const hw = [...S.SMALL_POOLS.map(p => p.ring), S.CHANNEL]
	for (const r of hw) { corners(r, 0.4, 0.35); kerb(r, 0.4, 0.35, MARBLE, MARBLE_TOP); solid(r, 0.47) }
	const stone = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, envMapIntensity: 0.4 })
	const walls = new THREE.Mesh(mergeGeometries(drape), stone()); walls.castShadow = walls.receiveShadow = true; group.add(walls)

	// ---- what stands level: placed on the ground under its middle ----
	const parts = [], steel = [], water = [], jets = []
	const put = (list, g, p, y = 0, yaw = 0) => { const [x, z] = at(p); list.push(g.rotateY(yaw).translate(x, ground(x, z) + PAVE_Y + y, z)) }
	const bare = g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g }
	const disc = r => bare(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2))
	const arc = (a, r0, r1, y0, h, w = 0.018) => { const c = Math.cos(a), s = Math.sin(a), P = []; for (let i = 0; i <= 6; i++) { const u = i / 6, r = r0 + (r1 - r0) * u; P.push([c * r, y0 + 4 * h * u * (1 - u), s * r]) } return bare(tube(P, w, 8, 3)) }

	{ // the great bowl
		const p = S.BOWL.at, R = S.BOWL.r
		put(parts, paint(lathe([[R - 0.62, -0.6], [R - 0.62, 0.5], [R - 0.55, 0.6], [R + 0.02, 0.6], [R + 0.08, 0.52], [R, 0.4], [R, 0.12], [R + 0.1, 0.08], [R + 0.1, -1]].reverse(), 72), GRANITE, 0.05), p)
		put(parts, paint(lathe([[1.55, -0.2], [1.55, 0.55], [1.4, 0.7], [1.3, 0.72]].reverse(), 40), GRANITE, 0.05), p)
		put(parts, paint(fluted(1.28, 0.72, 2.5, 24, 0.07, 2.1), GRANITE, 0.03), p, 0.7)
		put(parts, paint(lathe([[0.72, 3.15], [0.92, 3.24], [0.92, 3.32], [1.7, 3.42], [2.2, 3.58], [2.36, 3.7], [2.36, 3.82], [2.5, 3.9], [2.5, 4.05], [2.38, 4.1], [2.2, 4.02], [0.02, 3.9]], 64), 0xaaa79a, 0.04), p)
		put(water, disc(R - 0.62), p, 0.46); put(water, disc(2.2), p, 4.04)
		for (let i = 0; i < 56; i++) put(jets, arc(i / 56 * Math.PI * 2, R - 0.85, R - 2.5, 0.46, 0.85), p)
		for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, P = [[0, 5.55, 0], [0.25, 5.62, 0], [0.7, 5.35, 0], [1.05, 4.75, 0], [1.2, 4.06, 0]].map(([r, y]) => [Math.cos(a) * r, y, Math.sin(a) * r]); put(jets, bare(tube(P, 0.014, 9, 3)), p) }
		put(jets, bare(new THREE.CylinderGeometry(0.05, 0.12, 1.55, 8, 1, true).translate(0, 4.8, 0)), p)
		for (let i = 0; i < 90; i++) { const a = (i + 0.4 * Math.sin(i * 7)) / 90 * Math.PI * 2, P = [[2.5, 4.04], [2.62, 3.5], [2.74, 2.3], [2.84, 0.46]].map(([r, y]) => [Math.cos(a) * r, y, Math.sin(a) * r]); put(jets, bare(tube(P, 0.011, 5, 3)), p) }
		solid(S.circle(p, R + 0.05, 20), 0.8); solid(S.circle(p, 1.5, 10), 4.2)
	}
	{ // the colonnade: a low step, columns, a curved beam, urns of flowers between
		const { at: c, r, from, to, h } = S.COLONNADE, a0 = from * Math.PI / 180, a1 = to * Math.PI / 180, [cx, cz] = at(c), top = ground(cx, cz)
		const band = (r0, r1, y0, y1, hex) => { const sh = new THREE.Shape(); sh.absarc(0, 0, r1, a0 - 0.05, a1 + 0.05, false); sh.absarc(0, 0, r0, a1 + 0.05, a0 - 0.05, true); put(parts, paint(new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false, curveSegments: 40 }).rotateX(-Math.PI / 2), hex, 0.03), c, y0) }
		band(r - 0.34, r + 0.34, h, h + 0.42, WHITE); band(r - 0.46, r + 0.46, h + 0.42, h + 0.56, WHITE)
		const cols = S.columns()
		cols.forEach(({ p }, i) => {
			const [x, z] = at(p), down = ground(x, z) - top // each reaches its own ground, the beam stays level
			put(parts, paint(fluted(0.3, 0.24, h - 0.3 - down, 14, 0.12), WHITE, 0.02), p, 0.12)
			put(parts, paint(lathe([[0.24, -0.02], [0.38, 0.1], [0.38, 0.2], [0.02, 0.2]], 20), WHITE), p, h - 0.2 - down)
			put(parts, paint(lathe([[0.42, -0.6], [0.42, 0.1], [0.32, 0.16]].reverse(), 20), WHITE), p)
			solid(S.circle(p, 0.36, 8), 4)
			if (i) { const a = (cols[i - 1].a + cols[i].a) / 2, q = [c[0] + Math.cos(a) * (r - 0.1), c[1] + Math.sin(a) * (r - 0.1)]
				put(parts, paint(lathe([[0.34, -0.4], [0.34, 0.1], [0.17, 0.3], [0.15, 0.8], [0.28, 0.95], [0.55, 1.05], [0.58, 1.15], [0.02, 1.13]], 24), GRANITE), q)
				for (let k = 0; k < 9; k++) put(parts, paint(ball(0.13, Math.cos(k * 2.4) * 0.12 * Math.sqrt(k), 1.2, Math.sin(k * 2.4) * 0.12 * Math.sqrt(k), 1, 0.8, 1, 6), k % 3 ? 0xb8281f : 0x3d6b2c), q) }
		})
	}
	{ // onyx steps and the hippos round them
		const p = S.STEPPED.at, R = S.STEPPED.r
		put(parts, paint(lathe([[R - 0.5, -0.4], [R - 0.5, 0.36], [R - 0.42, 0.44], [R - 0.08, 0.44], [R, 0.34], [R, -1]].reverse(), 56), ONYX[0], 0.12), p)
		for (let i = 0; i < 8; i++) { const r = i === 7 ? 0.5 : 1.78 - i * 0.17, y = i * 0.2; put(parts, paint(lathe([[r - 0.4, y], [r - 0.05, y], [r, y + 0.05], [r, y + 0.15], [r - 0.05, y + 0.2], [0.02, y + 0.2]], 48), ONYX[i % 4], 0.12), p) }
		put(water, disc(R - 0.5), p, 0.24)
		for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; put(jets, bare(new THREE.ConeGeometry(0.12, 0.42, 7, 1, true).translate(Math.cos(a) * (R - 0.64), 0.42, Math.sin(a) * (R - 0.64))), p) }
		for (let i = 0; i < S.STEPPED.hippos; i++) { const a = i / S.STEPPED.hippos * Math.PI * 2, q = [p[0] + Math.cos(a) * 3.4, p[1] + Math.sin(a) * 3.4]; put(parts, hippo(), q, 0, Math.atan2(-Math.cos(a), Math.sin(a))) }
		solid(S.circle(p, R, 14), 0.5); solid(S.circle(p, 1.6, 10), 1.6)
	}
	const ringLevel = R => { const P = R.map(at); return Math.min(...P.map(([x, z]) => ground(x, z))) }
	{ // the steel balls
		const R = S.SPHERES.ring, c = [0, 1].map(k => R.reduce((s, p) => s + p[k] / R.length, 0))
		kerbLevel(R, 0.34)
		put(parts, paint(lathe([[1.5, -0.4], [1.7, 0.5], [2.9, 1.4], [3.05, 1.45], [3.05, 1.58], [2.8, 1.58], [2.75, 1.45], [0.02, 1.45]], 48), 0x8e8b82, 0.05), c)
		put(water, disc(2.8), c, 1.5)
		for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = 1.95; put(steel, ball(0.84, Math.cos(a) * r, 2.24, Math.sin(a) * r, 1, 1, 1, small ? 20 : 36), c) }
		for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; put(jets, bare(new THREE.ConeGeometry(0.1, 0.9, 6, 1, true).translate(Math.cos(a) * 3.55, 0.6, Math.sin(a) * 3.55)), c) }
		solid(R, 0.4); solid(S.circle(c, 2.8, 12), 3)
	}
	function kerbLevel(R, h) { // a level basin on a slope: from its lowest corner's ground up
		const b = ringLevel(R), c = [0, 1].map(k => R.reduce((s, p) => s + p[k] / R.length, 0)), g0 = ground(...at(c)), lift = Math.max(0, g0 - b)
		R.forEach((a, i) => { const q = R[(i + 1) % R.length], L = Math.hypot(q[0] - a[0], q[1] - a[1]), m = [(a[0] + q[0]) / 2, (a[1] + q[1]) / 2], [x, z] = at(m), d = g0 - ground(x, z); put(parts, paint(box(0.5, h + 1 + lift, L + 0.5, 0, -1 - lift + d), MARBLE_TOP, 0.06), m, 0, Math.atan2(at(q)[0] - at(a)[0], at(q)[1] - at(a)[1])) })
		const [x, z] = at(c); water.push(bare(sheet(R, 0)).translate(0, g0 + PAVE_Y + h - 0.12, 0)); return [x, z]
	}
	for (const { ring: R, jets: n } of S.SMALL_POOLS) { const c = [0, 1].map(k => R.reduce((s, p) => s + p[k] / R.length, 0)); water.push(bare(sheet(R, 0)).translate(0, ground(...at(c)) + PAVE_Y + 0.12, 0)); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + 0.6; put(jets, bare(new THREE.ConeGeometry(0.1, 0.9, 6, 1, true).translate(Math.cos(a), 0.55, Math.sin(a))), c) } }
	{ // the palm's mosaic drum and the wooden tubs, full of flowers
		const bed = (p, r, h, hex) => {
			put(parts, paint(lathe([[r - 0.3, h - 0.12], [r - 0.3, h], [r, h], [r, -1]].reverse(), 40), hex, 0.22), p); put(parts, paint(new THREE.CircleGeometry(r - 0.28, 32).rotateX(-Math.PI / 2), 0x3a2a1c), p, h - 0.1)
			const n = Math.round(r * r * 26); for (let i = 0; i < n; i++) { const a = i * 2.39996, q = (r - 0.45) * Math.sqrt((i + 0.5) / n); put(parts, paint(ball(0.12, Math.cos(a) * q, h, Math.sin(a) * q, 1, 0.8, 1, 5), [0xc22a34, 0xe9e4da, 0x3f7a30, 0xd8b12e][q > r - 1 ? i % 3 : 2]), p) }
			solid(S.circle(p, r, 14), h + 0.1)
		}
		bed(S.PALM_DRUM.at, S.PALM_DRUM.r, S.PALM_DRUM.h, 0x8a8248)
		{ // the date palm: a stout ringed trunk, feather leaves arching all round
			const p = S.PALM_DRUM.at, H = 5.6, pr = []
			for (let i = 0; i <= 28; i++) { const u = i / 28, w = 0.36 + 0.14 * u * u + 0.1 * (1 - u) ** 3; pr.push([w + (i % 2 ? 0.04 : 0), 0.7 + (H - 0.7) * u]) }
			put(parts, paint(lathe([...pr, [0.02, H + 0.3]], 14), 0x6b563c, 0.2), p)
			const N = small ? 34 : 54, tris = []
			for (let i = 0; i < N; i++) {
				const a = i * 2.39996, up = 1.25 - 1.65 * i / N, L = 3.5 + 0.4 * Math.sin(i * 5), c = Math.cos(a), s = Math.sin(a), rib = []
				for (let k = 0; k <= 9; k++) { const u = k / 9, out = L * u * Math.cos(up * (1 - 0.35 * u)), y = H + L * (Math.sin(up) * u - 0.62 * u * u); rib.push([c * out, y, s * out]) }
				for (let k = 0; k < 9; k++) for (const side of [-1, 1]) for (let j = 0; j < 3; j++) { // leaflets
					const t = (k + j / 3) / 9; if (t < 0.08) continue
					const A = rib[k], B = rib[k + 1], f = j / 3, q = A.map((v, n) => v + (B[n] - v) * f), e = A.map((v, n) => v + (B[n] - v) * (f + 0.3)), w = 0.62 * Math.sin(Math.PI * (0.12 + 0.8 * t)), d = B.map((v, n) => (v - A[n]) * 0.9)
					tris.push(...q, ...e, q[0] - s * side * w + d[0], q[1] - 0.22 * w + d[1], q[2] + c * side * w + d[2])
				}
			}
			const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3)); g.computeVertexNormals()
			put(parts, paint(g, 0x5d7436, 0.15), p)
			solid(S.circle(p, 0.45, 8), 6)
		}
		for (const [x, y, r] of S.TUBS) bed([x, y], r, 0.6, 0x7d2f1c)
	}
	// ---- lamps, benches ----
	const F = S.furniture(), lamps = [], heads = [], along = n => Math.atan2(n[0], -n[1]) // local +z to the bed's outward side
	for (const { p, n } of F.lamps) {
		const yaw = along(n)
		put(parts, paint(new THREE.CylinderGeometry(0.05, 0.075, 3.5, 8).translate(0, 1.75, 0), POST), p, 0, yaw)
		put(parts, paint(tube([[0, 3.45, 0], [0, 4.0, 0.06], [0, 4.25, 0.36], [0, 4.0, 0.66], [0, 3.62, 0.72]], 0.045, 14, 6), HOOP), p, 0, yaw)
		put(parts, paint(lathe([[0.34, 0], [0.3, 0.1], [0.08, 0.2], [0.02, 0.2]], 16).translate(0, 3.45, 0.72), HOOP), p, 0, yaw)
		put(heads, bare(ball(0.24, 0, 3.44, 0.72, 1, 0.4, 1, 10)), p, 0, yaw)
		const [x, z] = at(p); lamps.push([x + Math.sin(yaw) * 0.72, z + Math.cos(yaw) * 0.72])
	}
	for (const { p, n } of F.red) {
		const yaw = along(n)
		for (const s of [-1, 1]) { put(parts, paint(tube([[0, -0.2, 0], [0, 1.8, 0], [0, 3, 0.35 * s], [0, 3.9, 1.3 * s], [0, 4.1, 1.9 * s]], 0.09, 14, 7), RED), p, 0, yaw); put(heads, bare(ball(0.2, 0, 4.02, 2 * s, 1, 0.5, 1.2, 10)), p, 0, yaw) }
		lamps.push(at(p))
	}
	for (const { p, n } of F.benches) {
		const B = [box(1.8, 0.05, 0.46, 0, 0.43, 0), box(1.8, 0.4, 0.05, 0, 0.5, -0.24)].map(g => paint(g, WOOD, 0.1)), I = [-0.8, 0.8].flatMap(x => [box(0.06, 0.62, 0.05, x, 0, 0.2), box(0.06, 0.9, 0.05, x, 0, -0.24), box(0.05, 0.05, 0.46, x, 0.6, 0)]).map(g => paint(g, IRON))
		for (const g of [...B, ...I]) put(parts, g, p, 0, along(n))
	}
	// ---- the carousel: deck and roof stand, horses go round ----
	const turn = new THREE.Group(), [mx, mz] = at(S.CAROUSEL.at), my = ground(mx, mz) + PAVE_Y
	{
		const R = S.CAROUSEL.r, T = [], G = 0xc8a24a
		T.push(paint(new THREE.CylinderGeometry(R, R, 0.9, 36).translate(0, -0.15, 0), 0x7a2f22), paint(new THREE.CylinderGeometry(0.9, 0.9, 3.6, 16).translate(0, 2, 0), 0xe6d6b0))
		for (let i = 0; i < 18; i++) { // striped canvas
			const a = i / 18 * Math.PI * 2, b = (i + 1) / 18 * Math.PI * 2, r = R + 0.25, g = new THREE.BufferGeometry()
			g.setAttribute('position', new THREE.Float32BufferAttribute([0, 5.7, 0, Math.cos(b) * r, 3.9, Math.sin(b) * r, Math.cos(a) * r, 3.9, Math.sin(a) * r], 3)); g.computeVertexNormals()
			T.push(paint(g, i % 2 ? 0xefe3c4 : 0xd9c49a), paint(box(2 * r * Math.sin(Math.PI / 18) + 0.02, 0.5, 0.08, 0, 3.45, r * Math.cos(Math.PI / 18)).rotateY(Math.PI / 2 - (a + b) / 2), i % 2 ? 0x9a2b22 : G))
		}
		for (let i = 0; i < 16; i++) {
			const a = i / 16 * Math.PI * 2, r = i % 2 ? 3.9 : 2.6, up = 0.35 + 0.3 * (i % 3) / 2, coat = [0xeee6d8, 0x5b3a24, 0xcbb089, 0x2c2622][i % 4]
			const H = [ball(0.24, 0, 0.75, 0, 0.8, 0.9, 2, 9), ball(0.13, 0, 1.12, 0.46, 0.8, 2, 1, 8), ball(0.12, 0, 1.34, 0.64, 0.8, 0.9, 1.9, 8), ...[[-1, 0.3], [1, 0.3], [-1, -0.32], [1, -0.32]].map(([s, z]) => box(0.08, 0.55, 0.09, s * 0.11, 0.12, z))].map(g => paint(g, coat))
			H.push(paint(box(0.3, 0.06, 0.4, 0, 0.95, -0.02), 0xb02a24), paint(new THREE.CylinderGeometry(0.03, 0.03, 3.4, 6).translate(0, 1.4, 0), G))
			for (const g of H) T.push(g.translate(0, up, 0).rotateY(-a).translate(Math.cos(a) * r, 0.1, Math.sin(a) * r))
		}
		const m = new THREE.Mesh(mergeGeometries(T), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, envMapIntensity: 0.4, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true
		turn.add(m); turn.position.set(mx, my, mz); turn.userData.noLift = true
		solid(S.circle(S.CAROUSEL.at, R, 18), 4)
	}
	const mesh = (list, mat, shade = true) => { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = shade; m.receiveShadow = true; return m }
	const partsMat = stone(); partsMat.side = THREE.DoubleSide
	const waterMat = new THREE.MeshStandardMaterial({ color: 0x5d9a98, roughness: 0.08, metalness: 0.15, envMapIntensity: 0.9 })
	const jetMat = new THREE.MeshStandardMaterial({ color: 0xf2f8fc, emissive: 0xaebdff, emissiveIntensity: 0, transparent: true, opacity: 0.6, roughness: 0.2, depthWrite: false })
	const headMat = new THREE.MeshStandardMaterial({ color: 0xf3ead2, emissive: 0xffd9a0, emissiveIntensity: 0 })
	surfaceKind(waterMat, 'off'); surfaceKind(jetMat, 'off')
	// water runs down the threads of the jets
	const uT = { value: 0 }
	jetMat.onBeforeCompile = sh => {
		sh.uniforms.uT = uT
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 fsJ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfsJ = position;')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 fsJ; uniform float uT;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= 0.65 + 0.35 * sin(fsJ.y * 9.0 + uT * 11.0 + (fsJ.x + fsJ.z) * 5.0);')
	}
	jetMat.customProgramCacheKey = () => 'fountains-square-jets'
	const level = new THREE.Group()
	level.add(mesh(parts, partsMat), mesh(steel.map(bare), new THREE.MeshStandardMaterial({ color: 0xd4d8dc, metalness: 1, roughness: 0.07, envMapIntensity: 1.1 })), mesh(water, waterMat, false), mesh(jets, jetMat, false), mesh(heads, headMat, false), turn)
	terrainMode(level, 'off')
	group.add(level)
	return {
		group, flat, solids, lamps: lamps.map(([x, z]) => [x, ground(x, z) + PAVE_Y, z, 3.6, 0.7, 1]),
		// everything but the paving is left out where it is too far off to be made out (as in nizami.mjs)
		far(camera) { const p = camera.position; level.visible = Math.hypot(p.x - mx, p.y - my, p.z - mz) * Math.tan(camera.fov * Math.PI / 360) / 0.466 < 1400 },
		update(t, night) { uT.value = t; turn.rotation.y = -t * 0.35; jetMat.emissiveIntensity = 0.7 * night; headMat.emissiveIntensity = 2.2 * night },
	}
}
