// The point of the city under a screen point. Terrain, streets and houses get their heights in the vertex
// shader (terrain.mjs), so a CPU raycast would miss them: this draws the scene again into a single pixel and
// reads back its depth.
import * as THREE from 'three'

export function createPicker(renderer, scene, camera) {
	let rt = null, out, quad, cam
	const bytes = new Uint8Array(4), bits = new DataView(bytes.buffer)
	function init() {
		rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(1, 1, THREE.FloatType) })
		out = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false })
		quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
			uniforms: { tDepth: { value: rt.depthTexture } }, depthTest: false, depthWrite: false, toneMapped: false,
			vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
			// the float's own four bytes: exact, and readable on every device
			fragmentShader: `uniform highp sampler2D tDepth;
void main() {
	uint b = floatBitsToUint(texelFetch(tDepth, ivec2(0), 0).r);
	gl_FragColor = vec4(uvec4(b >> 24, b >> 16, b >> 8, b) & 255u) / 255.0;
}`,
		}))
		quad.frustumCulled = false
		cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
	}
	// (x, y) in CSS pixels from the canvas's corner -> world point, or null for the sky
	return function pick(x, y) {
		if (!rt) init()
		const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight, before = renderer.getRenderTarget()
		x = Math.max(0, Math.min(w - 1, Math.floor(x))); y = Math.max(0, Math.min(h - 1, Math.floor(y)))
		camera.updateMatrixWorld()
		camera.setViewOffset(w, h, x, y, 1, 1)
		renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera)
		renderer.setRenderTarget(out); renderer.render(quad, cam)
		renderer.readRenderTargetPixels(out, 0, 0, 1, 1, bytes)
		renderer.setRenderTarget(before)
		const e = camera.projectionMatrix.elements, d = bits.getFloat32(0), reversed = camera.reversedDepth
		let p = null
		if (reversed ? d > 0 : d < 1) {
			// distance along the view axis: from the projection, or from the logarithmic depth buffer
			const z = reversed ? e[14] / (d + e[10]) : Math.pow(2, d * Math.log2(camera.far + 1)) - 1
			p = new THREE.Vector3(z * e[8] / e[0], z * e[9] / e[5], -z).applyMatrix4(camera.matrixWorld)
		}
		camera.clearViewOffset()
		return p
	}
}
