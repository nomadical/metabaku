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
					// the LEDs are bars on the frames: near by dark glass shows between them, far off they run together
					float bar = max(smoothstep(0.42, 0.1, abs(fIn.y - 0.11) * 2.0), smoothstep(0.3, 0.05, min(fIn.x, 1.0 - fIn.x) * 2.0)), led = mix(0.8, 0.1 + 1.0 * bar, fSeen.x * fSeen.y) * (1.0 - 0.8 * fLouvre);
					vec3 show = fire * wFire + flagC * 0.75 * wFlag + water * wWater;
					totalEmissiveRadiance += show * led * uNight * 0.95;
				}
`

// tip of each Flame Tower in world space (for its aviation light), same geometry as buildFlameTowers
export const PANE = 1.55, FLOOR = 4.1, LEVELS = 72 // metres; how many sections a tower's glass is drawn from
export const flamePlans = (towers, proj) => { const Ps = towers.map(b => b.r.slice(0, -1).map(([lon, lat]) => proj(lon, lat))), G = middle(Ps); return Ps.map(P => plan(P, G)) }
export function flameTips(towers, proj) {
	return flamePlans(towers, proj).map((p, i) => new THREE.Vector3(p.tip[0], towers[i].h + 1, p.tip[1]))
}

// a tower's glass: sections of its plan (flameShape.mjs) one above the other. Its corners stay sharp: the three sides
// share no points. aT: height 0..1, aU: place round it 0..1 from the outer edge, aP: metres round, metres up, perimeter, height
export function flameGeometry(p, H, skirt = 0) {
	const LV = LEVELS, per = p.sides.map(S => S.slice(1).reduce((a, q, i) => { const A = p.at(S[i], 0), B = p.at(q, 0); a.push(a.at(-1) + Math.hypot(B[0] - A[0], B[1] - A[1])); return a }, [0]))
	const perim = per.reduce((a, d) => a + d.at(-1), 0), pos = [], aT = [], aU = [], aP = [], aC = [], idx = []
	const A = p.sides.flat().map(q => p.at(q, 0)), flip = A.reduce((s, q, k) => { const r = A[(k + 1) % A.length]; return s + q[0] * r[1] - r[0] * q[1] }, 0) < 0
	const tri = (a, b, c) => idx.push(a, ...(flip ? [c, b] : [b, c]))
	let from = 0
	p.sides.forEach((S, k) => {
		const n = S.length, base = pos.length / 3
		for (let i = 0; i <= LV; i++) {
			const t = i / LV
			S.forEach((q, j) => { const [x, z] = p.at(q, t), m = from + per[k][j]; pos.push(x, i ? t * H : -skirt, z); aT.push(t); aU.push(m / perim); aP.push(m, t * H, perim, H); aC.push(Math.min(j ? j / (n - 1) * per[k].at(-1) : 0, (1 - j / (n - 1)) * per[k].at(-1))) })
			if (i) for (let j = 0; j < n - 1; j++) { const a = base + (i - 1) * n + j, c = a + n; tri(a, c, a + 1); tri(a + 1, c, c + 1) }
		}
		from += per[k].at(-1)
	})
	// the tip: a small cap
	const cap = pos.length / 3
	for (const q of p.sides.flat()) { const [x, z] = p.at(q, 1); pos.push(x, H, z); aT.push(1); aU.push(0); aP.push(0, H, perim, H); aC.push(0) }
	for (let j = 1; j < pos.length / 3 - cap - 1; j++) tri(cap, cap + j + 1, cap + j)
	const g = new THREE.BufferGeometry()
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
	g.setAttribute('aT', new THREE.Float32BufferAttribute(aT, 1))
	g.setAttribute('aU', new THREE.Float32BufferAttribute(aU, 1))
	g.setAttribute('aP', new THREE.Float32BufferAttribute(aP, 4))
	g.setAttribute('aC', new THREE.Float32BufferAttribute(aC, 1))
	g.setIndex(idx)
	g.computeVertexNormals()
	return g
}

// where that glass stands y metres up, for the point q of the plan (what is fixed to it has to follow its flat pieces)
export function wallAt(p, H, q, y, skirt = 20) {
	const i = Math.min(LEVELS - 1, Math.max(0, Math.floor(y / H * LEVELS))), y0 = i ? i / LEVELS * H : -skirt, y1 = (i + 1) / LEVELS * H, a = p.at(q, i / LEVELS), b = p.at(q, (i + 1) / LEVELS), u = Math.min(1, (y - y0) / (y1 - y0))
	return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
}

export function isFlameTower(b) {
	if (b.h < 150) return false
	const [lon, lat] = b.r[0]
	return Math.abs(lon - 49.8264) < 0.002 && Math.abs(lat - 40.3600) < 0.0015
}

// the towers' material: a curtain wall of flat panes 1.55 m wide and a storey high, as the photos show it. Every storey has a second
// joint 0.9 m up (the band that hides the floor), each pane stands a hair out of true, so that the sky breaks up from pane to pane, and what
// it mirrors low down is the city and not the sky. Two louvred plant bands. By night the LED show, and people at home behind it.
// Over the aT / aU / aP / aC the geometry carries
export function flameGlass(uNight, uTime) {
	const mat = new THREE.MeshStandardMaterial({ color: 0x919b9a, metalness: 0.6, roughness: 0.09, envMapIntensity: 1.1 })
	mat.onBeforeCompile = sh => {
		sh.uniforms.uNight = uNight
		sh.uniforms.uTime = uTime
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', '#include <common>\nattribute float aT; attribute float aU; attribute float aC; attribute vec4 aP; varying float vT; varying float vU; varying float vC; varying vec4 vP;')
			.replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = aT; vU = aU; vP = aP; vC = aC;')
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', '#include <common>\nuniform float uNight; uniform float uTime; varying float vT; varying float vU; varying float vC; varying vec4 vP;\n' + NOISE + `
				vec2 fPane, fIn, fSeen; float fLouvre = 0.0, fSolid = 0.0, fJoint = 0.0; vec3 fRoom = vec3(0.0);
				// how much of a line w wide (both in panes) lies over this pixel, wherever the line falls: no shimmer far off
				float fLine(float x, float w, float px) { float p = max(px, 1e-5), d = abs(fract(x + 0.5) - 0.5); return clamp((w * 0.5 + p * 0.5 - d) / p, 0.0, 1.0) * min(1.0, w / p + step(p, w)); }`)
			.replace('#include <color_fragment>', `#include <color_fragment>
				{
					float n = floor(vP.z / ${PANE} + 0.5); fPane = vec2(vP.x / vP.z * n, vP.y / ${FLOOR.toFixed(2)}); vec2 fw = fwidth(fPane); fIn = fract(fPane);
					fSeen = 1.0 - smoothstep(0.3, 0.8, fw); float both = fSeen.x * fSeen.y; vec2 id = floor(fPane); float a = fhash(id), b = fhash(id + 17.0);
					float edge = min(vU, 1.0 - vU), crown = step(0.856, vT) * step(vT, 0.874), mid = max(step(0.592, vT) * step(vT, 0.604), step(0.616, vT) * step(vT, 0.628)) * step(0.112, edge);
					fLouvre = max(crown, mid); fSolid = step(fIn.y, 0.22) * fSeen.y;
					// glass of one make but many batches; the floor band is backed with grey
					diffuseColor.rgb *= 1.0 + (a - 0.5) * 0.2 * both; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.78, 0.8), fSolid * 0.8);
					// a vent pane left open here and there
					float vent = step(0.985, b) * step(0.55, fIn.y) * step(0.1, fIn.x) * step(fIn.x, 0.9) * both; diffuseColor.rgb *= 1.0 - 0.9 * vent;
					// joints: uprights 7 cm, two level ones a storey
					float narrow = 1.0 / max(0.25, vP.w > 0.0 ? 1.0 - 0.7 * vT * vT : 1.0);
					fJoint = max(fLine(fPane.x, 0.05 * narrow, fw.x), max(fLine(fPane.y, 0.022, fw.y), fLine(fPane.y - 0.22, 0.02, fw.y)) * 0.85);
					diffuseColor.rgb *= 1.0 - 0.72 * fJoint;
					// louvres: a dark hollow with slats 0.2 m apart
					float slat = mix(0.5, smoothstep(0.25, 0.75, abs(fract(vP.y / 0.2) - 0.5) * 2.0), 1.0 - smoothstep(0.3, 0.8, fw.y * ${(FLOOR / 0.2).toFixed(1)})); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.056, 0.06) * (0.5 + 1.3 * slat), fLouvre);
					// the dark metal of the three edges
					float trim = 1.0 - smoothstep(0.35, 0.35 + fwidth(vC), vC); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.04), trim * 0.9); fLouvre = max(fLouvre, trim);
				}`)
			.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor + 0.1 * fSolid, 0.6, max(fLouvre, fJoint * 0.8));')
			.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - 0.8 * fLouvre;')
			.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
				{ // each pane is flat: its normal is the wall's at the pane's middle, plus the hair it stands out of true
					vec2 px = dFdx(fPane), py = dFdy(fPane); float det = px.x * py.y - px.y * py.x; vec3 nx = dFdx(normal), ny = dFdy(normal), bent = normal; vec2 o = fIn - 0.5;
					if (abs(det) > 1e-9) { vec3 du = (nx * py.y - ny * px.y) / det, dv = (ny * px.x - nx * py.x) / det; vec3 away = du * o.x + dv * o.y; float l = length(away); bent -= away * min(1.0, 0.08 / max(l, 1e-5)); }
					vec2 id = floor(fPane); float upper = step(0.22, fIn.y); vec3 lean = vec3(fhash(id + 3.0 + upper * 9.0), fhash(id + 5.0 + upper * 9.0), fhash(id + 8.0)) - 0.5;
					bent += lean * 0.03 + 0.004 * vec3(sin(fIn.x * 5.0 + id.y), cos(fIn.y * 4.0 + id.x), 0.0); normal = normalize(mix(normal, bent, fSeen.x * fSeen.y));
				}`)
			.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
				{ // the skyline in the glass: towers and blocks, darker than the sky, trees at the bottom (a guess, not the real view)
					vec3 R = (vec4(reflect(-geometryViewDir, normal), 0.0) * viewMatrix).xyz; float a = atan(R.z, R.x) * 14.0, k = floor(a), roof = 0.015 + 0.07 * fhash(vec2(k, 1.0)) * fhash(vec2(k, 4.0)) + 0.012 * fhash(vec2(floor(a * 5.0), 2.0)); float sky = smoothstep(roof - 0.012, roof + 0.012, R.y);
					vec3 day = mix(vec3(0.2, 0.22, 0.2), vec3(0.42, 0.4, 0.36) * (0.7 + 0.5 * fhash(vec2(k, 7.0))), smoothstep(-0.12, 0.0, R.y)); day *= 0.85 + 0.3 * vnoise(vec2(a * 6.0, R.y * 90.0));
					vec3 town = day * (ambientLightColor * 0.35 + 0.6 * (1.0 - uNight)); reflectedLight.indirectSpecular = mix(town * material.specularColor * 0.8, reflectedLight.indirectSpecular, mix(1.0, sky, 0.88 * (1.0 - fLouvre)));
				}`)
			.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
				{ // rooms: by day a faint blind or ceiling behind the glass, by night a lamp on in some
					vec2 id = floor(vec2(fPane.x / 3.0, fPane.y)); float r = fhash(id + 31.0), r2 = fhash(floor(fPane) + 41.0), glassy = (1.0 - fSolid) * (1.0 - fLouvre) * (1.0 - fJoint) * fSeen.y;
					float blind = step(0.7, r2) * step(1.0 - 0.78 * fhash(floor(fPane) + 43.0), (fIn.y - 0.22) / 0.78); totalEmissiveRadiance += vec3(0.034, 0.034, 0.031) * blind * glassy * fSeen.x * (1.0 - uNight);
					float on = step(0.86, r) * glassy * uNight; totalEmissiveRadiance += vec3(1.0, 0.72, 0.42) * on * (0.16 + 0.24 * smoothstep(0.5, 1.0, fIn.y)) * (0.6 + 0.8 * r2);
				}\n` + FLAME_SHOW)
	}
	return mat
}

// skirt: the towers' walls reach this far below their base (down the podium's lower terraces)
export function buildFlameTowers(towers, proj, uNight, uTime, { skirt = 0 } = {}) {
	const mat = flameGlass(uNight, uTime), group = new THREE.Group()
	flamePlans(towers, proj).forEach((p, i) => {
		const m = new THREE.Mesh(flameGeometry(p, towers[i].h, skirt), mat)
		m.castShadow = m.receiveShadow = true
		group.add(m)
	})
	group.name = 'flameTowers'
	return { group, material: mat }
}
