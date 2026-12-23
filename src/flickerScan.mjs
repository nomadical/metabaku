// Finds flicker (z-fighting): surfaces of different colours in the same place, so that rounding decides which one
// shows and the picture shimmers as the camera moves. Loaded only with ?scan, run by scripts/scan_flicker.mjs.
//
// Heights are added in the vertex shaders (terrain.mjs) and most buffers are dropped once uploaded, so there are no
// triangles to compare on the CPU. Instead the view is drawn three times into float targets: once as usual, then
// twice without a depth test, keeping only what lies as near as the first pass's surface (within EPS), blended with
// MAX and with MIN. Where the two differ, at least two surfaces share the spot. Every fragment shader gets the test
// appended, by wrapping WebGL itself: it works for any material, batch or instance.
// Left out: what writes no depth (glows, glass), and decals with a polygon offset, which are kept apart on purpose.
import * as THREE from 'three'
import { patches } from './flickerCore.mjs?v=1'

// surfaces closer than this along the view count as one: 1 mm (a vertex a few km from the origin is no more exact)
// and a millionth of the distance
const EPS = [0.001, 1e-6]
const UNIT = 15 // texture unit of the first pass's depth
const S = { pass: '', id: 0, proj: [0, 0], unpatched: new Set() }

// before the renderer exists: every shader it compiles gets the test
export function installScan() {
	const P = WebGL2RenderingContext.prototype, orig = {}
	const hook = (name, f) => { orig[name] = P[name]; P[name] = function (...a) { return f.call(this, orig[name], a) } }
	const st = new WeakMap(), state = gl => { let s = st.get(gl); if (!s) st.set(gl, s = { on: new Set([gl.DITHER]), depthMask: true, eq: [gl.FUNC_ADD, gl.FUNC_ADD], prog: null }); return s }
	hook('enable', function (f, a) { state(this).on.add(a[0]); return f.apply(this, a) })
	hook('disable', function (f, a) { state(this).on.delete(a[0]); return f.apply(this, a) })
	hook('depthMask', function (f, a) { state(this).depthMask = a[0]; return f.apply(this, a) })
	hook('blendEquation', function (f, a) { state(this).eq = [a[0], a[0]]; return f.apply(this, a) })
	hook('blendEquationSeparate', function (f, a) { state(this).eq = a; return f.apply(this, a) })
	hook('shaderSource', function (f, [sh, src]) {
		const main = /void\s+main\s*\(\s*(void)?\s*\)/g
		if (this.getShaderParameter(sh, this.SHADER_TYPE) === this.FRAGMENT_SHADER && src.includes('out highp vec4 pc_fragColor') && src.match(main)?.length === 1)
			src = src.replace(main, 'void scanInner()') + `
uniform highp sampler2D scanDepth; uniform highp int scanMode; uniform highp vec4 scanP; uniform highp float scanId;
void main() {
	scanInner();
	if (scanMode == 0) return;
	if (scanMode == 2) {
		highp float front = scanP.y / (texelFetch(scanDepth, ivec2(gl_FragCoord.xy), 0).r + scanP.x), here = scanP.y / (gl_FragCoord.z + scanP.x);
		if (abs(here - front) > scanP.z + scanP.w * front) discard;
	}
	highp vec3 c = max(pc_fragColor.rgb, 0.0);
	pc_fragColor = vec4(sqrt(c / (1.0 + c)), scanId);
}`
		return f.call(this, sh, src)
	})
	const locs = new WeakMap()
	hook('useProgram', function (f, a) {
		const r = f.apply(this, a), p = a[0], s = state(this)
		s.prog = p
		if (p && !locs.has(p)) {
			const l = Object.fromEntries(['scanDepth', 'scanMode', 'scanP', 'scanId'].map(n => [n, this.getUniformLocation(p, n)]))
			locs.set(p, l)
			if (l.scanDepth) this.uniform1i(l.scanDepth, UNIT) // a unit of its own from the start: two kinds of sampler on one is an error
		}
		return r
	})
	function around(gl, draw) {
		if (!S.pass) return draw()
		const s = state(gl), l = locs.get(s.prog)
		if (!s.depthMask || s.on.has(gl.POLYGON_OFFSET_FILL)) return
		if (!l?.scanMode) { S.unpatched.add(S.id); return }
		const blend = s.on.has(gl.BLEND), test = s.on.has(gl.DEPTH_TEST), first = S.pass === 'win'
		gl.uniform1i(l.scanMode, first ? 1 : 2); gl.uniform1f(l.scanId, S.id); gl.uniform4f(l.scanP, ...S.proj, ...EPS)
		if (first) orig.disable.call(gl, gl.BLEND)
		else { orig.enable.call(gl, gl.BLEND); orig.blendEquation.call(gl, S.pass === 'max' ? gl.MAX : gl.MIN); orig.disable.call(gl, gl.DEPTH_TEST) }
		draw()
		orig[blend ? 'enable' : 'disable'].call(gl, gl.BLEND); orig.blendEquationSeparate.call(gl, ...s.eq)
		if (test) orig.enable.call(gl, gl.DEPTH_TEST)
		gl.uniform1i(l.scanMode, 0)
	}
	for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) hook(n, function (f, a) { return around(this, () => f.apply(this, a)) })
	const wrapped = new WeakSet()
	hook('getExtension', function (f, a) {
		const e = f.apply(this, a), gl = this
		if (e && /multi_draw$/i.test(a[0]) && !wrapped.has(e)) {
			wrapped.add(e)
			for (const n of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL', 'multiDrawElementsInstancedWEBGL', 'multiDrawArraysInstancedWEBGL']) { const d = e[n].bind(e); e[n] = (...b) => around(gl, () => d(...b)) }
		}
		return e
	})
}

// scan(): the camera's view as it stands -> [{ pair, p: [x, y, z], area (m² facing the camera), contrast, mix, px, moving }]
export function createScan({ renderer, scene, camera, prof }) {
	const gl = renderer.getContext()
	if (!camera.reversedDepth && !renderer.state.buffers.depth.getReversed?.()) throw new Error('the scan needs EXT_clip_control (Chrome)')
	if (!gl.getExtension('EXT_color_buffer_float') || !gl.getExtension('EXT_float_blend')) throw new Error('the scan needs float render targets with blending')
	const ids = new Map(), drawn = [null]
	const direct = renderer.renderBufferDirect
	renderer.renderBufferDirect = (cam, scn, geometry, material, object, group) => {
		if (S.pass) {
			const k = object.id + '/' + material.id
			if (!ids.has(k)) { ids.set(k, drawn.length); drawn.push({ object, material }) }
			S.id = ids.get(k)
		}
		return direct(cam, scn, geometry, material, object, group)
	}
	const label = id => {
		const { object, material } = drawn[id]
		let t = object; while (t.parent && t.parent !== scene) t = t.parent
		return [prof.labelOf(t) || t.name || t.type, object.name || object.parent?.name, material.name].filter(Boolean).join(' / ') + (object.isInstancedMesh ? ' (instanced)' : '')
	}
	let W = 0, H = 0, near, all, copy, quad, cam, buf
	function size() {
		const w = renderer.domElement.width, h = renderer.domElement.height
		if (w === W && h === H) return
		W = w; H = h
		const o = { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }
		near = new THREE.WebGLRenderTarget(W, H, { ...o, depthTexture: new THREE.DepthTexture(W, H, THREE.FloatType) })
		all = new THREE.WebGLRenderTarget(W, H, { ...o, depthBuffer: false }); copy = new THREE.WebGLRenderTarget(W, H, { ...o, depthBuffer: false })
		buf = Array.from({ length: 4 }, () => new Float32Array(W * H * 4))
		quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
			uniforms: { d: { value: near.depthTexture } }, depthTest: false, depthWrite: false, toneMapped: false,
			vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
			fragmentShader: 'uniform highp sampler2D d; void main() { gl_FragColor = vec4(texelFetch(d, ivec2(gl_FragCoord.xy), 0).r); }',
		}))
		quad.frustumCulled = false; cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
	}
	return function scan(opts) {
		size()
		const auto = renderer.autoClear, shadows = renderer.shadowMap.needsUpdate, before = renderer.getRenderTarget(), e = camera.projectionMatrix.elements
		renderer.autoClear = false; renderer.shadowMap.needsUpdate = false
		camera.updateMatrixWorld()
		S.proj = [e[10], e[14]]
		const pass = (name, rt, clear, out) => {
			renderer.setRenderTarget(rt)
			if (rt === near) renderer.clear()
			gl.clearBufferfv(gl.COLOR, 0, clear)
			S.pass = name
			try { renderer.render(scene, camera) } finally { S.pass = '' }
			renderer.readRenderTargetPixels(rt, 0, 0, W, H, out)
		}
		const bind = tex => { // the first pass's depth on its own unit, behind three.js's back
			const was = gl.getParameter(gl.ACTIVE_TEXTURE)
			gl.activeTexture(gl.TEXTURE0 + UNIT); gl.bindTexture(gl.TEXTURE_2D, tex); gl.activeTexture(was)
		}
		try {
			pass('win', near, [0, 0, 0, 0], buf[0])
			renderer.setRenderTarget(copy); renderer.render(quad, cam); renderer.readRenderTargetPixels(copy, 0, 0, W, H, buf[3])
			bind(renderer.properties.get(near.depthTexture).__webglTexture)
			pass('max', all, [-1, -1, -1, -1], buf[1])
			pass('min', all, [1e9, 1e9, 1e9, 1e9], buf[2])
		} finally {
			bind(null) // or the next first pass would read what it draws to
			renderer.autoClear = auto; renderer.shadowMap.needsUpdate = shadows; renderer.setRenderTarget(before)
		}
		let n = 0; for (let i = 3; i < buf[0].length; i += 4) if (buf[0][i]) n++
		scan.covered = n / (W * H); scan.untested = S.unpatched.size // share of the picture looked at; things drawn without the test
		const v = new THREE.Vector3()
		return patches(buf[0], buf[1], buf[2], W, H, opts).map(f => {
			const x = f.at % W, y = Math.floor(f.at / W), z = e[14] / (buf[3][f.at * 4] + e[10]), m = 2 * z / e[5] / H
			v.set((2 * (x + 0.5) / W - 1) * z / e[0], (2 * (y + 0.5) / H - 1) * z / e[5], -z).applyMatrix4(camera.matrixWorld)
			const pair = f.a === f.b ? label(f.a) + ' with itself' : [label(f.a), label(f.b)].sort().join('  ×  ')
			return { pair, p: v.toArray(), area: f.px * m * m, contrast: f.contrast, mix: f.mix, px: f.px, dist: z, at: [x, H - 1 - y] }
		})
	}
}

// Does the scan see at all? A red panel in the plane of a white one must be found, a green one 5 cm in front of a
// white one must not. Draws them high over the city, looks, takes them away; returns what went wrong, or ''.
export function selfCheck({ scene, camera }, scan) {
	const g = new THREE.PlaneGeometry(20, 20), group = new THREE.Group()
	const panel = (name, color, x, z) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color })); m.name = name; m.position.set(x, 3000, z); group.add(m) }
	panel('check red', 0xff0000, -12, 0); panel('check white', 0xffffff, -17, 0); panel('check green', 0x00ff00, 12, 0.05); panel('check back', 0xffffff, 17, 0)
	scene.add(group); group.updateMatrixWorld(true)
	const pos = camera.position.clone(), q = camera.quaternion.clone()
	camera.position.set(9, 3006, 60); camera.lookAt(0, 3000, 0)
	const found = scan().map(f => f.pair)
	camera.position.copy(pos); camera.quaternion.copy(q); camera.updateMatrixWorld()
	scene.remove(group); g.dispose()
	if (!found.some(p => p.includes('check red') && p.includes('check white'))) return 'two panels in one plane were not found'
	return found.some(p => p.includes('check green')) ? 'panels 5 cm apart were reported' : ''
}
