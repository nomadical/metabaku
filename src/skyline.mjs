// Two landmarks seen from all over the city, modelled by hand from photos (Wikimedia Commons): the TV Tower and the
// Crystal Hall. Both with their lights at night.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// ---------- the TV Tower ----------
// a white concrete shaft on a flared foot; two thirds up a pod widening upwards in steps, like a stack of dishes, a low
// dome on it, dark aerials round a drum, then a mast in red and white with rings
export function tvTower(at, H, proj, uNight, uTime) {
	const parts = []
	const add = (g, hex, glow = 0) => { // glow: 1 shines warm at night, 2 the shaft's colour rings
		g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv')
		const n = g.attributes.position.count, c = new THREE.Color(hex), col = new Float32Array(n * 3)
		for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3)
		g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n).fill(glow), 1)); parts.push(g)
	}
	const lathe = (prof, hex, glow, seg = 32) => add(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.001), y)), seg), hex, glow)
	const box = (r, t, y, w, h, d, hex, glow) => add(new THREE.BoxGeometry(w, h, d).translate(0, y + h / 2, r).rotateY(t), hex, glow)
	const WHITE = 0xe4e2db, SHADE = 0xbfc0bc, DARK = 0x3d4246, RED = 0xa8322c
	lathe([[19, 0], [19, 5], [18, 5.4], [0, 5.5]], SHADE, 0); lathe([[18.1, 1], [18.1, 4]].map(([r, y]) => [r + 1, y]), 0x47545c, 1) // the low hall round its foot
	lathe([[14, 5], [11.2, 14], [9.2, 30], [8.1, 55], [7.2, 100], [6.6, 156]], WHITE, 2, 40)
	for (let y = 24; y < 152; y += 16) for (const t of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) { const r = 9.6 - (y - 24) * 0.022; for (const s of [-0.13, 0.13]) box(r - 0.35, t + s, y, 0.9, 1.8, 0.5, DARK, 1) } // small windows in pairs
	// the pod: five dishes, each wider than the one below, dark in the joints; the top one glazed all round
	const R = [8.4, 10.8, 13.4, 16], Y = [156, 161, 166, 171]
	R.forEach((r, i) => { lathe([[r - 2.4, Y[i] - 0.6], [r, Y[i] + 0.5], [r, Y[i] + 3.2], [r - 1.2, Y[i] + 3.6]], WHITE, 0, 40); lathe([[r - 1.2, Y[i] + 3.6], [r - 0.6, Y[i] + 4.6]], DARK, 1, 40) })
	lathe([[15.6, 175.6], [19.4, 176.6], [19.6, 179]], WHITE, 0, 48); lathe([[19.4, 179], [19.4, 182]], 0x55656d, 1, 48); lathe([[20, 182], [20, 183.2], [18.6, 183.4], [16, 185.6], [11.5, 188], [8, 189]], WHITE, 0, 48)
	for (let i = 0; i < 36; i++) box(19.45, i * Math.PI / 18, 179, 0.4, 3, 0.35, WHITE)
	for (let i = 0; i < 18; i++) box(17.6, i * Math.PI / 9, 183.6, 1.5, 0.9, 0.5, DARK, 1) // lights in the dome's edge
	// the aerials' drum, with platforms, dishes and poles
	lathe([[6.4, 188.5], [5.6, 191], [5.2, 206], [3, 208], [2.7, 214]], SHADE, 0, 20)
	for (const [y, r] of [[193, 8.6], [199.5, 9.4], [206, 7.6]]) { lathe([[4.8, y], [r, y], [r, y + 0.6], [4.8, y + 0.7]], 0x6a7075, 0, 24); lathe([[r, y + 0.6], [r, y + 1.7]], 0x565c61, 0, 24) }
	for (let i = 0; i < 9; i++) { const t = i * 2.4, y = 194 + (i % 3) * 5.4, g = new THREE.SphereGeometry(1.7, 10, 5, 0, Math.PI * 2, 0, 0.9).scale(1, 0.6, 1).rotateX(-Math.PI / 2).translate(0, y + 1.4, 7.6).rotateY(t); add(g, 0xd9d9d4) }
	for (let i = 0; i < 12; i++) box(8.4, i * Math.PI / 6 + 0.2, 194, 0.22, 9 + (i % 3) * 3, 0.22, DARK)
	// the mast
	const bands = [[214, 226, 2.3, WHITE], [226, 238, 2.1, RED], [238, 250, 1.8, WHITE], [250, 262, 1.55, RED], [262, 274, 1.25, WHITE], [274, 285, 1, RED], [285, 296, 0.75, WHITE], [296, H, 0.4, RED]]
	for (const [a, b, r, hex] of bands) lathe([[r, a], [r * 0.94, b]], hex, 0, 10)
	for (const [y, r] of [[214, 4.4], [238, 4], [262, 3], [285, 2]]) lathe([[r, y], [r, y + 0.7], [0.4, y + 0.9]], 0x8a8f93, 0, 16)
	for (const [y, h, r] of [[240, 18, 2.6], [264, 17, 2.1]]) for (let i = 0; i < 4; i++) box(r, i * Math.PI / 2, y, 0.9, h, 0.25, i % 2 ? WHITE : SHADE)
	const g = mergeGeometries(parts), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.05, side: THREE.DoubleSide })
	mat.onBeforeCompile = sh => {
		sh.uniforms.uNight = uNight; sh.uniforms.uTime = uTime
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow; varying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY = position.y; vGlow = aGlow;')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; uniform float uTime; varying float vGlow; varying float vY;')
			.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
				{ // rings of light up the shaft, their colour slowly changing; the pod's windows warm, its concrete floodlit
					float ring = step(1.5, vGlow) * step(0.82, fract(vY / 9.0));
					vec3 c = 0.5 + 0.5 * cos(6.2832 * (uTime * 0.03 + vY * 0.004 + vec3(0.0, 0.33, 0.67)));
					float warm = step(0.5, vGlow) * step(vGlow, 1.5);
					totalEmissiveRadiance += (c * ring * 1.6 + vec3(1.0, 0.75, 0.45) * warm * 1.1 + diffuseColor.rgb * (0.1 + 0.16 * step(156.0, vY) * step(vY, 190.0)) * (1.0 - warm)) * uNight;
				}`)
	}
	const m = new THREE.Mesh(g, mat), [x, z] = proj(at[0], at[1])
	m.castShadow = true; m.position.set(x, 0, z)
	return { mesh: m, top: new THREE.Vector3(x, H, z), extra: [new THREE.Vector3(x, 190, z)] }
}

// ---------- the Crystal Hall ----------
// a ring of great dark diamonds standing on their points, folded along the middle, their tips over a pale ridged roof;
// between their feet purple soffits lean in to glazed ways in. At night points of light along every line
export function crystalHall(spec, proj, uNight, uTime) {
	const R = spec.ring.slice(0, -1).map(([lon, lat]) => proj(lon, lat))
	let area = 0; R.forEach((p, i) => { const q = R[(i + 1) % R.length]; area += p[0] * q[1] - q[0] * p[1] })
	const sgn = area > 0 ? 1 : -1, cum = [0]
	R.forEach((p, i) => { const q = R[(i + 1) % R.length]; cum.push(cum[i] + Math.hypot(q[0] - p[0], q[1] - p[1])) })
	const L = cum[R.length], n = Math.max(8, Math.round(L / 19)), seg = L / n, cx = R.reduce((a, p) => a + p[0], 0) / R.length, cz = R.reduce((a, p) => a + p[1], 0) / R.length
	const on = s => { s = ((s % L) + L) % L; let k = 0; while (cum[k + 1] < s) k++; const p = R[k], q = R[(k + 1) % R.length], f = (s - cum[k]) / (cum[k + 1] - cum[k] || 1); return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f] }
	// outwards: across the chord from a little before to a little after, so the corners turn softly
	const out = (s, d, y) => { const p = on(s), a = on(s - 9), b = on(s + 9), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] + sgn * (b[1] - a[1]) / l * d, y, p[1] - sgn * (b[0] - a[0]) / l * d] }
	const inner = (p, k, y) => [cx + (p[0] - cx) * k, y, cz + (p[2] - cz) * k]
	const H = spec.h, TIP = H + 5, MID = H * 0.4, pos = [], bar = [], kind = []
	const tri = (a, b, c, h, k) => { pos.push(...a, ...b, ...c); bar.push(1, 0, 0, 0, 1, 0, 0, 0, 1); for (let i = 0; i < 3; i++) kind.push(h, k) } // k: 0 dark skin, 1 soffit, 2 glass, 3 roof
	for (let i = 0; i < n; i++) {
		const s0 = i * seg, s1 = s0 + seg, sm = s0 + seg / 2, h = (i * 0.618) % 1
		const S0 = out(s0, 1, MID), S1 = out(s1, 1, MID), M = out(sm, 6.5, MID), T = out(sm, 1, TIP), F = out(sm, 3.5, 0), T1 = out(sm + seg, 1, TIP), F1 = out(sm + seg, 3.5, 0), N = out(s1, -9, H * 0.74)
		tri(S0, M, T, h, 0); tri(M, S1, T, h, 0); tri(S0, F, M, h, 0); tri(F, S1, M, h, 0) // the diamond
		tri(T, S1, N, h, 0); tri(N, S1, T1, h, 0) // the fold between two tips
		const G = out(s1, -6, MID * 0.62), A = out(s1 - seg * 0.3, -6, 0), B = out(s1 + seg * 0.3, -6, 0)
		tri(F, A, S1, h, 1); tri(A, G, S1, h, 1); tri(G, B, S1, h, 1); tri(B, F1, S1, h, 1) // the soffit
		tri(A, B, G, h, 2) // the way in
		// the roof: from every tip a ridge runs in, from every fold a valley
		const Ti = inner(T, 0.7, H), Ni = inner(N, 0.7, H - 2), T1i = inner(T1, 0.7, H), C = [cx, H + 0.4, cz]
		tri(T, N, Ni, h, 3); tri(T, Ni, Ti, h, 3); tri(N, T1, T1i, h, 3); tri(N, T1i, Ni, h, 3); tri(Ti, Ni, C, h, 3); tri(Ni, T1i, C, h, 3)
	}
	const g = new THREE.BufferGeometry()
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(bar, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(kind, 2)); g.computeVertexNormals()
	const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.1, roughness: 0.55, side: THREE.DoubleSide })
	mat.onBeforeCompile = sh => {
		sh.uniforms.uNight = uNight; sh.uniforms.uTime = uTime
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aB; attribute vec2 aK; varying vec3 vB; varying vec2 vK; varying vec3 vWPos;')
			.replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = aB; vK = aK; vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; uniform float uTime; varying vec3 vB; varying vec2 vK; varying vec3 vWPos;')
			.replace('#include <color_fragment>', `#include <color_fragment>
				float cK = floor(vK.y + 0.5), edge = min(min(vB.x, vB.y), vB.z), far = clamp(fwidth(vWPos.y) * 0.9 - 0.2, 0.0, 1.0);
				float rail = smoothstep(0.42, 0.47, abs(fract(vWPos.y / 2.6) - 0.5)) * (1.0 - far), rim = 1.0 - smoothstep(0.012, 0.03, edge);
				vec3 skin = mix(vec3(0.075, 0.074, 0.076), vec3(0.34, 0.34, 0.34), clamp(rail * 0.7 + rim * 0.8, 0.0, 1.0));
				if (cK == 1.0) skin = mix(vec3(0.24, 0.20, 0.30), vec3(0.5), rim * 0.5);
				if (cK == 2.0) skin = mix(vec3(0.05, 0.07, 0.08), vec3(0.45, 0.10, 0.08), smoothstep(5.0, 6.5, vWPos.y) + rim);
				if (cK == 3.0) skin = vec3(0.70, 0.68, 0.61) * (1.0 - 0.18 * smoothstep(0.42, 0.47, abs(fract(vB.x * 9.0) - 0.5)) * (1.0 - far));
				diffuseColor.rgb = skin;`)
			.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
				if (uNight > 0.0) {
					// lamps where the rails cross lines running up; a slow wave of colour behind them, blue and violet for the most part
					vec2 q = vec2(vB.x * 7.0 + vB.y * 3.5, vWPos.y / 2.6 + 0.5), f = fract(q) - 0.5; f.x *= 5.0;
					float lamp = smoothstep(0.24, 0.04, length(f)) * (1.0 - far) + 0.12 * far, wave = 0.5 + 0.5 * sin(uTime * 0.6 + vK.x * 6.2832 + (vWPos.x - vWPos.z) * 0.012);
					vec3 hue = mix(vec3(0.10, 0.20, 1.0), vec3(0.65, 0.12, 0.95), wave);
					vec3 e = cK == 0.0 ? hue * 0.07 + (hue * 0.6 + 0.6) * lamp * 1.7 + vec3(0.4, 0.45, 0.7) * rim * 0.4 : cK == 1.0 ? mix(vec3(0.35, 0.2, 0.9), hue, 0.4) * (0.5 + lamp) : cK == 2.0 ? mix(vec3(1.0, 0.7, 0.4), vec3(0.9, 0.12, 0.08), smoothstep(5.0, 6.5, vWPos.y)) * 0.9 : hue * 0.05;
					totalEmissiveRadiance += e * uNight;
				}`)
	}
	const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true
	const group = new THREE.Group(); group.add(m)
	return group
}
