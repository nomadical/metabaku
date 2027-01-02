// Draws the Old City's stairs (laid out by oldStairsCore.mjs): worn limestone slabs, dark at the risers' feet, block side
// walls with their coping, iron railings. One mesh at absolute heights (terrainMode 'off').
import * as THREE from 'three'
import { terrainMode } from './terrain.mjs?v=18'
import { NOISE } from './surfaceDetail.mjs?v=28'
import { surfaceKind } from './surfaceWeather.mjs?v=4'


const BODY = `
	float u = vSt.x, a = vSt.y, seed = vSt.z, kind = floor(vSt.w + 0.5), dist = length(vViewPosition), px = max(fwidth(u), fwidth(a));
	float blot = sdNoise(sdW.xz / 1.3 + sdW.y * 0.7), fine = sdNoise(vec2(u, a) * 11.0 + seed * 40.0), grit = sdNoise(vec2(u, a) * 85.0 + seed * 90.0), close = 1.0 - smoothstep(5.0, 16.0, dist);
	vec3 warm = vec3(0.60, 0.455, 0.285), grey = vec3(0.475, 0.39, 0.28), c; float rough = 0.86; vec2 lean = vec2(0.0);
	if (kind < 2.5) {
		// slabs: a tread is two to four long ones end to end, a landing has rows of them
		float deep = kind > 0.5 && kind < 1.5 ? 0.46 : 9.0, row = kind > 0.5 && kind < 1.5 ? floor((a + 0.04) / deep) : 0.0, r0 = sdHash(vec2(row * 1.7 + 3.0, seed * 91.0)), len = kind > 0.5 && kind < 1.5 ? 0.62 + 0.3 * r0 : 1.05 + 0.5 * seed;
		float q = u / len + r0 * 3.0 + seed * 5.0, id = floor(q), eu = (0.5 - abs(fract(q) - 0.5)) * len, ea = kind > 0.5 && kind < 1.5 ? (0.5 - abs(fract((a + 0.04) / deep) - 0.5)) * deep : 1.0, e = min(eu, ea);
		float r = sdHash(vec2(id * 2.3 + row * 7.1, seed * 57.0 + 1.0)), r2 = sdHash(vec2(id + 9.0, row * 3.3 + seed * 31.0)), blur = smoothstep(0.03, 0.25, px);
		c = mix(grey, warm, 0.25 + 0.6 * r) * mix(mix(0.84, 1.13, r2), 1.0, blur);
		float joint = (1.0 - smoothstep(0.003, 0.003 + max(px, 0.003), e)) * min(1.0, 0.009 / max(px, 0.001)), chip = (1.0 - smoothstep(0.0, 0.035, e + 0.03 * (fine - 0.35))) * (1.0 - blur);
		c *= mix(1.0, 0.38, joint) * mix(1.0, 0.86, chip);
		c *= mix(1.0, 0.8 + 0.4 * grit, close) * mix(0.86, 1.1, fine) * mix(0.82, 1.1, blot);
		c *= 1.0 - 0.22 * smoothstep(0.62, 0.72, sdNoise(vec2(u * 3.1 + seed * 40.0, a * 9.0 + row))) * close; // the stone's own bands and pits
		if (kind < 1.5) {
			float lip = kind < 0.5 ? smoothstep(0.06, 0.0, a) : 0.0;
			c = mix(c, c * vec3(1.16, 1.13, 1.08), lip * 0.6); // trodden pale at the edge, dust and dark at the back
			if (kind < 0.5) c *= mix(1.0, 0.66, smoothstep(0.20, 0.34, a) * (0.6 + 0.4 * blot));
			c *= 1.0 - 0.35 * smoothstep(0.87, 0.9, sdNoise(sdW.xz * 5.3 + 7.0)) * (1.0 - smoothstep(6.0, 16.0, dist)); // gum
			rough = mix(0.84, 0.62, lip * 0.7 + 0.3 * smoothstep(0.5, 0.8, blot));
			lean = (vec2(r, r2) - 0.5) * 0.03 * (1.0 - blur);
			// a cast iron cover on some landings
			if (kind > 0.5 && seed > 0.45) { vec2 m = vec2(u - (seed - 0.7) * 1.4, a - 1.1 - seed * 0.5); float d = length(m); if (d < 0.36) { float rib = step(0.5, fract(d * 15.0)) * step(0.35, fract(atan(m.y, m.x) * 2.55)); c = d > 0.325 ? c * 0.55 : vec3(0.085, 0.078, 0.07) * mix(0.75, 1.35, mix(rib, 0.4, smoothstep(0.004, 0.02, px))) * mix(0.8, 1.2, blot); rough = 0.55; } }
		} else {
			c *= vec3(0.90, 0.87, 0.83) * mix(1.0, 0.74, smoothstep(0.065, 0.075, -a)) * mix(1.0, 0.8, smoothstep(0.45, 0.8, blot)); // the riser: in the slab's shade, splashed from the step below
		}
	} else if (kind < 4.5) {
		float cop = step(3.5, kind), len = cop > 0.5 ? 0.95 : 0.52; float row = cop > 0.5 ? 0.0 : floor(a / 0.24), lie = cop > 0.5 ? a : u, r0 = sdHash(vec2(row, seed * 13.0 + 2.0)), q = lie / len + r0 * 4.0, id = floor(q), e = min((0.5 - abs(fract(q) - 0.5)) * len, cop > 0.5 ? 1.0 : (0.5 - abs(fract(a / 0.24) - 0.5)) * 0.24);
		float r = sdHash(vec2(id * 1.9 + 4.0, row * 5.7 + seed * 23.0)), blur = smoothstep(0.03, 0.2, px);
		c = mix(grey, warm, 0.35 + 0.65 * r) * mix(mix(0.82, 1.12, sdHash(vec2(id, row + 40.0))), 1.0, blur) * mix(1.0, 1.1, cop);
		c *= mix(1.0, 0.55, (1.0 - smoothstep(0.003, 0.003 + max(px, 0.003), e)) * min(1.0, 0.009 / max(px, 0.001))) * mix(1.0, 0.82 + 0.36 * grit, close) * mix(0.88, 1.08, fine) * mix(0.84, 1.08, blot);
		c *= mix(1.0, 0.72 + 0.28 * smoothstep(0.3, 0.7, sdNoise(vec2(u * 2.7 + seed * 9.0, a * 0.45))), 1.0 - cop); rough = 0.92; // what the rain washed down
	} else { c = mix(vec3(0.028, 0.027, 0.026), vec3(0.16, 0.075, 0.035), smoothstep(0.66, 0.84, sdNoise(vec2(sdW.x + sdW.z, sdW.y) * 9.0) * 0.6 + 0.4 * fine)); rough = 0.5; }
	diffuseColor.rgb = c; stRough = rough; stLean = lean;
`
function stone() {
	const m = new THREE.MeshStandardMaterial({ color: 0xa89b80, roughness: 0.9, envMapIntensity: 0.3 })
	m.onBeforeCompile = sh => {
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSt; varying vec4 vSt; varying vec3 sdW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSt = aSt; sdW = (modelMatrix * vec4(position, 1.0)).xyz;')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSt; varying vec3 sdW; float stRough; vec2 stLean;\n' + NOISE)
			.replace('#include <color_fragment>', '#include <color_fragment>\n{' + BODY + '}').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = stRough;')
			.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(stLean.x, 0.0, stLean.y, 0.0)).xyz);')
	}
	m.customProgramCacheKey = () => 'old-stairs'
	return m
}
// laid: layStairs(), or layLanes() for the streets' pavements, in the same stone
let mat = null
export function buildOldStairs(laid, name = 'old-stairs') {
	const g = new THREE.BufferGeometry()
	g.setAttribute('position', new THREE.Float32BufferAttribute(laid.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(laid.nor, v => Math.round(v * 127)), 3, true)); g.setAttribute('aSt', new THREE.Float32BufferAttribute(laid.aux, 4)); g.setIndex(laid.idx)
	const m = mat ||= stone(), mesh = new THREE.Mesh(g, m)
	mesh.name = name; mesh.castShadow = mesh.receiveShadow = true
	terrainMode(mesh, 'off'); surfaceKind(m, 'pave')
	return mesh
}
