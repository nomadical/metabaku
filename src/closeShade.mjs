// Shadows for one building seen from near by. The city's shadow map is about 1.8 m a pixel: enough for a street, not for
// a column. This draws the building's own depth from the sun into a map a few centimetres a pixel, again only when the
// sun has moved, and works out once how much open sky each corner of the mesh sees (hollows are darker).
// Everything is in the geometry's own coordinates, so that the terrain's lift (terrain.mjs, aTBase) does not matter.
import * as THREE from 'three'

const depthMat = new THREE.ShaderMaterial({
	side: THREE.DoubleSide, uniforms: { uM: { value: new THREE.Matrix4() } },
	vertexShader: 'uniform mat4 uM; varying float vD; void main() { gl_Position = uM * vec4(position, 1.0); vD = gl_Position.z * 0.5 + 0.5; gl_Position.z = vD; }', // z 0..1: inside the clip volume with a reversed depth buffer as with the usual one
	fragmentShader: 'varying float vD; void main() { gl_FragColor = vec4(vD, 0.0, 0.0, 1.0); }',
	// the nearest wins whatever way round the page's depth buffer runs (index.html, REVERSED_Z)
	depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MinEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
})
const sumMat = new THREE.ShaderMaterial({
	uniforms: { uP: { value: null }, uN: { value: null }, uMap: { value: null }, uM: { value: new THREE.Matrix4() }, uD: { value: new THREE.Vector3() }, uW: { value: 1 }, uSoft: { value: 0.01 } },
	vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
	fragmentShader: `uniform sampler2D uP, uN, uMap; uniform mat4 uM; uniform vec3 uD; uniform float uW, uSoft;
		void main() {
			ivec2 at = ivec2(gl_FragCoord.xy); vec3 n = texelFetch(uN, at, 0).xyz; float c = max(dot(n, uD), 0.0) * uW;
			vec3 q = (uM * vec4(texelFetch(uP, at, 0).xyz + n * 0.07 + uD * 0.05, 1.0)).xyz * 0.5 + 0.5;
			gl_FragColor = vec4(c * (1.0 - smoothstep(0.0, uSoft, q.z - texture2D(uMap, q.xy).r)), c, 0.0, 1.0);
		}`,
	depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
})
const flatScene = new THREE.Scene(), flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sumMat); quad.frustumCulled = false; flatScene.add(quad)
const castScene = new THREE.Scene()
const target = px => new THREE.WebGLRenderTarget(px, px, { type: THREE.FloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false })

// looking along `dir` at everything within r of the middle c; what throws shadows may stand up to `up` further towards the sun
function look(M, dir, c, r, up = 0) {
	const z = dir.clone().normalize(), x = new THREE.Vector3(0, 1, 0).cross(z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize(); const y = z.clone().cross(x), deep = 2 * r + up
	return M.set(x.x / r, x.y / r, x.z / r, -x.dot(c) / r, y.x / r, y.y / r, y.z / r, -y.dot(c) / r, -2 * z.x / deep, -2 * z.y / deep, -2 * z.z / deep, 2 * (z.dot(c) + r + up) / deep - 1, 0, 0, 0, 1)
}
function quietly(renderer, f) { // draw something else in the middle of a frame and leave no trace
	const was = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate, need = renderer.shadowMap.needsUpdate, clear = renderer.autoClear, col = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha()
	renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false; renderer.autoClear = false
	try { f() } finally { renderer.setRenderTarget(was); renderer.shadowMap.autoUpdate = auto; renderer.shadowMap.needsUpdate = need; renderer.autoClear = clear; renderer.setClearColor(col, a) }
}
function drawDepth(renderer, rt, casters, M) {
	depthMat.uniforms.uM.value.copy(M); castScene.clear()
	for (const g of casters) { const m = new THREE.Mesh(g, depthMat); m.frustumCulled = false; castScene.add(m) }
	renderer.setRenderTarget(rt); renderer.setClearColor(0xffffff, 1); renderer.clear(true, false, false); renderer.render(castScene, flatCam); castScene.clear()
}

// how much of the sky each corner sees, 0..1, from `n` directions; what comes up from the ground counts for less
function openness(renderer, g, casters, c, r, up = 0, n = 72, px = 1024) {
	const P = g.attributes.position, N = g.attributes.normal, w = 1024, h = Math.ceil(P.count / w), pd = new Float32Array(w * h * 4), nd = new Float32Array(w * h * 4)
	for (let i = 0; i < P.count; i++) { pd.set([P.getX(i), P.getY(i), P.getZ(i), 1], i * 4); nd.set([N.getX(i), N.getY(i), N.getZ(i), 0], i * 4) }
	const tex = d => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t }, tp = tex(pd), tn = tex(nd)
	const rt = target(px), sum = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }), M = new THREE.Matrix4(), d = new THREE.Vector3()
	quietly(renderer, () => {
		renderer.setRenderTarget(sum); renderer.setClearColor(0, 0); renderer.clear()
		for (let i = 0; i < n; i++) {
			const y = 1 - 1.55 * (i + 0.5) / n, a = i * 2.39996, s = Math.sqrt(1 - y * y); d.set(Math.cos(a) * s, y, Math.sin(a) * s); look(M, d, c, r, up)
			drawDepth(renderer, rt, casters, M)
			Object.assign(sumMat.uniforms.uP, { value: tp }); sumMat.uniforms.uN.value = tn; sumMat.uniforms.uMap.value = rt.texture; sumMat.uniforms.uM.value.copy(M); sumMat.uniforms.uD.value.copy(d); sumMat.uniforms.uW.value = y > 0 ? 1 : 0.45; sumMat.uniforms.uSoft.value = 0.25 / (2 * r + up)
			renderer.setRenderTarget(sum); renderer.render(flatScene, flatCam)
		}
	})
	const half = new Uint16Array(w * h * 4); renderer.readRenderTargetPixels(sum, 0, 0, w, h, half)
	const out = new Uint8Array(P.count); for (let i = 0; i < P.count; i++) { const a = THREE.DataUtils.fromHalfFloat(half[i * 4]), b = THREE.DataUtils.fromHalfFloat(half[i * 4 + 1]); out[i] = Math.round(255 * (b > 1e-3 ? Math.min(1, a / b) : 1)) }
	for (const t of [tp, tn, rt, sum]) t.dispose()
	return out
}

// for a material's fragment shader: closeSun(position, normal), 1 in the sun. csP: the geometry's own position, a varying the material sets
export const CLOSE_SUN = `uniform sampler2D csMap; uniform mat4 csM; uniform vec3 csD; uniform vec2 csTexel; varying vec3 csP;
	float closeSun(vec3 p, vec3 n) {
		if (csTexel.x <= 0.0) return 1.0;
		float slope = 1.0 - clamp(dot(n, csD), 0.0, 1.0); vec3 q = (csM * vec4(p + n * csTexel.y * (0.8 + 2.2 * slope) + csD * csTexel.y, 1.0)).xyz * 0.5 + 0.5;
		if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return 1.0;
		float a = 6.2832 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))), lit = 0.0;
		for (int i = 0; i < 12; i++) { float r = sqrt((float(i) + 0.5) / 12.0) * 1.7, b = a + float(i) * 2.39996; lit += step(q.z, texture2D(csMap, q.xy + vec2(cos(b), sin(b)) * r * csTexel.x).r); }
		return lit / 12.0;
	}`
// in place of three.js's lights_fragment_begin; csN: the surface's own normal in the geometry's coordinates
export const CLOSE_LIGHTS = `#include <lights_fragment_begin>
	#if NUM_DIR_LIGHTS > 0
	{ float s = closeSun(csP, normalize(csN)); reflectedLight.directDiffuse *= s; reflectedLight.directSpecular *= s; }
	#endif`

// mesh: what is shaded (its geometry gets the attribute aSky); also: other geometries, in the same coordinates, that
// throw shadows on it. Call uniforms() into each material that uses CLOSE_SUN.
export function closeShade(meshes, { also = [], px = 3072, up = 0 } = {}) {
	const geos = meshes.map(m => m.geometry), box = new THREE.Box3(); for (const g of geos) { g.computeBoundingBox(); box.union(g.boundingBox) }
	const c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2, casters = [...geos, ...also], U = { csMap: { value: null }, csM: { value: new THREE.Matrix4() }, csD: { value: new THREE.Vector3(0, 1, 0) }, csTexel: { value: new THREE.Vector2(0, 0) } }
	const last = new THREE.Vector3(), dir = new THREE.Vector3(), at = new THREE.Vector3(); let rt = null, sun = null, frame = -1
	const able = renderer => renderer.extensions.has('EXT_color_buffer_float') && renderer.extensions.has('EXT_float_blend')
	const update = (renderer, scene) => {
		if (!able(renderer)) return
		if (renderer.info.render.frame === frame) return; frame = renderer.info.render.frame
		sun ||= scene.children.find(o => o.isDirectionalLight); if (!sun) return
		dir.setFromMatrixPosition(sun.matrixWorld).sub(at.setFromMatrixPosition(sun.target.matrixWorld)).normalize()
		if (dir.y < 0.01 || dir.angleTo(last) < 0.004) return
		last.copy(dir); rt ||= target(px); look(U.csM.value, dir, c, r, up); U.csD.value.copy(dir)
		quietly(renderer, () => drawDepth(renderer, rt, casters, U.csM.value)); U.csMap.value = rt.texture; U.csTexel.value.set(1 / px, 2 * r / px)
	}
	for (const m of meshes) {
		m.geometry.setAttribute('aSky', new THREE.BufferAttribute(new Uint8Array(m.geometry.attributes.position.count).fill(255), 1, true))
		m.onBeforeRender = (renderer, scene) => {
			if (!m.userData.sky && able(renderer)) { m.userData.sky = true; const a = m.geometry.attributes.aSky; a.array.set(openness(renderer, m.geometry, casters, c, r, up)); a.needsUpdate = true }
			update(renderer, scene)
		}
	}
	return { uniforms: U }
}
