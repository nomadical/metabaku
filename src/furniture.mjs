// Street furniture: lamp posts, the lanes' poles with their wires, and in the parks lamps, benches and bins, after photos of Baku's
// (lampPostsCore.mjs says where the streets' stand, parkDetail.mjs where the parks' do). Near the eye each in full, further off in a few
// faces, in pools filled from the squares around as one moves; the wires are ribbons, never thinner than a fine line on the screen.
// small (phones, light mode): the streets' posts in their plain form only, no wires.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { POSTS, GRAND, BELLS, SCROLL, LOOP, TUBE, POLE, hash, wallBy } from './lampPostsCore.mjs?v=3'
import { NOISE } from './surfaceDetail.mjs?v=28'
import { surfaceKind } from './surfaceWeather.mjs?v=4'

const CELL = 96, NEAR = 48, STEP = 8, WIRES = 170 // m: a square; whole this near; filled anew after this much way; wires as far as this
// what a face is made of: painted iron, gilt, bare steel, varnished slats, a timber pole, concrete, glass, china, plastic, old zinc
const IRON = 0, GILT = 1, STEEL = 2, SLAT = 3, TIMBER = 4, CONCRETE = 5, GLASS = 6, CHINA = 7, PLASTIC = 8, OLD = 9
const BLACK = 0x17191a, GREY = 0x53585b, GOLD = 0x9a7433, ZINC = 0x8d9192, WOOD = 0x80502c, MILK = 0xf1ead9

// how far a wire pole leans, and which way
const leanOf = p => [0.035 * hash(p.x, 2), hash(p.z, 5) * 6.28]

// ---------- shapes: lists of [geometry, colour, stuff] ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z)
const turn = (Q, n = 12, x = 0, z = 0) => new THREE.LatheGeometry(Q.map(q => new THREE.Vector2(Math.max(q[0], 1e-4), q[1])), n).translate(x, 0, z)
const rod = (P, r, n = 8, k = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => V(...p))), n, r, k)
const bar = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)
const ball = (r, x, y, z, n = 10) => new THREE.SphereGeometry(r, n, Math.max(4, n >> 1)).translate(x, y, z)
const ring = (r, t, y, n = 14) => turn([[r, y - t], [r + t * 0.8, y - t * 0.55], [r + t, y], [r + t * 0.8, y + t * 0.55], [r, y + t]], n)
function whole(parts) {
	const L = parts.map(([g, hex, stuff]) => {
		g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new THREE.Color(hex), col = new Float32Array(n * 3), s = new Float32Array(n).fill(stuff)
		for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3)
		const o = new THREE.BufferGeometry(); o.setAttribute('position', g.attributes.position); o.setAttribute('normal', g.attributes.normal); o.setAttribute('color', new THREE.BufferAttribute(col, 3)); o.setAttribute('aM', new THREE.BufferAttribute(s, 1)); return o
	})
	const g = mergeGeometries(L); g.computeBoundingSphere(); return g
}
// a bell of sheet iron with a bowl of milk glass, hung at x, y (its rim)
const bell = (x, y, s, hex, n) => [[turn([[0.03, 0.4], [0.05, 0.36], [0.06, 0.24], [0.11, 0.17], [0.15, 0.09], [0.27, 0.02], [0.3, 0], [0.27, 0.005], [0.14, 0.06], [0, 0.08]].map(q => [q[0] * s, q[1] * s + y]), n, x), hex, IRON], [turn([[0, -0.15], [0.09, -0.135], [0.155, -0.075], [0.18, 0.01]].map(q => [q[0] * s, q[1] * s + y]), n, x), MILK, GLASS]]
// an arm bent up from the column at y0 and over to the bell at x, with a scroll in its crook
const bent = (x, y0, top, y1, hex, r = 0.025) => [[rod([[0.03 * Math.sign(x), y0, 0], [x * 0.16, y0 + (top - y0) * 0.6, 0], [x * 0.5, top, 0], [x * 0.88, top - (top - y1) * 0.25, 0], [x, y1, 0]], r, 22, 7), hex, IRON]]
const scroll = (cx, cy, r, s, hex) => [[rod(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * Math.PI * 3, q = r * (1 - i / 17); return [cx + s * Math.cos(a) * q, cy + Math.sin(a) * q, 0] }), 0.011, 30, 4), hex, IRON]]
const foot = (r, h, hex, stuff = IRON) => [turn([[r, -0.5], [r, h]], 12), hex, stuff]

const NEARLY = {
	[GRAND]: () => { const t = BLACK, L = [[turn([[0.3, -0.5], [0.3, 0.1], [0.27, 0.14], [0.27, 0.2], [0.2, 0.28], [0.17, 0.42], [0.185, 0.6], [0.175, 0.78], [0.13, 0.9], [0.14, 0.95], [0.105, 1.0], [0.095, 1.5], [0.075, 3.6], [0.06, 6.2]], 16), t, IRON]]
		for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; L.push([rod([[Math.cos(a) * 0.235, 0.22, Math.sin(a) * 0.235], [Math.cos(a) * 0.195, 0.4, Math.sin(a) * 0.195], [Math.cos(a) * 0.2, 0.62, Math.sin(a) * 0.2], [Math.cos(a) * 0.16, 0.84, Math.sin(a) * 0.16]], 0.022, 6, 5), t, IRON]) } // ribs of the foot
		for (const [r, q, y] of [[0.24, 0.025, 0.22], [0.125, 0.03, 0.95], [0.08, 0.035, 2.5], [0.07, 0.03, 4.3], [0.055, 0.04, 5.75]]) L.push([ring(r, q, y), GOLD, GILT])
		for (const s of [-1, 1]) L.push(...bent(s * 0.95, 5.8, 7.15, 6.9, t, 0.028), ...scroll(s * 0.36, 6.38, 0.2, s, t), ...bell(s * 0.95, 6.5, 1.15, t, 14), [ball(0.035, s * 0.56, 6.28, 0), GOLD, GILT])
		L.push([turn([[0.055, 6.2], [0.07, 6.3], [0.045, 6.5], [0.065, 6.62], [0.03, 6.8], [0.012, 7.25], [0, 7.3]], 10), GOLD, GILT]); return L },
	[BELLS]: () => { const t = BLACK, L = [[turn([[0.17, -0.5], [0.17, 0.16], [0.13, 0.22], [0.12, 0.7], [0.085, 0.8], [0.06, 1.0], [0.05, 3.3], [0.04, 5.7]], 12), t, IRON], [ring(0.085, 0.022, 0.82), t, IRON], [ring(0.05, 0.02, 3.2), t, IRON]]
		for (const s of [-1, 1]) L.push(...bent(s * 0.55, 5.1, 6.25, 5.95 - (s < 0 ? 0.25 : 0), t, 0.022), ...bell(s * 0.55, 5.6 - (s < 0 ? 0.25 : 0), 1, t, 12)); L.push([turn([[0.04, 5.7], [0.055, 5.8], [0.02, 5.95], [0, 6.1]], 8), t, IRON]); return L },
	[SCROLL]: () => { const t = 0x24282b, L = [[turn([[0.13, -0.5], [0.13, 0.9], [0.1, 0.98], [0.085, 1.0], [0.055, 7.6]], 12), t, IRON], [ring(0.07, 0.025, 4.2, 10), t, IRON], [bar(0.11, 0.3, 0.02, 0, 0.5, 0.125), 0x3a3f42, IRON]]
		for (const s of [-1, 1]) L.push(...bent(s * 1.05, 7.35, 8.05, 7.7, t), ...scroll(s * 0.46, 7.66, 0.2, s, t), ...bell(s * 1.05, 7.3, 1.1, t, 12), [rod([[s * 0.05, 7.05, 0], [s * 0.3, 7.3, 0], [s * 0.66, 7.95, 0]], 0.012, 6, 4), t, IRON]); L.push([turn([[0.055, 7.6], [0.06, 7.7], [0.02, 8.1], [0, 8.3]], 8), t, IRON]); return L },
	[LOOP]: () => { const t = GREY, L = [[turn([[0.2, -0.5], [0.2, 0.05], [0.15, 0.06], [0.14, 1.1], [0.12, 1.15], [0.07, 9.1]], 12), t, IRON]]
		for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2; L.push([turn([[0.018, 0.04], [0.018, 0.11], [0, 0.12]], 6, Math.cos(a) * 0.18, Math.sin(a) * 0.18), ZINC, STEEL]) }
		for (const s of [-1, 1]) L.push([rod([[0, 9.0, 0], [s * 0.3, 9.45, 0], [s * 0.24, 9.8, 0], [s * 0.3, 9.95, 0], [s * 0.95, 10.0, 0]], 0.03, 14, 6), t, IRON], ...head(s * 1.3, 9.98, s)); return L },
	[TUBE]: () => [[turn([[0.1, -0.5], [0.1, 1.6], [0.075, 1.68], [0.06, 6.4]], 12), ZINC, STEEL], [rod([[0, 6.3, 0], [0.04, 6.9, 0], [0.4, 7.35, 0], [1.35, 7.45, 0]], 0.03, 12, 6), ZINC, STEEL], [bar(0.1, 0.34, 0.015, 0, 1.0, 0.1), ZINC, STEEL], ...head(1.65, 7.42, 1)],
}
// a flat street lantern of cast aluminium, its glass below
function head(x, y, s) {
	const g = new THREE.SphereGeometry(1, 12, 8).scale(0.36, 0.075, 0.13).translate(x, y, 0)
	return [[g, GREY, IRON], [new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5).scale(0.23, 0.075, 0.1).translate(x + s * 0.06, y - 0.045, 0), MILK, GLASS]]
}
// a pole for wires: timber on a concrete stump, or concrete, or a steel pipe; the crossarm across the lane, its insulators, the lamp
function wirePole(stuff, fine) {
	const n = fine ? 10 : 5, L = [], iron = 0x3a332d
	if (stuff === TIMBER) { L.push([turn([[0.125, -0.5], [0.12, 1], [0.085, 7.9], [0.05, 8]], n), 0x4b4238, TIMBER], [bar(0.17, 1.9, 0.15, -0.19, 0.45, 0), 0x86817a, CONCRETE]); if (fine) for (const y of [0.5, 1.15]) L.push([bar(0.44, 0.03, 0.3, -0.06, y, 0), iron, STEEL]) }
	else if (stuff === CONCRETE) L.push([new THREE.CylinderGeometry(0.1, 0.17, 8.5, 4).rotateY(Math.PI / 4).toNonIndexed().translate(0, 3.75, 0), 0x8b8781, CONCRETE])
	else L.push([turn([[0.11, -0.5], [0.11, 3], [0.08, 3.06], [0.075, 8]], n), 0x6b6f70, STEEL])
	for (const [y, w] of ARMS) { L.push([bar(w * 2, 0.07, 0.07, 0, y, 0.1), iron, STEEL]); if (fine) for (const s of [-1, 1]) L.push([rod([[s * w * 0.6, y, 0.1], [0, y - 0.35, 0.09]], 0.012, 2, 4), iron, STEEL]) }
	for (const [x, y] of PINS) L.push([fine ? turn([[0.012, 0], [0.012, 0.05], [0.045, 0.06], [0.05, 0.09], [0.03, 0.11], [0.042, 0.13], [0.03, 0.17], [0, 0.18]].map(q => [q[0], q[1] + y - 0.16]), 8, x, 0.1) : bar(0.07, 0.14, 0.07, x, y - 0.06, 0.1), 0xd8d2c4, CHINA])
	L.push([rod([[0.05, 5.55, 0], [0.45, 5.95, 0], [0.85, 5.98, 0]], 0.02, 6, fine ? 6 : 3), iron, STEEL], ...(fine ? bell(0.95, 5.75, 0.72, 0x5c605f, 10) : [[bar(0.36, 0.12, 0.3, 0.95, 5.8, 0), 0x5c605f, IRON]]))
	if (fine) L.push([bar(0.22, 0.3, 0.13, 0.02, 1.75, 0.16), 0x7d8280, STEEL], [rod([[0.02, 1.9, 0.12], [0.04, 4, 0.12], [0.03, 7.3, 0.1]], 0.012, 4, 4), BLACK, IRON])
	return L
}
const ARMS = [[7.62, 0.62], [7.18, 0.4]], PINS = [[-0.55, 7.82], [0.55, 7.82], [-0.33, 7.38], [0.33, 7.38]] // the arms' heights and half widths; where the wires are tied
const plainPost = (h, r, hex, arms, y = h) => () => [[new THREE.CylinderGeometry(r * 0.5, r, h + 0.8, 5).translate(0, h / 2 - 0.1, 0), hex, IRON], ...arms.flatMap(x => [[bar(Math.abs(x), 0.05, 0.05, x / 2, y + 0.45, 0), hex, IRON], [new THREE.ConeGeometry(0.26, 0.3, 5).translate(x, y + 0.12, 0), hex, IRON], [bar(0.26, 0.1, 0.26, x, y - 0.06, 0), MILK, GLASS]])]
const flat = (h, r, hex, arms, y) => () => [[new THREE.CylinderGeometry(r * 0.5, r, h + 0.5, 5).translate(0, h / 2 - 0.25, 0), hex, IRON], ...arms.flatMap(x => [[bar(Math.abs(x), 0.05, 0.05, x / 2, y, 0), hex, IRON], [bar(0.66, 0.1, 0.22, x, y, 0), hex, IRON], [bar(0.44, 0.03, 0.18, x, y - 0.065, 0), MILK, GLASS]])]
const FAR = { [GRAND]: plainPost(6.9, 0.16, BLACK, [-0.95, 0.95], 6.5), [BELLS]: plainPost(5.9, 0.11, BLACK, [-0.55, 0.55], 5.55), [SCROLL]: plainPost(7.9, 0.11, 0x24282b, [-1.05, 1.05], 7.3), [LOOP]: flat(9.9, 0.15, GREY, [-1.3, 1.3], 9.98), [TUBE]: flat(7, 0.09, ZINC, [1.65], 7.42) }

// ---------- the parks' ----------
const parkBells = () => { const t = 0x3b4043, L = [foot(0.14, 0.12, t), [turn([[0.075, 0.1], [0.07, 1.2], [0.05, 1.26], [0.05, 4.2]], 10), t, IRON]] // three pipes bound together, two of them bent over (as in the photos)
	for (const s of [-1, 1]) { const top = s > 0 ? 5.0 : 4.55, y = s > 0 ? 4.45 : 4.0; L.push([rod([[s * 0.075, 0.1, 0.02], [s * 0.075, 2, 0.02], [s * 0.075, top - 0.5, 0.02], [s * 0.2, top - 0.08, 0.01], [s * 0.38, top, 0], [s * 0.52, top - 0.12, 0], [s * 0.56, y + 0.3, 0]], 0.024, 22, 6), t, IRON], ...bell(s * 0.56, y, 0.95, t, 12)) }
	for (const y of [1.3, 2.7, 3.9]) L.push([bar(0.24, 0.05, 0.13, 0, y, 0.01), t, IRON]); return L }
const parkFrame = () => { const t = 0x3a4245, L = [foot(0.15, 0.06, t), [turn([[0.065, 0.05], [0.06, 2.2], [0.05, 2.24], [0.045, 3.95]], 10), t, IRON], [ring(0.05, 0.02, 2.2, 10), t, IRON]] // a lantern like a funnel: four bars, glass between, a flat lid
	for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); L.push([rod([[c * 0.05, 3.9, s * 0.05], [c * 0.19, 4.25, s * 0.19], [c * 0.33, 4.62, s * 0.33]], 0.016, 3, 4), t, IRON]) }
	L.push([new THREE.CylinderGeometry(0.28, 0.07, 0.56, 4, 1).rotateY(Math.PI / 4).toNonIndexed().translate(0, 4.27, 0), MILK, GLASS], [bar(0.54, 0.05, 0.54, 0, 4.63, 0), t, IRON]); return L }
const bench = () => { // cast scrolled ends, varnished slats laid round an S (photo by the Philharmonic's garden)
	const L = [], S = [[0.3, 0.4], [0.22, 0.445], [0.13, 0.45], [0.04, 0.435], [-0.05, 0.42], [-0.16, 0.5], [-0.2, 0.585], [-0.235, 0.67], [-0.27, 0.755], [-0.31, 0.84]], A = [-0.1, 0.12, 0.05, 0, -0.1, -1.05, -1.15, -1.18, -1.15, -1.1]
	S.forEach(([z, y], i) => L.push([new THREE.BoxGeometry(1.86, 0.026, 0.068).rotateX(-A[i] * 1).translate(0, y, z), i % 3 ? WOOD : 0x6f4526, SLAT]))
	for (const x of [-0.84, 0, 0.84]) {
		L.push([rod([[x, 0.37, 0.33], [x, 0.415, 0.15], [x, 0.395, -0.06], [x, 0.56, -0.215], [x, 0.86, -0.335], [x, 0.9, -0.4]], 0.02, 14, 5), BLACK, IRON], [rod([[x, 0.4, 0.24], [x, 0.26, 0.3], [x, 0.1, 0.22], [x, 0.02, 0.34]], 0.022, 8, 5), BLACK, IRON], [rod([[x, 0.4, -0.06], [x, 0.24, -0.2], [x, 0.1, -0.16], [x, 0.02, -0.34]], 0.022, 8, 5), BLACK, IRON], [rod([[x, 0.2, 0.25], [x, 0.3, 0.06], [x, 0.18, -0.16]], 0.014, 6, 4), BLACK, IRON], [bar(0.05, 0.03, 0.09, x, 0.012, 0.35), BLACK, IRON], [bar(0.05, 0.03, 0.09, x, 0.012, -0.35), BLACK, IRON])
		if (x) L.push([rod([[x, 0.62, -0.22], [x, 0.7, -0.02], [x, 0.66, 0.2], [x, 0.7, 0.34], [x, 0.63, 0.38], [x, 0.6, 0.33]], 0.02, 12, 5), BLACK, IRON], [rod([[x, 0.66, 0.24], [x, 0.54, 0.3], [x, 0.4, 0.27]], 0.016, 5, 4), BLACK, IRON])
	}
	return L
}
const bin = () => { const t = 0x202425, L = [[turn([[0.2, 0.02], [0.21, 0.05], [0.21, 0.66], [0.235, 0.68], [0.235, 0.72], [0.2, 0.73]], 16), t, IRON], [turn([[0.24, 0.9], [0.22, 0.97], [0.1, 1.03], [0.03, 1.05], [0.03, 1.09], [0, 1.1]], 16), t, IRON], [turn([[0.17, 0.3], [0.17, 0.7]], 12), 0x0a0a0a, IRON]]
	for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; L.push([bar(0.05, 0.56, 0.012, 0, 0.36, 0.215).rotateY(a), t, IRON]) } for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2; L.push([rod([[Math.cos(a) * 0.21, 0.7, Math.sin(a) * 0.21], [Math.cos(a) * 0.21, 0.92, Math.sin(a) * 0.21]], 0.012, 1, 4), t, IRON]) } return L }
const benchFar = () => [[bar(1.86, 0.04, 0.42, 0, 0.44, 0.1), WOOD, SLAT], [new THREE.BoxGeometry(1.86, 0.04, 0.42).rotateX(1.15).translate(0, 0.68, -0.24), WOOD, SLAT], ...[-0.84, 0.84].flatMap(x => [[bar(0.04, 0.42, 0.5, x, 0.21, 0), BLACK, IRON], [bar(0.04, 0.05, 0.55, x, 0.68, 0.08), BLACK, IRON]])]
const binFar = () => [[turn([[0.21, 0], [0.23, 0.72], [0.24, 0.9], [0.05, 1.08], [0, 1.08]], 7), 0x202425, IRON]]

// for other things of the same stuff (signs.mjs, rubbish.mjs)
export const SHOP = { IRON, GILT, STEEL, SLAT, CONCRETE, GLASS, PLASTIC, OLD, turn, rod, bar, ring, whole, stuffs }
// ---------- what they are made of ----------
function stuffs(uNight) {
	const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2, envMapIntensity: 0.5 })
	m.onBeforeCompile = sh => {
		sh.uniforms.uNight = uNight
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aM; varying float vM, vOwn; varying vec3 vL;')
			.replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = aM; vL = position; vOwn = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vM, vOwn; varying vec3 vL; uniform float uNight; float fuRough, fuMetal; vec3 fuGlow;\n' + NOISE)
			.replace('#include <color_fragment>', `#include <color_fragment>
			{
				float k = floor(vM + 0.5), d = length(vViewPosition), close = 1.0 - smoothstep(6.0, 22.0, d); vec3 c = diffuseColor.rgb;
				vec2 q = vec2(atan(vL.z, vL.x) * 0.16 + vL.x + vL.z, vL.y) + vOwn * 37.0;
				float a = sdNoise(q * 5.0), b = sdNoise(q * 42.0), low = 1.0 - smoothstep(0.0, 0.7, vL.y); fuGlow = vec3(0.0); fuMetal = 0.0; fuRough = 0.6;
				if (k < 0.5) { // painted iron: dust on what looks up, rust where the paint went, splashes at the foot
					float rust = smoothstep(0.7, 0.9, a * 0.5 + b * 0.35 + 0.22 * low) * 0.8 * close; c *= mix(0.85, 1.2, b); c = mix(c, vec3(0.2, 0.17, 0.13), 0.28 * low + 0.12 * a); c = mix(c, vec3(0.11, 0.055, 0.03), rust); fuRough = mix(0.42, 0.9, max(rust, low * 0.6)); fuMetal = 0.25 * (1.0 - rust);
				} else if (k < 1.5) { c *= mix(0.55, 1.15, smoothstep(0.2, 0.7, a * 0.5 + b * 0.5)); fuRough = 0.38; fuMetal = 0.85; }
				else if (k < 2.5) { float rust = smoothstep(0.62, 0.9, a * 0.5 + b * 0.35 + 0.2 * low) * close; c *= mix(0.8, 1.12, sdNoise(q * 15.0)); c = mix(c, vec3(0.23, 0.115, 0.055), rust * 0.85); fuRough = mix(0.5, 0.95, rust); fuMetal = 0.5 * (1.0 - rust); }
				else if (k < 3.5) { float g = sdNoise(vec2(vL.x * 3.0 + vOwn * 9.0, (vL.y + vL.z) * 120.0)); c *= mix(0.62, 1.25, g) * mix(0.8, 1.15, a); c = mix(c, vec3(0.28, 0.25, 0.21), smoothstep(0.55, 0.8, a) * 0.45); fuRough = 0.55; }
				else if (k < 4.5) { float g = sdNoise(vec2(atan(vL.z, vL.x) * 7.0 + vOwn * 9.0, vL.y * 1.3)), crack = smoothstep(0.1, 0.0, abs(sdNoise(vec2(atan(vL.z, vL.x) * 3.0 + vOwn * 20.0, vL.y * 0.5)) - 0.5)); c = mix(c, vec3(0.30, 0.275, 0.24), vOwn * 0.7) * mix(0.65, 1.25, g); c *= 1.0 - 0.6 * crack * close; fuRough = 0.95; }
				else if (k < 5.5) { a = sdNoise(vec2(vL.x + vL.y * 0.7, vL.z + vL.y) * 2.6 + vOwn * 37.0); b = sdNoise(vec2(vL.x - vL.y, vL.z + vL.y * 0.8) * 38.0); c *= mix(0.75, 1.12, a) * mix(0.85, 1.12, b); c = mix(c, c * vec3(0.7, 0.66, 0.6), low); fuRough = 0.95; }
				else if (k < 6.5) { fuRough = 0.22; fuGlow = vec3(1.0, 0.77, 0.47) * 3.2 * smoothstep(0.25, 0.6, uNight); c *= mix(0.85, 1.0, a); }
				else if (k < 7.5) { c *= mix(0.8, 1.05, a); fuRough = 0.25; }
				else if (k > 8.5) { // zinc after twenty years of lorries: dull, run down with rust from every edge, dark below
					vec2 w = vec2(vL.x * 1.3 + vL.z, vL.y) + vOwn * 37.0; float big = sdNoise(w * 2.3), mid = sdNoise(w * 9.0), fine = sdNoise(w * 46.0), run = sdNoise(vec2(w.x * 17.0, w.y * 1.4)), edge = smoothstep(0.86, 1.02, vL.y) * 0.16;
					float rust = smoothstep(0.55, 0.76, big * 0.42 + mid * 0.33 + fine * 0.2 + edge + 0.1 * low + 0.1 * vOwn), stain = smoothstep(0.45, 0.85, run) * (0.35 + 0.4 * vOwn);
					c *= mix(0.72, 1.12, mid) * mix(0.9, 1.08, fine); c = mix(c, c * vec3(0.78, 0.6, 0.42), stain); c = mix(c, mix(vec3(0.1, 0.05, 0.027), vec3(0.19, 0.105, 0.055), fine), rust * 0.8); c = mix(c, vec3(0.12, 0.1, 0.08), low * 0.45 * mid); fuRough = mix(0.62, 0.95, max(rust, stain)); fuMetal = 0.25 * (1.0 - rust); }
				else { // plastic: paler where the sun was, scratched, run down with dirt
					float run = sdNoise(vec2((vL.x + vL.z) * 16.0 + vOwn * 37.0, vL.y * 1.1)), up = smoothstep(0.9, 1.35, vL.y), nick = smoothstep(0.74, 0.86, sdNoise(vec2(q.x * 9.0 + q.y * 30.0, q.y * 60.0 - q.x * 70.0))) * close;
					c = mix(c, vec3(dot(c, vec3(0.33))) * 1.5, 0.05 + 0.13 * up * vOwn) * mix(0.84, 1.1, a); c = mix(c, c * vec3(0.5, 0.46, 0.4), smoothstep(0.5, 0.85, run) * 0.4); c = mix(c, vec3(0.2, 0.17, 0.13), low * (0.14 + 0.3 * b * b)); c = mix(c, c * 1.5 + 0.03, nick * 0.16); fuRough = mix(0.48, 0.8, max(low, run * 0.6));
				}
				diffuseColor.rgb = c;
			}`)
			.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = fuRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = fuMetal;')
			.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += fuGlow;')
	}
	m.customProgramCacheKey = () => 'furniture'
	m.defines = { ...m.defines, TERRAIN_OFF: '' } // the ground's height is in each copy's matrix
	return m
}
// wires: ribbons turned to the eye, as wide as a pixel at the least and fainter the more they had to be widened
function wireStuff() {
	return new THREE.ShaderMaterial({
		uniforms: { uPx: { value: 0.001 }, uTone: { value: new THREE.Color(0x15130f) }, uFar: { value: WIRES } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
		vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec3 aTo; attribute vec2 aW; uniform float uPx, uFar; varying float vA;
			void main() {
				vec4 w = modelMatrix * vec4(position, 1.0); vec3 eye = cameraPosition - w.xyz; float d = length(eye), px = d * uPx, r = max(aW.y, px * 0.6);
				vec3 s = cross(aTo, eye); w.xyz += s / max(length(s), 1e-4) * aW.x * r; vA = min(1.0, aW.y / r * 1.5) * (1.0 - smoothstep(0.7 * uFar, uFar, d));
				gl_Position = projectionMatrix * viewMatrix * w;\n#include <logdepthbuf_vertex>\n}`,
		fragmentShader: `#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform vec3 uTone; varying float vA;\nvoid main() {\n#include <logdepthbuf_fragment>\ngl_FragColor = vec4(uTone, vA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
	})
}

// posts: lampPosts(); park: { lamps, benches, bins } [[x, z, turn], ...]; houses(x0, z0, x1, z1): outlines with .h, for the wires' other end
export function createFurniture({ scene, ground, uNight, posts, park = null, houses = null, small = false }) {
	const group = new THREE.Group(), mat = surfaceKind(stuffs(uNight), 'wall'), cells = new Map(), key = (x, z) => Math.floor(x / CELL) * 65536 + Math.floor(z / CELL), last = new THREE.Vector3(1e9, 0, 0), m4 = new THREE.Matrix4()
	group.name = 'furniture'; scene.add(group)
	const kinds = [], kind = (near, far, reach, most, lot, close = NEAR) => { kinds.push({ near: small ? null : near, far, reach: small ? Math.min(reach, 260) : reach, most, lot, close, things: 0 }); return kinds.length - 1 }
	const of = [GRAND, BELLS, SCROLL, LOOP, TUBE].map(k => kind(NEARLY[k], FAR[k], 620, 1400, 48)), poles = [TIMBER, CONCRETE, STEEL].map(s => kind(() => wirePole(s, true), () => wirePole(s, false), 420, 1600, 48))
	// an instance: [x, y, z, turn, lean, lean's way]; a turn t puts the thing's +x along (cos t, -sin t)
	const put = (k, x, y, z, turn, lean = 0, to = 0, post = null) => { const c = key(x, z); let L = cells.get(c); if (!L) cells.set(c, L = { x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL, things: kinds.map(() => null), poles: [], wires: null }); (L.things[k] ||= []).push([x, y, z, turn, lean, to, post]); kinds[k].things++; return L }
	// a post where a house turned out to stand (the satellite's come late, and their fronts are in relief): a little towards the street, or none
	const clear = p => { const K = POSTS[p.kind], R = houses?.(p.x - 1, p.z - 1, p.x + 1, p.z + 1) || []; let d = 9; for (const H of R) d = Math.min(d, wallBy(H, p.x, p.z).d); const need = K.r * 0.7 + 0.3 - d; p.move = need <= 0 ? 0 : need < 0.55 ? need : -1 }
	posts.forEach((p, i) => { const own = hash(p.x, p.z), turn = Math.atan2(-p.dz, p.dx), y = ground(p.x, p.z) + p.up + p.y; if (p.kind === POLE) put(poles[own < 0.45 ? 0 : own < 0.75 ? 1 : 2], p.x, y, p.z, turn, ...leanOf(p), p).poles.push(i); else put(of[p.kind], p.x, y, p.z, turn, 0.006 * own, own * 50, p) })
	if (park && !small) {
		const lamps = [kind(parkBells, plainPost(4.4, 0.08, 0x3b4043, [-0.56, 0.56], 4.2), 520, 1200, 40), kind(parkFrame, () => [[new THREE.CylinderGeometry(0.045, 0.07, 4, 5).translate(0, 2, 0), 0x3a4245, IRON], [new THREE.CylinderGeometry(0.3, 0.07, 0.6, 4, 1).translate(0, 4.3, 0), MILK, GLASS], [bar(0.5, 0.05, 0.5, 0, 4.62, 0), 0x3a4245, IRON]], 520, 1200, 40)], seats = kind(bench, benchFar, 300, 900, 60, 34), bins = kind(bin, binFar, 200, 400, 40, 30)
		for (const c of cells.values()) while (c.things.length < kinds.length) c.things.push(null)
		for (const [x, z] of park.lamps) put(lamps[hash(Math.floor(x / 260), Math.floor(z / 260)) < 0.6 ? 0 : 1], x, ground(x, z) + 0.16, z, hash(x, z) < 0.5 ? 0 : 1.57) // one kind in a neighbourhood
		for (const [x, z, h] of park.benches) put(seats, x, ground(x, z) + 0.16, z, h); for (const [x, z] of park.bins) put(bins, x, ground(x, z) + 0.16, z, 0)
	}
	// pools
	for (const k of kinds) {
		const pool = (make, n, name) => { if (!make || !k.things) return null; const M = new THREE.InstancedMesh(whole(make()), mat, Math.min(n, k.things)); M.count = 0; M.frustumCulled = false; M.castShadow = M.receiveShadow = true; M.name = name; M.matrixAutoUpdate = false; group.add(M); return M }
		k.a = pool(k.near, k.lot, 'furniture-near'); k.b = pool(k.far, k.most, 'furniture-far')
	}
	const e = new THREE.Euler(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), ax = V(0, 0, 0), up = V(0, 1, 0), pos = V(0, 0, 0), one = V(1, 1, 1)
	const into = (M, [x, y, z, turn, lean, to, p]) => { if (p) { if (p.move === undefined) clear(p); if (p.move < 0) return true; x += p.dx * p.move; z += p.dz * p.move } if (M.count >= M.instanceMatrix.count) return false; q.setFromAxisAngle(up, turn); if (lean) q.premultiply(q2.setFromAxisAngle(ax.set(Math.cos(to), 0, Math.sin(to)), lean)); M.setMatrixAt(M.count++, m4.compose(pos.set(x, y, z), q, one)); return true }
	// ---- wires, a square at a time ----
	const wireMat = small ? null : wireStuff(); let waiting = []
	function string(c) {
		const P = [], T = [], W = [], I = [], X = c.x, Z = c.z
		const wire = (a, b, sag, r, n = 8) => { const o = P.length / 3, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz); for (let i = 0; i <= n; i++) { const t = i / n, s = -4 * sag * t * (1 - t), g = -4 * sag * (1 - 2 * t); for (const e of [-1, 1]) { P.push(a[0] + dx * t - X, a[1] + dy * t + s, a[2] + dz * t - Z); T.push(dx / l, (dy + g) / l, dz / l); W.push(e, r) } if (i < n) I.push(o + i * 2, o + i * 2 + 1, o + i * 2 + 2, o + i * 2 + 1, o + i * 2 + 3, o + i * 2 + 2) } }
		const foot = p => ground(p.x, p.z) + p.up + p.y, tie = (p, [x, y], g) => { const [l, to] = leanOf(p); x += p.move; return [p.x + p.dx * x - p.dz * 0.1 - Math.sin(to) * l * y, g + y, p.z + p.dz * x + p.dx * 0.1 + Math.cos(to) * l * y] }
		for (const i of c.poles) {
			const p = posts[i], g = foot(p), nx = posts[p.next]
			if (p.move === undefined) clear(p); if (nx && nx.move === undefined) clear(nx); if (p.move < 0) continue
			if (nx && nx.move >= 0) { const h = foot(nx), l = Math.hypot(nx.x - p.x, nx.z - p.z), loose = 0.012 + 0.012 * hash(i, 1); PINS.forEach((t, k) => wire(tie(p, t, g), tie(nx, t, h), l * (loose + 0.004 * hash(i, k + 4)), 0.006)); if (hash(i, 9) < 0.7) wire(tie(p, [0.06, 6.7], g), tie(nx, [0.06, 6.7], h), l * 0.026, 0.014) }
			// down to the houses on both sides
			const R = houses?.(p.x - 15, p.z - 15, p.x + 15, p.z + 15) || [], near = []
			for (const H of R) { const w = wallBy(H, p.x, p.z), high = Math.min((H.h || 4) - 0.35, 6.2); if (w.d > 1.2 && w.d < 15 && high > 2.2) near.push([w.d, w.x, w.z, high]) }
			near.sort((a, b) => a[0] - b[0]); for (const [d, x, z, high] of near.slice(0, 1 + Math.floor(hash(i, 6) * 3))) { const y = Math.min(g + 7.2, ground(x, z) + high), s = hash(i, x) < 0.5 ? 0 : 2; for (const k of [s, s + 1]) wire(tie(p, PINS[k], g), [x + (k - s) * 0.12, y, z], d * 0.03, 0.005, 5) }
		}
		if (!I.length) return null
		const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('aTo', new THREE.Float32BufferAttribute(T, 3)); G.setAttribute('aW', new THREE.Float32BufferAttribute(W, 2)); G.setIndex(I); G.computeBoundingSphere()
		const M = new THREE.Mesh(G, wireMat); M.position.set(X, 0, Z); M.updateMatrix(); M.matrixAutoUpdate = false; M.name = 'wires'; M.renderOrder = 1; group.add(M); return M
	}
	const out = { group, posts, near: 0, far: 0, full: 0, strung: 0 }
	const drop = c => { if (c.wires?.isMesh) { group.remove(c.wires); c.wires.geometry.dispose() } c.wires = null }
	const strung = new Set()
	return Object.assign(out, {
		// once a frame; true when what casts a shadow changed
		update(camera, show = true, height = 800) {
			const p = camera.position, high = p.y - ground(p.x, p.z), on = show && high < 700; group.visible = on; if (!on) return false
			if (wireMat) { wireMat.uniforms.uPx.value = 2 * Math.tan(camera.fov * Math.PI / 360) / height; if (waiting.length) { const c = waiting.shift(); if (!c.wires) { c.wires = string(c) || 'none'; strung.add(c) } } } // a square a frame
			if (Math.hypot(last.x - p.x, last.y - p.y, last.z - p.z) < STEP) return false
			last.copy(p); out.near = out.far = out.full = 0
			for (const k of kinds) { if (k.a) k.a.count = 0; if (k.b) k.b.count = 0 }
			const R = Math.ceil(620 / CELL), ci = Math.floor(p.x / CELL), cj = Math.floor(p.z / CELL), L = []
			for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) { const c = cells.get(i * 65536 + j); if (c) { c.d = Math.hypot(Math.max(0, Math.abs(c.x - p.x) - CELL / 2), Math.max(0, Math.abs(c.z - p.z) - CELL / 2)); L.push(c) } }
			L.sort((a, b) => a.d - b.d); waiting = []
			for (const c of L) {
				if (wireMat && c.poles.length && high < WIRES) { if (c.d < WIRES && !c.wires) waiting.push(c) }
				c.things.forEach((T, i) => { const k = kinds[i]; if (!T || c.d > k.reach) return; for (const t of T) { const d = Math.hypot(t[0] - p.x, t[1] - p.y, t[2] - p.z); if (d > k.reach) continue; if (k.a && d < k.close && into(k.a, t)) out.near++; else if (into(k.b, t)) out.far++; else out.full++ } })
			}
			for (const c of strung) { const d = Math.hypot(c.x - p.x, c.z - p.z); if (d > WIRES * 2) { drop(c); strung.delete(c) } else if (c.wires?.isMesh) c.wires.visible = d < WIRES + CELL }
			for (const k of kinds) for (const M of [k.a, k.b]) if (M) { M.visible = M.count > 0; M.instanceMatrix.needsUpdate = true }
			out.strung = strung.size; return true
		},
		// the satellite's houses came: wires go to them as well
		again() { for (const p of posts) p.move = undefined; for (const c of strung) drop(c); strung.clear(); last.set(1e9, 0, 0) },
		triangles: () => kinds.reduce((t, k) => t + [k.a, k.b].reduce((s, M) => s + (M ? M.count * M.geometry.attributes.position.count / 3 : 0), 0), 0),
	})
}
