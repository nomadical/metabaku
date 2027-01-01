// Real surfaces close to the eye: scans of asphalt, paving, earth, grass, stone and bark laid over the city's own colours, their
// light and dark and their slopes. All sit in one texture array, so a material spends one texture unit whatever it wears.
// Like the weather (surfaceWeather.mjs) this goes into three.js' shared chunks: surfaceKind() 'road', 'pave' and 'soft' already say
// what a ground is; wear(material, layer) names another, 'wall' for stone fronts (on glass, known by its gloss, nothing is laid).
// 'limestone' is for old masonry: laid from three sides and blended, so that it runs round towers, domes and columns without smearing.
// The scans come after the page has begun; until then every surface is as plain as it was. ?noscans: without them, to compare.
// Pictures: scripts/build_surfaces.mjs, from Poly Haven, CC0.
const HALF = 1 / 255 * 128
// size: metres the tile covers; bump: how steep; spread: how uneven its light and dark is; far: where it has faded out (m)
export const LAYERS = [
	{ id: 'asphalt', from: 'asphalt_02', size: 3, bump: 0.8, spread: 0.2, far: 70 },
	{ id: 'slab', from: 'brushed_concrete_2', size: 2.5, bump: 0.7, spread: 0.12, far: 60 },
	{ id: 'earth', from: 'park_dirt', size: 3, bump: 1, spread: 0.2, far: 90 },
	{ id: 'grass', from: 'grass_ground', size: 2, bump: 1, spread: 0.26, far: 90 },
	{ id: 'stone', from: 'beige_wall_001', size: 1.8, bump: 1.5, spread: 0.13, far: 60 },
	{ id: 'bark', from: 'bark_platanus', size: 1.2, bump: 1, spread: 0.25, far: 40 },
	{ id: 'limestone', from: 'worn_rock_natural_01', size: 1.6, bump: 1.1, spread: 0.13, far: 90 },
]
const layer = id => { const i = LAYERS.findIndex(l => l.id === id); if (i < 0) throw new Error(`no scan "${id}"`); return i }
const f = n => (Number.isInteger(n) ? n + '.0' : String(n))
const about = id => { const l = LAYERS[layer(id)]; return `#define SCAN_AT ${f(layer(id))}\n#define SCAN_SIZE ${f(l.size)}\n#define SCAN_BUMP ${f(l.bump)}\n#define SCAN_FAR ${f(l.far)}` }

export const SCAN_PARS = `
#if defined(SCAN_ON) && !defined(SCAN_AT)
	#if defined(SCAN_GRASS)
		${about('grass')}
	#elif defined(SCAN_WALL)
		${about('stone')}
	#elif defined(SCAN_BARK)
		${about('bark')}
	#elif defined(SCAN_LIMESTONE)
		${about('limestone')}
	#elif defined(WX_ROAD)
		${about('asphalt')}
	#elif defined(WX_PAVE)
		${about('slab')}
	#elif defined(WX_SOFT)
		${about('earth')}
	#endif
#endif
#ifdef SCAN_AT
uniform highp sampler2DArray uScan;
float scH(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float scN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
	return mix(mix(scH(i), scH(i + vec2(1.0, 0.0)), f.x), mix(scH(i + vec2(0.0, 1.0)), scH(i + vec2(1.0, 1.0)), f.x), f.y); }
// x: lighter or darker than its surroundings (0: the same), yz: which way it leans along p. The scan lies twice, the second time turned
// and in another size, one here and the other there: a street of it doesn't repeat
vec3 scanAt(vec2 p, float at) {
	vec2 q = p / SCAN_SIZE;
	vec3 a = texture(uScan, vec3(q, at)).xyz - ${HALF.toFixed(4)}, b = texture(uScan, vec3(vec2(q.y, -q.x) * 0.77 + 0.37, at)).xyz - ${HALF.toFixed(4)};
	b.yz = vec2(-b.z, b.y); // turned back
	return mix(a, b, smoothstep(0.35, 0.65, scN(p / 5.3 + 3.7))) * 2.0;
}
#endif
`
export const SCAN_BODY = `
#ifdef SCAN_AT
{
	float scD = length(vViewPosition), scK = 1.0 - smoothstep(SCAN_FAR * 0.35, SCAN_FAR, scD);
	#if defined(SCAN_WALL) || defined(SCAN_LIMESTONE)
	scK *= smoothstep(0.35, 0.6, roughnessFactor); // not on glass
	#endif
	#ifdef SCAN_BARK
	scK *= vBark;
	#endif
	#ifdef SCAN_MASK
	scK *= SCAN_MASK;
	#endif
	if (scK > 0.004) {
		vec3 scP = cameraPosition + (vec4(-vViewPosition, 0.0) * viewMatrix).xyz, scW = (vec4(normal, 0.0) * viewMatrix).xyz;
		#ifdef SCAN_LIMESTONE
		vec3 scB = pow(abs(scW), vec3(6.0)); scB /= scB.x + scB.y + scB.z;
		vec3 scX = scanAt(scP.zy, SCAN_AT), scY = scanAt(scP.xz, SCAN_AT), scZ = scanAt(scP.xy, SCAN_AT);
		float scL = dot(scB, vec3(scX.x, scY.x, scZ.x));
		vec3 scT = vec3(scY.y * scB.y + scZ.y * scB.z, scX.z * scB.x + scZ.z * scB.z, scX.y * scB.x + scY.z * scB.y); // which way it leans, in the world
		#else
		vec3 scU = vec3(1.0, 0.0, 0.0), scV = vec3(0.0, 0.0, 1.0);
		#if defined(SCAN_WALL) || defined(SCAN_BARK)
		if (abs(scW.y) < 0.7) { scU = normalize(vec3(-scW.z, 0.0, scW.x) + 1e-5); scV = vec3(0.0, 1.0, 0.0); }
		#endif
		#ifdef SCAN_BARK
		scU = abs(scW.x) > abs(scW.z) ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0); // round a trunk the direction above would turn with it
		#endif
		vec3 sc = scanAt(vec2(dot(scP, scU), dot(scP, scV)), SCAN_AT);
		float scL = sc.x; vec3 scT = scU * sc.y + scV * sc.z;
		#endif
		diffuseColor.rgb *= max(0.0, 1.0 + scL * scK);
		roughnessFactor = clamp(roughnessFactor - scL * 0.25 * scK, 0.04, 1.0); // what is worn light is worn smooth
		#ifdef SCAN_LIMESTONE
		totalEmissiveRadiance *= max(0.0, 1.0 + scL * scK) * clamp(1.0 - scT.y * 1.2 * scK, 0.4, 1.6); // the floodlights stand below: what leans down is lit
		#endif
		normal = normalize((viewMatrix * vec4(scW + scT * SCAN_BUMP * scK, 0.0)).xyz);
	}
}
#endif
`

let on = false
const uScan = { value: null }
// call once, before the first render and after installSurfaceWeather(), so that rain falls on the scans and not under them; url: where the pictures are
export function installSurfaceScans(THREE, url) {
	if (/[?&]noscans\b/.test(globalThis.location?.search || '')) return
	on = true
	const N = 1024, tex = uScan.value = new THREE.DataArrayTexture(new Uint8Array(LAYERS.length * 4).fill(128), 1, 1, LAYERS.length)
	tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter
	tex.generateMipmaps = true; tex.anisotropy = 8; tex.needsUpdate = true
	tex.clone = () => tex // three clones the library's uniforms for each material: all are to see the scans when they come
	const C = THREE.ShaderChunk
	C.lights_physical_pars_fragment = SCAN_PARS + C.lights_physical_pars_fragment
	C.lights_physical_fragment = SCAN_BODY + C.lights_physical_fragment
	for (const lib of Object.values(THREE.ShaderLib)) if (lib.fragmentShader.includes('lights_physical_fragment')) lib.uniforms.uScan = uScan
	const load = async () => {
		const data = new Uint8Array(N * N * 4 * LAYERS.length), cv = new OffscreenCanvas(N * 3, N), c = cv.getContext('2d', { willReadFrequently: true })
		for (const [k, l] of LAYERS.entries()) {
			const r = await fetch(new URL(l.id + '.webp?v=1', url)); if (!r.ok) throw new Error(l.id + ': HTTP ' + r.status)
			const im = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }); c.drawImage(im, 0, 0); im.close()
			const px = c.getImageData(0, 0, N * 3, N).data
			for (let y = 0; y < N; y++) for (let x = 0, o = (k * N * N + (N - 1 - y) * N) * 4, i = y * N * 12; x < N; x++, o += 4, i += 4) { data[o] = px[i]; data[o + 1] = px[i + N * 4]; data[o + 2] = px[i + N * 8]; data[o + 3] = 255 }
			await new Promise(r => setTimeout(r))
		}
		tex.dispose() // of another size: a new one on the card
		tex.image = { data, width: N, height: N, depth: LAYERS.length }; tex.onUpdate = () => { tex.image.data = null; tex.onUpdate = null }; tex.needsUpdate = true
	}
	return load().catch(e => console.warn('surfaces stay plain:', e.message))
}
// what a material wears: 'wall', 'grass', 'bark', 'limestone', or by its surfaceKind() ('ground'); mask: GLSL, 0 where it is none of it
export function wear(m, what = 'ground', mask) {
	if (!on) return m
	m.defines = { ...m.defines, SCAN_ON: '', ...(what === 'ground' ? {} : { ['SCAN_' + what.toUpperCase()]: '' }), ...(mask && { SCAN_MASK: `(${mask})` }) }; m.needsUpdate = true
	return m
}
// of a landmark coloured by its corners only the pale parts are stone: not its doors, railings, slates, mosaics or glass
export const PALE_STONE = 'smoothstep(0.2, 0.28, dot(vColor.rgb, vec3(0.3, 0.59, 0.11))) * smoothstep(0.8, 0.92, vColor.r / max(vColor.b, 0.01))' // and not the blue of tiles and glass
