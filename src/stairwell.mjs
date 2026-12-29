// A flight of steps down through the pavement. The ground has no hole there: what lies below is drawn where one looks
// through the opening, at the depth of the opening itself, so the paving stays behind it and people pass in front.
import * as THREE from 'three'

// m: the frame it lies in [along, up, out]; x0, x1, z0, z1: the opening, at height top; it goes down from x0 to x1 (deep m),
// where a lit door stands in the side z0; end: the door is in the wall at the foot instead. -> as reliefKit.mjs' finish()
export function buildStairwell({ m, x0, x1, z0, z1, top, deep, landing = 0.8, end = false }) {
	const pos = [], col = [], lit = [], quad = (a, b, c, d, hex, l = 0) => { const k = new THREE.Color(hex); for (const p of [a, b, c, a, c, d]) { pos.push(...p); const s = l ? 1 : 1 - 0.62 * Math.min(1, (top - p[1]) / deep); col.push(k.r * s, k.g * s, k.b * s); lit.push(l) } }
	const n = Math.round(deep / 0.18), run = (x1 - x0 - landing) / n, h = deep / n, B = top - deep, STEP = 0xb4aea4, WALL = 0xa09a90
	for (let i = 0; i < n; i++) { const a = x0 + i * run, y = top - (i + 1) * h; quad([a, y + h, z0], [a, y + h, z1], [a, y, z1], [a, y, z0], 0x88827a); quad([a, y, z0], [a + run, y, z0], [a + run, y, z1], [a, y, z1], i % 2 ? STEP : 0xa8a298); quad([a + run - 0.06, y + 0.015, z0], [a + run, y + 0.015, z0], [a + run, y + 0.015, z1], [a + run - 0.06, y + 0.015, z1], 0x4c463c) } // a dark strip on every edge
	quad([x1 - landing, B, z0], [x1, B, z0], [x1, B, z1], [x1 - landing, B, z1], STEP)
	for (const z of [z0, z1]) quad([x0, B, z], [x1, B, z], [x1, top, z], [x0, top, z], WALL); quad([x1, B, z0], [x1, B, z1], [x1, top, z1], [x1, top, z0], WALL)
	if (end) { const e = x1 - 0.012, c = (z0 + z1) / 2; quad([e, B, c - 0.46], [e, B, c + 0.46], [e, B + 1.98, c + 0.46], [e, B + 1.98, c - 0.46], 0x2a2521); quad([e - 0.01, B + 0.05, c - 0.4], [e - 0.01, B + 0.05, c + 0.4], [e - 0.01, B + 1.92, c + 0.4], [e - 0.01, B + 1.92, c - 0.4], 0xffdfa6, 1) }
	else { const e = z0 + 0.012, d0 = x1 - 0.76, d1 = x1 - 0.06; quad([d0 - 0.05, B, e], [d1 + 0.04, B, e], [d1 + 0.04, B + 1.95, e], [d0 - 0.05, B + 1.95, e], 0x2a2521); quad([d0, B + 0.05, e + 0.01], [d1, B + 0.05, e + 0.01], [d1, B + 1.9, e + 0.01], [d0, B + 1.9, e + 0.01], 0xffdfa6, 1) }
	for (const [a, b] of [[z0 + 0.05, z0 + 0.09], [z1 - 0.09, z1 - 0.05]]) quad([x0, top - 0.02, a], [x1 - landing, B + 0.9, a], [x1 - landing, B + 0.9, b], [x0, top - 0.02, b], 0x2b2a28) // handrails
	const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aLit', new THREE.Float32BufferAttribute(lit, 1))
	const uNight = { value: 0 }, mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), inv = m.clone().invert()
	mat.onBeforeCompile = sh => {
		Object.assign(sh.uniforms, { uNight, uInv: { value: inv }, uFrame: { value: m }, uHole: { value: new THREE.Vector4(x0, x1, z0, z1) }, uTop: { value: top }, uVP: { value: new THREE.Matrix4() } }); mat.userData.uVP = sh.uniforms.uVP
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLit; varying vec3 vIn; varying float vLit;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = position; vLit = aLit;')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform mat4 uInv, uFrame, uVP; uniform vec4 uHole; uniform float uTop, uNight; varying vec3 vIn; varying float vLit;')
			.replace('#include <logdepthbuf_fragment>', `
			vec3 eye = (uInv * vec4(cameraPosition, 1.0)).xyz; if (eye.y < uTop) discard;
			vec3 ray = vIn - eye; float s = (uTop - eye.y) / min(ray.y, -1e-4); vec2 q = eye.xz + ray.xz * s;
			if (s > 1.001 || q.x < uHole.x || q.x > uHole.y || q.y < uHole.z || q.y > uHole.w) discard;
			float len = length(ray); vec4 c = uVP * uFrame * vec4(eye + ray * (s + (-0.06 + 0.24 * min(1.0, len * (1.0 - s) / 12.0)) / len), 1.0); // the nearer of two still hides the other
			#if defined( USE_LOGARITHMIC_DEPTH_BUFFER ) || defined( USE_LOGDEPTHBUF )
				gl_FragDepth = log2(1.0 + c.w) * logDepthBufFC * 0.5;
			#elif defined( USE_REVERSED_DEPTH_BUFFER )
				gl_FragDepth = c.z / c.w;
			#else
				gl_FragDepth = c.z / c.w * 0.5 + 0.5;
			#endif`)
			.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(mix(0.62, 0.11, uNight), mix(0.8, 1.1, uNight), vLit);')
	}
	const mesh = new THREE.Mesh(g, mat), group = new THREE.Group(), at = new THREE.Vector3((x0 + x1) / 2, top, (z0 + z1) / 2).applyMatrix4(m); mesh.matrixAutoUpdate = false; mesh.matrix.copy(m); mesh.name = 'stairwell'; group.add(mesh); group.name = 'stairwell'
	mesh.onBeforeRender = (r, s, camera) => { mat.userData.uVP?.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse) }
	return { group, materials: [mat], update(night) { uNight.value = night }, far(eye, zoom = 1) { group.visible = Math.hypot(eye.x - at.x, eye.y - at.y, eye.z - at.z) * zoom < 70 } }
}
