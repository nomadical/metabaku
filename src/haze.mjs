// The air. Three.js' fog is one flat colour, equally thick everywhere and measured straight ahead. Here it lies low,
// over the sea and the streets, and thins out with height, so hills and towers stand clear of it; its colour is the
// horizon's on that side of the sky (toon.mjs paints the sky with the same HORIZON), so far houses melt into the sky
// behind them; it lights up towards the sun; and at night it carries the city's own glow.
// Every material with fog goes through three's four fog chunks: patched here, like the lamps' light (lampLight.mjs).
// How far one sees stays the real weather's (scene.fog.density, weather.mjs).
// ?haze=flat: three's own fog, to compare
import * as THREE from 'three'
import { HORIZON } from './toon.mjs?v=8'

export const HAZE = !/[?&]haze=flat\b/.test(globalThis.location?.search || '')
export const LAYER = 260 // m: the haze is e times thinner every so many metres up

// to the sun x, y, z, how much of its glow | the colour away from the sun, how clear the day is | towards it, 1 / where a shortened view ends (0: not shortened) | the city's glow at night, -
const nums = new Float32Array(16)

// how thick the air is on average along a straight line between two heights, 1 at sea level (exact for air thinning
// exponentially). The shader has the same sum
export function thickness(y0, y1) {
	const a = Math.max(y0, 0) / LAYER, b = Math.max(y1, 0) / LAYER, d = b - a
	return Math.abs(d) < 1e-3 ? Math.exp(-0.5 * (a + b)) : (Math.exp(-a) - Math.exp(-b)) / d
}
// what share of a thing `dist` metres away the haze covers
// (on a clear day there is more of it than there really is, so that one street stands off from the next; the thicker the
// real fog, the less is added)
export const clearness = density => Math.exp(-Math.max(density - 0.00009, 0) / 0.0003)
const SQ = [0.7, 0.5], LIN = [0.25, 0.65], ALOFT = 0.25 // of the distance squared and the distance: always, on a clear day; what of it stays high up
export function cover(density, dist, y0, y1) {
	const t = density * dist, c = clearness(density)
	return 1 - Math.exp(-(t * t * (SQ[0] + SQ[1] * c) + t * (LIN[0] + LIN[1] * c)) * (ALOFT + (1 - ALOFT) * thickness(y0, y1)))
}

// Where the page cuts the view short, on a slow computer (cutView in index.html), what is near the end fades into the
// air's colour; nearer than that all stays as clear as it is. Thicker air all the way instead was a veil over the whole
// city, a thick orange one at sunset. 0 .. 1 at `dist` metres; the shader has the same
const END = [0.5, 0.95]
export const ending = (dist, far) => step(dist / far, ...END)

// the city's glow at night, seen from `eye` along `dir`: a low dome of light, all round from inside the city, over it
// from out at sea or on the hills. The night sky (cityGlow) and the haze below it take the same
const GLOW_GLSL = `vec3 hzGlow(vec3 dir, vec2 eye, vec3 c) {
	float far = length(eye), side = 0.5 + 0.5 * dot(normalize(dir.xz + 1e-5), -eye / max(far, 1.0));
	float a = mix(1.0, side * side * side, smoothstep(2500.0, 9000.0, far)), y = max(dir.y, 0.0);
	return c * a * (0.75 * exp(-y * 14.0) + 0.25 * exp(-y * 3.5)) * mix(vec3(0.42, 0.55, 1.9), vec3(1.0), exp(-y * 7.0));
}`

export function installHaze() {
	if (!HAZE) return
	const C = THREE.ShaderChunk, f = x => x.toFixed(3), F = (name, at, by) => {
		if (!C[name].includes(at)) throw new Error(`haze: ${name} has changed`)
		C[name] = C[name].replace(at, by)
	}
	F('fog_pars_vertex', 'varying float vFogDepth;', 'varying vec3 vHaze;')
	F('fog_vertex', 'vFogDepth = - mvPosition.z;', 'vHaze = (vec4(mvPosition.xyz, 0.0) * viewMatrix).xyz;') // from the eye, in the world's directions
	F('fog_pars_fragment', 'varying float vFogDepth;', 'varying vec3 vHaze; uniform vec4 uHaze[4];')
	F('fog_pars_fragment', '#ifdef FOG_EXP2', GLOW_GLSL + '\n	#ifdef FOG_EXP2')
	// (three's other kind of fog, between two distances, stays as it was: the metro's tunnels)
	C.fog_fragment = `#if defined(USE_FOG) && !defined(FOG_EXP2)
	gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, length(vHaze)));
#elif defined(USE_FOG)
	{
		float hzD = length(vHaze), hzT = fogDensity * hzD;
		vec3 hzR = vHaze / max(hzD, 1e-3);
		float hzA = max(cameraPosition.y, 0.0) / ${LAYER.toFixed(1)}, hzB = max(cameraPosition.y + vHaze.y, 0.0) / ${LAYER.toFixed(1)}, hzU = hzB - hzA;
		float hzK = abs(hzU) < 1e-3 ? exp(-0.5 * (hzA + hzB)) : (exp(-hzA) - exp(-hzB)) / hzU;
		float hzF = 1.0 - exp(-(hzT * hzT * (${f(SQ[0])} + ${f(SQ[1])} * uHaze[1].w) + hzT * (${f(LIN[0])} + ${f(LIN[1])} * uHaze[1].w)) * (${f(ALOFT)} + ${f(1 - ALOFT)} * hzK));
		float hzS = 0.5 + 0.5 * dot(normalize(hzR.xz + 1e-5), normalize(uHaze[0].xz + 1e-5));
		hzF = max(hzF, smoothstep(${f(END[0])}, ${f(END[1])}, hzD * uHaze[2].w));
		vec3 hzC = mix(uHaze[1].rgb, uHaze[2].rgb, hzS * hzS);
		float hzG = max(dot(hzR, uHaze[0].xyz), 0.0);
		hzC += vec3(1.0, 0.75, 0.45) * (0.16 * pow(hzG, 8.0) * uHaze[0].w); // the sky's own glow round the sun
		hzC += hzGlow(hzR, cameraPosition.xz, uHaze[3].rgb);
		gl_FragColor.rgb = mix(gl_FragColor.rgb, hzC, hzF);
	}
#endif`
	for (const lib of Object.values(THREE.ShaderLib)) if (lib.fragmentShader.includes('fog_fragment')) lib.uniforms.uHaze = { value: nums } // kept by reference (lampLight.mjs says why)
}

// the same glow on the night sky itself, behind everything: nothing drawn by day
export function cityGlow() {
	const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.ShaderMaterial({
		uniforms: { uHaze: { value: nums } }, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
		vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 40000.0, 1.0); }',
		fragmentShader: `uniform vec4 uHaze[4]; varying vec3 vD; ${GLOW_GLSL}
			void main() { gl_FragColor = vec4(hzGlow(normalize(vD), cameraPosition.xz, uHaze[3].rgb), 1.0); }`,
	}))
	m.name = 'city glow'; m.frustumCulled = false; m.renderOrder = -1
	return Object.assign(m, { visible: false, update: () => { m.visible = HAZE && nums[12] > 0.001 } })
}

const A = new THREE.Color(), B = new THREE.Color(), H = new THREE.Color(), GLOW = new THREE.Color(0.115, 0.07, 0.036)
const step = (x, a, b) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t) }

// each frame, after the sun and the weather. dir: to the sun; dark 0..1; cloud 0..1; fog: scene.fog, whose colour is
// what the air takes in full night and, partly, under cloud
// end: where a shortened view ends, m
export function updateHaze({ dir, dark, cloud = 0, fog, hemi, hemiSky, end = Infinity }) {
	if (!HAZE) return
	const low = 1 - step(dir.y, 0.02, 0.34), up = step(dir.y, -0.1, 0.05) // the sky's own steps (paintSky)
	A.setRGB(...HORIZON.day).lerp(H.setRGB(...HORIZON.away), low)
	B.setRGB(...HORIZON.day).lerp(H.setRGB(...HORIZON.sun), low)
	// a grey sky has no warm side
	const grey = 0.85 * cloud
	A.lerp(fog.color, grey); B.lerp(fog.color, grey)
	const night = Math.max(dark * dark, 1 - up)
	A.lerp(fog.color, night); B.lerp(fog.color, night)
	nums.set([dir.x, dir.y, dir.z, (1 - night) * (1 - grey), A.r, A.g, A.b, clearness(fog.density) * Math.min(1, 0.86 / Math.max(A.r, A.g, A.b)), B.r, B.g, B.b, 1 / end, GLOW.r * dark, GLOW.g * dark, GLOW.b * dark, 0])
	// (a horizon painted very bright veils more than a blue one: less is added then)
	// shade is lit by the sky: violet when the sun is low, as the side of the sky away from it is
	if (hemi) { const k = 0.45 * low * (1 - night) * (1 - grey), m = Math.max(A.r, A.g, A.b, 1e-3); hemi.color.copy(hemiSky).lerp(H.copy(A).multiplyScalar(1 / m), k) }
}
