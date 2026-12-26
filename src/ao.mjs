// Ambient occlusion, a trial (?ao=1; ?ao=view shows it alone): corners, lanes, arcades and the foot of walls get
// darker where the geometry round them keeps the sky's light out. n8ao (N8python, CC0) works it out from the depth
// the scene was drawn with, at half resolution. As with the glow (glow.mjs), the output pass applies it, so the
// multisampled buffer is not written to again and the passes never swap buffers.
// See-through things (water, glows, trails) write no depth: they get the shade of what is behind them.
import * as THREE from 'three'
import { N8AOPass } from 'n8ao'

const RADIUS = 2 // m: how far a wall shades what is beside it (at 4 the shade is blotchy on walls close to the camera)
const NEAR = 250, FAR = 500 // m over the ground: the shade fades out between them, and the pass is off above

export class AoPass extends N8AOPass {
	// target: the composer's buffer the scene is drawn into
	constructor(scene, camera, target) {
		super(scene, camera, 1, 1)
		this.needsSwap = false
		// it would draw the scene a second time for its own depth: give it the depth of the buffer just drawn. 24 bits,
		// as the buffer had without a texture, so what is drawn on top of what does not change
		target.depthTexture = new THREE.DepthTexture(target.width, target.height, THREE.UnsignedIntType)
		this.beautyRenderTarget.dispose()
		this.beautyRenderTarget = target
		this.autoDetectTransparency = false // searches the whole scene every frame, then draws its see-through parts twice more
		this.shade = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false })
		this.strength = 1; this.night = 0
		const c = this.configuration
		c.autoRenderBeauty = false; c.transparencyAware = false; c.gammaCorrection = false
		c.renderMode = 1 // the shade alone, not multiplied into the picture
		c.halfRes = true
		c.aoRadius = RADIUS; c.distanceFalloff = 1; c.intensity = 3
		this.setQualityMode('Medium')
	}
	setSize(w, h) {
		super.setSize(w, h)
		this.shade?.setSize(this.width, this.height)
	}
	render(renderer, writeBuffer, readBuffer, ...rest) {
		this.renderToScreen = false
		super.render(renderer, this.shade, readBuffer, ...rest)
	}
	// height: the camera's over the ground; night: 0 by day, 1 at night
	update(height, night) {
		this.night = night
		this.strength = 1 - THREE.MathUtils.smoothstep(height, NEAR, FAR)
		this.enabled = this.strength > 0
	}
}

// the output pass darkens the picture before the glow is added and before tone mapping (after addGlow). What shines by
// itself (lit windows, lamps, the sky by the sun) is not darkened: told by its brightness, which at night is less than a
// sunlit wall's by day
export function addAo(outputPass, ao, { view = false } = {}) {
	const m = outputPass.material, read = 'gl_FragColor = texture2D( tDiffuse, vUv );', render = outputPass.render
	if (!m.fragmentShader.includes(read)) throw new Error('ao: OutputPass has changed')
	m.uniforms.tAo = { value: ao.shade.texture }; m.uniforms.uAo = { value: 0 }; m.uniforms.uShine = { value: new THREE.Vector2() }
	m.fragmentShader = m.fragmentShader.replace('uniform sampler2D tDiffuse', 'uniform sampler2D tAo; uniform float uAo; uniform vec2 uShine;\n		uniform sampler2D tDiffuse')
		.replace(read, read + `
			if (uAo > 0.0) {
				float shade = texture2D(tAo, vUv).r, shine = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
				${view ? 'gl_FragColor.rgb = vec3(shade);' : 'gl_FragColor.rgb *= mix(1.0, shade, uAo * (1.0 - smoothstep(uShine.x, uShine.y, shine)));'}
			}`)
	outputPass.render = function (...a) { m.uniforms.uAo.value = ao.enabled ? ao.strength : 0; m.uniforms.uShine.value.set(0.8 - 0.55 * ao.night, 1.6 - 1.05 * ao.night); render.apply(this, a) }
}
