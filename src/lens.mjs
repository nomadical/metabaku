// The camera's glass and film, drawn by the last pass: the sun's glare with a wide streak through it, rays between the
// houses, a few rings of light across the lens, streaks from the lamps at night, and grain. The sun counts as seen where
// the depth picture shows open sky, so it goes out behind a house. Needs inkLines (look.mjs) before it, whose depth
// picture it reads; without that (the plain look, no reversed depth) there is none of this.
import * as THREE from 'three'

const RAYS = 14

export function lens(outputPass, camera, { rays = true } = {}) {
	const m = outputPass.material, read = 'gl_FragColor = texture2D( tDiffuse, vUv );', off = { update() {} }
	if (!m.uniforms.tInk) return off
	if (!m.fragmentShader.includes(read) || !m.vertexShader.includes('vUv = uv;')) throw new Error('lens: OutputPass has changed')
	const at = { value: new THREE.Vector4(0.5, 0.5, 0, 1) }, rgb = { value: new THREE.Color() }, film = { value: 0 }, seed = { value: 0 }, grain = { value: 0.02 }
	Object.assign(m.uniforms, { uLensAt: at, uLensRgb: rgb, uFilm: film, uSeed: seed, uGrain: grain })
	// how much of the sun shows: asked once for the whole picture, at its three corners' cost
	m.vertexShader = m.vertexShader.replace('void main() {', `uniform highp sampler2D tInk; uniform float uInkNear; uniform vec4 uLensAt; varying float vSeen;
		void main() {
			vSeen = 0.0;
			if (uLensAt.z > 0.0) for (int i = 0; i < 16; i++) {
				float a = float(i) * 2.4, r = sqrt((float(i) + 0.5) / 16.0) * 0.014;
				vec2 p = uLensAt.xy + vec2(cos(a) / uLensAt.w, sin(a)) * r;
				if (p == clamp(p, 0.0, 1.0)) vSeen += step(texture2D(tInk, p).r, uInkNear / 9000.0) / 16.0;
			}`)
	m.fragmentShader = m.fragmentShader.replace('uniform sampler2D tDiffuse', 'uniform vec4 uLensAt; uniform vec3 uLensRgb; uniform float uFilm, uSeed, uGrain; varying float vSeen;\n		uniform sampler2D tDiffuse')
		.replace(read, read + `
			if (uLensAt.z > 0.0) {
				vec2 wide = vec2(uLensAt.w, 1.0), q = (vUv - uLensAt.xy) * wide;
				float r = length(q), s = uLensAt.z;
				vec3 light = uLensRgb * vSeen * s * (0.13 * exp(-r * 2.6) + 0.55 * exp(-r * 20.0));
				light += vec3(1.0, 0.72, 0.5) * vSeen * s * (0.22 + 0.3 * uFilm) * exp(-abs(q.y) * 170.0) * exp(-abs(q.x) * 2.4);
				vec2 across = 0.5 - uLensAt.xy; // the rings lie on the line from the sun through the middle
				for (int i = 0; i < 4; i++) {
					float k = i == 0 ? 0.7 : i == 1 ? 1.35 : i == 2 ? 1.75 : 2.3, size = i == 0 ? 0.03 : i == 1 ? 0.055 : i == 2 ? 0.022 : 0.12;
					float d = length((vUv - uLensAt.xy - across * k) * wide) / size;
					light += (i == 1 ? vec3(0.4, 1.0, 0.8) : i == 3 ? vec3(1.0, 0.5, 0.25) : vec3(1.0, 0.8, 0.45)) * vSeen * s * 0.045 * (1.0 - smoothstep(0.85, 1.0, d)) * (0.35 + 0.65 * d * d);
				}
				${rays ? `float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), sum = 0.0;
				for (int i = 0; i < ${RAYS}; i++) {
					vec2 p = mix(vUv, uLensAt.xy, (float(i) + jit) / ${RAYS}.0 * 0.92);
					float open = p == clamp(p, 0.0, 1.0) ? step(texture2D(tInk, p).r, uInkNear / 9000.0) : 0.6;
					sum += open * exp(-length((p - uLensAt.xy) * wide) * 5.0);
				}
				light += uLensRgb * s * 0.34 * sum / ${RAYS}.0 * exp(-r * 1.1);` : ''}
				gl_FragColor.rgb += light;
			}
			if (uGlow > 0.0) for (int i = 1; i < 6; i++) { // lamps draw out sideways, as in a wide-screen film's lens
				vec2 o = vec2(float(i) * 0.011, 0.0);
				gl_FragColor.rgb += (texture2D(tGlow, vUv + o).rgb + texture2D(tGlow, vUv - o).rgb) * vec3(0.95, 0.82, 1.0) * (0.05 + 0.1 * uFilm) * exp(-float(i) * 0.45);
			}`)
		.replace(/\}\s*$/, `	float gr = fract(sin(dot(gl_FragCoord.xy + uSeed * 91.7, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
			gl_FragColor.rgb += gr * uGrain * (1.0 - 0.6 * dot(gl_FragColor.rgb, vec3(0.3, 0.6, 0.1)));
		}`)
	const v = new THREE.Vector3(), fwd = new THREE.Vector3(), still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, render = outputPass.render
	// the depth picture is measured from the camera's own near plane, which is another one on foot
	outputPass.render = function (...a) { m.uniforms.uInkNear.value = camera.near; render.apply(this, a) }
	return {
		// sunDir: to the sun (not the moon); cloud 0..1; wide 0..1: how far film mode's bars are in
		update({ sunDir, cloud = 0, wide = 0, time = 0 }) {
			const deg = Math.asin(Math.max(-1, Math.min(1, sunDir.y))) * 180 / Math.PI
			film.value = wide; grain.value = 0.022 + 0.018 * wide; seed.value = still ? 0 : Math.floor(time * 24) % 97 // 24 pictures a second
			camera.getWorldDirection(fwd)
			const ahead = fwd.dot(sunDir)
			let s = deg > -1.5 && ahead > 0.1 ? Math.min(1, (deg + 1.5) / 2.5) * (1 - 0.92 * cloud) : 0
			if (s > 0) {
				v.copy(sunDir).multiplyScalar(5000).add(camera.position).project(camera)
				const out = Math.max(Math.abs(v.x), Math.abs(v.y)) - 1 // past the picture's edge
				s *= Math.max(0, 1 - Math.max(0, out) / 0.6)
				at.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, s, camera.aspect)
				const low = 1 - Math.min(1, Math.max(0, deg / 30)) // white high up, orange low
				rgb.value.setRGB(1, 0.86 - 0.32 * low, 0.66 - 0.46 * low).multiplyScalar(0.7 + 0.6 * low)
			}
			at.value.z = s
		},
		get seen() { return at.value },
	}
}
