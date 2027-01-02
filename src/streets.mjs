// Streets from OSM: asphalt carriageways with lane markings, kerbed sidewalks, zebra crossings at the
// mapped crossing nodes, service lanes, footpaths and paved pedestrian squares. Markings are drawn in the
// shader from per-vertex street coordinates (distance along, offset across), so no textures are needed.
// Each street vertex also carries its clearance from the nearest junction (markings stop inside junctions)
// and its signed distance to the nearest crossing; extra vertices sit wherever those functions kink, so
// linear interpolation between vertices is exact.
import * as THREE from 'three'
import { NOISE } from './surfaceDetail.mjs?v=28'
import { surfaceKind } from './surfaceWeather.mjs?v=4'
import { streetArrays } from './streetsCore.mjs?v=9'
export { key, lanesOf, travelHwOf, sideOf, hwOf, kerbLaneOf, oldCityTest, streetArrays } from './streetsCore.mjs?v=9'

const ASPHALT_GLSL = `
	float u = vRd.x, s = vRd.y, hw = vRd.z, clr = vRd.w;
	float dc = vRx.x, L = vRx.y, ow = vRx.z, mode = vRx.w;
	float dist = length(vViewPosition);
	// asphalt: grain, patched repairs, darker worn wheel tracks
	float grain = sdNoise(sdW.xz / 1.5), patchy = smoothstep(0.55, 0.7, sdNoise(sdW.xz / 18.0 + 3.1));
	float near = 1.0 - clamp(dist / 2500.0, 0.0, 1.0);
	float lw = 2.0 * hw / max(L, 1.0);
	float inLane = abs(fract((s + hw) / lw) - 0.5) * 2.0; // 0 mid-lane, 1 at lane lines
	float tracks = mode > -0.5 ? smoothstep(0.25, 0.45, inLane) * (1.0 - smoothstep(0.55, 0.75, inLane)) : 0.0;
	diffuseColor.rgb *= mix(1.0, mix(0.88, 1.1, grain) * mix(1.0, 0.84, patchy) * (1.0 - 0.07 * tracks), near);
	// markings, antialiased by the screen-space width of a metre: across the street (aa), along it (au), and
	// towards a crossing (ad)
	float aa = max(fwidth(s), 0.02), au = max(fwidth(u), 0.02), ad = max(fwidth(dc), 0.02);
	#define LINE(x, c, w) (1.0 - smoothstep(w * 0.5 - aa, w * 0.5 + aa, abs((x) - (c))))
	// a dash of on metres every p, from u = 0: by the distance from the dash's middle
	#define DASH(p, on) (1.0 - smoothstep((on) * 0.5 - au, (on) * 0.5 + au, abs(fract(u / (p) - 0.5 * (on) / (p) + 0.5) - 0.5) * (p)))
	float m = 0.0, open = step(0.0, clr);
	if (mode > 0.5) {
		float centreI = ow > 0.5 ? -1.0 : floor(L * 0.5);
		for (int i = 1; i < 10; i++) {
			float fi = float(i);
			if (fi >= L) break;
			float c = -hw + fi * lw;
			if (fi == centreI) {
				if (mode > 2.5) m = max(m, max(LINE(s, c - 0.16, 0.12), LINE(s, c + 0.16, 0.12)));
				else if (mode > 1.5) m = max(m, LINE(s, c, 0.15));
				else m = max(m, LINE(s, c, 0.12) * DASH(6.0, 3.0));
			} else if (mode > 1.5 || ow > 0.5) {
				m = max(m, LINE(s, c, 0.12) * DASH(12.0, 3.0)); // lane lines: 3 m dash, 9 m gap
			}
		}
		if (mode > 1.5) m = max(m, max(LINE(s, -hw + 0.35, 0.15), LINE(s, hw - 0.35, 0.15))); // edge lines
		m *= open;
		// stop lines before a crossing, on the inbound half (traffic keeps right)
		if (mode > 1.5) {
			float before = 1.0 - smoothstep(0.2 - ad, 0.2 + ad, abs(dc + 3.0));
			float after = 1.0 - smoothstep(0.2 - ad, 0.2 + ad, abs(dc - 3.0));
			m = max(m, ow > 0.5 ? before : before * step(0.0, s) + after * step(s, 0.0));
		}
	}
	// zebra crossing: 4 m deep, 0.6 m stripes along the street
	if (abs(dc) < 2.0 + ad && mode > -0.5) {
		float stripe = 1.0 - smoothstep(0.3 - aa, 0.3 + aa, abs(fract((s + hw) / 1.2 + 0.25) - 0.5) * 1.2);
		float ends = 1.0 - smoothstep(hw - 0.3 - aa, hw - 0.3 + aa, abs(s));
		m = max(m, stripe * ends * (1.0 - smoothstep(2.0 - ad, 2.0 + ad, abs(dc))));
	}
	m *= (1.0 - smoothstep(350.0, 1100.0, dist)) * mix(0.55, 0.95, sdNoise(sdW.xz / 3.0 + 9.1));
	diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.78, 0.74), m);
`

const PAVE_GLSL = `
	float u = vPv.x, a = vPv.y, kind = vPv.z;
	float dist = length(vViewPosition), near = 1.0 - smoothstep(150.0, 700.0, dist);
	if (kind > 3.5 && uOldAt.z > 0.5) {
		// the Old City (kind 4) as oldLanesCore.mjs maps it: which way this spot belongs to, how far along and across it, how far the wall is
		vec2 p = sdW.xz - uOldAt.xy, px2 = fwidth(sdW.xz); float px = max(px2.x, px2.y), u = 0.0, s = 0.0, best = 1e3, hw = 1.2, seed = 0.5, lane = 1.6, type = 3.0, wall = 4.0; vec2 dir = vec2(1.0, 0.0);
		ivec2 c = ivec2(floor(p));
		if (c.x >= 0 && c.y >= 0 && c.x < int(uOldAt.z) - 1 && c.y < int(uOldAt.w) - 1) {
			ivec4 m = texelFetch(uOld, c, 0); int per = int(uOldAt.z) / 2; vec2 o = p - uOldMid;
			for (int k = 0; k < 2; k++) {
				int n = (k == 0 ? m.x : m.y) - 1; if (n < 0) continue;
				ivec2 at = ivec2((n % per) * 2, int(uOldAt.w) + n / per); vec4 ab = vec4(texelFetch(uOld, at, 0)) * 0.01; ivec4 q = texelFetch(uOld, at + ivec2(1, 0), 0);
				vec2 d = ab.zw - ab.xy; float L = length(d); d /= L; vec2 r = o - ab.xy; float t = dot(r, d), far = length(r - d * clamp(t, 0.0, L)) - (q.x == 1 ? float(q.y) * 0.01 : 0.9);
				if (far < best) { best = far; dir = d; u = t + float(q.z) * 0.1; s = dot(r, vec2(-d.y, d.x)); type = float(q.x); hw = float(q.y) * 0.01; seed = float(q.w / 10) * 0.001; lane = 1.0 + float(q.w % 10) / 3.0; }
			}
			vec2 g = p - 0.5; ivec2 b = ivec2(floor(g)); vec2 f = g - vec2(b); b = max(b, ivec2(0)); // the wall's distance, smooth
			wall = 0.01 * mix(mix(float(texelFetch(uOld, b, 0).z), float(texelFetch(uOld, b + ivec2(1, 0), 0).z), f.x), mix(float(texelFetch(uOld, b + ivec2(0, 1), 0).z), float(texelFetch(uOld, b + ivec2(1, 1), 0).z), f.x), f.y);
		}
		float as = abs(s), blot = sdNoise(sdW.xz / 1.9), big = sdFbm(sdW.xz / 19.0), fine = sdNoise(sdW.xz * 9.0), close = 1.0 - smoothstep(6.0, 18.0, dist), grit = mix(0.5, sdNoise(sdW.xz * 75.0), close);
		// what lies here: 0 setts, 1 slabs, 2 a band of pale blocks along the way
		float what = type > 2.5 && type < 3.5 ? 1.0 : 0.0, side = 1.0; vec2 sz = vec2(0.5, 0.78);
		if (type < 1.5) { if (as > hw) what = 1.0; else if (abs(as - lane - 0.1) < 0.17 || as > hw - 0.2) what = 2.0; }
		else if (type < 2.5) { if (hw > 1.5 && abs(as - hw) < 0.15) what = 2.0; }
		else if (type > 3.5 && as < 0.62) { what = 1.0; sz = vec2(0.72, 0.62); }
		if (type > 1.5 && what < 0.5 && wall < 0.34) { what = 2.0; } // a course of slabs at the walls' foot
		vec3 col; float rough = 0.9; vec2 lean = vec2(0.0);
		if (what < 0.5) { // basalt setts in rows across the way, the rows a little crooked, each stone rounded off and polished
			float v = (u + 0.07 * (sdNoise(vec2(s * 0.9, u * 0.35)) - 0.5) + 0.012 * s * s * step(s * s, 16.0)) / 0.128, row = floor(v), x = s / 0.19 + sdHash(vec2(row, seed * 77.0)) * 0.6 + 0.5 * mod(row, 2.0); vec2 id = vec2(floor(x), row), f = vec2(fract(x) - 0.5, fract(v) - 0.5) * vec2(0.19, 0.128);
			float r = sdHash(id * 0.731 + 3.7), r2 = sdHash(id * 1.37 + 11.1), blur = smoothstep(0.035, 0.11, px); vec2 e = vec2(0.095, 0.064) - abs(f) - 0.006 * r2; float ed = min(e.x, e.y) - 0.012 * (1.0 - smoothstep(0.0, 0.03, max(e.x, e.y))), joint = 1.0 - smoothstep(0.005 - px * 0.5, 0.011 + px * 0.5, ed);
			vec3 st = mix(vec3(0.112, 0.108, 0.100), vec3(0.215, 0.204, 0.186), r); st = mix(st, vec3(0.215, 0.175, 0.14), step(0.88, r2) * 0.8); vec3 sand = vec3(0.150, 0.130, 0.098) * mix(0.55, 1.2, big);
			col = mix(mix(st * mix(0.82, 1.2, grit) * mix(0.9, 1.1, fine), sand, joint * 0.85), vec3(0.158, 0.149, 0.134), blur);
			rough = mix(mix(0.58, 0.95, joint), 0.78, blur);
			lean = (vec2(r, r2) - 0.5) * 0.09 * (1.0 - blur) + sign(f) * (1.0 - smoothstep(0.004, 0.03, e)) * 0.42 * (1.0 - blur) * (1.0 - joint);
		} else { // limestone: slabs in rows across, or blocks along
			vec2 q = what > 1.5 ? vec2(u, 0.0) : vec2(s, u); float row = what > 1.5 ? 5.0 : floor(q.y / sz.x), len = what > 1.5 ? 0.52 : sz.y * (0.75 + 0.5 * sdHash(vec2(row, seed * 31.0))), x = q.x / len + sdHash(vec2(row * 1.3, seed * 13.0 + 2.0)); vec2 id = vec2(floor(x), row);
			if (type > 3.5 && what < 1.5) { x = (s + 0.62) / 1.24; id.x = 0.0; len = 1.24; }
			float ex = (0.5 - abs(fract(x) - 0.5)) * len, ey = what > 1.5 ? 1.0 : (0.5 - abs(fract(q.y / sz.x) - 0.5)) * sz.x, ed = min(ex, ey), r = sdHash(id * 1.93 + 4.1), r2 = sdHash(id * 0.77 + 19.0), blur = smoothstep(0.05, 0.3, px);
			col = mix(vec3(0.43, 0.36, 0.265), vec3(0.56, 0.43, 0.28), 0.2 + 0.7 * r) * mix(mix(0.8, 1.12, r2), 1.0, blur);
			float vein = sdNoise(vec2(dot(q, vec2(0.8, 0.6)) * 13.0 + 3.0 * fine, dot(q, vec2(-0.6, 0.8)) * 1.6) + r * 50.0); col *= 1.0 - 0.38 * step(0.84, r2) * smoothstep(0.5, 0.7, vein) * (1.0 - blur); // now and then a banded one
			float joint = (1.0 - smoothstep(0.004, 0.004 + max(px, 0.004), ed)) * min(1.0, 0.012 / max(px, 0.001)), worn = (1.0 - smoothstep(0.0, 0.04, ed + 0.03 * (fine - 0.4))) * (1.0 - blur);
			col *= mix(1.0, 0.36, joint) * mix(1.0, 0.86, worn) * mix(0.84, 1.14, grit) * mix(0.9, 1.08, fine);
			if (r > 0.93) { float k = abs(fract(x) - 0.5 + (q.y / sz.x - row - 0.5) * (r2 - 0.5) * 0.8 + 0.06 * (fine - 0.5)) * len; col *= 1.0 - 0.5 * (1.0 - smoothstep(0.002, 0.003 + px, k)) * (1.0 - blur); } // cracked
			rough = mix(0.84, 0.66, smoothstep(0.45, 0.8, blot)); lean = (vec2(r, r2) - 0.5) * 0.035 * (1.0 - blur);
		}
		// covers of cast iron, and across the streets a grille for the rain
		if (type > 0.5) {
			float n = floor(u / 21.0), r = sdHash(vec2(n, seed * 91.0)); vec2 m = vec2(s - (r - 0.5) * (type < 1.5 ? 2.0 : 0.4), u - (n + 0.25 + 0.5 * r) * 21.0); float d = length(m);
			if (d < 0.35 && r > 0.3) { float rib = mix(step(0.5, fract(d * 15.0)) * step(0.35, fract(atan(m.y, m.x) * 2.55)), 0.4, smoothstep(0.004, 0.02, px)); col = d > 0.305 ? vec3(0.2, 0.185, 0.16) : vec3(0.085, 0.08, 0.074) * mix(0.75, 1.4, rib) * mix(0.8, 1.2, blot); rough = 0.55; lean = vec2(0.0); }
			if (type < 1.5 && as < hw - 0.05) { float g = u - (floor(u / 43.0) + 0.35 + 0.3 * seed) * 43.0; if (abs(g) < 0.17) { float slot = mix(step(0.45, fract(s / 0.055)) * step(abs(g), 0.12), 0.45, smoothstep(0.01, 0.04, px)); col = mix(vec3(0.10, 0.095, 0.09), vec3(0.012), slot); rough = 0.6; lean = vec2(0.0); } }
		}
		col *= mix(0.84, 1.08, big) * mix(0.9, 1.06, blot); // patches, old repairs
		col *= mix(0.66, 1.0, smoothstep(0.0, 0.5, wall + 0.18 * (fine - 0.5))); col = mix(col, col * vec3(0.72, 0.8, 0.58), (1.0 - smoothstep(0.05, 0.3, wall + 0.2 * (blot - 0.5))) * smoothstep(0.45, 0.7, big)); // damp and green at the walls' foot
		col *= 1.0 - 0.28 * smoothstep(0.87, 0.9, sdNoise(sdW.xz * 5.3 + 7.0)) * close; // trodden gum
		diffuseColor.rgb = col; ocRough = rough; ocLean = vec2(-dir.y, dir.x) * lean.x + dir * lean.y;
	} else if (kind > 3.5) {
		// before that map is there (?plainlanes): worn Absheron limestone setts, about 0.35 x 0.25 m in staggered rows,
		// each its own shade, dark sand in the joints, smoothed and darkened down the middle where people walk
		vec2 q = sdW.xz / vec2(0.36, 0.26);
		vec2 qw = fwidth(q); float fine = smoothstep(0.3, 0.8, max(qw.x, qw.y)); // setts smaller than a pixel: their average
		q.x += 0.5 * floor(q.y);
		vec2 f = abs(fract(q) - 0.5);
		float joint = mix(smoothstep(0.40, 0.5, max(f.x * 1.1, f.y)), 0.2, fine);
		float sett = mix(sdNoise(floor(q) * 0.61), 0.5, fine);
		float nearS = 1.0 - smoothstep(40.0, 260.0, dist);
		diffuseColor.rgb *= vec3(1.6, 1.36, 1.0);
		diffuseColor.rgb *= mix(1.0, (0.86 + 0.24 * sett) * (1.0 - 0.3 * joint), nearS);
		diffuseColor.rgb *= mix(0.8, 1.06, sdFbm(sdW.xz / 25.0)); // patches, old repairs
	} else {
	vec2 t = kind > 1.5 ? sdW.xz / 0.9 : vec2(u / 0.6, a / 0.6); // squares: larger slabs on a world grid
	vec2 f = abs(fract(t) - 0.5);
	// joints thinner than a pixel flicker and band (moire) as the view moves: from there on, the slabs' average
	vec2 tw = fwidth(t); float fine = smoothstep(0.3, 0.8, max(tw.x, tw.y));
	float joint = mix(smoothstep(0.43, 0.5, max(f.x, f.y)), 0.13, fine);
	float slab = mix(sdNoise(floor(t) * 0.37), 0.5, fine);
	diffuseColor.rgb *= mix(1.0, (0.92 + 0.14 * slab) * (1.0 - 0.18 * joint), near);
	diffuseColor.rgb *= mix(0.86, 1.06, sdFbm(sdW.xz / 40.0)); // grime
	// granite kerb along the carriageway edge
	if (kind < 0.5 && a < 0.3) diffuseColor.rgb = vec3(0.56, 0.55, 0.52) * (0.9 + 0.1 * sdNoise(sdW.xz));
	// warm sandstone slabs (the Bayil promenade: pinkish beige on the imagery)
	if (kind > 2.5) diffuseColor.rgb *= kind > 3.15 ? vec3(1.72, 1.55, 1.24) : vec3(1.75, 1.32, 1.05); // 3.3: Highland Park's, pale cream
	}
`

// the Old City's map (oldLanesCore.mjs): whole numbers, a cell a metre. x0, z0, cells across and down; its middle from there
const whole = (data, w, h) => { const t = new THREE.DataTexture(data, w, h, THREE.RGBAIntegerFormat, THREE.ShortType); t.internalFormat = 'RGBA16I'; t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t }
const OLD = { uOld: { value: whole(new Int16Array(4), 1, 1) }, uOldAt: { value: new THREE.Vector4() }, uOldMid: { value: new THREE.Vector2() } }
export function oldCityPaving({ data, w, h, rows, x0, z0, cx, cz }) { OLD.uOld.value.dispose(); OLD.uOld.value = whole(data, w, h + rows); OLD.uOldAt.value.set(x0, z0, w, h); OLD.uOldMid.value.set(cx - x0, cz - z0) }

function patch(mat, attrs, body, key, old = false) {
	mat.onBeforeCompile = (sh) => {
		const decl = attrs.map(([n, t]) => `varying ${t} v${n.slice(1)};`).join('\n')
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', '#include <common>\nvarying vec3 sdW;\n' + attrs.map(([n, t]) => `attribute ${t} ${n};`).join('\n') + '\n' + decl)
			.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nsdW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n' + attrs.map(([n]) => `v${n.slice(1)} = ${n};`).join('\n'))
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', '#include <common>\nvarying vec3 sdW;\n' + decl + '\n' + NOISE)
			.replace('#include <color_fragment>', '#include <color_fragment>\n{' + body + '}')
		if (!old) return
		Object.assign(sh.uniforms, OLD)
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp isampler2D uOld; uniform vec4 uOldAt; uniform vec2 uOldMid; float ocRough = -1.0; vec2 ocLean = vec2(0.0);')
			.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = ocRough < 0.0 ? roughness : ocRough;')
			.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (ocRough >= 0.0) normal = normalize(normal + (viewMatrix * vec4(ocLean.x, 0.0, ocLean.y, 0.0)).xyz);')
	}
	mat.customProgramCacheKey = () => key
}

// Dual carriageways: OSM often maps the two one-way halves closer together than their lanes need. The
// left (median) edge of each half is pulled in to leave MEDIAN m between them, shared in proportion to
// their widths. Returns (road, x, z, dx, dz) -> furthest left edge (m) at that point, heading (dx, dz).
// elev: optional buildElevation() result; far: the version for distant tiles (streetsCore.streetArrays)
export function buildStreets(doc, proj, elev = null, { far = false, mats = null } = {}) {
	return streetMeshes(streetArrays(doc, proj, elev, { far }), { mats })
}

// the asphalt (markings drawn in its shader) and paving materials
export function streetMaterials() {
	const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x2c2e32, roughness: 0.93, envMapIntensity: 0.3 })
	patch(asphaltMat, [['aRd', 'vec4'], ['aRx', 'vec4']], ASPHALT_GLSL, 'streets-asphalt')
	const paveMat = new THREE.MeshStandardMaterial({ color: 0x8f8a80, roughness: 0.9, envMapIntensity: 0.3 })
	patch(paveMat, [['aPv', 'vec3']], PAVE_GLSL, 'streets-pave', true)
	surfaceKind(asphaltMat, 'road'); surfaceKind(paveMat, 'pave')
	return { asphaltMat, paveMat }
}

// meshes from streetArrays' output (built here or in streetWorker.mjs); mats: share the near version's
// materials ({ asphaltMat, paveMat })
export function streetMeshes(arrays, { mats = null } = {}) {
	const { asphaltMat, paveMat } = mats || streetMaterials()
	const group = new THREE.Group()
	for (const [rib, mat] of [[arrays.asphalt, asphaltMat], [arrays.pave, paveMat]]) {
		const mesh = new THREE.Mesh(geometryOf(rib), mat)
		mesh.receiveShadow = true
		group.add(mesh)
	}
	return { group, asphaltMat, paveMat }
}

function geometryOf({ pos, idx, attrs }) {
	const g = new THREE.BufferGeometry(), nrm = new Float32Array(pos.length)
	for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1
	g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
	g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3))
	for (const [name, [a, size]] of Object.entries(attrs)) g.setAttribute(name, new THREE.BufferAttribute(a, size))
	g.setIndex(new THREE.BufferAttribute(idx, 1))
	return g
}
