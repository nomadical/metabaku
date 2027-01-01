// Wet and snowy surfaces. Like the terrain (terrain.mjs) this patches three.js' shared chunks, so every standard
// material follows: rain darkens and glosses what faces up, puddles gather on streets, paving and bare ground, snow
// settles on ground, roofs and trees. A material says what it is with surfaceKind():
//   'road' (kerbside puddles, snow worn off by wheels), 'pave', 'soft' (earth, grass: soaks, no gloss),
//   'off' (water, people, indoors); without one it is an object: wet and snowed on, no puddles.
// The numbers sit in one Float32Array: three clones the library's uniforms per material, but keeps a typed
// array by reference, so writing to it here reaches every material.
import * as THREE from 'three'
import { wear } from './surfaceScan.mjs?v=2'

const wx = new Float32Array(12) // wet, puddle, snow, rain | sky r, g, b, time | snow r, g, b, -
export const wxUniform = { value: wx }

export const WX_NOISE = `
float wxH(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float wxN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
	return mix(mix(wxH(i), wxH(i + vec2(1.0, 0.0)), f.x), mix(wxH(i + vec2(0.0, 1.0)), wxH(i + vec2(1.0, 1.0)), f.x), f.y); }
// 0..1, where water stands first (1) and last (0)
float wxLow(vec2 p) { return 0.55 * wxN(p / 4.3) + 0.3 * wxN(p / 1.3 + 11.3) + 0.15 * wxN(p / 0.45 + 5.1); }
`
const PARS = `
#ifndef WX_OFF
uniform vec4 uWx[3];
${WX_NOISE}
// slope of the rings raindrops make: one drop at a time in each 0.5 m cell
vec2 wxRings(vec2 p, float t) {
	vec2 g = vec2(0.0);
	for (int k = 0; k < 2; k++) {
		vec2 q = p * 2.0 + float(k) * 7.37, c = floor(q);
		float r = wxH(c + float(k) * 31.0), a = fract(t * 1.3 + r), n = floor(t * 1.3 + r);
		vec2 d = q - c - 0.3 - 0.4 * vec2(wxH(c + n), wxH(c - n + 5.0));
		float l = length(d) + 1e-4, w = l - a * 0.45;
		g += d / l * sin(w * 45.0) * smoothstep(0.09, 0.0, abs(w)) * (1.0 - a);
	}
	return g;
}
#endif
`
const BODY = `
#ifndef WX_OFF
if (uWx[0].x + uWx[0].y + uWx[0].z > 0.002) {
	vec3 wxNrm = (vec4(normal, 0.0) * viewMatrix).xyz;
	vec3 wxP = cameraPosition + (vec4(-vViewPosition, 0.0) * viewMatrix).xyz;
	float wxD = length(vViewPosition), wxUp = smoothstep(0.35, 0.85, wxNrm.y);
	float wxFar = smoothstep(500.0, 1800.0, wxD); // past this the patches are under a pixel: their average instead
	float wet = uWx[0].x * mix(0.35, 1.0, wxUp), pud = 0.0, snowK = 1.0;
	#if defined(WX_ROAD) || defined(WX_PAVE) || defined(WX_SOFT)
	if (uWx[0].y > 0.0) {
		float low = mix(wxLow(wxP.xz), 0.5, wxFar);
		#ifdef WX_ROAD
		low += 0.22 * smoothstep(0.72, 1.0, abs(vRd.y) / vRd.z) - 0.05; // streets are cambered: water runs to the kerb
		#endif
		#ifdef WX_SOFT
		low -= 0.12;
		#endif
		float edge = 0.86 - 0.32 * uWx[0].y;
		pud = smoothstep(edge, edge + mix(0.16, 0.4, wxFar), low) * wxUp * smoothstep(0.0, 0.15, uWx[0].y);
	}
	#endif
	#ifdef WX_ROAD
	{ // snow is worn off the wheel tracks first
		float lw = 2.0 * vRd.z / max(vRx.y, 1.0), inLane = abs(fract((vRd.y + vRd.z) / lw) - 0.5) * 2.0;
		float track = smoothstep(0.2, 0.4, inLane) * (1.0 - smoothstep(0.65, 0.85, inLane)) * step(-0.5, vRx.w);
		snowK = mix(0.85, 0.4, track);
	}
	#endif
	float snow = 0.0;
	if (uWx[0].z > 0.0) {
		float n = mix(wxLow(wxP.xz * 0.6 + 40.0), 0.5, wxFar), a = uWx[0].z;
		snow = smoothstep(0.95 - 1.15 * a, 1.2 - 1.15 * a, n) * smoothstep(0.45, 0.75, wxNrm.y) * snowK;
	}
	#ifdef WX_SOAK
	pud *= 1.0 - 0.75 * WX_SOAK; // a material of several kinds says (0..1) where it is earth, which drinks the water
	#endif
	pud *= 1.0 - snow; wet = max(wet, pud);
	// water in the pores: darker, a little more saturated
	#ifdef WX_SOFT
	diffuseColor.rgb *= mix(1.0, 0.62, wet);
	float gloss = pud;
	#else
	diffuseColor.rgb *= mix(1.0, 0.58, wet * (1.0 - 0.6 * metalnessFactor));
	float gloss = max(pud, 0.3 * wet * wxUp);
	#ifdef WX_SOAK
	gloss = mix(gloss, pud, WX_SOAK);
	#endif
	#endif
	diffuseColor.rgb *= 1.0 - 0.35 * pud;
	float wxSheen = wet * wxUp * step(0.001, gloss);
	#ifdef WX_SOAK
	wxSheen *= 1.0 - WX_SOAK;
	#endif
	roughnessFactor = mix(roughnessFactor, min(roughnessFactor, 0.32), wxSheen);
	roughnessFactor = mix(roughnessFactor, 0.05, pud);
	if (pud > 0.01 && uWx[0].w > 0.0 && wxD < 90.0) {
		vec2 g = wxRings(wxP.xz, uWx[1].w) * 0.35 * uWx[0].w * pud * (1.0 - smoothstep(30.0, 90.0, wxD));
		wxNrm = normalize(wxNrm - vec3(g.x, 0.0, g.y));
		normal = normalize((viewMatrix * vec4(wxNrm, 0.0)).xyz);
	}
	// the sky in it: the clouds are not in the environment map, and at night there is none
	float fres = 0.02 + 0.98 * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 5.0);
	totalEmissiveRadiance += uWx[1].rgb * fres * gloss * (1.0 - snow) * wxUp; // buildings hide part of it
	diffuseColor.rgb = mix(diffuseColor.rgb, uWx[2].rgb, snow);
	roughnessFactor = mix(roughnessFactor, 0.9, snow);
	metalnessFactor *= 1.0 - snow;
}
#endif
`

// call before the first render
export function installSurfaceWeather() {
	const C = THREE.ShaderChunk
	C.lights_physical_pars_fragment = PARS + C.lights_physical_pars_fragment
	C.lights_physical_fragment = BODY + C.lights_physical_fragment
	for (const lib of Object.values(THREE.ShaderLib)) if (lib.fragmentShader.includes('lights_physical_fragment')) lib.uniforms.uWx = wxUniform
}

// a material, or everything under an object
export function surfaceKind(o, kind) {
	const def = 'WX_' + kind.toUpperCase(), ground = kind === 'road' || kind === 'pave' || kind === 'soft'
	const set = m => { m.defines = { ...m.defines, [def]: '' }; m.needsUpdate = true; if (ground) wear(m) }
	if (o.isMaterial) set(o)
	else o.traverse(x => { if (x.material) for (const m of Array.isArray(x.material) ? x.material : [x.material]) set(m) })
	return o
}

// every frame: s = { wet, puddle, snow, rain } 0..1, sky = the colour overhead, night 0..1
export function setSurfaceWeather(s, sky, night, time) {
	wx[0] = s.wet; wx[1] = s.puddle; wx[2] = s.snow; wx[3] = s.rain
	wx[4] = sky.r; wx[5] = sky.g; wx[6] = sky.b; wx[7] = time % 1000
	const k = 1 - 0.5 * night // dimmed at night like the ground's own colours (updateSun), but less: snow shows
	wx[8] = 0.78 * k; wx[9] = 0.81 * k; wx[10] = 0.86 * k
}

// Street and park lamps mirrored in wet ground: on each a streak lying where the lamp's reflection falls between
// it and the camera, drawn out along the line of sight as rough wet asphalt does. spots: [x, height over the ground, z,
// r, g, b, strength]; drawn only on wet nights, within ~1.5 km.
export function buildLampStreaks(spots, terrainUniforms) {
	const n = spots.length, at = new Float32Array(n * 4), col = new Float32Array(n * 3)
	spots.forEach(([x, h, z, r, g, b, k], i) => { at.set([x, h, z, k], i * 4); col.set([r, g, b], i * 3) })
	const geo = new THREE.InstancedBufferGeometry()
	geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3))
	geo.setIndex([0, 1, 2, 0, 2, 3])
	geo.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4))
	geo.setAttribute('aCol', new THREE.InstancedBufferAttribute(col, 3))
	const uK = { value: 0 }
	const mat = new THREE.ShaderMaterial({
		uniforms: { ...terrainUniforms, uWx: wxUniform, uK },
		vertexShader: `
			#include <common>
			#include <logdepthbuf_pars_vertex>
			attribute vec4 aAt; attribute vec3 aCol;
			varying vec2 vQ, vW; varying vec3 vC;
			void main() {
				vec2 to = cameraPosition.xz - aAt.xz; float D = length(to);
				gl_Position = vec4(0.0, 0.0, 2.0, 0.0); vQ = vW = vec2(0.0); vC = vec3(0.0);
				if (D > 1500.0) return; // no area: nothing drawn
				to /= max(D, 0.01);
				float hc = cameraPosition.y - terrainH(aAt.xz);
				if (hc < 0.3) return;
				float d = D * aAt.y / (aAt.y + hc); // from the lamp's foot to its reflection
				float near = 1.0 - smoothstep(30.0, 75.0, d); // further off a house is likely to stand in between
				if (near <= 0.0) return;
				float sinE = (aAt.y + hc) / length(vec2(D, aAt.y + hc)); // how steeply the ray meets the road
				float len = min(1.2 + 0.3 * min(d, D - d) / max(sinE, 0.08) * 0.25, 16.0), wid = 0.7 + 0.0022 * (D - d);
				vec2 p = aAt.xz + to * (d + position.z * len) + vec2(-to.y, to.x) * position.x * wid;
				vQ = position.xz; vW = p;
				vC = aCol * aAt.w * near * (1.0 - smoothstep(700.0, 1500.0, D)) * (0.05 + 0.95 * pow(1.0 - sinE, 3.0));
				vec4 mvPosition = viewMatrix * vec4(p.x, terrainH(p) + 0.35, p.y, 1.0);
				gl_Position = projectionMatrix * mvPosition;
				#include <logdepthbuf_vertex>
			}`,
		fragmentShader: `
			#include <common>
			#include <logdepthbuf_pars_fragment>
			uniform vec4 uWx[3]; uniform float uK;
			varying vec2 vQ, vW; varying vec3 vC;
			${WX_NOISE}
			void main() {
				#include <logdepthbuf_fragment>
				float across = exp(-5.0 * vQ.x * vQ.x) - 0.0067, along = 1.0 - vQ.y * vQ.y;
				float broken = mix(0.45, 1.5, smoothstep(0.35, 0.75, wxLow(vW))); // brighter where water stands
				gl_FragColor = vec4(vC * max(across, 0.0) * along * along * broken * uK, 1.0);
			}`,
		transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
	})
	const mesh = new THREE.Mesh(geo, mat)
	geo.instanceCount = n
	mesh.frustumCulled = false
	mesh.renderOrder = 1
	mesh.visible = false
	return { mesh, update(night) { uK.value = night * wx[0] * (1 - 0.8 * wx[2]); mesh.visible = uK.value > 0.02 } }
}
