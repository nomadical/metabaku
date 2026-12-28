// Night layers: street lights from the OSM road network, and the Flame Towers with their LED fire facade.
import * as THREE from 'three'
import { plan, middle } from './flameShape.mjs?v=1'

// ---------- street lights ----------
// rank 0 motorway/trunk, 1 primary, 2 secondary/tertiary, 3 residential
const RANK_GLOW = [1.0, 0.85, 0.6, 0.3]
const LAMP_SPACING = [26, 30, 34, 46]
const SODIUM = new THREE.Color(1.0, 0.56, 0.22), LED = new THREE.Color(1.0, 0.76, 0.46)

// lamp heads: soft additive sprites, world-sized but never smaller than ~1.6 px so the grid survives at altitude
function lampHeadMaterial(uNight) {
	return new THREE.ShaderMaterial({
		uniforms: { uNight, uScale: { value: 400 } },
		vertexShader: `
			#include <common>
			#include <logdepthbuf_pars_vertex>
			attribute float size; attribute vec3 color; varying vec3 vCol; varying float vFade;
			uniform float uScale;
			void main() {
				vCol = color;
				vec4 mv = modelViewMatrix * vec4(position, 1.0);
				gl_Position = projectionMatrix * mv;
				gl_PointSize = max(size * uScale / -mv.z, 1.6);
				// distant lamps pile up into a solid band at the horizon: thin them out with distance
				vFade = clamp(1.0 - (-mv.z - 4000.0) / 14000.0, 0.12, 1.0);
				#include <logdepthbuf_vertex>
			}`,
		fragmentShader: `
			#include <common>
			#include <logdepthbuf_pars_fragment>
			uniform float uNight; varying vec3 vCol; varying float vFade;
			void main() {
				#include <logdepthbuf_fragment>
				float d = length(gl_PointCoord - 0.5) * 2.0;
				float a = smoothstep(1.0, 0.0, d); a *= a;
				float core = smoothstep(0.35, 0.0, d);
				gl_FragColor = vec4(vCol * (a * 1.4 + core * 2.2) * uNight * vFade, 1.0);
			}`,
		transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
	})
}

// lamp heads for lamps placed elsewhere (parks, the seaside promenade): spots [x, y, z] in scene metres,
// y at the lantern; warm white LED, a little brighter on the promenade (`bright` per spot)
// warm: 0..1 from the white LED towards a lantern's yellow
export function buildLampHeads(spots, uNight, warm = 0) {
	const pp = [], pc = [], ps = []
	for (const [x, y, z, bright = 0] of spots) {
		const j = 0.8 + 0.4 * bright
		pp.push(x, y, z); pc.push(LED.r * j, LED.g * j * (1 - 0.18 * warm), LED.b * j * (1 - 0.6 * warm)); ps.push(5 + 6 * bright)
	}
	const g = new THREE.BufferGeometry()
	g.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3))
	g.setAttribute('color', new THREE.Float32BufferAttribute(pc, 3))
	g.setAttribute('size', new THREE.Float32BufferAttribute(ps, 1))
	const mat = lampHeadMaterial(uNight), points = new THREE.Points(g, mat)
	points.renderOrder = 2
	points.frustumCulled = false
	return {
		points,
		update(night, viewportHeight) { mat.uniforms.uScale.value = viewportHeight / 2; points.visible = night > 0.01 },
	}
}

// skip(x, z): no lamps there, the place has its own (the Old City)
export function buildStreetLights(doc, proj, uNight, elev = null, skip = null) {
	const group = new THREE.Group()
	const lp = [], lc = [], pp = [], pc = [], ps = []
	let seed = 1
	const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
	for (const r of doc.roads) {
		const P = r.p.map(([lon, lat]) => proj(lon, lat))
		const E = elev?.of(r) // bridges and ramps: lamps ride the deck
		let u0 = 0
		const base = r.k <= 1 ? SODIUM : LED
		const g = RANK_GLOW[r.k]
		const spacing = LAMP_SPACING[r.k]
		let carry = rnd() * spacing
		for (let i = 1; i < P.length; i++) {
			const [x1, z1] = P[i - 1], [x2, z2] = P[i]
			lp.push(x1, 0.6, z1, x2, 0.6, z2)
			lc.push(base.r * g, base.g * g, base.b * g, base.r * g, base.g * g, base.b * g)
			const L = Math.hypot(x2 - x1, z2 - z1)
			let d = carry
			while (d < L) {
				const t = d / L
				const x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t, j = 0.85 + rnd() * 0.3
				d += spacing
				if (skip?.(x, z)) continue
				pp.push(x, 7 + (E ? E.h(u0 + d - spacing) : 0), z)
				pc.push(base.r * j, base.g * j, base.b * j)
				ps.push(r.k <= 1 ? 14 : r.k === 2 ? 11 : 8)
			}
			carry = d - L
			u0 += L
		}
	}
	// glowing road surface
	const lg = new THREE.BufferGeometry()
	lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3))
	lg.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3))
	const roadMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })
	const roadLines = new THREE.LineSegments(lg, roadMat)
	roadLines.renderOrder = 1
	group.add(roadLines)

	// lamp heads
	const pg = new THREE.BufferGeometry()
	pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3))
	pg.setAttribute('color', new THREE.Float32BufferAttribute(pc, 3))
	pg.setAttribute('size', new THREE.Float32BufferAttribute(ps, 1))
	const lampMat = lampHeadMaterial(uNight)
	const lamps = new THREE.Points(pg, lampMat)
	lamps.renderOrder = 2
	lamps.frustumCulled = false
	group.add(lamps)

	return {
		group,
		count: pp.length / 3,
		// every lamp, also those on bridges: [x, height over the ground (7 + the deck's), z, strength, white 0..1], for their light on the ground (lampLight.mjs)
		lamps: ps.map((s, i) => [pp[i * 3], pp[i * 3 + 1], pp[i * 3 + 2], s / 11, s >= 14 ? 0 : 1]),
		// [x, height, z, r, g, b, strength] of the lamps standing on the ground, for their reflections (surfaceWeather.mjs)
		lampSpots: ps.map((s, i) => [pp[i * 3], pp[i * 3 + 1], pp[i * 3 + 2], pc[i * 3], pc[i * 3 + 1], pc[i * 3 + 2], s / 11]).filter(l => l[1] < 7.5),
		update(night, viewportHeight) {
			roadMat.opacity = 0.03 + 0.42 * night
			lampMat.uniforms.uScale.value = viewportHeight / 2
			lamps.visible = night > 0.01
		}
	}
}

// ---------- Flame Towers ----------
const NOISE = `
	float fhash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
	float vnoise(vec2 p) {
		vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
		return mix(mix(fhash(i), fhash(i + vec2(1, 0)), f.x), mix(fhash(i + vec2(0, 1)), fhash(i + vec2(1, 1)), f.x), f.y);
	}
	float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * vnoise(p); p *= 2.03; a *= 0.5; } return v; }
`

// The Flame Towers' LED show, as an emissive term over vT (0..1 up the tower), vU (0..1 round it) and
// vP (metres round, metres up, perimeter, height)
const FLAME_SHOW = `				{
					// The LED show cycles (60 s here) like the real one: fire, the national flag waving across
					// the towers, then water filling them up, and back to fire.
					float ph = mod(uTime, 60.0);
					float wFlag = smoothstep(37.0, 39.0, ph) * (1.0 - smoothstep(50.0, 52.0, ph));
					float wWater = smoothstep(50.0, 52.0, ph) * (1.0 - smoothstep(58.0, 60.0, ph));
					float wFire = 1.0 - wFlag - wWater;
					// rising fire: domain-warped fbm scrolling upward, thinning toward the tip
					vec2 q = vec2(vU * 14.0, vT * 4.0 - uTime * 1.1);
					float w = fbm(q * 0.8 + vec2(0.0, -uTime * 0.35));
					float n = fbm(q + vec2(w * 1.6, 0.0));
					float flame = smoothstep(0.32, 0.78, n * 1.15 + 0.32 - vT * 0.62);
					vec3 fc = mix(vec3(0.85, 0.05, 0.0), vec3(1.0, 0.45, 0.04), smoothstep(0.2, 0.8, flame));
					fc = mix(fc, vec3(1.0, 0.8, 0.35), smoothstep(0.88, 1.0, flame));
					vec3 fire = fc * flame + vec3(0.9, 0.2, 0.02) * 0.06 * (1.0 - vT);
					// flag: blue, red and green bands rippling across, the crescent and star on the red band
					// facing two ways round each tower
					float wave = 2.2 * sin(vP.x * 0.12 - uTime * 2.4) + 1.2 * sin(vP.x * 0.05 - uTime * 1.3);
					float fy = vP.y + wave, H = vP.w;
					float b0 = H * 0.08, b1 = H * 0.32, b2 = H * 0.56;
					vec3 flagC = fy < b0 ? vec3(0.0) : fy < b1 ? vec3(0.05, 0.45, 0.04) : fy < b2 ? vec3(0.85, 0.02, 0.04) : fy < H * 0.8 ? vec3(0.0, 0.32, 0.85) : vec3(0.0);
					float perim = vP.z;
					vec2 e = vec2(mod(vP.x, perim * 0.5) - perim * 0.25, fy - (b1 + b2) * 0.5);
					float cres = step(length(e), H * 0.07) * step(H * 0.058, length(e - vec2(H * 0.02, 0.0)));
					vec2 sp = e - vec2(H * 0.07, 0.0);
					float ang = atan(sp.y, sp.x), rr = length(sp);
					float star = step(rr, H * 0.03 * mix(0.5, 1.0, pow(abs(cos(ang * 4.0)), 4.0)));
					flagC = mix(flagC, vec3(1.0), clamp(cres + star, 0.0, 1.0) * step(b1, fy) * step(fy, b2));
					// water filling the towers, with a rippling surface and caustics under it
					float lvl = clamp((ph - 51.0) / 7.0, 0.0, 1.0) * 1.1 - 0.05;
					float surf = lvl + 0.015 * sin(vU * 60.0 - uTime * 3.0);
					float under = step(vT, surf);
					float caus = fbm(vec2(vU * 30.0, vT * 12.0 - uTime * 0.6));
					vec3 water = under * mix(vec3(0.0, 0.18, 0.55), vec3(0.2, 0.65, 1.0), smoothstep(0.4, 0.8, caus))
						+ vec3(0.8, 0.95, 1.0) * smoothstep(0.012, 0.0, abs(vT - surf));
					// LED pixel grid, faded so it does not shimmer at distance
					float led = step(0.18, fract(vU * 260.0)) * step(0.18, fract(vT * 70.0));
					vec3 show = fire * wFire + flagC * 0.75 * wFlag + water * wWater;
					totalEmissiveRadiance += show * mix(1.0, led, 0.3) * uNight * 1.6;
				}
`

// tip of each Flame Tower in world space (for its aviation light), same geometry as buildFlameTowers
const plans = (towers, proj) => { const Ps = towers.map(b => b.r.slice(0, -1).map(([lon, lat]) => proj(lon, lat))), G = middle(Ps); return Ps.map(P => plan(P, G)) }
export function flameTips(towers, proj) {
	return plans(towers, proj).map((p, i) => new THREE.Vector3(p.tip[0], towers[i].h + 1, p.tip[1]))
}

// a tower's glass: sections of its plan (flameShape.mjs) one above the other. Its corners stay sharp: the three sides
// share no points. aT: height 0..1, aU: place round it 0..1 from the outer edge, aP: metres round, metres up, perimeter, height
function flameGeometry(p, H, skirt = 0) {
	const LV = 72, per = p.sides.map(S => S.slice(1).reduce((a, q, i) => { const A = p.at(S[i], 0), B = p.at(q, 0); a.push(a.at(-1) + Math.hypot(B[0] - A[0], B[1] - A[1])); return a }, [0]))
	const perim = per.reduce((a, d) => a + d.at(-1), 0), pos = [], aT = [], aU = [], aP = [], idx = []
	const A = p.sides.flat().map(q => p.at(q, 0)), flip = A.reduce((s, q, k) => { const r = A[(k + 1) % A.length]; return s + q[0] * r[1] - r[0] * q[1] }, 0) < 0
	const tri = (a, b, c) => idx.push(a, ...(flip ? [c, b] : [b, c]))
	let from = 0
	p.sides.forEach((S, k) => {
		const n = S.length, base = pos.length / 3
		for (let i = 0; i <= LV; i++) {
			const t = i / LV
			S.forEach((q, j) => { const [x, z] = p.at(q, t), m = from + per[k][j]; pos.push(x, i ? t * H : -skirt, z); aT.push(t); aU.push(m / perim); aP.push(m, t * H, perim, H) })
			if (i) for (let j = 0; j < n - 1; j++) { const a = base + (i - 1) * n + j, c = a + n; tri(a, c, a + 1); tri(a + 1, c, c + 1) }
		}
		from += per[k].at(-1)
	})
	// the tip: a small cap
	const cap = pos.length / 3
	for (const q of p.sides.flat()) { const [x, z] = p.at(q, 1); pos.push(x, H, z); aT.push(1); aU.push(0); aP.push(0, H, perim, H) }
	for (let j = 1; j < pos.length / 3 - cap - 1; j++) tri(cap, cap + j + 1, cap + j)
	const g = new THREE.BufferGeometry()
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
	g.setAttribute('aT', new THREE.Float32BufferAttribute(aT, 1))
	g.setAttribute('aU', new THREE.Float32BufferAttribute(aU, 1))
	g.setAttribute('aP', new THREE.Float32BufferAttribute(aP, 4))
	g.setIndex(idx)
	g.computeVertexNormals()
	return g
}

// the white canopy on round columns at each tower's foot: round the outer edge of the west tower, by the inner corner
// that faces the street on the other two (west on the south tower, east on the north one)
function canopy(p, out) {
	const S = p.axis[0] < -0.7 ? [...p.sides[2].slice(12, -1), ...p.sides[0].slice(0, 19)] : p.axis[1] > 0 ? p.sides[2].slice(0, 19) : p.sides[0].slice(-19), W = S.map(q => p.at(q, 0.02)), n = W.length
	const N = W.map((q, i) => { const a = W[Math.max(i - 1, 0)], b = W[Math.min(i + 1, n - 1)], c = p.world(0.45, 0), l = Math.hypot(b[0] - a[0], b[1] - a[1]); const m = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; return m[0] * (q[0] - c[0]) + m[1] * (q[1] - c[1]) > 0 ? m : [-m[0], -m[1]] })
	const quad = (a, b, c, d) => out.push(...a, ...b, ...c, ...a, ...c, ...d)
	const rim = i => 0.4 + 5.6 * Math.sqrt(Math.sin(Math.PI * i / (n - 1))), at = (i, d, y) => [W[i][0] + N[i][0] * d, y, W[i][1] + N[i][1] * d]
	for (let i = 0; i < n - 1; i++) {
		const e = rim(i), f = rim(i + 1)
		quad(at(i, -1.5, 6.6), at(i, e, 6.3), at(i + 1, f, 6.3), at(i + 1, -1.5, 6.6))
		quad(at(i, e, 5.5), at(i + 1, f, 5.5), at(i + 1, f, 6.3), at(i, e, 6.3))
		quad(at(i, -1.5, 5.5), at(i + 1, -1.5, 5.5), at(i + 1, f, 5.5), at(i, e, 5.5))
	}
	for (let i = 6; i < n - 4; i += 6) { const c = at(i, rim(i) - 1.6, 0); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, b = a + Math.PI / 5, r = 0.65, v = (w, y) => [c[0] + r * Math.cos(w), y, c[2] + r * Math.sin(w)]; quad(v(a, -6), v(b, -6), v(b, 5.5), v(a, 5.5)) } }
}

export function isFlameTower(b) {
	if (b.h < 150) return false
	const [lon, lat] = b.r[0]
	return Math.abs(lon - 49.8264) < 0.002 && Math.abs(lat - 40.3600) < 0.0015
}

// the towers' material: reflective blue curtain wall (floor lines, mullions, the dark plant band) by day and
// the LED show at night, over the aT / aU / aP the geometry carries
export function flameGlass(uNight, uTime) {
	const mat = new THREE.MeshStandardMaterial({ color: 0x8c9ea4, metalness: 0.55, roughness: 0.18, envMapIntensity: 1.0 })
	mat.onBeforeCompile = sh => {
		sh.uniforms.uNight = uNight
		sh.uniforms.uTime = uTime
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', '#include <common>\nattribute float aT; attribute float aU; attribute vec4 aP; varying float vT; varying float vU; varying vec4 vP;')
			.replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = aT; vU = aU; vP = aP;')
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', '#include <common>\nuniform float uNight; uniform float uTime; varying float vT; varying float vU; varying vec4 vP;\n' + NOISE)
			.replace('#include <color_fragment>', `#include <color_fragment>
				{
					// curtain wall by day: a dark joint between the storeys and between the panes, each pane a shade
					// of its own (both fade out where they get finer than the picture), and two dark plant bands, the
					// lower one stopping short of the outer edge
					vec2 pane = vec2(vP.x / 1.55, vP.y / 4.1), fw = fwidth(pane), pf = fract(pane);
					vec2 seen = 1.0 - smoothstep(0.25, 0.7, fw);
					diffuseColor.rgb *= 1.0 + (fhash(floor(pane)) - 0.5) * 0.16 * seen.x * seen.y;
					diffuseColor.rgb *= 1.0 - 0.45 * max(step(pf.x, 0.06) * seen.x * 0.8, step(pf.y, 0.05) * seen.y);
					float edge = min(vU, 1.0 - vU);
					float crown = smoothstep(0.856, 0.859, vT) * (1.0 - smoothstep(0.871, 0.874, vT));
					float mid = max(smoothstep(0.592, 0.595, vT) * (1.0 - smoothstep(0.601, 0.604, vT)), smoothstep(0.616, 0.619, vT) * (1.0 - smoothstep(0.625, 0.628, vT))) * smoothstep(0.11, 0.115, edge);
					diffuseColor.rgb *= 1.0 - 0.85 * max(crown, mid);
				}`)
			.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + FLAME_SHOW)
	}
	return mat
}

// skirt: the towers' walls reach this far below their base (down the podium's lower terraces)
export function buildFlameTowers(towers, proj, uNight, uTime, { skirt = 0 } = {}) {
	const mat = flameGlass(uNight, uTime), group = new THREE.Group(), white = []
	plans(towers, proj).forEach((p, i) => {
		const m = new THREE.Mesh(flameGeometry(p, towers[i].h, skirt), mat)
		m.castShadow = m.receiveShadow = true
		group.add(m)
		canopy(p, white)
	})
	const g = new THREE.BufferGeometry()
	g.setAttribute('position', new THREE.Float32BufferAttribute(white, 3)); g.computeVertexNormals()
	const c = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xd9d7d0, roughness: 0.7, side: THREE.DoubleSide }))
	c.castShadow = c.receiveShadow = true
	group.add(c)
	group.name = 'flameTowers'
	return { group, material: mat }
}
