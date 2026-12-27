// Lights that can't reach a pixel are not worked out for it. three.js computes every light in the scene for every pixel
// of every lit surface: the fires' point lights (Yanar Dağ, the fire temple, a few tens of metres of reach each) cost
// the whole city about 2 ms a frame, and the sun's shadow was looked up on walls facing away from it.
// The picture stays the same: what is skipped came out as zero. Patches three.js' shared chunk, as lampLight.mjs does.
import * as THREE from 'three'

const DIRECT = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );'
const POINT = 'getPointLightInfo( pointLight, geometryPosition, directLight );'
const SUN = 'getDirectionalLightInfo( directionalLight, directLight );'

// from `from` up to and with the next RE_Direct: put inside if (test). Exported for the test
export function guard(src, from, test, before = '') {
	const a = src.indexOf(from), b = src.indexOf(DIRECT, a)
	if (a < 0 || b < 0 || src.indexOf(from, a + 1) >= 0) throw new Error('lightReach: lights_fragment_begin has changed')
	const at = before ? a + from.length : a, end = b + DIRECT.length
	return src.slice(0, at) + before + `\n\t\tif ( ${test} ) {\n` + src.slice(at, end) + '\n\t\t}\n' + src.slice(end)
}

export function patch(src) {
	// black: a fire that is out. No distance: reaches everywhere
	src = guard(src, POINT, 'any( greaterThan( pointLight.color, vec3( 0.0 ) ) ) && ( pointLight.distance <= 0.0 || dot( pointLight.position - geometryPosition, pointLight.position - geometryPosition ) < pointLight.distance * pointLight.distance )')
	// a toon ramp or a clear coat with its own normal can be lit from behind
	return guard(src, SUN, 'lrFacing', `
		#if defined( TOON ) || defined( USE_CLEARCOAT )
		bool lrFacing = true;
		#else
		bool lrFacing = dot( geometryNormal, directLight.direction ) > 0.0;
		#endif`.replace(/bool lrFacing/g, 'lrFacing')).replace('DirectionalLight directionalLight;', 'DirectionalLight directionalLight;\n\tbool lrFacing;')
}

// call before the first render
export function installLightReach() {
	THREE.ShaderChunk.lights_fragment_begin = patch(THREE.ShaderChunk.lights_fragment_begin)
}
