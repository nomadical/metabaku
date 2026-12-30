// Shade in corners, under eaves, sills and cars, where little of the sky gets in: found from the picture's own depth, along
// two slices through each spot (Jimenez et al., "Practical Realtime Strategies for Accurate Indirect Occlusion"), at half
// the picture's size, then smoothed over four by four spots of like depth. The slice sums are after Volta's shade.js
// (github.com/jcllobet/volta, MIT, lib/volta-LICENSE.txt). The output pass mixes it in before the glow, so that lamps and
// lit windows keep their light. Needs the reversed depth buffer.
import * as THREE from 'three'
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

const REACH = 260 // m: farther off, the shade is too small to see and fades out
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'
const DEPTH = 'uniform highp sampler2D tZ; uniform float uNear; float zAt(vec2 q) { return uNear / max(textureLod(tZ, q, 0.0).r, 1e-7); }'

const FIND = `precision highp float; varying vec2 vUv; uniform vec2 uTan, uPx; ${DEPTH}
vec3 at(vec2 q, float z) { return vec3((q * 2.0 - 1.0) * uTan * z, -z); }
void main() {
	float z = zAt(vUv);
	if (z > ${REACH.toFixed(1)}) { gl_FragColor = vec4(1.0); return; }
	vec3 p = at(vUv, z), w = normalize(-p);
	// the surface's own direction, from the nearer neighbour on each side: true up to an edge
	float zl = zAt(vUv - vec2(uPx.x, 0.0)), zr = zAt(vUv + vec2(uPx.x, 0.0)), zd = zAt(vUv - vec2(0.0, uPx.y)), zu = zAt(vUv + vec2(0.0, uPx.y));
	vec3 dx = abs(zl - z) < abs(zr - z) ? p - at(vUv - vec2(uPx.x, 0.0), zl) : at(vUv + vec2(uPx.x, 0.0), zr) - p;
	vec3 dy = abs(zd - z) < abs(zu - z) ? p - at(vUv - vec2(0.0, uPx.y), zd) : at(vUv + vec2(0.0, uPx.y), zu) - p;
	vec3 n = normalize(cross(dx, dy)); if (dot(n, w) < 0.02) n = normalize(n + w * (0.02 - dot(n, w)));
	ivec2 c = ivec2(gl_FragCoord.xy);
	float turn = float((((c.x + c.y) & 3) << 2) + (c.x & 3)) / 16.0, off = float((c.y - c.x) & 3) * 0.25 + 0.125;
	float R = clamp(z * 0.16, 0.7, 3.4), sr = min(R / (uTan.y * z) * 0.5, 0.3), open = 0.0; vec2 asp = vec2(uTan.y / uTan.x, 1.0);
	for (int s = 0; s < 2; s++) {
		float a = (float(s) + turn) * 1.5707963; vec2 d = vec2(cos(a), sin(a)); vec3 sd = vec3(d, 0.0), od = sd - dot(sd, w) * w, ax = normalize(cross(sd, w)), pn = n - ax * dot(n, ax);
		float pl = length(pn), cn = clamp(dot(pn, w) / max(pl, 1e-4), -1.0, 1.0), na = sign(dot(od, pn)) * acos(cn), h[2]; h[0] = h[1] = -1.0;
		for (int k = 0; k < 2; k++) for (int i = 0; i < 5; i++) {
			float t = (float(i) + off) / 5.0; t = t * t * sr + 1.2 * uPx.y;
			vec2 q = vUv + d * asp * t * (k == 0 ? -1.0 : 1.0); if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) break;
			vec3 o = at(q, zAt(q)) - p; float l = length(o), f = clamp(1.0 - (l - R * 0.55) / (R * 0.6), 0.0, 1.0), e = mix(-1.0, dot(o, w) / max(l, 1e-4), f);
			h[k] = e > h[k] ? e : mix(h[k], e, 0.3); // something thin hides little
		}
		float h0 = na + max(-acos(clamp(h[0], -1.0, 1.0)) - na, -1.5707963), h1 = na + min(acos(clamp(h[1], -1.0, 1.0)) - na, 1.5707963);
		open += pl * 0.25 * (cn * 2.0 + 2.0 * (h0 + h1) * sin(na) - cos(2.0 * h0 - na) - cos(2.0 * h1 - na));
	}
	open = clamp(open * 0.5, 0.0, 1.0);
	gl_FragColor = vec4(mix(open, 1.0, smoothstep(${(REACH * 0.5).toFixed(1)}, ${REACH.toFixed(1)}, z)));
}`
const CALM = `precision highp float; varying vec2 vUv; uniform sampler2D tA; uniform vec2 uPx; ${DEPTH}
void main() {
	float z = zAt(vUv), s = 0.0, w = 0.0;
	for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec2 q = vUv + (vec2(x, y) + 0.5) * uPx; float k = max(0.0, 1.0 - abs(zAt(q) - z) / (z * 0.035 + 0.03)) + 1e-3; s += texture2D(tA, q).r * k; w += k; }
	gl_FragColor = vec4(s / w);
}`

export class CornerShade extends Pass {
	constructor(camera, source) { // source: the target the scene is drawn into
		super(); this.needsSwap = false; this.camera = camera
		source.depthTexture ||= new THREE.DepthTexture(source.width, source.height, THREE.FloatType)
		const rt = () => new THREE.WebGLRenderTarget(Math.ceil(source.width / 2), Math.ceil(source.height / 2), { format: THREE.RedFormat, depthBuffer: false })
		this.raw = rt(); this.calm = rt(); this.source = source
		const near = this.near = { value: 1 }, px = this.px = { value: new THREE.Vector2() }, tZ = { value: source.depthTexture }
		const mat = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms: { tZ, uNear: near, uPx: px, ...uniforms }, depthTest: false, depthWrite: false, toneMapped: false })
		this.find = mat(FIND, { uTan: { value: this.tan = new THREE.Vector2() } }); this.smooth = mat(CALM, { tA: { value: this.raw.texture } }); this.quad = new FullScreenQuad()
	}
	setSize(w, h) { for (const t of [this.raw, this.calm]) t.setSize(Math.ceil(w / 2), Math.ceil(h / 2)) }
	render(renderer) {
		const e = this.camera.projectionMatrix.elements; this.tan.set(1 / e[0], 1 / e[5]); this.near.value = this.camera.near; this.px.value.set(1 / this.raw.width, 1 / this.raw.height)
		const auto = renderer.autoClear; renderer.autoClear = false
		for (const [m, t] of [[this.find, this.raw], [this.smooth, this.calm]]) { this.quad.material = m; renderer.setRenderTarget(t); this.quad.render(renderer) }
		renderer.autoClear = auto
	}
	dispose() { this.raw.dispose(); this.calm.dispose(); this.find.dispose(); this.smooth.dispose(); this.quad.dispose() }
}

// the output pass darkens what is shut in, warmly (light that has bounced about between walls of sandstone), and spares what
// shines by itself or lies in full sun. Call after the other changes to that pass: this one then comes before them.
export function addShade(outputPass, shade, strength = 0.85) {
	const m = outputPass.material, read = 'gl_FragColor = texture2D( tDiffuse, vUv );', render = outputPass.render, u = { value: strength }
	if (!m.fragmentShader.includes(read)) throw new Error('cornerShade: OutputPass has changed')
	m.uniforms.tShade = { value: shade.calm.texture }; m.uniforms.uShade = { value: 0 }
	m.fragmentShader = m.fragmentShader.replace('uniform sampler2D tDiffuse', 'uniform sampler2D tShade; uniform float uShade;\n		uniform sampler2D tDiffuse')
		.replace(read, read + `
			if (uShade > 0.0) {
				float shut = (1.0 - texture2D(tShade, vUv).r) * uShade, lit = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
				shut *= 1.0 - 0.75 * smoothstep(0.7, 2.2, lit);
				gl_FragColor.rgb *= pow(vec3(1.0 - shut), vec3(0.88, 1.0, 1.1));
			}`)
	outputPass.render = function (...a) { m.uniforms.uShade.value = shade.enabled ? u.value : 0; render.apply(this, a) }
	return u
}
