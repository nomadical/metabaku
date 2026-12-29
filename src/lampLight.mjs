// The street and park lamps' light on what stands under them. The lamps were only bright dots: the streets between
// them stayed black. Now every lamp near the view is drawn from above into one picture, a soft pool each (falling
// off as a lamp on a pole lights the ground: with the cube of the cosine), and every standard material reads that
// picture where it lies: the ground within reach of a lamp's foot is lit in the lamp's colour, and so are the lower
// storeys of walls, cars, people and tree trunks beside it. Like the terrain and the weather (terrain.mjs,
// surfaceWeather.mjs) this patches three.js' shared chunks, so no material has to ask.
// The picture covers a square round the view (a kilometre at street level, more from higher up), a little ahead of
// the camera, and is drawn again only when the view has moved an eighth of it. Beyond it there are no pools: the
// lamps' dots and the glow along the streets carry on, as before.
// What it holds, a texel: r the light, g the share of it from white (LED) lamps, the rest being sodium, b the
// height of the lamps' feet (light-weighted), so a roof above a street lamp is not lit by it.
// No shadows: a lamp lights the far side of a house's corner too, within its pool.
import * as THREE from 'three'

const REACH = 4 // a pool is drawn out to this many lamp heights
const Y0 = 100, YS = 400 // feet between -100 and 300 m, as 0..1
const nums = new Float32Array(8) // centre x, z, side, strength | the dimming of the ground's colours at night, of the asphalt's, -, -
const maps = { 0: null, length: 1 } // not an Array: see installLampLight
let rt = null

const PARS = `
#if !defined(WX_OFF) || defined(LAMP_ON)
uniform vec4 uLamp[2];
uniform sampler2D uLampMap[1];
#endif
`
const BODY = `
#if !defined(WX_OFF) || defined(LAMP_ON)
if (uLamp[0].w > 0.001) {
	vec3 lpP = cameraPosition + (vec4(-vViewPosition, 0.0) * viewMatrix).xyz;
	vec2 lpUv = (lpP.xz - uLamp[0].xy) / uLamp[0].z + 0.5, lpE = min(lpUv, 1.0 - lpUv);
	float lpIn = smoothstep(0.0, 0.1, min(lpE.x, lpE.y)); // fades out towards the picture's edge
	if (lpIn > 0.0) {
		vec4 lp = texture2D(uLampMap[0], lpUv);
		if (lp.r > 0.004) {
			float dy = lpP.y - (lp.b / lp.r * ${YS.toFixed(1)} - ${Y0.toFixed(1)}); // above the lamps' feet
			vec3 lpN = (vec4(normal, 0.0) * viewMatrix).xyz;
			float up = smoothstep(0.3, 0.8, lpN.y);
			// what faces up, near the ground the lamp stands on; what stands upright, less, and less the higher (the lamp is 5-7 m up)
			float k = up * (1.0 - smoothstep(1.8, 3.5, dy)) * smoothstep(-4.0, -1.5, dy)
				+ (1.0 - up) * step(-0.5, lpN.y) * 0.3 * (1.0 - smoothstep(1.0, 8.0, dy)) * smoothstep(-3.0, -1.0, dy);
			vec3 lpC = mix(vec3(1.0, 0.56, 0.22), vec3(1.0, 0.76, 0.46), clamp(lp.g / lp.r, 0.0, 1.0));
			vec3 lpA = diffuseColor.rgb;
			#ifdef LAMP_DIM
			lpA /= max(LAMP_DIM, 0.05); // the ground's colours are darkened at night (updateSun): its own colour back
			#endif
			#ifdef LAMP_FLAT
			lpA = LAMP_FLAT; // bare ground turns blue-black at night: its colour by day
			#endif
			// asphalt here is far darker than paving (0.02 against 0.27): under one lamp the eye sees them closer; and
			// white paint is not let glare
			lpA = min(pow(max(lpA, vec3(0.0)), vec3(0.6)), vec3(0.5));
			// where pools overlap (a junction with six lamps) the sum is eased off, as the eye and a camera do
			float lpL = 1.5 * (1.0 - exp(-0.8 * lp.r));
			totalEmissiveRadiance += lpA * lpC * (lpL * k * lpIn * uLamp[0].w);
		}
	}
}
#endif
`

// call before the first render, and before installSurfaceWeather (so the light falls on the wet colour).
// size: the picture's side in pixels
export function installLampLight({ size = 2048 } = {}) {
	// three copies a library's uniforms for each material: a texture is cloned (a render target's is dropped, and a
	// clone would not be the picture drawn here), an Array of them is cloned one by one. A typed array, and anything it
	// doesn't know, is kept by reference: hence the numbers in a Float32Array and the picture in a list that is not an Array
	rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })
	maps[0] = rt.texture
	const C = THREE.ShaderChunk
	C.lights_physical_pars_fragment = PARS + C.lights_physical_pars_fragment
	C.lights_physical_fragment = BODY + C.lights_physical_fragment
	for (const lib of Object.values(THREE.ShaderLib)) if (lib.fragmentShader.includes('lights_physical_fragment')) { lib.uniforms.uLamp = { value: nums }; lib.uniforms.uLampMap = { value: maps } }
}

// materials whose colour the frame loop darkens at night (paving, lawns), and the asphalt, by an amount of its own
const dimmed = by => (...mats) => { for (const m of mats) if (m) { m.defines = { ...m.defines, LAMP_DIM: by }; m.needsUpdate = true } }
export const lampDimmed = dimmed('uLamp[1].x'), lampRoad = dimmed('uLamp[1].y')
// a material kept out of the weather (surfaceKind 'off': people) that the lamps light all the same
export function lampLit(m) { m.defines = { ...m.defines, LAMP_ON: '' }; m.needsUpdate = true }
// a material that takes another colour at night: lit as this one (a THREE.Color)
export function lampFlat(m, c) { m.defines = { ...m.defines, LAMP_FLAT: `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})` }; m.needsUpdate = true }

// lamps: [x, foot y, z, height of the lantern over its foot, strength, white 0..1]
export function createLampLight(lamps, { gain = 1 } = {}) {
	const n = lamps.length, at = new Float32Array(n * 4), aK = new Float32Array(n * 2)
	lamps.forEach(([x, y, z, h, s, w], i) => { at.set([x, y, z, h], i * 4); aK.set([s, w], i * 2) })
	const geo = new THREE.InstancedBufferGeometry()
	geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3))
	geo.setIndex([0, 1, 2, 0, 2, 3])
	geo.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4))
	geo.setAttribute('aK', new THREE.InstancedBufferAttribute(aK, 2))
	geo.instanceCount = n
	const uView = { value: new THREE.Vector3(0, 0, 1000) } // centre x, z, side
	const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
		uniforms: { uView },
		vertexShader: `
			attribute vec4 aAt; attribute vec2 aK; uniform vec3 uView;
			varying vec2 vQ; varying vec3 vK;
			void main() {
				vQ = position.xy * ${REACH.toFixed(1)}; // in lamp heights
				vK = vec3(aK.x, aK.x * aK.y, aK.x * (aAt.y + ${Y0.toFixed(1)}) / ${YS.toFixed(1)});
				vec2 p = aAt.xz + position.xy * aAt.w * ${REACH.toFixed(1)};
				gl_Position = vec4((p - uView.xy) / (0.5 * uView.z), 0.0, 1.0); // seen from above: x right, z up the picture
			}`,
		fragmentShader: `
			varying vec2 vQ; varying vec3 vK;
			void main() {
				float d2 = dot(vQ, vQ);
				// a lamp h up lights the ground d away with cos^3: (1 + d^2/h^2)^-1.5; brought to nothing at the pool's rim
				float w = pow(1.0 + d2, -1.5) * (1.0 - smoothstep(${(REACH * REACH * 0.5).toFixed(1)}, ${(REACH * REACH).toFixed(1)}, d2));
				gl_FragColor = vec4(vK * w, 1.0);
			}`,
		blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, toneMapped: false,
	}))
	mesh.frustumCulled = false
	const scene = new THREE.Scene()
	scene.background = new THREE.Color(0, 0, 0)
	scene.add(mesh)
	const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) // not used by the shader: it places the pools itself
	const fwd = new THREE.Vector3()
	let key = ''
	return {
		count: n, target: rt,
		get view() { return uView.value },
		get strength() { return nums[3] }, // until the next update: 0 while a year without these lamps is drawn
		set strength(v) { nums[3] = v },
		// each frame. night 0..1; dim, road: what the ground's colours and the asphalt's are multiplied by now; over: the camera's height over the ground
		update(renderer, camera, night, dim, road, over) {
			nums[3] = night > 0.01 ? night * gain : 0
			nums[4] = dim; nums[5] = road
			if (!nums[3]) return false
			const side = Math.min(16000, Math.max(1000, 2 ** Math.ceil(Math.log2(Math.max(over, 1) * 5)))), step = side / 8
			camera.getWorldDirection(fwd)
			const fl = Math.hypot(fwd.x, fwd.z), ahead = fl > 0.05 ? side * 0.3 / fl : 0
			const x = Math.round((camera.position.x + fwd.x * ahead) / step) * step, z = Math.round((camera.position.z + fwd.z * ahead) / step) * step
			const k = side + ',' + x + ',' + z
			if (k === key) return false
			key = k
			uView.value.set(x, z, side)
			const was = renderer.getRenderTarget()
			renderer.setRenderTarget(rt)
			renderer.render(scene, cam)
			renderer.setRenderTarget(was)
			nums[0] = x; nums[1] = z; nums[2] = side
			return true
		},
	}
}
