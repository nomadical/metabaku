// The cartoon look, shared by trees, people, cars and clouds: rounded low-poly lumps with their light painted in
// (dark underneath, sunny on top), a soft rim against the light, everything green swaying in the real wind, and a
// last colour pass (stronger colours, cool shadows, warm lights).
import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { COZY } from './look.mjs?v=2'

// uSway: 0 still air .. about 1.5 in a storm; both set every frame by the page
export const toonU = { uToon: { value: 0 }, uSway: { value: 0.5 } }

const hash3 = (x, y, z) => { const v = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return v - Math.floor(v) }

// a geometry down to indexed positions with one colour a vertex: c, or c(x, y, z). bark: 1 keeps that colour as it is,
// 0 lets the instance's (the leaves') tint it (swaying's shader)
export function tinted(g, c, bark = 0) {
	g.deleteAttribute('uv'); g.deleteAttribute('normal')
	g = mergeVertices(g, 1e-4)
	const p = g.attributes.position, a = new Float32Array(p.count * 3)
	for (let i = 0; i < p.count; i++) a.set(typeof c === 'function' ? c(p.getX(i), p.getY(i), p.getZ(i)) : c, i * 3)
	g.setAttribute('color', new THREE.BufferAttribute(a, 3))
	g.setAttribute('bark', new THREE.BufferAttribute(new Float32Array(p.count).fill(bark), 1))
	return g
}
// a lump: a ball of 80 faces (detail 0: of 20, for phones), its corners pushed in and out a little (the same every time for the same place)
export function lump(r, ry, x, y, z, c, rough = 0.16, bark = 0, detail = 1) {
	const g = tinted(new THREE.IcosahedronGeometry(1, detail), [1, 1, 1], bark), p = g.attributes.position
	for (let i = 0; i < p.count; i++) {
		const k = 1 - rough / 2 + rough * hash3(p.getX(i) + x * 3.1, p.getY(i) + y * 5.3, p.getZ(i) + z * 7.7)
		p.setXYZ(i, x + p.getX(i) * r * k, y + p.getY(i) * ry * k, z + p.getZ(i) * r * k)
	}
	const a = g.attributes.color
	for (let i = 0; i < p.count; i++) a.setXYZ(i, ...(typeof c === 'function' ? c(p.getX(i), p.getY(i), p.getZ(i)) : c))
	return g
}
// a crown's painted light between heights y0 and y1: bluish and dark below, yellowish and bright on top
export const crownLight = (y0, y1) => (x, y) => {
	const t = Math.min(Math.max((y - y0) / (y1 - y0), 0), 1), k = t * t * (3 - 2 * t)
	return [0.56 + 0.72 * k, 0.6 + 0.64 * k, 0.74 + 0.16 * k]
}

// light catching the edges that face away from the eye, in the colour of the sun (none at night)
const RIM = k => `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
	reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * ${k.toFixed(2)} * pow(1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0), 3.0);
#endif`
export const rim = (sh, k = 0.18) => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', RIM(k)) }

// instanced trees (1 m tall, crown radius 1 m) bend from the foot, each at its own moment, with the leaves fluttering
export function swaying(mat, k = 1) {
	mat.onBeforeCompile = sh => {
		Object.assign(sh.uniforms, toonU)
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uToon, uSway; attribute float bark;')
			.replace('#include <color_vertex>', `#include <color_vertex>
#ifdef USE_INSTANCING_COLOR
	vColor.rgb = color.rgb * mix(instanceColor.rgb, vec3(1.0), bark);
#endif`)
			.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
	{
		float ph = dot(instanceMatrix[3].xz, vec2(0.071, 0.053)), b = position.y * position.y * uSway * ${k.toFixed(2)};
		transformed.x += b * (0.055 * sin(uToon * 1.35 + ph) + 0.02 * sin(uToon * 3.7 + ph * 2.0 + position.z * 5.0));
		transformed.z += b * (0.04 * sin(uToon * 1.1 + ph * 1.3 + 1.7) + 0.02 * sin(uToon * 4.1 + ph + position.x * 5.0));
		transformed.y *= 1.0 + 0.015 * uSway * sin(uToon * 1.35 + ph + 0.8);
	}
#endif`)
		rim(sh, 0.16)
	}
	mat.customProgramCacheKey = () => 'toon-sway' + k
	return mat
}

// the last pass: after tone mapping. uGrade 0 leaves the picture as it was
export function grade(outputPass) {
	const u = { value: 1 }, m = outputPass.material
	m.uniforms.uGrade = u
	const at = m.fragmentShader.lastIndexOf('}')
	m.fragmentShader = (m.fragmentShader.slice(0, at) + `
` + (COZY ? `			// a film of the city: orange where light falls and a little green-blue in the dark, deep shade, the corners darker
			vec3 g = clamp(gl_FragColor.rgb, 0.0, 1.0);
			float l = dot(g, vec3(0.2126, 0.7152, 0.0722)), sat = max(g.r, max(g.g, g.b)) - min(g.r, min(g.g, g.b));
			g = l + (g - l) * (1.0 + 0.42 * (1.0 - sat));
			g *= mix(vec3(0.94, 0.99, 1.0), vec3(1.09, 1.0, 0.84), smoothstep(0.12, 0.7, l));
			g = mix(g, g * g * (3.0 - 2.0 * g), 0.5);
			g = vec3(0.022, 0.024, 0.028) + g * vec3(0.98, 0.965, 0.93);
			vec2 e = vUv - 0.5;
			g *= 1.0 - 0.55 * pow(dot(e, e) * 1.6, 1.4);
` : `			vec3 g = clamp(gl_FragColor.rgb, 0.0, 1.0);
			float l = dot(g, vec3(0.2126, 0.7152, 0.0722)), sat = max(g.r, max(g.g, g.b)) - min(g.r, min(g.g, g.b));
			g = l + (g - l) * (1.0 + 0.4 * (1.0 - sat)); // dull colours gain most, bright ones hardly
			g = mix(g, g * g * (3.0 - 2.0 * g), 0.1);
			g += mix(vec3(0.004, 0.004, 0.022), vec3(0.028, 0.012, -0.018), smoothstep(0.1, 0.85, l)) * smoothstep(0.0, 0.12, l);
`) + `			gl_FragColor.rgb = mix(gl_FragColor.rgb, clamp(g, 0.0, 1.0), uGrade);
		}`).replace('uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse; uniform float uGrade;')
	return u
}

// the sky at the horizon: by day; with the sun low, on the side away from it and on its own (linear). The haze
// (haze.mjs) takes the same colours, so that what is far off fades into the sky behind it
export const HORIZON = COZY ? { day: [1.5, 1.3, 0.92], away: [0.72, 0.42, 0.4], sun: [1.25, 0.56, 0.16] }
	: { day: [0.42, 0.66, 0.86], away: [0.46, 0.36, 0.5], sun: [1.05, 0.46, 0.17] } // ?look=plain

// three's Sky, repainted while the sun is up: deep blue overhead, pale at the horizon, peach and violet when the sun is
// low, warmest on its side. Where the sun is and how the light fades with it stay the real ones.
export function paintSky(sky) {
	const v = c => `vec3(${c.map(x => x.toFixed(3)).join(', ')})`
	const m = sky.material, at = 'gl_FragColor = vec4( retColor, 1.0 );'
	if (!m.fragmentShader.includes(at)) return
	m.fragmentShader = m.fragmentShader.replace(at, `float tH = max(direction.y, 0.0), tS = vSunDirection.y, tLow = 1.0 - smoothstep(0.02, 0.34, tS);
			float tSide = 0.5 + 0.5 * dot(normalize(direction.xz + 1e-5), normalize(vSunDirection.xz + 1e-5));
			vec3 tHor = mix(${v(HORIZON.day)}, mix(${v(HORIZON.away)}, ${v(HORIZON.sun)}, tSide * tSide), tLow);
			vec3 tTop = ${COZY ? 'mix(vec3(0.06, 0.5, 0.74), vec3(0.1, 0.27, 0.46), tLow)' : 'mix(vec3(0.045, 0.2, 0.62), vec3(0.07, 0.13, 0.4), tLow)'};
			vec3 tSky = mix(tHor, tTop, pow(smoothstep(0.0, ${COZY ? '0.3' : '0.75'}, tH), ${COZY ? '0.7' : '0.62'}));
			tSky += vec3(1.0, 0.75, 0.45) * (0.5 * pow(max(cosTheta, 0.0), 90.0) + 0.16 * pow(max(cosTheta, 0.0), 8.0)); // a glow round the sun
			tSky += vec3(8.0, 6.5, 4.5) * smoothstep(0.99955, 0.9997, cosTheta); // a big round sun, over three times the real one's width
			${COZY ? `tSky *= mix(vec3(0.1, 0.08, 0.16), vec3(1.0), smoothstep(-0.075, 0.05, tS)); // the afterglow: peach going violet
			retColor = mix(retColor, tSky, 0.98 * smoothstep(-0.13, -0.05, tS));` : 'retColor = mix(retColor, tSky, 0.88 * smoothstep(-0.05, 0.06, tS));'}
			gl_FragColor = vec4( retColor, 1.0 );`)
	m.needsUpdate = true
}
