// A cat to be: one skin over a skeleton, with real fur (thin shells of it over the skin), whiskers and slit eyes. Looks along +z,
// 0.3 m at the shoulder. pose() sets it for a moment of its gait: walk, trot, run, sit, crouch, leap. Drawn from general
// knowledge of cats, not from a scan.
import * as THREE from 'three'

const SHELLS = 11, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t
// the bones: name, parent, place in the resting cat (its own, in metres)
const BONES = [
	['hips', null, [0, 0.262, -0.115]], ['belly', 'hips', [0, 0.27, -0.03]], ['chest', 'belly', [0, 0.266, 0.075]], ['neck', 'chest', [0, 0.285, 0.14]], ['head', 'neck', [0, 0.338, 0.192]],
	...[['L', 1], ['R', -1]].flatMap(([n, s]) => [
		['shoulder' + n, 'chest', [s * 0.036, 0.235, 0.102]], ['elbow' + n, 'shoulder' + n, [s * 0.04, 0.148, 0.075]], ['wrist' + n, 'elbow' + n, [s * 0.038, 0.047, 0.094]],
		['thigh' + n, 'hips', [s * 0.036, 0.236, -0.125]], ['knee' + n, 'thigh' + n, [s * 0.043, 0.148, -0.09]], ['hock' + n, 'knee' + n, [s * 0.04, 0.076, -0.162]], ['toe' + n, 'hock' + n, [s * 0.04, 0.016, -0.142]]]),
	...Array.from({ length: 7 }, (_, i) => ['tail' + i, i ? 'tail' + (i - 1) : 'hips', [0, 0.287 - i * 0.004, -0.168 - i * 0.042]]),
]
const INDEX = Object.fromEntries(BONES.map((b, i) => [b[0], i])), AT = Object.fromEntries(BONES.map(b => [b[0], b[2]]))

// coat(p, part) -> colour: a grey tabby with a white chest and socks, as half the cats of the Old City are
const COATS = {
	tabby: (x, y, z, part, n) => {
		const base = [0.5, 0.42, 0.32], dark = [0.13, 0.11, 0.09], white = [0.86, 0.83, 0.78]
		const under = part === 'body' ? clamp((0.235 - y) * 26 + (z - 0.1) * 9, 0, 1) : part === 'head' ? clamp((0.337 - y) * 60 + (z - 0.222) * 30, 0, 1) * (z > 0.2 ? 1 : 0.3) : part === 'fore' ? clamp((0.1 - y) * 30, 0, 1) : part === 'hind' ? clamp((0.055 - y) * 40, 0, 1) : 0
		const wave = part === 'tail' ? Math.sin(z * 88) : part === 'fore' || part === 'hind' ? Math.sin(y * 105 + n * 1.5) : part === 'head' ? Math.sin(x * 190) * (y > 0.35 ? 1 : 0.2) : Math.sin(z * 78 + Math.abs(x) * 26 + n * 2.4)
		const stripe = clamp(wave * 1.5 + 0.15 + n * 0.5, 0, 1) * 0.85, back = part === 'body' ? clamp((y - 0.3) * 30, 0, 1) * clamp(1.4 - Math.abs(x) * 60, 0, 1) : 0
		return base.map((c, i) => mix(mix(c * (0.92 + 0.2 * n), dark[i], Math.max(stripe, back) * (part === 'tail' && z < -0.4 ? 1.1 : 1)), white[i], under))
	},
}

function skin() {
	const pos = [], nor = [], col = [], len = [], si = [], sw = [], idx = [], noise = (x, y, z) => Math.sin(x * 61 + 1.3 * Math.sin(z * 43)) * Math.sin(y * 57 + 1.1 * Math.sin(x * 37)) * Math.sin(z * 49 + 2.1)
	// a skin round a line of rings: { c: middle, w, h: half width and height, up: which way is "up" across it, b: [[bone, weight]...], f: fur }
	function tube(part, R, n = 20, fine = 3) {
		// more rings between those given, along a smooth line
		const Q = [], C = new THREE.CatmullRomCurve3(R.map(r => new THREE.Vector3(...r.c)), false, 'centripetal'), N = (R.length - 1) * fine
		for (let i = 0; i <= N; i++) {
			const u = i / fine, k = Math.min(R.length - 2, Math.floor(u)), t = u - k, s = t * t * (3 - 2 * t), a = R[k], b = R[k + 1], w = new Map()
			for (const [q, v] of a.b) w.set(q, (w.get(q) || 0) + v * (1 - s)); for (const [q, v] of b.b) w.set(q, (w.get(q) || 0) + v * s)
			const L = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = L.reduce((x, y) => x + y[1], 0)
			Q.push({ c: C.getPoint(i / N), dir: C.getTangent(i / N), w: mix(a.w, b.w, s), h: mix(a.h, b.h, s), f: mix(a.f ?? 1, b.f ?? 1, s), L: L.map(([q, v]) => [INDEX[q], v / sum]) })
		}
		const first = pos.length / 3, side = new THREE.Vector3(1, 0, 0), up = new THREE.Vector3(), p = new THREE.Vector3()
		for (const r of Q) {
			up.crossVectors(r.dir, side).normalize()
			for (let i = 0; i <= n; i++) {
				const a = i / n * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a)
				p.copy(r.c).addScaledVector(side, sn * r.w).addScaledVector(up, cs * r.h); pos.push(p.x, p.y, p.z)
				const nx = sn / r.w, ny = cs / r.h, l = Math.hypot(nx, ny); nor.push(nx / l, up.y * ny / l, up.z * ny / l)
				const c = COATS.tabby(p.x, p.y, p.z, part, noise(p.x, p.y, p.z)); col.push(...c); len.push(r.f)
				for (let q = 0; q < 4; q++) { si.push(r.L[q]?.[0] ?? 0); sw.push(r.L[q]?.[1] ?? 0) }
			}
		}
		for (let j = 0; j < Q.length - 1; j++) for (let i = 0; i < n; i++) { const a = first + j * (n + 1) + i, b = a + n + 1; idx.push(a, a + 1, b, a + 1, b + 1, b) }
	}
	const H = 'hips', B = 'belly', C = 'chest', N = 'neck', D = 'head'
	tube('body', [
		{ c: [0, 0.268, -0.192], w: 0.006, h: 0.008, b: [[H, 1]] }, { c: [0, 0.262, -0.176], w: 0.034, h: 0.04, b: [[H, 1]] }, { c: [0, 0.258, -0.135], w: 0.05, h: 0.058, b: [[H, 1]] }, { c: [0, 0.254, -0.08], w: 0.05, h: 0.057, b: [[H, 0.6], [B, 0.4]], f: 1.1 },
		{ c: [0, 0.248, -0.02], w: 0.052, h: 0.06, b: [[B, 0.9], [C, 0.1]], f: 1.2 }, { c: [0, 0.246, 0.045], w: 0.053, h: 0.062, b: [[B, 0.4], [C, 0.6]], f: 1.2 }, { c: [0, 0.254, 0.1], w: 0.047, h: 0.058, b: [[C, 1]], f: 1.2 },
		{ c: [0, 0.277, 0.138], w: 0.038, h: 0.046, b: [[C, 0.55], [N, 0.45]], f: 1.25 }, { c: [0, 0.306, 0.164], w: 0.032, h: 0.036, b: [[N, 0.9], [D, 0.1]], f: 1.1 }, { c: [0, 0.33, 0.182], w: 0.03, h: 0.031, b: [[N, 0.4], [D, 0.6]] },
	], 28)
	tube('head', [
		{ c: [0, 0.344, 0.152], w: 0.004, h: 0.004, b: [[D, 1]], f: 0.8 }, { c: [0, 0.346, 0.16], w: 0.027, h: 0.025, b: [[D, 1]], f: 0.8 }, { c: [0, 0.348, 0.18], w: 0.041, h: 0.035, b: [[D, 1]], f: 0.75 }, { c: [0, 0.347, 0.202], w: 0.043, h: 0.0345, b: [[D, 1]], f: 0.65 },
		{ c: [0, 0.342, 0.218], w: 0.036, h: 0.029, b: [[D, 1]], f: 0.35 }, { c: [0, 0.334, 0.23], w: 0.024, h: 0.019, b: [[D, 1]], f: 0.18 }, { c: [0, 0.3305, 0.239], w: 0.017, h: 0.0135, b: [[D, 1]], f: 0.1 }, { c: [0, 0.331, 0.2445], w: 0.004, h: 0.004, b: [[D, 1]], f: 0 },
	], 28, 4)
	const J = (names, W, part, F) => tube(part, W.map(([k, t, w, h, f]) => { const a = AT[names[k]], b = AT[names[Math.min(k + 1, names.length - 1)]]; const c = a.map((v, i) => mix(v, b[i], t)); return { c, w, h, f: f ?? F, b: t < 0.25 && k ? [[names[k], 0.5 + t * 2], [names[k - 1], 0.5 - t * 2]] : t > 0.75 && k < names.length - 1 ? [[names[k], 1.5 - t + 0.25 - 0.25], [names[k + 1], (t - 0.75) * 2]] : [[names[k], 1]] } }), 14, 3)
	for (const n of ['L', 'R']) {
		const s = n === 'L' ? 1 : -1, foot = (at, bone, part) => tube(part, [{ c: [at[0], at[1] + 0.012, at[2] - 0.004], w: 0.013, h: 0.013, b: [[bone, 1]], f: 0.4 }, { c: [at[0], 0.0165, at[2] + 0.008], w: 0.0165, h: 0.014, b: [[bone, 1]], f: 0.4 }, { c: [at[0], 0.0135, at[2] + 0.026], w: 0.0175, h: 0.0125, b: [[bone, 1]], f: 0.4 }, { c: [at[0], 0.011, at[2] + 0.04], w: 0.012, h: 0.0085, b: [[bone, 1]], f: 0.3 }, { c: [at[0], 0.0105, at[2] + 0.044], w: 0.002, h: 0.002, b: [[bone, 1]], f: 0.1 }], 14, 3)
		J(['shoulder' + n, 'elbow' + n, 'wrist' + n], [[0, -0.52, 0.002, 0.003, 1], [0, -0.42, 0.013, 0.02, 1], [0, -0.12, 0.021, 0.034, 1], [0, 0.35, 0.023, 0.03, 0.9], [0, 0.95, 0.0165, 0.02, 0.7], [1, 0.4, 0.0145, 0.0155, 0.55], [1, 0.95, 0.0125, 0.0125, 0.45], [2, 0, 0.0128, 0.0128, 0.4]], 'fore')
		foot([s * 0.038, 0.034, 0.092], 'wrist' + n, 'fore')
		J(['thigh' + n, 'knee' + n, 'hock' + n, 'toe' + n], [[0, -0.5, 0.002, 0.004, 1], [0, -0.38, 0.015, 0.028, 1], [0, -0.08, 0.0255, 0.043, 1], [0, 0.3, 0.028, 0.045, 1], [0, 0.95, 0.021, 0.03, 0.9], [1, 0.45, 0.0165, 0.019, 0.7], [1, 0.95, 0.012, 0.0135, 0.5], [2, 0.5, 0.012, 0.012, 0.45], [2, 0.98, 0.013, 0.012, 0.4]], 'hind')
		foot([s * 0.04, 0.026, -0.148], 'toe' + n, 'hind')
	}
	tube('tail', Array.from({ length: 8 }, (_, i) => { const a = AT['tail' + Math.min(i, 6)], z = i === 7 ? a[2] - 0.036 : a[2]; return { c: [0, a[1], z], w: i === 7 ? 0.003 : 0.0125 - i * 0.0004, h: i === 7 ? 0.003 : 0.0125 - i * 0.0004, f: 1.25, b: i && i < 7 ? [['tail' + i, 0.5], ['tail' + (i - 1), 0.5]] : [['tail' + Math.min(i, 6), 1]] } }), 14, 3)
	// the ears: two thin cones each, pink inside
	for (const s of [1, -1]) for (const inner of [0, 1]) {
		const n = 12, first = pos.length / 3
		for (let j = 0; j <= 6; j++) for (let i = 0; i <= n; i++) {
			const u = j / 6, a = (i / n * 2 - 1) * (inner ? 1.25 : 1.9), w = 0.0195 * (1 - u) ** 0.8 * (inner ? 0.86 : 1), x = Math.sin(a) * w, z = -Math.cos(a) * w * 0.55 + (inner ? 0.004 : 0)
			pos.push(s * (0.0235 + u * 0.0085) + x, 0.371 + u * 0.036, 0.181 + z + u * 0.003); nor.push(Math.sin(a) * (inner ? -0.4 : 1), 0.25, (inner ? 1 : -Math.cos(a))); col.push(...(inner ? [0.62, 0.36, 0.31] : COATS.tabby(0.004, 0.36, 0.17, 'head', 0.3))); len.push(inner ? 0.05 : 0.22)
			si.push(INDEX.head, 0, 0, 0); sw.push(1, 0, 0, 0)
		}
		for (let j = 0; j < 6; j++) for (let i = 0; i < n; i++) { const a = first + j * (n + 1) + i, b = a + n + 1; idx.push(a, a + 1, b, a + 1, b + 1, b) }
	}
	const g = new THREE.BufferGeometry()
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('fur', new THREE.Float32BufferAttribute(len, 1))
	g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.normalizeNormals()
	return g
}

export function buildCat() {
	const root = new THREE.Group(), geo = skin(), bones = [], by = {}
	root.name = 'player cat'
	for (const [name, parent, at] of BONES) { const b = new THREE.Bone(); b.name = name; const p = parent ? AT[parent] : [0, 0, 0]; b.position.set(at[0] - p[0], at[1] - p[1], at[2] - p[2]); if (parent) by[parent].add(b); bones.push(b); by[name] = b; b.userData.rest = b.position.clone() }
	const skeleton0 = by.hips; root.add(skeleton0); root.updateMatrixWorld(true)
	const skeleton = new THREE.Skeleton(bones)
	const fur = shell => {
		const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: shell ? THREE.FrontSide : THREE.DoubleSide, envMapIntensity: 0.7 })
		m.onBeforeCompile = sh => {
			sh.uniforms.uShell = { value: shell / SHELLS }
			sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float fur; uniform float uShell; varying vec3 vRest; varying float vFur;')
				.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position; vFur = fur;\ntransformed += normal * 0.0085 * fur * uShell + vec3(0.0, -0.003, -0.006) * fur * uShell * uShell; // it lies back and hangs a little')
			sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uShell; varying vec3 vRest; varying float vFur;
float fH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }`)
				.replace('#include <color_fragment>', `#include <color_fragment>
if (uShell > 0.0) { // one hair to a cell, thinner towards its tip
	vec3 q = vRest * 900.0; vec3 c = floor(q), f = fract(q) - 0.5; float h = fH(c), r = length(f + (vec3(fH(c + 3.1), fH(c + 5.7), fH(c + 9.2)) - 0.5) * 0.5);
	if (vFur < 0.03 || h < uShell * 0.92 || r > 0.62 * (1.0 - uShell * 0.72)) discard;
}
diffuseColor.rgb *= mix(0.42, 1.18, uShell) * (0.88 + 0.24 * fH(floor(vRest * 900.0)));`)
		}
		m.customProgramCacheKey = () => 'cat-fur'
		return m
	}
	const meshes = []
	for (let i = 0; i <= SHELLS; i++) { const m = new THREE.SkinnedMesh(geo, fur(i)); m.bind(skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = i === 0; m.receiveShadow = true; m.renderOrder = i ? 1 : 0; root.add(m); meshes.push(m) }
	// eyes, nose, whiskers, on the head bone
	const on = new THREE.Group(); on.position.set(...AT.head.map(v => -v)); by.head.add(on)
	const add = (g, m, to = on) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; to.add(o); return o }
	const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x9fae2c, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, emissive: 0x8fae30, emissiveIntensity: 0 }), dark = new THREE.MeshStandardMaterial({ color: 0x0a0908, roughness: 0.25 }), pupils = [], lids = []
	for (const s of [1, -1]) {
		const eye = new THREE.Group(); eye.position.set(s * 0.0212, 0.3565, 0.2205); eye.rotation.set(-0.16, s * 0.5, 0); eye.scale.setScalar(1.08); on.add(eye)
		add(new THREE.SphereGeometry(0.0112, 20, 16).scale(1, 0.95, 0.62), dark, eye); add(new THREE.SphereGeometry(0.0098, 20, 16).scale(1, 0.9, 0.62).translate(0, 0, 0.0014), eyeMat, eye)
		pupils.push(add(new THREE.SphereGeometry(0.0066, 16, 14).scale(1, 1, 0.3).translate(0, 0, 0.0058), dark, eye))
		lids.push(add(new THREE.SphereGeometry(0.0122, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1, 0.72), new THREE.MeshStandardMaterial({ color: 0x4a3f33, roughness: 1 }), eye)); lids.at(-1).position.y = 0
	}
	add(new THREE.SphereGeometry(0.0052, 14, 10).scale(1.15, 0.75, 0.7).translate(0, 0.3375, 0.2432), new THREE.MeshStandardMaterial({ color: 0xa8625a, roughness: 0.45 }))
	const wire = new THREE.LineBasicMaterial({ color: 0x8a8781, transparent: true, opacity: 0.5 }), W = []
	for (const s of [1, -1]) for (let i = 0; i < 6; i++) { let q = [s * 0.012, 0.329 + (i % 3) * 0.0022, 0.2425]; for (let k = 1; k <= 5; k++) { const u = k / 5, z = [s * (0.012 + 0.058 * u), 0.329 + (i % 3) * 0.0022 + (i - 2.2) * 0.005 * u - 0.012 * u * u, 0.2425 - 0.02 * u * u]; W.push(...q, ...z); q = z } }
	const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(W, 3)), wire); lines.frustumCulled = false; on.add(lines)

	const rest = Object.fromEntries(BONES.map(([n]) => [n, by[n].userData.rest]))
	const now = {} // the angles as they are, eased towards those wanted
	const turn = (name, x, y = 0, z = 0, k = 1) => { const a = now[name] ||= [0, 0, 0]; a[0] += (x - a[0]) * k; a[1] += (y - a[1]) * k; a[2] += (z - a[2]) * k; by[name].rotation.set(...a) }
	let low = 0
	// phase: turns of the gait; speed m/s; sit, crouch: 0..1; air: -1 falling .. 1 leaping, null on the ground; look: [yaw, pitch] of the head; night 0..1
	function pose({ dt, time, phase, speed, sit = 0, crouch = 0, air = null, look = [0, 0], lean = 0, night = 0, blinkAt = 0, wash = 0 }) {
		const k = 1 - Math.exp(-dt * 14), T = Math.PI * 2, go = clamp(speed / 0.35, 0, 1), run = clamp((speed - 2.6) / 2.2, 0, 1), swing = go * mix(0.42, 0.95, clamp(speed / 5, 0, 1)) * (1 - sit)
		// at a walk the feet fall one by one, left hind, left fore, right hind, right fore; at a gallop the hind pair, then the fore pair
		const beat = { thighL: 0, shoulderL: mix(0.25, 0.42, run), thighR: mix(0.5, 0.1, run), shoulderR: mix(0.75, 0.55, run) }
		const gallop = run * Math.sin(phase * T + 0.6), breathe = Math.sin(time * 2.1) * 0.012
		low += ((crouch * 0.085 + run * 0.02) - low) * k
		const drop = low + sit * 0.128
		by.hips.position.set(0, rest.hips.y - drop * (sit ? 1 : 1) + go * Math.abs(Math.sin(phase * T * 2)) * 0.006 + run * 0.018 * Math.cos(phase * T), rest.hips.z + sit * 0.055)
		turn('hips', -sit * 0.72 + gallop * 0.24 + (air !== null ? -air * 0.38 : 0), 0, lean + go * Math.sin(phase * T) * 0.05, k)
		turn('belly', sit * 0.14 - gallop * 0.36 + breathe + (air !== null ? air * 0.12 : 0), 0, -go * Math.sin(phase * T) * 0.04, k); turn('chest', sit * 0.12 - gallop * 0.2 + crouch * 0.06, 0, 0, k)
		turn('neck', -0.05 + sit * 0.28 + gallop * 0.2 + crouch * 0.35 - look[1] * 0.4 + wash * 0.5, look[0] * 0.45, 0, k); turn('head', 0.05 + sit * 0.2 + gallop * 0.12 - crouch * 0.35 - look[1] * 0.6 + go * Math.sin(phase * T * 2) * 0.03 + wash * (0.35 + 0.12 * Math.sin(time * 9)), look[0] * 0.55, 0, k)
		const bend = drop / 0.2 // how far the legs fold under a body that is lower
		for (const n of ['L', 'R']) {
			let p = phase + beat['shoulder' + n], a = Math.sin(p * T), lift = Math.max(0, Math.cos(p * T))
			const f = air === null ? 0 : 1, paw = n === 'L' ? wash : 0
			// forelegs: sitting they stand straight, whatever the chest does
			turn('shoulder' + n, mix(-a * swing + bend * (1 - sit) * 1.35 + sit * 0.45, -0.9 * (air ?? 0) - 0.35, f) - paw * 1.0, 0, 0, k)
			turn('elbow' + n, mix(-lift * swing * 1.25 - bend * (1 - sit) * 2.5 + sit * 0.02, -0.55, f) - paw * 1.5, 0, 0, k)
			turn('wrist' + n, mix(lift * swing * 1.35 + bend * (1 - sit) * 1.2, 0.5, f) + paw * 1.1, 0, 0, k)
			p = phase + beat['thigh' + n]; a = Math.sin(p * T); lift = Math.max(0, Math.cos(p * T))
			turn('thigh' + n, mix(-a * swing * 0.95 - bend * (1 - sit) * 1.5 - sit * 0.72, 0.95 * (air ?? 0) + 0.1, f), 0, 0, k)
			turn('knee' + n, mix(lift * swing * 0.95 + bend * (1 - sit) * 2.6 + sit * 1.5, -0.35 * (air ?? 0) + 0.3, f), 0, 0, k)
			turn('hock' + n, mix(-lift * swing * 0.5 - bend * (1 - sit) * 1.3 - sit * 1.35, 0.35, f), 0, 0, k)
			turn('toe' + n, mix(lift * swing * 0.6 + bend * (1 - sit) * 0.2 + sit * 1.28, 0.6, f), 0, 0, k)
		}
		// the tail: up in greeting at a walk, level at a run, round the feet when sitting; its tip has a mind of its own
		for (let i = 0; i < 7; i++) {
			const up = i === 0 ? mix(1.05, 0.05, Math.max(run, crouch)) * (1 - sit) * (0.35 + 0.65 * go) - 0.45 * (1 - go) * (1 - sit) : (0.16 - 0.1 * i / 6) * (1 - run) * (1 - sit) * go
			turn('tail' + i, up + sit * (i ? 0.03 : 0.95) + 0.04 * Math.sin(time * 1.7 - i * 0.6), Math.sin(time * (0.9 + crouch * 3) - i * 0.75) * (0.05 + 0.028 * i) * (1 - sit * 0.7) + sit * (i ? 0.42 : 0.3), 0, k)
		}
		const wide = mix(0.24, 0.92, Math.max(night, crouch * 0.6)); for (const q of pupils) q.scale.x = wide
		const shut = blinkAt > 0 ? 1 : 0.0; for (const l of lids) l.rotation.x = shut ? 1.2 : -0.62 + crouch * 0.25
		eyeMat.emissiveIntensity = night * 0.35
	}
	return { root, pose, bones: by, meshes, geometry: geo }
}
