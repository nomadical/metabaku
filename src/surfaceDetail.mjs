// Surface detail without texture files: shader patches (world-space procedural noise) for the
// ground, parks, roads and sea, daytime facades for the merged building mesh.
import * as THREE from 'three'
import { orientedBox } from './footprint.mjs?v=1'

export const NOISE = `
	float sdHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
	float sdNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
		return mix(mix(sdHash(i), sdHash(i + vec2(1, 0)), f.x), mix(sdHash(i + vec2(0, 1)), sdHash(i + vec2(1, 1)), f.x), f.y); }
	float sdFbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * sdNoise(p); p *= 2.03; a *= 0.5; } return v; }
`

// add a world-position varying to a standard material and run `body` (GLSL) after the colour is known
function patchColour(mat, body, extraUniforms = {}) {
	const prev = mat.onBeforeCompile
	mat.onBeforeCompile = (sh, r) => {
		prev?.call(mat, sh, r)
		Object.assign(sh.uniforms, extraUniforms)
		const decl = Object.keys(extraUniforms).map(k => `uniform float ${k};`).join('\n')
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', '#include <common>\nvarying vec3 sdW;')
			.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nsdW = (modelMatrix * vec4(transformed, 1.0)).xyz;')
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', `#include <common>\nvarying vec3 sdW;\n${decl}\n${NOISE}`)
			.replace('#include <color_fragment>', `#include <color_fragment>\n{ float sdFar = clamp(length(vViewPosition) / 2500.0, 0.0, 1.0);\n${body}\n}`)
	}
	let h = 0
	for (let i = 0; i < body.length; i++) h = (h * 31 + body.charCodeAt(i)) | 0
	mat.customProgramCacheKey = () => 'sd-' + h
	mat.needsUpdate = true
}

// dusty Absheron ground: big sand/dirt patches plus fine grit that fades out with distance
export function detailGround(mat) {
	patchColour(mat, `
		float big = sdFbm(sdW.xz / 420.0);
		float fine = sdNoise(sdW.xz / 6.0);
		diffuseColor.rgb *= mix(0.78, 1.18, big) * mix(mix(0.9, 1.08, fine), 1.0, sdFar);`)
}

// parks: mottled grass, lighter worn patches
export function detailGrass(mat) {
	patchColour(mat, `
		float m = sdFbm(sdW.xz / 28.0);
		float worn = smoothstep(0.62, 0.8, sdFbm(sdW.xz / 90.0 + 7.3));
		diffuseColor.rgb *= mix(mix(0.72, 1.15, m), 1.0, sdFar * 0.6);
		diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))) * vec3(1.12, 1.02, 0.62), diffuseColor.rgb, 0.68); // dry air and hard water: never a billiard table
		diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.38, 0.3) * length(diffuseColor.rgb), worn * 0.45 * (1.0 - sdFar));`)
}

// asphalt: grain and patched repairs
export function detailRoads(mat) {
	patchColour(mat, `
		float grain = sdNoise(sdW.xz / 1.5);
		float patchy = smoothstep(0.55, 0.7, sdNoise(sdW.xz / 18.0 + 3.1));
		diffuseColor.rgb *= mix(mix(0.88, 1.1, grain) * mix(1.0, 0.82, patchy), 1.0, sdFar);`)
}

// sea: summed travelling waves perturb the normal so the sun glints; amplitude follows the wind
export function detailSea(mat, uTime, uWave) {
	const prev = mat.onBeforeCompile
	mat.onBeforeCompile = (sh, r) => {
		prev?.call(mat, sh, r)
		sh.uniforms.uTime = uTime
		sh.uniforms.uWave = uWave
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', '#include <common>\nvarying vec3 sdW;')
			.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nsdW = (modelMatrix * vec4(transformed, 1.0)).xyz;')
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', '#include <common>\nvarying vec3 sdW;\nuniform float uTime, uWave;\n' + NOISE)
			.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
				{
					// gradient of a few directional waves + noise chop, fading with distance
					vec2 p = sdW.xz; vec2 g = vec2(0.0);
					vec2 d1 = normalize(vec2(0.8, 0.6)), d2 = normalize(vec2(-0.3, 1.0)), d3 = normalize(vec2(1.0, -0.4));
					g += d1 * cos(dot(p, d1) * 0.09 - uTime * 0.9) * 0.09;
					g += d2 * cos(dot(p, d2) * 0.16 - uTime * 1.3) * 0.06;
					g += d3 * cos(dot(p, d3) * 0.27 - uTime * 1.7) * 0.04;
					vec2 q = p / 14.0 + uTime * 0.05;
					g += (vec2(sdNoise(q + vec2(0.1, 0.0)), sdNoise(q + vec2(0.0, 0.1))) - sdNoise(q)) * 2.0;
					float fade = 1.0 - clamp(length(vViewPosition) / 6000.0, 0.0, 0.85);
					vec3 nW = normalize(vec3(-g.x * uWave * fade, 1.0, -g.y * uWave * fade));
					normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
				}`)
	}
	mat.customProgramCacheKey = () => 'sd-sea'
	mat.needsUpdate = true
}

// Edges drawn inside a surface (a window's opening, its frame, a sill) get no help from multisampling: step()
// is 0 or 1 a pixel, and the edge crawls as the view moves. aaStep is step with the edge spread over the pixel it
// falls in: how far the value is past the edge, in pixels. Where the value does not vary (a building's class, a
// cell's random number) it is plain step.
// The value's change a pixel is taken twice, the second time half a turn round fract: where a coordinate wraps (fy
// from 1 to 0 at a floor line) the first is huge for that pixel and the second is right, and the other way round.
export const AA_STEP = `
float aaStep(float e, float x) {
	float d = x - e, w = min(fwidth(d), fwidth(fract(d + 0.5)));
	return w > 0.0 ? clamp(d / w + 0.5, 0.0, 1.0) : step(e, x);
}
// the same where the pixels to a unit of x (p) are known: no derivatives to take, and none that jump where x wraps.
// The facades have some 200 edges, all along or up the wall: two derivatives do for nearly all of them.
float aaStep(float e, float x, float p) { return clamp((x - e) * p + 0.5, 0.0, 1.0); }
// p from the change of a coordinate over a pixel, across and down the screen
float pxPer(vec2 d) { return 1.0 / max(abs(d.x) + abs(d.y), 1e-6); }
// and for one that starts again every t: far off, where a storey is about a pixel, what counts is how far the next
// pixel lands from the same place in another storey. Without it distant windows blur together and go dull.
float pxPer(vec2 d, float t) { d = abs(d / t - floor(d / t + 0.5)); return 1.0 / max((d.x + d.y) * t, 1e-6); }
`

// GLSL for the merged building mesh: daytime facades. Expects vWPos, vWNrm, aB = (class, height, seed),
// and the same window grid the night shader lights (fh 3.6 m, ww 4.2 m), so lit windows sit in the glass.
export const FACADE_DAY = `
	{
		float k = vB.x, bh = vB.y, seed = vB.z;
		// pixels a metre up the wall and along it, for aaStep: pv, pu; qv, qu for what repeats every storey and bay
		vec2 dv = vec2(dFdx(vWPos.y), dFdy(vWPos.y)); float pv = pxPer(dv);
		float wallF = (1.0 - step(0.6, abs(vWNrm.y))) * step(-0.5, k); // k -1: inner parapet faces
		// no windows or floor slabs on structures that are not buildings to live or work in (class 5: sheds,
		// garages, open roofs, carports, kiosks, containers) nor on the plinth under a building lifted clear
		// of a slope (below its floor, y < 0; stand.mjs), which is plain stone
		float plinth = aaStep(vWPos.y, -0.05, pv) * wallF;
		float blank = max(step(4.5, k) * step(k, 5.5), plinth);
		// houses under 8 m: their own storeys (bh split into 2.8 m-ish floors) and narrower bays, and no
		// windows in the gables above the eaves; the night shader in index.html uses the same grid
		float house = 1.0 - step(8.0, bh);
		float fh = house > 0.5 ? bh / max(1.0, floor(bh / 2.8)) : 3.6, ww = house > 0.5 ? 3.4 : 4.2;
		float fy = fract(vWPos.y / fh), qv = pxPer(dv, fh);
		float row = aaStep(0.30, fy, qv * fh) * aaStep(fy, 0.82, qv * fh) * (1.0 - house * aaStep(bh - 0.05, vWPos.y, pv));
		// horizontal coordinate along the wall (matches the night shader's columns and cells)
		vec2 tg = normalize(vec2(-vWNrm.z, vWNrm.x) + 1e-5);
		float u = dot(vWPos.xz, tg);
		vec2 du = vec2(dFdx(u), dFdy(u)); float pu = pxPer(du), qu = pxPer(du, ww);
		float cx = fract(u / ww);
		float colm = aaStep(0.25, cx, qu * ww) * aaStep(cx, 0.80, qu * ww);
		float frame = colm * (1.0 - aaStep(0.3, cx, qu * ww) * aaStep(cx, 0.75, qu * ww) * aaStep(0.35, fy, qv * fh) * aaStep(fy, 0.77, qv * fh)); // lighter frame ring
		// class 6: glass towers, chosen by isGlass (palette.mjs)
		float tower = step(5.5, k) * step(k, 6.5);
		vec3 glass = vec3(0.10, 0.13, 0.17);
		// slab edge every floor, a touch lighter than the wall
		float slab = aaStep(0.93, fy, qv * fh) * wallF * (1.0 - tower) * (1.0 - blank) * (1.0 - step(7.5, k)); // the stone houses (8, 9) have their own
		diffuseColor.rgb *= 1.0 + slab * 0.18;
		// stone plinth at the foot and a cornice under the parapet (shadow line below a lighter band)
		float plain = wallF * (1.0 - tower) * step(6.0, bh);
		float para = bh >= 40.0 ? 1.2 : 0.8;
		diffuseColor.rgb *= 1.0 - 0.28 * plain * aaStep(vWPos.y, 0.8, pv);
		diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.5, 0.43) * (0.92 + 0.08 * aaStep(0.06, fract(vWPos.y / 0.6), pv * 0.6)), plinth * 0.85);
		diffuseColor.rgb *= 1.0 + 0.16 * plain * aaStep(bh - 0.4, vWPos.y, pv);
		diffuseColor.rgb *= 1.0 - 0.22 * plain * aaStep(bh - para - 0.3, vWPos.y, pv) * aaStep(vWPos.y, bh - para, pv);
		// roofs: corrugated ribs down the slope of tin roofs, membrane patches on flat ones
		if (vWNrm.y > 0.6) {
			float pitched = 1.0 - step(0.985, vWNrm.y);
			vec2 sd = normalize(vWNrm.xz + 1e-5);
			float across = dot(vWPos.xz, vec2(-sd.y, sd.x));
			diffuseColor.rgb *= 1.0 - 0.2 * pitched * mix(smoothstep(0.3, 0.5, abs(fract(across / 0.5) - 0.5)), 0.2, smoothstep(0.3, 0.8, fwidth(across / 0.5))); // ribs under a pixel: their average
			float stain = sdFbm(vWPos.xz / 7.0 + seed * 31.0);
			diffuseColor.rgb *= mix(1.0, 0.82 + 0.32 * stain, 1.0 - pitched);
			roughnessFactor = mix(roughnessFactor, 0.55, pitched);
			metalnessFactor = mix(metalnessFactor, 0.35, pitched);
		}
		if (k < -1.5) {
			// class -2: glass balustrade, grey-green and reflective
			roughnessFactor = 0.1; metalnessFactor = 0.6;
		} else if (k > 12.5) {
			// classes 13 and 14 (stoneStyle.mjs): Stalin-era blocks, and new houses clad in stone (neo). Both: tall storeys, a
			// heavy ground floor, windows in light surrounds, a cornice. The first: rusticated foot, sills and hoods, pilasters.
			// The second: large smooth slabs, a glazed arcade below, wide windows in dark frames, round-headed under the roof.
			float neo = step(13.5, k);
			float near = 1.0 - smoothstep(90.0, 420.0, length(vViewPosition));
			float n = max(2.0, floor(bh / mix(3.9, 3.4, neo) + 0.5)), FH = bh / n, WW = mix(3.5, 3.6, neo);
			qv = pxPer(dv, FH); qu = pxPer(du, WW);
			float fl = floor(vWPos.y / FH), yl = fract(vWPos.y / FH) * FH, bay = floor(u / WW), xl = (fract(u / WW) - 0.5) * WW;
			float gF = 1.0 - step(0.5, fl), lF = step(n - 1.5, fl);
			float roofless = aaStep(vWPos.y, bh - para - 0.3, pv) * wallF;
			float rr = fract(sin(dot(vec2(bay, fl), vec2(41.3, 17.9))) * 9731.17); // per window, as at night
			float grain = sdNoise(vec2(u, vWPos.y) * 1.3 + seed * 11.0);
			// the stone: staggered courses, or slabs in straight rows, each a touch different
			float cH = mix(0.45, 0.6, neo), cW = mix(0.9, 1.2, neo), cr = floor(vWPos.y / cH), cu = u / cW + 0.5 * cr * (1.0 - neo);
			float course = smoothstep(0.42, 0.5, abs(fract(vWPos.y / cH) - 0.5)), joint = smoothstep(0.46, 0.5, abs(fract(cu) - 0.5));
			float tone = fract(sin(dot(vec2(floor(cu), cr), vec2(3.1, 11.7))) * 917.3);
			diffuseColor.rgb *= mix(1.0, (0.95 + 0.07 * grain) * (0.96 + 0.08 * tone) * (1.0 - 0.1 * max(course, joint)), wallF * near);
			diffuseColor.rgb *= 1.0 - gF * wallF * near * (1.0 - neo) * (0.26 * course + 0.1 * joint); // rustication
			diffuseColor.rgb *= 1.0 - gF * wallF * mix(0.06, 0.16, neo); // a darker foot
			vec3 pale = mix(diffuseColor.rgb, vec3(0.84, 0.78, 0.66), 0.6);
			// pilasters, a flat strip every third bay: lit on one side, shaded on the other
			float px = (fract(u / (WW * 3.0)) - 0.5) * WW * 3.0;
			float pil = aaStep(abs(px), 1.5 * WW, pu) * aaStep(1.5 * WW - 0.32, abs(px), pu) * (1.0 - gF) * roofless;
			diffuseColor.rgb = mix(diffuseColor.rgb, pale, pil * mix(0.45, 0.3, neo));
			diffuseColor.rgb *= 1.0 - 0.22 * (1.0 - gF) * roofless * aaStep(abs(px), 1.5 * WW - 0.32, pu) * aaStep(1.5 * WW - 0.42, abs(px), pu);
			// string courses over the ground floor and under the last one, their shadow below
			float at = max(step(0.5, fl) * step(fl, 1.5), lF * step(2.5, n));
			diffuseColor.rgb = mix(diffuseColor.rgb, pale, at * aaStep(yl, 0.3, qv) * roofless * 0.8);
			float under = max(gF, step(n - 2.5, fl) * step(fl, n - 1.5));
			diffuseColor.rgb *= 1.0 - 0.24 * under * aaStep(FH - 0.16, yl, qv) * roofless;
			// the openings: half width, foot, head; the arcade and the last floor of the new ones end in a round arch
			float hw = mix(mix(0.6, 0.78, neo), mix(0.8, 1.3, neo), gF), y0 = mix(mix(0.8, 0.5, neo), mix(0.6, 0.12, neo), gF);
			float y1 = FH - mix(mix(0.75, 0.6, neo), 0.5, gF) - 0.65 * lF, arch = neo * max(gF, lF), spring = y1 - hw * arch;
			float inRect = aaStep(abs(xl), hw, qu) * aaStep(y0, yl, qv) * aaStep(yl, spring, qv);
			float inArch = arch * aaStep(length(vec2(xl, yl - spring)), hw) * aaStep(spring - 0.15, yl, qv); // reaching a little into the straight part: no seam
			float open = max(inRect, inArch) * roofless;
			float sr = mix(0.2, 0.14, neo);
			float ring = max(aaStep(abs(xl), hw + sr, qu) * aaStep(y0 - 0.05, yl, qv) * aaStep(yl, spring + sr * (1.0 - arch), qv), arch * aaStep(length(vec2(xl, yl - spring)), hw + sr) * aaStep(spring - 0.15, yl, qv)) * (1.0 - open) * roofless;
			diffuseColor.rgb = mix(diffuseColor.rgb, pale, ring * 0.85);
			float sill = (1.0 - gF) * aaStep(abs(xl), hw + 0.28, qu) * aaStep(y0 - 0.17, yl, qv) * aaStep(yl, y0, qv) * roofless;
			float hood = (1.0 - neo) * (1.0 - gF) * (1.0 - lF) * aaStep(abs(xl), hw + 0.32, qu) * aaStep(y1 + 0.26, yl, qv) * aaStep(yl, y1 + 0.42, qv) * roofless;
			diffuseColor.rgb = mix(diffuseColor.rgb, pale, max(sill, hood) * 0.9);
			diffuseColor.rgb *= 1.0 - 0.26 * (1.0 - gF) * aaStep(abs(xl), hw + 0.28, qu) * aaStep(y0 - 0.29, yl, qv) * aaStep(yl, y0 - 0.17, qv) * roofless;
			// glass, and frames: white or old timber on the first, dark bronze on the second
			vec2 w = vec2((xl + hw) / (2.0 * hw), (yl - y0) / (y1 - y0));
			vec3 g = glass + vec3(0.05) * rr + vec3(0.06, 0.08, 0.1) * smoothstep(0.3, 1.0, w.y) * near;
			g = mix(g, vec3(0.42, 0.36, 0.3), step(0.74, rr) * (1.0 - gF) * aaStep(w.y, 0.72, qv * (y1 - y0)) * 0.55); // curtains
			float fr = max(max(aaStep(hw - 0.07, abs(xl), qu) * inRect, aaStep(abs(xl), 0.035, qu)), aaStep(abs(w.y - 0.7), 0.02, qv * (y1 - y0)));
			vec3 frameC = neo > 0.5 ? vec3(0.13, 0.1, 0.08) : rr > 0.3 ? vec3(0.8, 0.79, 0.75) : vec3(0.27, 0.19, 0.13);
			g = mix(g, frameC, fr * near);
			diffuseColor.rgb = mix(diffuseColor.rgb, g, open);
			roughnessFactor = mix(roughnessFactor, 0.15, open);
			metalnessFactor = mix(metalnessFactor, 0.25, open);
			// blocks under the cornice
			diffuseColor.rgb *= 1.0 - 0.3 * wallF * near * aaStep(bh - para - 0.02, vWPos.y, pv) * aaStep(vWPos.y, bh - para + 0.28, pv) * aaStep(0.25, abs(fract(u / 0.6) - 0.5), pu * 0.6);
			diffuseColor.rgb *= 1.0 - 0.16 * wallF * (1.0 - smoothstep(0.3, 1.8, vWPos.y)); // grime at the foot
		} else if (k > 9.5) {
			// classes 10-12: Soviet microdistrict blocks (buildingGeo.sovietType): khrushchevkas (10), nine-storey
			// slabs (11), towers (12). Storeys h / levels, 3.6 m bays = one panel each, dark mastic joints between
			// panels (or sawn limestone blocks on most five-storeys); one window per bay. Each wall says which
			// side it is (class + 0.25: entrance side, stairwell every sixth bay with landing windows half a storey
			// up and a door under a canopy; + 0.5: a blind gable end). Lit on the same grid at night (index.html).
			float kt = floor(k + 0.01), fk = k - kt;
			float blind = step(0.4, fk), entr = step(0.15, fk) * (1.0 - blind);
			float near = 1.0 - smoothstep(90.0, 420.0, length(vViewPosition));
			float close = 1.0 - smoothstep(35.0, 150.0, length(vViewPosition)); // the stone blocks' own joints
			float FH = bh / max(1.0, floor(bh / 3.2 + 0.5)), WW = 3.6;
			qv = pxPer(dv, FH); qu = pxPer(du, WW);
			float fl = floor(vWPos.y / FH), yl = fract(vWPos.y / FH) * FH;
			float bay = floor(u / WW), xl = (fract(u / WW) - 0.5) * WW;
			float ground = 1.0 - aaStep(FH, vWPos.y, pv);
			float roofless = aaStep(vWPos.y, bh - para - 0.3, pv) * wallF;
			float grain = sdNoise(vec2(u, vWPos.y) * 1.5 + seed * 13.0);
			float stone = step(kt, 10.5) * step(seed, 0.55);
			float rp = fract(sin(dot(vec2(bay, fl), vec2(19.3, 7.1)) + seed * 31.0) * 4375.85); // per panel
			float rr = fract(sin(dot(vec2(bay, fl), vec2(41.3, 17.9))) * 9731.17);              // per window, as at night
			float rc = fract(sin(dot(vec2(bay, seed * 97.0), vec2(12.7, 61.1))) * 4375.85);      // per column
			// --- wall: panels a touch different each, mastic joints; or limestone blocks 0.4 x 0.2 m
			diffuseColor.rgb *= mix(1.0, 0.93 + 0.1 * grain, wallF * near);
			diffuseColor.rgb *= mix(1.0, 0.95 + 0.1 * rp, wallF * (1.0 - stone));
			float jy = 1.0 - aaStep(0.05, yl, qv) * aaStep(yl, FH - 0.05, qv);
			float jx = aaStep(WW * 0.5 - 0.04, abs(xl), qu);
			diffuseColor.rgb *= 1.0 - 0.3 * max(jx, jy) * wallF * near * (1.0 - stone);
			float sc = abs(fract(vWPos.y / 0.2) - 0.5), sj = abs(fract(u / 0.4 + 0.5 * floor(vWPos.y / 0.2)) - 0.5);
			float sb = fract(sin(dot(floor(vec2(u / 0.4 + 0.5 * floor(vWPos.y / 0.2), vWPos.y / 0.2)), vec2(3.1, 11.7))) * 917.3);
			diffuseColor.rgb *= mix(1.0, (0.92 + 0.12 * sb) * (1.0 - 0.14 * max(smoothstep(0.4, 0.5, sc), smoothstep(0.44, 0.5, sj))), wallF * stone * close);
			diffuseColor.rgb *= mix(1.0, 0.88 + 0.16 * sdFbm(vec2(u / 9.0, vWPos.y / 14.0) + seed * 7.0), wallF); // weathering
			diffuseColor.rgb *= 1.0 - 0.18 * wallF * (1.0 - smoothstep(0.4, 2.2, vWPos.y)); // splash grime
			// basement plinth: darker concrete, a vent in each bay
			float base = aaStep(vWPos.y, 0.75, pv) * wallF;
			diffuseColor.rgb *= 1.0 - 0.22 * base;
			diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.06), base * aaStep(abs(xl), 0.25, qu) * aaStep(0.3, vWPos.y, pv) * aaStep(vWPos.y, 0.55, pv) * (1.0 - blind));
			// --- openings
			float stair = entr * (1.0 - step(0.1, abs(mod(bay, 6.0) - 2.0)));
			float shopG = (1.0 - entr) * (1.0 - blind) * ground * step(10.5, kt) * step(fract(seed * 7.13), 0.4);
			float win = (1.0 - blind) * (1.0 - stair) * (1.0 - shopG) * aaStep(abs(xl), 0.75, qu) * aaStep(0.85, yl, qv) * aaStep(yl, FH - 0.8, qv) * roofless;
			float ys = fract((vWPos.y - FH * 0.5) / FH) * FH;
			float swin = stair * aaStep(abs(xl), 0.55, qu) * aaStep(0.9, ys, qv) * aaStep(ys, 2.0, qv) * aaStep(FH * 1.2, vWPos.y, pv) * roofless;
			float door = stair * ground * aaStep(abs(xl), 0.65, qu) * aaStep(0.1, yl, qv) * aaStep(yl, 2.2, qv) * wallF;
			float canopy = stair * ground * aaStep(abs(xl), 1.2, qu) * aaStep(2.3, yl, qv) * aaStep(yl, 2.5, qv) * wallF;
			float canShade = stair * ground * aaStep(abs(xl), 1.2, qu) * (1.0 - aaStep(abs(xl), 0.65, qu)) * aaStep(1.9, yl, qv) * aaStep(yl, 2.3, qv) * wallF;
			float shop = shopG * aaStep(abs(xl), 1.55, qu) * aaStep(0.5, yl, qv) * aaStep(yl, 2.75, qv) * wallF;
			diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.7, 0.66), canopy * 0.85);
			diffuseColor.rgb *= 1.0 - 0.35 * canShade;
			vec2 w = vec2((xl + 0.75) / 1.5, (yl - 0.85) / (FH - 1.65));
			vec3 g = glass + vec3(0.05) * rr + vec3(0.06, 0.08, 0.1) * smoothstep(0.3, 1.0, w.y) * near;
			g = mix(g, vec3(0.42, 0.36, 0.3), step(0.72, rr) * aaStep(w.y, 0.75, qv * (FH - 1.65)) * 0.6); // curtains
			// frames: replaced white PVC on most, the old painted timber on some; two leaves and a top light
			float fw = 0.05;
			float frame = max(max(aaStep(w.x, fw, qu * 1.5), aaStep(1.0 - fw, w.x, qu * 1.5)), max(aaStep(w.y, fw, qv * (FH - 1.65)), aaStep(1.0 - fw, w.y, qv * (FH - 1.65))));
			float mull = aaStep(abs(w.x - 0.5), 0.025, qu * 1.5) + aaStep(abs(w.y - 0.72), 0.02, qv * (FH - 1.65)) * step(0.4, rc);
			vec3 frameC = rc > 0.35 ? vec3(0.86, 0.86, 0.83) : vec3(0.3, 0.22, 0.15);
			vec3 pane = mix(g, frameC, clamp(frame + mull, 0.0, 1.0) * near);
			diffuseColor.rgb = mix(diffuseColor.rgb, pane, win);
			// sill below each window, its shadow under it
			float sill = (1.0 - blind) * (1.0 - stair) * (1.0 - shopG * ground) * aaStep(abs(xl), 0.85, qu) * aaStep(0.75, yl, qv) * aaStep(yl, 0.85, qv) * roofless;
			diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.72, 0.68), sill * 0.7);
			// landing windows: small, ribbed glass, the light green-grey of stairwell paint behind
			diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.2, 0.25, 0.24), frameC, aaStep(0.47, abs(xl) / 1.1, qu * 1.1) * near), swin);
			// entrance: a steel door (painted dark green, brown or grey)
			vec3 doorC = rc < 0.33 ? vec3(0.12, 0.2, 0.15) : rc < 0.66 ? vec3(0.22, 0.15, 0.1) : vec3(0.2, 0.2, 0.21);
			diffuseColor.rgb = mix(diffuseColor.rgb, doorC * (1.0 - 0.3 * aaStep(abs(xl), 0.02, qu)), door);
			// shops let into the ground floor of the street side: glass, metal mullions, a sign band over it
			float smull = aaStep(abs(fract(u / 1.2) - 0.5), 0.03, pu * 1.2) * shop;
			diffuseColor.rgb = mix(diffuseColor.rgb, glass + vec3(0.05, 0.045, 0.04) * rr, shop * 0.92);
			diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22), smull * near);
			vec3 signC = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + floor(u / (WW * 3.0)) * 0.37 + seed));
			diffuseColor.rgb = mix(diffuseColor.rgb, mix(signC, vec3(0.32, 0.3, 0.28), 0.55) * 0.8, shopG * aaStep(abs(xl), 1.8, qu) * aaStep(2.8, yl, qv) * aaStep(yl, 3.1, qv) * wallF * step(0.5, rc));
			roughnessFactor = mix(roughnessFactor, 0.15, (win * (1.0 - frame) + shop + swin * 0.5));
			metalnessFactor = mix(metalnessFactor, 0.3, win * (1.0 - frame) + shop);
			// AC units beside many windows, on every side but the blind ends
			float ac = (1.0 - blind) * (1.0 - stair) * step(0.78, rr) * aaStep(0.95, xl, qu) * aaStep(xl, 1.55, qu) * aaStep(1.0, yl, qv) * aaStep(yl, 1.55, qv) * roofless * (1.0 - ground);
			diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.83, 0.83, 0.8), ac);
			#ifdef BALC_PAINT
			float balc = step(0.45, rc) * (1.0 - entr) * (1.0 - blind) * aaStep(FH, vWPos.y, pv) * roofless;
			float bx = aaStep(abs(xl), 1.6, qu);
			float rail = bx * aaStep(0.02, yl, qv) * aaStep(yl, 1.0, qv) * balc;
			diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.2, 0.21), rail * mix(0.55, 0.85, aaStep(0.6, fract(u / 0.14), pu * 0.14) * near));
			diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.6, 0.56), bx * aaStep(yl, 0.06, qv) * balc); // slab edge
			#endif
		} else if (k > 8.5) {
			// class 9: the Old City's houses (scripts/drop_temporary.mjs): weathered limestone in uneven courses,
			// low storeys, small windows scattered irregularly (not every bay has one), plain doors on the ground
			// floor, and on some upper floors a shushabend, the timber-framed glazed balcony of old Baku
			float near = 1.0 - smoothstep(80.0, 380.0, length(vViewPosition));
			float FH = clamp(bh / max(1.0, floor(bh / 3.3 + 0.5)), 2.8, 4.0), WW = 3.0;
			qv = pxPer(dv, FH); qu = pxPer(du, WW);
			float fl = floor(vWPos.y / FH), yl = fract(vWPos.y / FH) * FH;
			float bay = floor(u / WW), xl = (fract(u / WW) - 0.5) * WW;
			float rd = fract(sin(dot(vec2(bay, fl), vec2(41.3, 17.9))) * 9731.17); // the night shader's per-cell value
			float rk = fract(sin(dot(vec2(bay, fl), vec2(7.7, 3.1)) + seed * 17.0) * 4375.85);
			float grain = sdNoise(vec2(u, vWPos.y) * 0.9 + seed * 13.0);
			float roofless = aaStep(vWPos.y, bh - 0.5, pv);
			float ground = 1.0 - aaStep(FH, vWPos.y, pv);
			// courses 0.32-0.4 m, joints staggered, patches of newer and older stone
			float cy = abs(fract(vWPos.y / 0.36) - 0.5), jx = abs(fract(u / 0.7 + 0.37 * floor(vWPos.y / 0.36)) - 0.5);
			float mortar = max(smoothstep(0.42, 0.5, cy), smoothstep(0.45, 0.5, jx));
			float blotch = sdFbm(vec2(u, vWPos.y) / 3.5 + seed * 7.0);
			diffuseColor.rgb *= mix(1.0, (0.88 + 0.2 * grain) * (0.9 + 0.2 * blotch) * (1.0 - 0.1 * mortar), wallF * near);
			diffuseColor.rgb *= mix(1.0, 0.94 + 0.1 * blotch, wallF * (1.0 - near));
			// a small window in most bays (rd >= 0.35); the ground floor has doors in some and small windows in others
			float win = step(0.35, rd) * (1.0 - ground) * aaStep(abs(xl), 0.45, qu) * aaStep(0.95, yl, qv) * aaStep(yl, FH - 0.55, qv);
			float door = ground * step(rk, 0.28) * aaStep(abs(xl), 0.55, qu) * aaStep(yl, 2.25, qv) * aaStep(0.08, yl, qv);
			float gwin = ground * (1.0 - step(rk, 0.28)) * step(0.55, rd) * aaStep(abs(xl), 0.38, qu) * aaStep(1.1, yl, qv) * aaStep(yl, 2.1, qv);
			// shushabend on an upper floor: a timber frame across most of the bay, small glazed panes
			float shu = (1.0 - ground) * step(rk, 0.16) * aaStep(abs(xl), 1.3, qu) * aaStep(0.55, yl, qv) * aaStep(yl, FH - 0.3, qv);
			float open = max(max(win, gwin), door) * (1.0 - shu) * wallF * roofless;
			shu *= wallF * roofless;
			// lintel: a lighter stone block over each opening
			float lint = (1.0 - ground) * step(0.35, rd) * aaStep(abs(xl), 0.6, qu) * aaStep(FH - 0.55, yl, qv) * aaStep(yl, FH - 0.35, qv)
				+ ground * step(rk, 0.28) * aaStep(abs(xl), 0.7, qu) * aaStep(2.25, yl, qv) * aaStep(yl, 2.5, qv);
			diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.70, 0.52), clamp(lint, 0.0, 1.0) * wallF * roofless * (1.0 - shu) * 0.55);
			vec3 g = glass + vec3(0.05) * rd + vec3(0.04, 0.05, 0.06) * smoothstep(0.95, FH - 0.55, yl) * near;
			vec3 wood = vec3(0.30, 0.19, 0.11) * (0.85 + 0.3 * rk);
			vec3 o = mix(g, wood, door); // doors are timber
			float frm = aaStep(0.38, abs(xl), qu) * win + aaStep(abs(xl), 0.03, qu) * win; // window frame and centre mullion
			o = mix(o, vec3(0.26, 0.18, 0.12), clamp(frm, 0.0, 1.0) * near);
			diffuseColor.rgb = mix(diffuseColor.rgb, o, open);
			// shushabend: timber grid over glass, panes 0.3 m, a solid timber band at the bottom
			float pane = aaStep(0.06, fract(xl / 0.32 + 0.5), pu * 0.32) * aaStep(0.08, fract(yl / 0.42), pv * 0.42) * aaStep(1.15, yl, qv);
			vec3 sc = mix(vec3(0.36, 0.23, 0.13), g, pane * near);
			diffuseColor.rgb = mix(diffuseColor.rgb, sc, shu);
			roughnessFactor = mix(roughnessFactor, 0.15, (open * (1.0 - door) + shu * pane) * 0.9);
			diffuseColor.rgb *= 1.0 - 0.2 * wallF * (1.0 - smoothstep(0.2, 1.6, vWPos.y)); // grime at the foot
		} else if (k > 7.5) {
			// class 8: the oil-boom centre's stone houses (1870s-1910s, scripts/drop_temporary.mjs): honey limestone
			// ashlar, tall storeys, a rusticated ground floor with arched openings, round-headed windows in light
			// stone surrounds with a keystone and sill, a string course at every floor, pediments on the first floor
			float near = 1.0 - smoothstep(90.0, 420.0, length(vViewPosition));
			float FH = clamp(bh / max(1.0, floor(bh / 4.6 + 0.5)), 3.8, 5.4), WW = 3.4;
			float past = step(1.0, seed); seed = fract(seed); // over 1: the town of 1898 (baku1898.mjs), its windows shuttered
			qv = pxPer(dv, FH); qu = pxPer(du, WW);
			float fl = floor(vWPos.y / FH), fyh = fract(vWPos.y / FH), yl = fyh * FH; // floor index, height in it
			float bx = fract(u / WW), xl = (bx - 0.5) * WW; // across the bay, metres from its centre
			float grain = sdNoise(vec2(u, vWPos.y) * 1.3 + seed * 11.0);
			float roofless = aaStep(vWPos.y, bh - para - 0.6, pv); // the cornice band keeps its own look
			// ashlar: 0.45 m courses, staggered 0.9 m joints; deep rustication on the ground floor
			float ground = 1.0 - aaStep(FH, vWPos.y, pv);
			float cy = abs(fract(vWPos.y / 0.45) - 0.5), jx = abs(fract(u / 0.9 + 0.5 * floor(vWPos.y / 0.45)) - 0.5);
			float course = smoothstep(0.40, 0.5, cy), joint = smoothstep(0.46, 0.5, jx);
			diffuseColor.rgb *= mix(1.0, 0.93 + 0.12 * grain, wallF * near);
			diffuseColor.rgb *= 1.0 - wallF * near * (ground > 0.5 ? 0.32 * smoothstep(0.32, 0.5, cy) + 0.12 * joint : 0.08 * max(course, joint));
			// string course at each floor line: a light band with its shadow under it
			float band = aaStep(yl, 0.28, qv) * step(0.5, fl) * wallF * roofless;
			diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.70, 0.52), band * 0.55);
			diffuseColor.rgb *= 1.0 - 0.25 * aaStep(0.28, yl, qv) * aaStep(yl, 0.4, qv) * step(0.5, fl) * wallF * roofless;
			// the opening: ground floor wide and arched (doors, shops), upper floors round-headed windows
			// in 1898 only some of the ground floor's openings are doors and shops
			float rb = fract(sin(dot(vec2(floor(u / WW), floor(seed * 91.0)), vec2(27.1, 61.7))) * 4375.5), door = ground * (1.0 - past * step(bh < 6.0 ? 0.28 : 0.55, rb));
			float hw = door > 0.5 ? 1.05 : 0.62, y0 = door > 0.5 ? 0.15 : 0.95, y1 = door > 0.5 ? FH - 0.75 : FH - 1.0;
			float spring = y1 - hw; // where the arch starts
			float inRect = aaStep(abs(xl), hw, qu) * aaStep(y0, yl, qv) * aaStep(yl, spring, qv);
			float inArch = aaStep(length(vec2(xl, yl - spring)), hw) * aaStep(spring, yl, qv);
			float open = max(inRect, inArch) * wallF * roofless;
			// the light stone surround, 0.18 m wide, a keystone on top, a sill under the window
			float sr = 0.18;
			float aroundRect = aaStep(abs(xl), hw + sr, qu) * aaStep(y0 - sr * (1.0 - door), yl, qv) * aaStep(yl, spring, qv);
			float aroundArch = aaStep(length(vec2(xl, yl - spring)), hw + sr) * aaStep(spring, yl, qv);
			float surround = max(aroundRect, aroundArch) * (1.0 - open) * wallF * roofless;
			float key = aaStep(abs(xl), 0.16, qu) * aaStep(y1 - 0.05, yl, qv) * aaStep(yl, y1 + sr + 0.12, qv) * wallF * roofless;
			float sill = (1.0 - door) * aaStep(abs(xl), hw + 0.3, qu) * aaStep(y0 - 0.2, yl, qv) * aaStep(yl, y0, qv) * wallF * roofless;
			vec3 lightStone = vec3(0.86, 0.77, 0.58);
			diffuseColor.rgb = mix(diffuseColor.rgb, lightStone * (0.95 + 0.08 * grain), max(max(surround, key), sill) * 0.75);
			diffuseColor.rgb *= 1.0 - 0.3 * (1.0 - door) * aaStep(abs(xl), hw + 0.3, qu) * aaStep(y0 - 0.32, yl, qv) * aaStep(yl, y0 - 0.2, qv) * wallF * roofless;
			// a triangular pediment over the first-floor windows on some houses
			float ped = step(0.5, fl) * step(fl, 1.5) * step(0.45 + 0.3 * past, seed) * wallF * roofless;
			float py = yl - (y1 + sr + 0.15);
			float tri = aaStep(0.0, py) * aaStep(py, 0.55 * (1.0 - abs(xl) / (hw + 0.45)));
			diffuseColor.rgb = mix(diffuseColor.rgb, lightStone, ped * tri * 0.75);
			// glass: dark, the sky towards the top; dark timber frames, a transom at the spring of the arch
			float rr = fract(sin(dot(vec2(floor(u / WW), fl), vec2(41.3, 17.9))) * 9731.17);
			vec3 g = glass + vec3(0.04) * rr + vec3(0.05, 0.07, 0.09) * smoothstep(y0, y1, yl) * near;
			g = mix(g, vec3(0.40, 0.34, 0.28), step(0.75, rr) * aaStep(yl, spring, qv) * 0.55);
			float fr = max(aaStep(hw - 0.07, abs(xl), qu) * inRect, aaStep(abs(xl), 0.035, qu) + aaStep(abs(yl - spring), 0.04, qv));
			g = mix(g, vec3(0.24, 0.17, 0.12), clamp(fr, 0.0, 1.0) * near);
			// shutters and plank doors, weathered paint, one colour to a house; those left open show small dull panes
			float shut = past * max(door, step(0.42, rr)), ph = floor(seed * 5.0);
			vec3 paint = ph < 1.0 ? vec3(0.085, 0.12, 0.08) : ph < 2.0 ? vec3(0.15, 0.09, 0.05) : ph < 3.0 ? vec3(0.22, 0.18, 0.13) : ph < 4.0 ? vec3(0.10, 0.125, 0.125) : vec3(0.18, 0.105, 0.065);
			float slat = mix(smoothstep(0.38, 0.5, abs(fract(yl / 0.12) - 0.5)) * 0.35, smoothstep(0.42, 0.5, abs(fract(xl / 0.26) - 0.5)) * 0.45, door);
			vec3 wood = paint * (0.75 + 0.4 * rr) * (0.9 + 0.2 * grain) * (1.0 - slat * near) * (1.0 - 0.6 * aaStep(abs(xl), 0.03, qu));
			g = mix(g, vec3(0.055, 0.05, 0.045) + 0.03 * rr, past); g = mix(g, wood, shut); // dark rooms behind the open ones
			diffuseColor.rgb = mix(diffuseColor.rgb, g, open);
			roughnessFactor = mix(roughnessFactor, mix(0.15, mix(0.5, 0.95, shut), past), open);
			metalnessFactor = mix(metalnessFactor, 0.25 * (1.0 - past), open);
			diffuseColor.rgb *= 1.0 - 0.18 * wallF * (1.0 - smoothstep(0.3, 1.8, vWPos.y)); // grime at the foot
		} else if (k > 6.5) {
			// class 7: glazed core behind balcony slabs (Port Baku Residences): floor-to-ceiling glass
			// with dark frames, stone piers between the flats
			float pier = aaStep(fract(u / (ww * 2.0)), 0.3, pu * ww * 2.0) * wallF;
			float mull = aaStep(0.95, fract(u / 1.4), pu * 1.4) * (1.0 - pier);
			float g = wallF * (1.0 - pier) * (1.0 - mull) * aaStep(0.06, fy, qv * fh);
			vec3 gc = glass + vec3(0.04, 0.06, 0.08) * smoothstep(0.4, 1.0, fy);
			diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.16, 0.17), mull * wallF);
			diffuseColor.rgb = mix(diffuseColor.rgb, gc, g);
			roughnessFactor = mix(roughnessFactor, 0.12, g);
			metalnessFactor = mix(metalnessFactor, 0.5, g);
		} else if (tower > 0.5) {
			// curtain wall: glass everywhere, thin mullions and spandrels
			float mull = aaStep(0.94, fract(u / 1.6), pu * 1.6);
			float span = aaStep(0.88, fy, qv * fh);
			float g = wallF * (1.0 - max(mull, span));
			diffuseColor.rgb = mix(diffuseColor.rgb, glass + vec3(0.04, 0.07, 0.1) * seed, g * 0.75);
			roughnessFactor = mix(roughnessFactor, 0.12, g);
			metalnessFactor = mix(metalnessFactor, 0.55, g);
		} else {
			float near = 1.0 - smoothstep(90.0, 420.0, length(vViewPosition)); // fine detail fades with distance
			vec2 cell = floor(vec2(u, vWPos.y) / vec2(ww, fh));
			float rr = fract(sin(dot(cell, vec2(41.3, 17.9))) * 9731.17);
			float rc = fract(sin(dot(vec2(cell.x, seed * 97.0), vec2(12.7, 61.1))) * 4375.85); // per column
			// --- wall: plaster grain, limestone coursing on older low/mid-rise, rain streaks, grime at the foot
			float stoneB = step(seed, 0.4) * step(bh, 32.0) * (1.0 - house);
			float grain = sdNoise(vec2(u, vWPos.y) * 1.7 + seed * 17.0);
			diffuseColor.rgb *= mix(1.0, 0.94 + 0.1 * grain, wallF * near);
			float course = smoothstep(0.42, 0.5, abs(fract(vWPos.y / 0.62) - 0.5));
			float joint = smoothstep(0.45, 0.5, abs(fract(u / 1.24 + 0.5 * floor(vWPos.y / 0.62)) - 0.5));
			diffuseColor.rgb *= 1.0 - 0.1 * max(course, joint) * stoneB * wallF * near;
			diffuseColor.rgb *= mix(1.0, 0.88 + 0.16 * sdFbm(vec2(u / 9.0, vWPos.y / 14.0) + seed * 7.0), wallF); // weathering
			diffuseColor.rgb *= 1.0 - 0.18 * wallF * (1.0 - smoothstep(0.4, 2.2, vWPos.y)); // splash grime
			// --- punched windows; houses get fewer, industry almost none
			float keep = (house > 0.5 ? step(0.45, rr) : (k > 2.5 && k < 3.5 ? step(0.9, rr) : 1.0)) * (1.0 - blank);
			float shopZone = step(12.0, bh) * aaStep(vWPos.y, 4.2, pv);
			float win = row * colm * wallF * keep * (1.0 - shopZone);
			// position inside the opening, 0..1 both ways
			vec2 w = vec2((cx - 0.25) / 0.55, (fy - 0.30) / 0.52);
			// streaks of grime below each sill
			float under = colm * aaStep(fy, 0.30, qv * fh) * smoothstep(0.0, 0.3, fy) * wallF * keep * (1.0 - shopZone);
			diffuseColor.rgb *= 1.0 - 0.12 * under * smoothstep(0.3, 0.7, sdNoise(vec2(u * 3.0, vWPos.y * 0.6)));
			// stone sill below the opening, its shadow under it
			float sillX = aaStep(0.22, cx, qu * ww) * aaStep(cx, 0.83, qu * ww);
			float sill = sillX * aaStep(0.265, fy, qv * fh) * aaStep(fy, 0.30, qv * fh) * wallF * keep * (1.0 - shopZone);
			diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.75, 0.68), sill * 0.8);
			diffuseColor.rgb *= 1.0 - 0.25 * sillX * aaStep(0.245, fy, qv * fh) * aaStep(fy, 0.265, qv * fh) * wallF * keep * (1.0 - shopZone);
			// glass: dark, the sky reflected towards the top, varied per window; some have curtains
			vec3 g = glass + vec3(0.05) * rr + vec3(0.06, 0.08, 0.1) * smoothstep(0.3, 1.0, w.y) * near;
			g = mix(g, vec3(0.42, 0.36, 0.3), step(0.72, rr) * aaStep(w.y, 0.75, qv * fh * 0.52) * 0.6); // curtains
			// frame: white PVC on most, dark timber on some; mullion and transom; fake reveal depth
			float fw = 0.05;
			float frame = max(max(aaStep(w.x, fw, qu * ww * 0.55), aaStep(1.0 - fw, w.x, qu * ww * 0.55)), max(aaStep(w.y, fw, qv * fh * 0.52), aaStep(1.0 - fw, w.y, qv * fh * 0.52)));
			float mull = aaStep(abs(w.x - 0.5), 0.025, qu * ww * 0.55) + aaStep(abs(w.y - 0.7), 0.02, qv * fh * 0.52) * step(0.3, rc);
			vec3 frameC = rc > 0.25 ? vec3(0.86, 0.86, 0.83) : vec3(0.28, 0.2, 0.14);
			vec3 pane = mix(g, frameC, clamp(frame + mull, 0.0, 1.0) * near);
			float reveal = (aaStep(1.0 - fw - 0.08, w.y, qv * fh * 0.52) + aaStep(w.x, fw + 0.05, qu * ww * 0.55)) * (1.0 - frame);
			pane *= 1.0 - 0.35 * clamp(reveal, 0.0, 1.0) * near;
			diffuseColor.rgb = mix(diffuseColor.rgb, pane, win);
			roughnessFactor = mix(roughnessFactor, 0.15, win * (1.0 - frame));
			metalnessFactor = mix(metalnessFactor, 0.3, win * (1.0 - frame));
			#ifdef BALC_PAINT
			// balconies on mid-rise housing: a slab and railing under the window in some columns
			float balc = step(0.55, rc) * step(10.0, bh) * step(bh, 90.0) * step(k, 1.5) * aaStep(fh, vWPos.y, pv) * (1.0 - house);
			float bx = aaStep(0.12, cx, qu * ww) * aaStep(cx, 0.93, qu * ww);
			float rail = bx * aaStep(0.02, fy, qv * fh) * aaStep(fy, 0.3, qv * fh) * wallF * balc;
			float bars = aaStep(0.6, fract(u / 0.14), pu * 0.14);
			diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.2, 0.21), rail * mix(0.55, 0.85, bars * near));
			diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.6, 0.56), bx * aaStep(fy, 0.02, qv * fh) * wallF * balc); // slab edge
			#endif
			// AC units: boxes beside some windows
			float ac = step(0.86, rr) * aaStep(0.82, cx, qu * ww) * aaStep(cx, 0.95, qu * ww) * aaStep(0.32, fy, qv * fh) * aaStep(fy, 0.48, qv * fh) * wallF * (1.0 - house);
			diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.83, 0.83, 0.8), ac);
			// shopfronts at street level on taller blocks: big glass, metal frames, a sign band, doors
			float shop = shopZone * aaStep(0.6, vWPos.y, pv) * wallF;
			float sx = fract(u / ww);
			float sGlass = shop * aaStep(0.08, sx, qu * ww) * aaStep(sx, 0.92, qu * ww) * aaStep(vWPos.y, 3.4, pv);
			float sign_ = shop * aaStep(3.45, vWPos.y, pv);
			vec3 signC = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + floor(u / (ww * 3.0)) * 0.37 + seed));
			float smull = aaStep(abs(fract(u / 1.4) - 0.5), 0.03, pu * 1.4) * sGlass;
			diffuseColor.rgb = mix(diffuseColor.rgb, glass + vec3(0.05, 0.045, 0.04) * rr, sGlass * 0.92);
			diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22), smull * near);
			diffuseColor.rgb = mix(diffuseColor.rgb, mix(signC, vec3(0.32, 0.3, 0.28), 0.55) * 0.8, sign_ * step(0.5, rc)); // muted signage
			roughnessFactor = mix(roughnessFactor, 0.12, sGlass);
		}
	}
`

