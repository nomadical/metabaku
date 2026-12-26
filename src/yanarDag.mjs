// Yanar Dağ, the hillside that burns, fed by gas out of the sandstone: the bare scarp with its scorched foot and the
// flames along it, the plaza before it and the seats, the visitor centre's three roofs (2019), the bridge over the
// gully, the steps up the hill and the letters there. The hill itself is the ground's (data/terrain_yanardag.json).
// Layout: yanarDagCore.mjs. Everything at absolute heights (the caller sets terrainMode 'off').
import * as THREE from 'three'
import { Mesher } from './stadiumMall.mjs?v=15'
import { stoneKit, stone, dist, lerp, SLABS, UNLIT } from './stoneKit.mjs?v=3'
import { PLAZA, PLAZA_Y, ROAD_Y, FLAMES, SEATS, WINGS, BRIDGE, DECK_Y, PLATFORM, STAIRS, LETTERS, TERRACE, footAt } from './yanarDagCore.mjs?v=1'

const CONCRETE = 0xb9b3a6, STEP = 0xc7c1b2, RISER = 0x9a9486, WHITE = 0xe6e4dd, GLASS = 0x3f4c52, TIMBER = 0x6a4630, STEEL = 0x55504a
const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v) }
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v }
const smooth = (a, b, t) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t) }
// how hot a place on the scarp is, s along its foot, h over it: soot and glow lie round the vents
const VENTS = Array.from({ length: 15 }, (_, i) => ({ s: FLAMES[0] + (i + 0.2 + 0.6 * hash(i, 3)) / 15 * (FLAMES[1] - FLAMES[0]), h: 0.05 + 0.7 * hash(i, 5) ** 2, size: 0.8 + 1.5 * hash(i, 7) ** 1.6 }))
const soot = (s, h) => { let v = 0; for (const e of VENTS) v = Math.max(v, 1 - Math.hypot((s - e.s) / (0.7 + e.size * 0.5), (h - e.h - e.size * 0.45) / (0.55 + e.size * 0.85))); return v }

export function yanarDag(proj, ground, uNight, anim) {
	const group = new THREE.Group(), O = proj(49.85, 40.375), m = new Mesher(), up = (x, z) => ground(x + O[0], z + O[1])
	const { flat, block, beam } = stoneKit(m)

	// ---------- the scarp: bare, crumbling sandstone laid over the ground's own slope ----------
	{
		const cols = footAt(0.45), ROWS = 17, out = cols.map((c, i) => { const a = cols[Math.max(0, i - 3)], b = cols[Math.min(cols.length - 1, i + 3)], l = dist(a, b); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] })
		const at = (i, j) => {
			const [x, z, y, rock, s] = cols[i], [nx, nz] = out[i], t = j / ROWS, ends = Math.min(1, Math.min(i, cols.length - 1 - i) / 6)
			const lump = (noise(s * 0.33, 4) - 0.5) * 1.1 + (noise(s * 1.1, t * 3 + 9) - 0.5) * 0.75 + (noise(s * 2.9, t * 9) - 0.5) * 0.3 // bays and ribs, ledges, rubble
			const d = -0.35 + t * (1.5 + 3.9 * ends) - lump * smooth(0.02, 0.3, t) * (1 - smooth(0.7, 1, t)) * ends, px = x + nx * d, pz = z + nz * d
			// steep at the foot, a ledge or two, then over the brow
			const u = Math.max(0, d + 0.35) / 3.1, face = y - 0.05 + rock * Math.min(1.06, 0.18 * smooth(0, 0.14, u) + 0.5 * smooth(0.1, 0.5, u) + 0.38 * smooth(0.46, 1.02, u)) + (noise(s * 1.7, t * 6 + 30) - 0.5) * 0.35 * smooth(0, 0.2, t)
			const g = up(px, pz)
			return [px, j === 0 ? y - 0.5 : j === ROWS ? g - 0.45 : Math.max(face * ends + g * (1 - ends), g + 0.1 * (1 - t) * ends), pz, s, y, Math.max(smooth(0.72, 0.97, t + (noise(s * 1.3, 70) - 0.5) * 0.3), 1 - ends)]
		}
		const G = cols.map((_, i) => Array.from({ length: ROWS + 1 }, (_, j) => at(i, j)))
		const colour = ([x, y, z, s, y0, edge]) => {
			const h = y - y0, k = noise(s * 0.8, h * 2.2), band = 0.9 + 0.16 * noise(h * 3.1, s * 0.07), b = smooth(0.02, 0.5, soot(s, h) + (noise(s * 3, h * 3) - 0.5) * 0.3)
			const baked = smooth(2.2, 0, h) * smooth(FLAMES[0] - 3, FLAMES[0] + 1, s) * smooth(FLAMES[1] + 3, FLAMES[1] - 1, s) * 0.55 // the stone round the fire is baked red
			const rock = [0.54, 0.44, 0.31].map((v, q) => (v * (1 - baked) + [0.5, 0.27, 0.2][q] * baked) * band * (0.82 + 0.3 * k)), dry = smooth(2.6, 4.4, h) * smooth(0.45, 0.6, noise(s * 0.5, h + 50)) // scrub on the brow
			return rock.map((v, q) => ((v * (1 - dry) + [0.3, 0.29, 0.16][q] * dry) * (1 - b) + [0.045, 0.038, 0.034][q] * b) * (1 - edge) + [0.31, 0.26, 0.175][q] * edge) // its rim runs out into the hill's own colour
		}
		const pos = [], col = [], em = [], tri = (...T) => { const c = T.map(colour); for (const [q, p] of T.entries()) { pos.push(p[0], p[1], p[2]); col.push(...[0, 1, 2].map(e => (c[0][e] + c[1][e] + c[2][e]) / 3 * 0.6 + c[q][e] * 0.4)); const h = p[1] - p[4], near = smooth(FLAMES[0] - 5, FLAMES[0] + 2, p[3]) * smooth(FLAMES[1] + 5, FLAMES[1] - 2, p[3]) * smooth(5, 0, h); em.push(near) } }
		for (let i = 0; i + 1 < cols.length; i++) for (let j = 0; j < ROWS; j++) { const [a, b, c, d] = [G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]]; if ((i + j) % 2) { tri(a, c, b); tri(a, d, c) } else { tri(a, d, b); tri(b, d, c) } }
		const geo = new THREE.BufferGeometry()
		geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('aHeat', new THREE.Float32BufferAttribute(em, 1)); geo.computeVertexNormals()
		const heat = { value: 0 }, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.4, side: THREE.DoubleSide })
		mat.onBeforeCompile = sh => {
			sh.uniforms.uHeat = heat
			sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aHeat; varying float vHeat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHeat = aHeat;')
			sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uHeat; varying float vHeat;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.42, 0.12) * vHeat * uHeat;')
		}
		mat.customProgramCacheKey = () => 'yanar-dag-rock'
		const rock = new THREE.Mesh(geo, mat); rock.castShadow = rock.receiveShadow = true; rock.name = 'yanar-dag-scarp'; group.add(rock)
		anim.push((t, night) => { heat.value = (0.08 + 1.3 * night) * (1 + 0.12 * Math.sin(t * 9) + 0.08 * Math.sin(t * 23)) })
		// the flames: tongues of one shader on upright cards turned to the eye, each over its vent
		const F = { p: [], q: [], i: [] }
		VENTS.forEach((e, k) => {
			const i = Math.min(cols.length - 1, Math.round(e.s / 0.45)); let j = 1; while (j < 6 && G[i][j][1] - G[i][j][4] < e.h) j++
			const g = G[i][j], [nx, nz] = out[i], n = F.p.length / 3, tall = e.size * 1.35, wide = 0.5 + e.size * 0.42
			for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { F.p.push(g[0] - nx * 0.28, g[1] - 0.12, g[2] - nz * 0.28); F.q.push(u * wide, v * tall, hash(k, 11) * 50, tall) }
			F.i.push(n, n + 1, n + 2, n, n + 2, n + 3)
		})
		const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(F.p, 3)); fg.setAttribute('aCard', new THREE.Float32BufferAttribute(F.q, 4)); fg.setIndex(F.i)
		const uT = { value: 0 }, uN = { value: 0 }, fm = new THREE.ShaderMaterial({
			uniforms: { uT, uN }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
			vertexShader: `attribute vec4 aCard; varying vec3 vP;
				void main() {
					vec4 c = modelMatrix * vec4(position, 1.0); vec2 d = normalize(cameraPosition.xz - c.xz + 1e-4); float v = aCard.y / aCard.w;
					c.xz += vec2(d.y, -d.x) * (aCard.x + v * v * 0.5 * sin(aCard.z)); c.y += aCard.y;
					vP = vec3(sign(aCard.x), v, aCard.z); gl_Position = projectionMatrix * viewMatrix * c;
				}`,
			fragmentShader: `uniform float uT, uN; varying vec3 vP;
				float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
				float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
				void main() {
					float y = vP.y, t = uT * 1.9 + vP.z, x = vP.x + (n(vec2(vP.z, y * 2.2 - t)) - 0.5) * 1.1 * y;
					float f = n(vec2(x * 2.3 + vP.z, y * 2.6 - t * 1.25)) * 0.65 + n(vec2(x * 5.0 - vP.z, y * 5.5 - t * 2.1)) * 0.35;
					float body = (1.0 - abs(x) * (0.9 + y * y * 3.2)) * (1.0 - y * 0.85) * smoothstep(0.0, 0.06, y), a = body * 1.5 + f * 0.95 - 0.78 - 0.7 * smoothstep(0.7, 1.0, y);
					float on = smoothstep(0.0, 0.16, a); if (on < 0.01) discard;
					vec3 c = mix(vec3(1.0, 0.24, 0.03), vec3(1.0, 0.62, 0.12), smoothstep(0.08, 0.42, a)); c = mix(c, vec3(1.0, 0.92, 0.55), smoothstep(0.42, 0.85, a));
					gl_FragColor = vec4(c * on * (1.45 - 0.6 * uN), on * 0.75);
					#include <tonemapping_fragment>
					#include <colorspace_fragment>
				}`,
		})
		const fire = new THREE.Mesh(fg, fm); fire.renderOrder = 3; fire.name = 'yanar-dag-flames'; group.add(fire)
		fg.computeBoundingSphere(); fg.boundingSphere.radius += 4
		anim.push((t, night) => { uT.value = t; uN.value = night })
		const mid = cols[Math.round((FLAMES[0] + FLAMES[1]) / 2 / 0.45)], light = new THREE.PointLight(0xff8a30, 0, 45, 2)
		light.position.set(mid[0] - 4.5, mid[2] + 4.2, mid[1]); group.add(light)
		anim.push((t, night) => { light.intensity = (1 + 0.15 * Math.sin(t * 11) + 0.1 * Math.sin(t * 29)) * 90 * (0.05 + night) })
	}

	// ---------- the plaza and the seats ----------
	const fan = (P, y, col, o) => { const c = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]); P.forEach((a, i) => { const b = P[(i + 1) % P.length]; m.tri([c[0], y, c[1]], [a[0], y, a[1]], [b[0], y, b[1]], col, { face: 1, ...o, uv: [c, a, b].map(p => [p[0], p[1]]) }) }) }
	fan(PLAZA, PLAZA_Y + 0.12, CONCRETE, {}); m.wall(PLAZA, PLAZA_Y - 1, PLAZA_Y + 0.12, RISER, {}, true)
	const N = 8, top = ROAD_Y + 0.1
	for (const [A, B] of SEATS) for (let i = 0; i < N; i++) { const h0 = PLAZA_Y - 1.2, y = top + (PLAZA_Y + 0.12 - top) * i / N, a = lerp(A[0], B[0], i / N), b = lerp(A[1], B[1], i / N), c = lerp(A[1], B[1], (i + 1) / N), d = lerp(A[0], B[0], (i + 1) / N); block([a, b, c, d], h0, y, RISER, UNLIT, STEP); const e = lerp(d, a, 0.55), f = lerp(c, b, 0.55); m.prism([d, c, f, e], y, y + 0.05, TIMBER) }
	// low walls close the blocks at their sides, and the walk along their head
	for (const [A, B] of SEATS) for (const k of [0, 1]) { const a = A[k], b = B[k], n = 5; for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n), y = top + (PLAZA_Y - top) * i / n; beam(p, q, 0.3, PLAZA_Y - 1.2, y + 0.28, CONCRETE, UNLIT) } }

	// ---------- the visitor centre: three folded white roofs over glass, their high ends by the seats ----------
	for (const W of WINGS) {
		const c = W.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]), In = W.map(p => lerp(p, c, 0.13)), y = ROAD_Y, H = [5.6, 5.6, 3.7, 3.7]
		const V = (p, h) => [p[0], y + h, p[1]]
		W.forEach((_, i) => {
			const j = (i + 1) % 4, a = In[i], b = In[j], l = dist(a, b), solid = i === 2
			m.quad(V(a, -1), V(b, -1), V(b, H[j] - 0.45), V(a, H[i] - 0.45), solid ? WHITE : GLASS, solid ? UNLIT : { em: [0.42, 0.33, 0.2] })
			if (!solid) for (let k = 0, n = Math.round(l / 1.6); k <= n; k++) { const p = lerp(a, b, k / n), h = H[i] + (H[j] - H[i]) * k / n - 0.45; m.strut(V(p, 0), V(p, h), 0.06, STEEL) }
			m.quad(V(W[i], H[i] - 0.5), V(W[j], H[j] - 0.5), V(W[j], H[j]), V(W[i], H[i]), WHITE)
		})
		for (const d of [0, -0.5]) m.quad(...W.map((p, i) => V(p, H[i] + d)), d ? 0xbcb8ae : WHITE, { face: d ? -1 : 1 })
	}

	// ---------- the bridge, the platform, the steps up the hill ----------
	{
		const [a, b] = BRIDGE, l = dist(a, b), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-t[1], t[0]], off = (p, d) => [p[0] + n[0] * d, p[1] + n[1] * d]
		const rail = (p, q, y) => { const k = Math.max(2, Math.round(dist(p, q) / 0.3)); for (let i = 0; i <= k; i++) { const c = lerp(p, q, i / k); beam([c[0] - 0.03, c[1]], [c[0] + 0.03, c[1]], 0.06, y, y + 1.05, TIMBER, UNLIT) } beam(p, q, 0.1, y + 1.05, y + 1.13, TIMBER, UNLIT) }
		beam(a, b, 2, DECK_Y - 0.12, DECK_Y, TIMBER, UNLIT)
		for (const d of [-0.9, 0.9]) { beam(off(a, d), off(b, d), 0.16, DECK_Y - 0.5, DECK_Y - 0.1, STEEL, UNLIT); rail(off(a, d), off(b, d), DECK_Y) }
		for (const k of [0.3, 0.68]) for (const d of [-0.7, 0.7]) { const p = off(lerp(a, b, k), d); m.strut([p[0], up(...p) - 0.5, p[1]], [p[0], DECK_Y - 0.4, p[1]], 0.13, STEEL) }
		block([[a[0] - 4, a[1] - 1.6], [a[0] + 0.2, a[1] - 1.2], [a[0] + 0.2, a[1] + 1.4], [a[0] - 4, a[1] + 3]], ROAD_Y - 2, DECK_Y, CONCRETE, UNLIT)
		block(PLATFORM, 92, DECK_Y + 0.02, CONCRETE, SLABS); PLATFORM.forEach((p, i) => { if (i !== 2 && i !== 3) rail(p, PLATFORM[i + 1], DECK_Y + 0.02) })
		for (let i = 1; i < STAIRS.length; i++) {
			const p = STAIRS[i - 1], q = STAIRS[i], k = Math.ceil(dist(p, q) / 0.6)
			for (let j = 0; j < k; j++) { const c = lerp(p, q, j / k), d = lerp(p, q, (j + 1.04) / k), y = Math.max(up(...c), up(...d)); beam(c, d, 1.9, y - 0.6, y + 0.13, j % 2 ? STEP : CONCRETE, UNLIT) }
		}
	}
	{ // the round place north of the centre
		const [x, z, r] = TERRACE, P = Array.from({ length: 28 }, (_, i) => [x + Math.cos(i / 14 * Math.PI) * r, z + Math.sin(i / 14 * Math.PI) * r]), y = up(x, z) + 0.15
		fan(P, y, 0xc6bfae, SLABS); m.wall(P, y - 1.2, y, RISER, {}, true)
	}

	// ---------- #YANARDAG, white letters a man and a half tall ----------
	{
		const L = { '#': [[0.25, 0, 0.35, 1], [0.65, 0, 0.75, 1], [0, 0.3, 1, 0.3], [0, 0.7, 1, 0.7]], Y: [[0, 1, 0.5, 0.5], [1, 1, 0.5, 0.5], [0.5, 0.5, 0.5, 0]], A: [[0, 0, 0.5, 1], [1, 0, 0.5, 1], [0.2, 0.33, 0.8, 0.33]], N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]], R: [[0, 0, 0, 1], [0, 1, 0.8, 1], [0.8, 1, 1, 0.75], [1, 0.75, 0.8, 0.5], [0.8, 0.5, 0, 0.5], [0.5, 0.5, 1, 0]], D: [[0, 0, 0, 1], [0, 1, 0.6, 1], [0.6, 1, 1, 0.65], [1, 0.65, 1, 0.35], [1, 0.35, 0.6, 0], [0.6, 0, 0, 0]], G: [[1, 0.85, 0.75, 1], [0.75, 1, 0.25, 1], [0.25, 1, 0, 0.75], [0, 0.75, 0, 0.25], [0, 0.25, 0.25, 0], [0.25, 0, 1, 0], [1, 0, 1, 0.45], [1, 0.45, 0.6, 0.45]] }
		const [a, b] = LETTERS, text = '#YANARDAG', w = dist(a, b) / text.length, tall = 2.3, th = 0.17, y = Math.max(...[0, 0.5, 1].map(k => up(...lerp(a, b, k)))) + 0.25
		const E = { em: [0.5, 0.48, 0.42] }, P = (u, v, d) => { const p = lerp(a, b, u / dist(a, b)); return [p[0] + d, y + v, p[1]] }
		beam(a, b, 0.7, y - 1.4, y, CONCRETE, UNLIT)
		;[...text].forEach((ch, i) => {
			const x0 = i * w + th + 0.1, cw = w - 2 * th - 0.28
			for (const [u0, v0, u1, v1] of L[ch]) {
				const s = [x0 + u0 * cw, th + v0 * (tall - 2 * th)], e = [x0 + u1 * cw, th + v1 * (tall - 2 * th)], l = Math.hypot(e[0] - s[0], e[1] - s[1]), t = [(e[0] - s[0]) / l * th, (e[1] - s[1]) / l * th], n = [-t[1], t[0]]
				const Q = [[s[0] - t[0] * 0.8 - n[0], s[1] - t[1] * 0.8 - n[1]], [e[0] + t[0] * 0.8 - n[0], e[1] + t[1] * 0.8 - n[1]], [e[0] + t[0] * 0.8 + n[0], e[1] + t[1] * 0.8 + n[1]], [s[0] - t[0] * 0.8 + n[0], s[1] - t[1] * 0.8 + n[1]]].map(([p, q]) => [p, Math.max(0, q)])
				for (const d of [-0.25, 0.25]) m.quad(...Q.map(([p, q]) => P(p, q, d)), WHITE, E)
				Q.forEach((p, k) => { const r = Q[(k + 1) % 4]; m.quad(P(...p, -0.25), P(...r, -0.25), P(...r, 0.25), P(...p, 0.25), 0xcfccc2, E) })
			}
		})
	}
	const mesh = m.mesh(stone(uNight)); mesh.name = 'yanar-dag'; group.add(mesh)
	group.position.set(O[0], 0, O[1]); group.name = 'yanar-dag-place'
	return group
}
