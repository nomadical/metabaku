// The glow round lamps, windows and trains at night: three.js' bloom, but added to the picture by the output pass, which
// reads every pixel anyway. UnrealBloomPass blends it into the buffer the scene was drawn to. That one is multisampled:
// the whole picture was loaded and averaged down a second time each frame, after three.js had already told the driver
// that its samples were no longer needed (invalidateFramebuffer), so what came back was up to the driver.
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'

export class GlowPass extends UnrealBloomPass {
	// as UnrealBloomPass.render (three.js 0.187) up to its last step, the blend: that is addGlow's
	render(renderer, writeBuffer, readBuffer) {
		renderer.getClearColor(this._oldClearColor)
		const alpha = renderer.getClearAlpha(), autoClear = renderer.autoClear
		renderer.autoClear = false
		renderer.setClearColor(this.clearColor, 0)
		const draw = (material, target) => { this._fsQuad.material = material; renderer.setRenderTarget(target); renderer.clear(); this._fsQuad.render(renderer) }
		// what is bright enough
		this.highPassUniforms.tDiffuse.value = readBuffer.texture
		this.highPassUniforms.luminosityThreshold.value = this.threshold
		draw(this.materialHighPassFilter, this.renderTargetBright)
		// blurred, each time at half the size
		let from = this.renderTargetBright
		for (let i = 0; i < this.nMips; i++) {
			const m = this.separableBlurMaterials[i], u = m.uniforms, across = this.renderTargetsHorizontal[i], down = this.renderTargetsVertical[i]
			u.colorTexture.value = from.texture; u.direction.value = UnrealBloomPass.BlurDirectionX; draw(m, across)
			u.colorTexture.value = across.texture; u.direction.value = UnrealBloomPass.BlurDirectionY; draw(m, down)
			from = down
		}
		// all sizes together
		const c = this.compositeMaterial.uniforms
		c.bloomStrength.value = this.strength; c.bloomRadius.value = this.radius; c.bloomTintColors.value = this.bloomTintColors
		draw(this.compositeMaterial, this.glow)
		renderer.setClearColor(this._oldClearColor, alpha)
		renderer.autoClear = autoClear
	}
	get glow() { return this.renderTargetsHorizontal[0] }
}

// the output pass adds the glow (while the pass is enabled) before tone mapping, where the blend used to put it
export function addGlow(outputPass, bloom) {
	const m = outputPass.material, read = 'gl_FragColor = texture2D( tDiffuse, vUv );', render = outputPass.render
	if (!m.fragmentShader.includes(read)) throw new Error('glow: OutputPass has changed')
	m.uniforms.tGlow = { value: bloom.glow.texture }; m.uniforms.uGlow = { value: 0 }
	m.fragmentShader = m.fragmentShader.replace('uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse, tGlow; uniform float uGlow;')
		.replace(read, read + '\n			if (uGlow > 0.0) gl_FragColor += texture2D(tGlow, vUv);')
	outputPass.render = function (...a) { m.uniforms.uGlow.value = bloom.enabled ? 1 : 0; render.apply(this, a) }
}
