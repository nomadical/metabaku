// People as people: MakeHuman's bodies (CC0) in clothes sewn and draped for this city (scripts/people), a skeleton of 25
// bones walking as people walk (peopleCore.mjs). Everyone near the camera is one of a few persons in their own
// colours and skin, drawn instanced in three levels of detail; each instance's bones are a row of one texture.
import * as THREE from 'three'
import { parsePerson, clips, sample, CLIPS, LEVELS } from './peopleCore.mjs?v=1'
import { lampLit } from './lampLight.mjs?v=5'
import { surfaceKind } from './surfaceWeather.mjs?v=3'

export const REACH = 150 // m: box figures beyond
const DETAIL = [13, 45], NB = 25, ROWS = 512

const SKIN = `
#include <common>
uniform sampler2D uBones; attribute vec4 bone; attribute vec4 weight; attribute float aRow;
mat4 pplBone(float b) { int x = int(b + 0.5) * 3, y = int(aRow + 0.5); return transpose(mat4(texelFetch(uBones, ivec2(x, y), 0), texelFetch(uBones, ivec2(x + 1, y), 0), texelFetch(uBones, ivec2(x + 2, y), 0), vec4(0.0, 0.0, 0.0, 1.0))); }
mat4 pplPose() { return pplBone(bone.x) * weight.x + pplBone(bone.y) * weight.y + pplBone(bone.z) * weight.z + pplBone(bone.w) * weight.w; }
uniform vec3 uMin, uSize, uSkin, uHair;`
const PLACE = '#include <begin_vertex>\n\ttransformed = (pplPose() * vec4(uMin + position * uSize, 1.0)).xyz;'

// uIn: indoors, how bright the room's lamps are (aIn: how much of them reaches this one)
function skinMaterial(map, U, uIn) {
	const m = new THREE.MeshStandardMaterial({ map, roughness: 0.85, metalness: 0, side: THREE.DoubleSide }) // inside of collars, sleeves and skirts
	surfaceKind(m, 'off'); lampLit(m)
	m.onBeforeCompile = sh => {
		Object.assign(sh.uniforms, U, uIn && { uIn })
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', SKIN + '\nattribute vec4 tint; attribute vec4 aLow; varying vec3 vTint; varying float vSlot; varying vec3 vRest;')
			.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = mat3(pplPose()) * normal;')
			.replace('#include <begin_vertex>', PLACE + `
	vRest = uMin + position * uSize; vSlot = floor(tint.a * 255.0 + 0.5);
	{
		vec3 ao = tint.rgb * 1.6, skin = mix(vec3(1.06, 1.05, 1.04), vec3(0.72, 0.62, 0.54), aLow.w), top = vec3(0.7);
#ifdef USE_INSTANCING_COLOR
		top = instanceColor.rgb;
#endif
		float own = fract(aLow.w * 7.0); vec3 low = aLow.rgb; // dyes, duller than the city's paint
		top = mix(vec3(dot(top, vec3(0.3, 0.6, 0.1))), top, 0.6); low = mix(vec3(dot(low, vec3(0.3, 0.6, 0.1))), low, 0.55);
		vTint = ao * (vSlot < 0.5 ? skin * uSkin : vSlot < 1.5 ? top : vSlot < 2.5 ? low : vSlot < 3.5 ? mix(vec3(0.02), vec3(0.09, 0.045, 0.025), step(0.5, own)) : vSlot < 4.5 ? uHair * 1.4 * mix(0.7, 1.5, own) : vSlot < 5.5 ? skin : vSlot < 6.5 ? (own < 0.35 ? vec3(0.03) : own < 0.6 ? vec3(0.1, 0.045, 0.02) : own < 0.8 ? vec3(0.04, 0.06, 0.12) : vec3(0.26, 0.15, 0.07)) : vSlot < 7.5 ? vec3(0.025) : mix(mix(vec3(0.6, 0.55, 0.47), vec3(0.09, 0.1, 0.16), step(0.4, own)), vec3(0.33, 0.14, 0.15), step(0.75, own)));
	}`)
			.replace('#include <color_vertex>', '#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA) || defined(USE_INSTANCING_COLOR)\n\tvColor = vec4(1.0);\n#endif')
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', `#include <common>
varying vec3 vTint; varying float vSlot; varying vec3 vRest;
float pplHash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }`)
			.replace('#include <map_fragment>', `
	if (vSlot > 4.5 && vSlot < 5.5) diffuseColor.rgb *= texture2D(map, vMapUv).rgb;
	diffuseColor.rgb *= vTint;
	if ((vSlot > 0.5 && vSlot < 2.5) || vSlot > 7.5) { // cloth: threads close by, an uneven dye further off
		float close = 1.0 - smoothstep(2.0, 7.0, length(vViewPosition));
		diffuseColor.rgb *= 1.0 + close * 0.07 * (pplHash(floor(vRest * vec3(900.0, 700.0, 900.0))) - 0.5);
	}`)
			.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSlot < 0.5 ? 0.62 : vSlot < 2.5 ? 0.9 : vSlot < 3.5 ? 0.42 : vSlot < 4.5 ? 0.5 : vSlot < 5.5 ? 0.6 : vSlot < 6.5 ? 0.55 : vSlot < 7.5 ? 0.3 : 0.9;')
		if (!uIn) return
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aIn; varying float vIn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = aIn;')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uIn; varying float vIn;')
			.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.88, 0.72) * uIn * vIn * (0.95 + 0.45 * dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz) + 0.2 * normal.z);')
	}
	m.customProgramCacheKey = () => uIn ? 'people-in' : 'people'
	return m
}
function depthMaterial(U) {
	const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide })
	m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', SKIN).replace('#include <begin_vertex>', PLACE) }
	m.customProgramCacheKey = () => 'people-depth'
	return m
}
const linear = c => c.map(v => v < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)

const shape = l => {
	const g = new THREE.BufferGeometry(), at = (k, norm) => new THREE.BufferAttribute(l[k].array, l[k].size, norm)
	g.setAttribute('position', at('position', true)); g.setAttribute('normal', at('normal', true)); g.setAttribute('uv', at('uv', true))
	g.setAttribute('bone', at('bone', false)); g.setAttribute('weight', at('weight', true)); g.setAttribute('tint', at('color', true)); g.setIndex(at('index', false))
	return g
}
const file = async url => { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); return parsePerson(await r.arrayBuffer()) }

// who: [{ mesh, near, face (urls) }] -> { group, begin, add, end }, once loaded. near: the full detail, asked for when
// one of them is first close by; until then, and if it fails, the next level stands in
export async function loadPeople(who) {
	const all = (await Promise.allSettled(who.map(async w => {
		const [p, map] = await Promise.all([file(w.mesh), new THREE.TextureLoader().loadAsync(w.face)])
		map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4
		return { ...w, person: p, map, shapes: [null, ...p.levels.map(shape)], sex: p.sex, child: p.child, phone: p.phone, low: p.low, height: p.height, skin: linear(p.skin), hair: linear(p.hair), min: p.min, size: p.size, clips: clips(p, { skirt: 0.78, longskirt: 0.62 }[p.low] ?? 1) }
	}))).filter(r => r.value || console.warn('people:', r.reason?.message)).map(r => r.value) // a file that fails costs one person, not all
	if (!all.length) throw new Error('none loaded')
	const street = drawer(all, ROWS, [48, 128, 256])
	return { ...street, indoors: uIn => drawer(all, 128, [24, 48, 64], uIn) } // the same people once more, in rooms: lit by uIn, their y as given
}

// their y is the height itself (terrain.mjs; its terrainMode would take the shadows' poses)
const offGround = list => { for (const m of list) m.defines = { ...m.defines, TERRAIN_OFF: '' } }

// draws up to rows of them at once, caps in each level of detail
function drawer(all, rows, caps, uIn) {
	const bones = new Float32Array(rows * NB * 12), tex = new THREE.DataTexture(bones, NB * 3, rows, THREE.RGBAFormat, THREE.FloatType)
	tex.needsUpdate = true
	const group = new THREE.Group(), uBones = { value: tex }
	const meshesOf = all.map(p => {
		const U = { uSkin: { value: new THREE.Vector3(...p.skin) }, uHair: { value: new THREE.Vector3(...p.hair) }, uBones, uMin: { value: new THREE.Vector3(...p.min) }, uSize: { value: new THREE.Vector3(...p.size) } }
		const mat = skinMaterial(p.map, U, uIn), depth = depthMaterial(U)
		const make = i => {
			const shape = p.shapes[i]
			const g = new THREE.BufferGeometry(), cap = caps[i]
			for (const k in shape.attributes) g.setAttribute(k, shape.attributes[k])
			g.setIndex(shape.index)
			const dyn = n => new THREE.InstancedBufferAttribute(new Float32Array(cap * n), n).setUsage(THREE.DynamicDrawUsage)
			g.setAttribute('aRow', dyn(1)); g.setAttribute('aLow', dyn(4)); if (uIn) g.setAttribute('aIn', dyn(1))
			const m = new THREE.InstancedMesh(g, mat, cap)
			m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color()); m.instanceColor.setUsage(THREE.DynamicDrawUsage)
			m.customDepthMaterial = depth; m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = i < 2; m.receiveShadow = true
			m.name = `person-${p.sex}-${p.height.toFixed(2)}-${i}`
			if (uIn) offGround([mat, depth])
			group.add(m)
			return m
		}
		return { make, list: p.shapes.map((s, i) => s && make(i)) }
	})
	// the soft dark patch where someone stands: the sun's shadow map is too coarse for feet
	const N = 32, px = new Uint8Array(N * N * 4)
	for (let i = 0; i < N * N; i++) { const r = Math.hypot(i % N - 15.5, Math.floor(i / N) - 15.5) / 15.5; px[i * 4 + 3] = 255 * Math.max(0, 1 - r) ** 1.6 }
	const soft = new THREE.DataTexture(px, N, N); soft.magFilter = THREE.LinearFilter; soft.needsUpdate = true
	const feet = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.95, 0.8).rotateX(-Math.PI / 2).translate(0, 0.02, 0.03), new THREE.MeshBasicMaterial({ map: soft, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), rows)
	feet.instanceMatrix.setUsage(THREE.DynamicDrawUsage); feet.frustumCulled = false; feet.count = 0; feet.name = 'people-feet'; group.add(feet)

	if (uIn) offGround([feet.material])
	const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color()
	let row = 0, now = 0
	return {
		group, who: all,
		// one of them for a walker: own (0..1) says which
		pick(sex, child, own) { const L = all.map((w, i) => i).filter(i => all[i].sex === sex && all[i].child === child); return L.length ? L[Math.floor(own * L.length)] : -1 },
		begin(dt) { row = 0; feet.count = 0; now += dt; for (const { list } of meshesOf) for (const m of list) if (m) m.count = 0 },
		// m: { x, y, z, h (heading), size, wide, top, low, tone, ph (phase, radians), go (0 standing .. 1 walking), talks, own (0..1), does (a clip, instead of idle or talk), sits, lit (indoors: 0..1) }; d: m from the camera
		add(i, m, d) {
			const w = all[i], { make, list: M } = meshesOf[i], lv = d < DETAIL[0] ? 0 : d < DETAIL[1] ? 1 : 2
			let l = lv
			if (d < DETAIL[1] && !w.asked) { w.asked = true; file(w.near).then(p => { w.shapes[0] = shape(p.levels[0]) }).catch(e => console.warn('people:', e.message)) }
			if (!M[0] && w.shapes[0]) M[0] = make(0)
			while (l < LEVELS && (!M[l] || M[l].count >= M[l].instanceMatrix.count)) l++
			if (row >= rows || l >= LEVELS) return false
			const mesh = M[l], j = mesh.count++, o = row * NB * 12, still = m.does ?? (w.phone && !m.talks ? 'phone' : m.talks ? 'talk' : 'idle')
			if (m.go < 1) sample(w.clips[still], now / CLIPS[still][1] * (0.85 + 0.3 * m.own) + m.own * 7, NB, bones, o)
			if (m.go > 0) sample(w.clips.walk, m.ph / (2 * Math.PI), NB, bones, o, m.go)
			mesh.geometry.attributes.aRow.array[j] = row++
			mesh.setMatrixAt(j, m4.compose(pos.set(m.x, m.y, m.z), q.setFromAxisAngle(up, m.h), sc.set(m.size * m.wide, m.size, m.size * m.wide)))
			if (uIn) mesh.geometry.attributes.aIn.array[j] = m.lit
			if (l < 2 && !m.sits) feet.setMatrixAt(feet.count++, m4)
			mesh.setColorAt(j, col.setHex(m.top)); col.setHex(m.low); mesh.geometry.attributes.aLow.setXYZW(j, col.r, col.g, col.b, m.tone)
			return true
		},
		end() {
			for (const { list } of meshesOf) for (const m of list) if (m) { m.visible = m.count > 0; if (m.visible) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; for (const k of ['aRow', 'aLow', 'aIn']) if (m.geometry.attributes[k]) m.geometry.attributes[k].needsUpdate = true } }
			feet.visible = feet.count > 0; feet.instanceMatrix.needsUpdate = true
			if (row) tex.needsUpdate = true
			return row
		},
	}
}
