// How the city is lit and coloured. Plain daylight, unless asked for ?look=90s: Baku as it is remembered from the 1990s, on a warm evening or an old photograph.
// Honey light, butter-coloured haze under a faded turquoise sky, brown shade in place of blue, amber bulbs in the
// windows, soft-edged cartoon shading with brown ink lines round things. Only light and colour: where the sun is, the
// weather and the hour stay the real ones.
import * as THREE from 'three'

export const COZY = /[?&]look=90s\b/.test(globalThis.location?.search || '')

const PLAIN_LOOK = {
	// shade by day: sky light a little blue, and as much again thrown back warm by streets and walls of sandstone
	hemiSky: 0xdfe3f2, hemiGround: 0x94795a, ambient: 0x4a5a70, ambientDay: 0.06, ambientNight: 0.85,
	nightSky: 0x0a1533, fogDay: 0xa3c3e2, fogLow: 0xa3c3e2, fogDusk: 0x0c1633, fogNight: 0x0c1633, dusk: [0, -4.5], ground: 0x978a6e, groundNight: 0x0a0f15, road: 0x66615a, pave: 0x9a9284,
	sun: day => [0.09 + day * 0.04, 0.6, 0.55 + day * 0.35], sea: [0.56, 0.6], seaNight: [0.012, 0.035, 0.065],
	exposure: [0.78, 0.85], grade: [1, 0.35], bloom: 0.65,
}
const COZY_LOOK = {
	hemiSky: 0xf3dfc6, hemiGround: 0x9a7650, ambient: 0x6b5068, ambientDay: 0.1, ambientNight: 0.8,
	nightSky: 0x15163a, fogDay: 0xf6e8c8, fogLow: 0xf2bb80, fogDusk: 0xa05c44, fogNight: 0x241a38, dusk: [3, -5], ground: 0xa88f62, groundNight: 0x120d10, road: 0x57483c, pave: 0xa08c6e,
	sun: day => [0.085 + day * 0.035, 0.85, 0.56 + day * 0.24], sea: [0.485, 0.42], seaNight: [0.014, 0.026, 0.05],
	exposure: [0.98, 1], grade: [1, 0.85], bloom: 0.8,
}
export const LOOK = COZY ? COZY_LOOK : PLAIN_LOOK

// light in soft steps, as a painter of cartoons lays it: lit, half-lit, turned away. Three.js' standard materials all
// go through this chunk. Call before the first render
export function installCelShading() {
	if (!COZY) return
	const at = 'vec3 irradiance = dotNL * directLight.color;', C = THREE.ShaderChunk
	if (!C.lights_physical_pars_fragment.includes(at)) throw new Error('look: lights_physical_pars_fragment has changed')
	C.lights_physical_pars_fragment = C.lights_physical_pars_fragment.replace(at, `float celNL = 0.3 * smoothstep(0.0, 0.1, dotNL) + 0.35 * smoothstep(0.26, 0.4, dotNL) + 0.35 * smoothstep(0.6, 0.78, dotNL);
	vec3 irradiance = mix(dotNL, celNL, 0.6) * directLight.color;`)
}

// Ink lines, drawn by the last pass from the depth of the scene. With a reversed depth buffer the depth is near / z, and
// 1 / z runs straight across any flat surface on the screen: where it bends there is a corner or the edge of something.
// (The logarithmic one, on browsers without EXT_clip_control, has no such luck: no lines there.)
export function inkLines(composer, outputPass, camera, reversed) {
	const u = { value: 0 }
	if (!COZY || !reversed) return u
	const rt = composer.readBuffer, m = outputPass.material, read = 'gl_FragColor = texture2D( tDiffuse, vUv );'
	if (!m.fragmentShader.includes(read)) throw new Error('look: OutputPass has changed')
	rt.depthTexture = new THREE.DepthTexture(rt.width, rt.height, THREE.FloatType)
	const px = { value: new THREE.Vector2() }
	Object.assign(m.uniforms, { tInk: { value: rt.depthTexture }, uInk: u, uInkPx: px, uInkNear: { value: camera.near } })
	m.fragmentShader = m.fragmentShader.replace('uniform sampler2D tDiffuse', 'uniform highp sampler2D tInk; uniform float uInk, uInkNear; uniform vec2 uInkPx;\n		uniform sampler2D tDiffuse')
		.replace(read, read + `
			float ink = 0.0;
			if (uInk > 0.0) {
				float d0 = texture2D(tInk, vUv).r, z = uInkNear / max(d0, 1e-7);
				if (z < 1400.0) {
					float dx = texture2D(tInk, vUv + vec2(uInkPx.x, 0.0)).r + texture2D(tInk, vUv - vec2(uInkPx.x, 0.0)).r - 2.0 * d0;
					float dy = texture2D(tInk, vUv + vec2(0.0, uInkPx.y)).r + texture2D(tInk, vUv - vec2(0.0, uInkPx.y)).r - 2.0 * d0;
					float bend = max(-dx, -dy) / d0; // only the near side of an edge gets the line
					ink = smoothstep(0.04, 0.22, bend) * (1.0 - smoothstep(250.0, 1400.0, z)) * uInk;
				}
			}`)
		// over the finished colours: a warm brown, never black
		.replace(/\}\s*$/, '	gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.36, 0.25, 0.2), ink);\n		}')
	const render = outputPass.render
	// a line is a point and a bit wide whatever the screen's pixels
	outputPass.render = function (renderer, ...a) { const k = Math.max(1, renderer.getPixelRatio() * 0.75); px.value.set(k / rt.width, k / rt.height); m.uniforms.uInkNear.value = camera.near; render.call(this, renderer, ...a) }
	return u
}
