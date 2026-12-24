// Inside the Maiden Tower (Qız Qalası): the two flights that make it enterable on foot (maidenCore.mjs), and what
// goes on behind the door: a rave in the first hall. An LED floor, moving lights and a mirror ball's flecks on the
// old stone, lasers over the heads, a desk with its DJ between two speaker stacks, and a floor of dancers (box
// figures, as in the streets, their dance in the vertex shader). No lamps are added to the scene: the light is
// worked out in the shaders (RAVE_GLSL), for the tower's own stone too (landmarks.mjs), from the page's clock in
// beats, the one the music is set on (raveSound.mjs). Nothing flashes faster than the beat.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { stairs, heard, at, OUT, FLOOR, CEIL, RI, BOOTH, SPEAKERS, BPM } from './maidenCore.mjs?v=1'

export const uRave = { value: new THREE.Vector4(0, 1, 0, 0) } // x: beats on the page's clock, y: on (0…1)

// raveLight(p): the hall's light at p, in metres from the drum's axis and up from the hall's floor
export const RAVE_GLSL = `
uniform vec4 uRave;
float rvHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
vec3 rvHue(float h) { return clamp(abs(fract(h + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
// two colours at a time, changed every four bars
vec3 rvPal(float k) { float h = fract(floor(uRave.x / 16.0) * 0.19 + 0.83); return mix(rvHue(h), rvHue(h + 0.42), k); }
// the kick: every beat, but for the bar that leads into the next round
float rvKick() { return exp(-3.5 * fract(uRave.x)) * step(mod(uRave.x, 64.0), 60.0); }
vec3 raveLight(vec3 p) {
	float b = uRave.x, az = atan(p.z, p.x);
	vec3 c = rvPal(0.5 + 0.5 * sin(az * 2.0 + b * 0.39)) * (0.05 + 0.2 * rvKick());
	for (int i = 0; i < 4; i++) { // moving heads: over the walls, down across the floor and up again
		float f = float(i), dir = mod(f, 2.0) < 0.5 ? 1.0 : -1.0;
		float a = dir * b * (0.33 + 0.09 * f) + f * 1.7;
		float h = 2.5 + 4.0 * sin(b * 0.21 * (1.0 + 0.3 * f) + f * 2.1);
		float rad = mix(1.3, 3.3, smoothstep(0.0, 1.2, h));
		vec3 d = p - vec3(cos(a) * rad, max(h, 0.0), sin(a) * rad);
		c += rvPal(dir * 0.5 + 0.5) * exp(-dot(d, d) * 0.7) * 1.5;
	}
	vec2 g = vec2(az * 6.0 + b * 0.12, p.y * 1.9 + az * 0.7), cell = floor(g); // the mirror ball's flecks
	float fleck = step(0.72, rvHash(cell)) * smoothstep(0.16, 0.05, length(fract(g) - 0.5 + (rvHash(cell + 7.0) - 0.5) * 0.5));
	c += vec3(0.9, 0.92, 1.0) * fleck * 0.5 * smoothstep(1.0, 2.5, length(p.xz));
	return c * uRave.y;
}
`

// an unlit material shown by the hall's light alone; extra: GLSL that may change `base` and add to `glow`
function hallMaterial(key, { color = 0xffffff, vertexColors = false, amb = 0.03, vHead = '', vertex = '', head = '', extra = '' } = {}) {
	const m = new THREE.MeshBasicMaterial({ color, vertexColors })
	m.onBeforeCompile = sh => {
		sh.uniforms.uRave = uRave
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', `#include <common>\nuniform vec4 uRave; varying vec3 vRP; varying vec3 vRN;\n${vHead}`)
			.replace('#include <begin_vertex>', `#include <begin_vertex>\n${vertex}
				{ vec4 rp = vec4(transformed, 1.0);
				#ifdef USE_INSTANCING
				rp = instanceMatrix * rp;
				#endif
				vRP = rp.xyz - vec3(0.0, ${FLOOR.toFixed(1)}, 0.0); vRN = normal; }`)
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', `#include <common>\nvarying vec3 vRP; varying vec3 vRN;\n${RAVE_GLSL}${head}`)
			.replace('#include <color_fragment>', `#include <color_fragment>
				{ vec3 base = diffuseColor.rgb, glow = vec3(0.0);
				${extra}
				diffuseColor.rgb = base * (${amb.toFixed(3)} + raveLight(vRP)) + glow * uRave.y; }`)
	}
	m.customProgramCacheKey = () => 'hall-' + key
	return m
}

// a block between two radii and two angles (maidenCore's sector), without its underside
function sectorGeometry({ r0, r1, a0, a1, y0, y1, n }) {
	const pos = [], nor = []
	const quad = (a, b, c, d, N) => {
		const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
		const flip = (uy * vz - uz * vy) * N[0] + (uz * vx - ux * vz) * N[1] + (ux * vy - uy * vx) * N[2] < 0
		for (const p of flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) { pos.push(...p); nor.push(...N) }
	}
	const P = (r, a, y) => { const [x, z] = at(r, a); return [x, y, z] }
	for (let i = 0; i < n; i++) {
		const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n, m = (p + q) / 2, out = [-Math.cos(m), 0, Math.sin(m)]
		quad(P(r0, p, y1), P(r1, p, y1), P(r1, q, y1), P(r0, q, y1), [0, 1, 0])
		quad(P(r1, p, y0), P(r1, q, y0), P(r1, q, y1), P(r1, p, y1), out)
		quad(P(r0, p, y0), P(r0, q, y0), P(r0, q, y1), P(r0, p, y1), out.map(v => -v))
	}
	for (const [a, s] of [[a0, -1], [a1, 1]]) quad(P(r0, a, y0), P(r1, a, y0), P(r1, a, y1), P(r0, a, y1), [s * Math.sin(a), 0, s * Math.cos(a)])
	const g = new THREE.BufferGeometry()
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
	g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
	return g
}

function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

// a box with a colour, and for the figures a part (0 legs, 1 body, 2/3 left/right arm) and a tone (0 the instance's
// colour, 1 skin, 2 dark); glow: how much of it shines in the hall's colours
function box(w, h, d, x, y, z, { color = 0xffffff, part = 0, tone = 0, glow = 0, turn = 0 } = {}) {
	const g = new THREE.BoxGeometry(w, h, d).toNonIndexed()
	g.deleteAttribute('uv')
	if (turn) g.rotateY(turn)
	g.translate(x, y + h / 2, z)
	const n = g.attributes.position.count, c = new THREE.Color(color), fill = (size, v) => new THREE.Float32BufferAttribute(Array.from({ length: n * size }, (_, i) => v[i % size]), size)
	g.setAttribute('color', fill(3, [c.r, c.g, c.b]))
	g.setAttribute('aMark', fill(3, [part, tone, glow]))
	return g
}

const MARK_V = 'attribute vec3 aMark; varying vec3 vMark;', MARK_F = 'varying vec3 vMark;'

function dancers() {
	// 1.7 m, feet at the origin, facing +z
	const geo = mergeGeometries([
		box(0.13, 0.84, 0.15, -0.09, 0, 0, { tone: 2 }), box(0.13, 0.84, 0.15, 0.09, 0, 0, { tone: 2 }),
		box(0.36, 0.56, 0.2, 0, 0.84, 0, { part: 1 }), box(0.19, 0.24, 0.21, 0, 1.44, 0, { part: 1, tone: 1 }),
		box(0.09, 0.58, 0.1, -0.235, 0.8, 0, { part: 2 }), box(0.09, 0.58, 0.1, 0.235, 0.8, 0, { part: 3 }),
	])
	const mat = hallMaterial('dancers', {
		vHead: MARK_V + ' attribute float aSeed;',
		// arms first, about the shoulders (up: straight down 0, forward 1.57, overhead 3.14); then the dip on the
		// beat (the legs give), and a sway from the feet up
		vertex: `vMark = aMark;
			float bt = uRave.x + aSeed * 0.13, style = fract(aSeed * 7.31), dip = 0.07 * (0.5 + 0.5 * cos(6.2832 * bt));
			if (aMark.x > 1.5) {
				float side = aMark.x > 2.5 ? 1.0 : -1.0;
				float up = style > 0.45 ? 2.55 + 0.35 * sin(6.2832 * bt + side) : style > 0.2 ? (side > 0.0 ? 2.7 + 0.3 * sin(6.2832 * bt) : 0.5) : 0.7 + 0.5 * sin(6.2832 * bt + side * 1.5);
				vec3 piv = vec3(side * 0.235, 1.36, 0.0), d = transformed - piv;
				transformed = piv + vec3(d.x, d.y * cos(up) + d.z * sin(up), d.z * cos(up) - d.y * sin(up));
			}
			if (aMark.x > 0.5) transformed.y -= dip; else transformed.y *= 1.0 - dip / 0.84;
			transformed.x += sin(3.1416 * bt + aSeed * 40.0) * 0.07 * (0.6 + style) * clamp(transformed.y / 1.5, 0.0, 1.2);`,
		head: MARK_F,
		extra: 'base = (vMark.y < 0.5 ? base : vMark.y < 1.5 ? vec3(0.55, 0.36, 0.27) : vec3(0.06, 0.06, 0.08)) * (0.75 + 0.25 * vRN.y);',
	})
	// where they stand: on the open floor, clear of the desk, the stacks and the flight along the wall
	const rnd = mulberry(1905), spots = [{ x: BOOTH.x1 + 0.38, z: 0, seed: 0.3 / 7.31, turn: -Math.PI / 2, s: 1.04 }]
	for (let tries = 0; spots.length < 16 && tries < 4000; tries++) {
		const r = Math.sqrt(rnd()) * 2.95, a = rnd() * Math.PI * 2, [x, z] = at(r, a), an = Math.atan2(Math.sin(a), Math.cos(a))
		if (x > 1.35 || (r > 1.75 && an > -0.42 && an < 1.4) || spots.some(s => Math.hypot(s.x - x, s.z - z) < 0.74)) continue
		spots.push({ x, z, seed: rnd(), turn: Math.atan2(BOOTH.x0 - x, -z) + (rnd() - 0.5) * 1.3, s: 0.9 + rnd() * 0.18 }) // facing the desk, more or less
	}
	const mesh = new THREE.InstancedMesh(geo, mat, spots.length), o = new THREE.Object3D(), col = new THREE.Color()
	const TOPS = [0xff3d7f, 0x35e0ff, 0xf5f5f5, 0xffd23f, 0x8dff5a, 0xb066ff, 0xff7a2f, 0x1b1d22]
	spots.forEach((s, i) => {
		o.position.set(s.x, FLOOR + 0.02, s.z); o.rotation.y = s.turn; o.scale.setScalar(s.s); o.updateMatrix()
		mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, col.setHex(i ? TOPS[Math.floor(rnd() * TOPS.length)] : 0xf5f5f5)) // the DJ in white
	})
	geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(spots.map(s => s.seed)), 1))
	return mesh
}

// the desk with its decks and a strip of light along the front, the two stacks with their cones
function furniture() {
	const b = BOOTH, w = b.x1 - b.x0, parts = [
		box(w, b.h, b.z * 2, (b.x0 + b.x1) / 2, FLOOR, 0, { color: 0x15151a }),
		box(0.02, 0.07, b.z * 2 - 0.1, b.x0 - 0.011, FLOOR + 0.62, 0, { glow: 1 }),
		box(0.02, 0.07, b.z * 2 - 0.1, b.x0 - 0.011, FLOOR + 0.3, 0, { glow: 0.5 }),
	]
	for (const s of [-1, 1]) parts.push(box(0.36, 0.05, 0.36, (b.x0 + b.x1) / 2, FLOOR + b.h, s * 0.42, { color: 0x2c2c33 }), box(0.3, 0.012, 0.3, (b.x0 + b.x1) / 2, FLOOR + b.h + 0.05, s * 0.42, { color: 0x050505, glow: 0.12 }))
	parts.push(box(0.3, 0.06, 0.26, (b.x0 + b.x1) / 2, FLOOR + b.h, 0, { color: 0x3a3a44, glow: 0.2 }))
	for (const s of SPEAKERS) {
		const g = [box(s.d, s.h, s.w, 0, FLOOR, 0, { color: 0x101013 })]
		for (const [y, r] of [[0.42, 0.44], [1.0, 0.44], [1.47, 0.2]]) g.push(box(0.02, r, r, -s.d / 2 - 0.011, FLOOR + y - r / 2, 0, { color: 0x2a2a30, glow: 0.06 }))
		const m = mergeGeometries(g); m.rotateY(-s.turn); m.translate(s.x, 0, s.z); parts.push(m)
	}
	return new THREE.Mesh(mergeGeometries(parts), hallMaterial('furniture', {
		vertexColors: true, vHead: MARK_V, vertex: 'vMark = aMark;', head: MARK_F,
		extra: 'glow = rvPal(0.5 + 0.5 * sin(vRP.z * 2.2 + uRave.x * 0.5)) * vMark.z * (0.5 + 1.1 * rvKick()); base *= 0.8 + 0.2 * vRN.y;',
	}))
}

// builds the flights and the hall into the tower's holder (tower coordinates, the holder standing where the tower
// does); stone: the tower's masonry; ground(x, z): the terrain. update(cam) once a frame returns what is heard
// there (maidenCore's heard)
export function buildMaidenInside(holder, stone, ground = null) {
	// the ground rises round the drum: the flight is built from where it comes out of it, clear of the paving
	// (laid a little over the bare ground)
	const sunk = s => { const [x, z] = at((s.r0 + s.r1) / 2, (s.a0 + s.a1) / 2); return !!ground && s.y1 - (s.rail ? OUT.railH : 0) < ground(holder.position.x + x, holder.position.z + z) - holder.position.y + 0.3 }
	const flights = stairs().filter(s => s.inside || !sunk(s)), outside = new THREE.Mesh(mergeGeometries(flights.filter(s => !s.inside).map(sectorGeometry)), stone)
	outside.name = 'EntranceStairs'; outside.castShadow = outside.receiveShadow = true
	const inner = new THREE.Mesh(mergeGeometries(flights.filter(s => s.inside).map(sectorGeometry)), stone)
	inner.name = 'HallStairs'
	holder.add(outside, inner)

	const hall = new THREE.Group()
	hall.name = 'Hall'
	const floor = new THREE.Mesh(new THREE.CircleGeometry(RI + 0.12, 48).rotateX(-Math.PI / 2).translate(0, FLOOR + 0.02, 0), hallMaterial('floor', {
		// glass tiles lit from below: a chequer that steps with the beat, some tiles bright
		extra: `vec2 q = vRP.xz / 0.62, tile = floor(q), e = abs(fract(q) - 0.5);
			float pane = smoothstep(0.5, 0.455, max(e.x, e.y)), beat = floor(uRave.x);
			base = vec3(0.07) * pane;
			glow = rvPal(rvHash(tile * 1.7 + beat)) * pane * (0.06 * mod(tile.x + tile.y + beat, 2.0) + 0.36 * step(0.66, rvHash(tile + beat * 0.61))) * (0.35 + 0.65 * rvKick());`,
	}))
	const ceiling = new THREE.Mesh(new THREE.CircleGeometry(4.4, 40).rotateX(Math.PI / 2).translate(0, CEIL, 0), hallMaterial('plain', { color: 0x3a342c }))
	// the mirror ball: facets of their own greys, turning
	const ballGeo = new THREE.IcosahedronGeometry(0.3, 2), n = ballGeo.attributes.position.count, shade = new Float32Array(n * 3), rnd = mulberry(7)
	for (let i = 0; i < n; i += 3) { const v = 0.25 + 1.4 * rnd() ** 3; shade.fill(v, i * 3, i * 3 + 9) }
	ballGeo.setAttribute('color', new THREE.BufferAttribute(shade, 3))
	const ball = new THREE.Mesh(ballGeo, new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x9aa0b0 }))
	ball.position.set(0, CEIL - 0.75, 0)
	const rod = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.45, 0.03).translate(0, CEIL - 0.22, 0), new THREE.MeshBasicMaterial({ color: 0x08080a }))
	// lasers from over the desk, fanned across the hall: on for four bars, off for four
	const beamGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), from = new THREE.Vector3(RI - 0.5, CEIL - 0.5, 0)
	const beams = Array.from({ length: 6 }, (_, i) => {
		const m = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: i % 2 ? new THREE.Color(0.9, 0.06, 0.65) : new THREE.Color(0.05, 1, 0.22), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))
		m.position.copy(from)
		return m
	})
	hall.add(floor, ceiling, ball, rod, furniture(), dancers(), ...beams)
	hall.traverse(o => { o.castShadow = false; o.receiveShadow = false })
	holder.add(hall)

	const Z = new THREE.Vector3(0, 0, 1), to = new THREE.Vector3()
	function update(cam) {
		const x = cam.x - holder.position.x, y = cam.y - holder.position.y, z = cam.z - holder.position.z
		hall.visible = x * x + z * z < 250 * 250
		if (!hall.visible) return heard(x, y, z)
		const b = performance.now() / 1000 * BPM / 60 % 1024
		uRave.value.x = b
		ball.rotation.y = b * 0.02 // with its flecks on the wall (RAVE_GLSL)
		const lit = Math.floor(b / 16) % 2 === 1
		beams.forEach((m, i) => {
			m.visible = lit
			if (!lit) return
			const fan = (i - 2.5) * 0.3 * (0.55 + 0.45 * Math.sin(b * 0.4)) + 0.5 * Math.sin(b * 0.17), [tx, tz] = at(RI - 0.05, fan)
			to.set(tx, CEIL - 2 + 1.5 * Math.sin(b * 0.23 + i * 0.5), tz).sub(from) // over the heads, and the door
			const len = to.length()
			m.quaternion.setFromUnitVectors(Z, to.divideScalar(len)); m.scale.set(0.014, 0.014, len)
		})
		return heard(x, y, z)
	}
	return { update, hall }
}
