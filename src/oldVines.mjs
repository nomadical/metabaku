// The vines over the Old City's lanes (layout: oldVinesCore.mjs), drawn: crooked wood, and sprays of lobed leaves the sun shines through.
import * as THREE from 'three'
import { terrainMode } from './terrain.mjs?v=18'
import { toonU } from './toon.mjs?v=8'

const SIZE = 512
// a shoot with seven leaves, growing up from the bottom edge: five lobes, a toothed edge, pale veins; near white, each spray brings its own green
function picture() {
	const cv = document.createElement('canvas'); cv.width = cv.height = SIZE; const c = cv.getContext('2d'); let s = 11; const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
	const LOBES = [[0, 1], [0.95, 0.86], [-0.95, 0.86], [1.95, 0.66], [-1.95, 0.66]], grey = (l, w = 0) => `rgb(${l + w},${l},${l - 12})`
	const edge = a => { let r = 0.62; for (const [b, l] of LOBES) { const d = Math.abs(a - b); r = Math.max(r, l * (1 - 0.36 * (d / 0.5) ** 1.25)) } return r * (1 + 0.11 * Math.abs(((a * 5.2) % 1 + 1) % 1 - 0.5) * 2 - 0.05) * (Math.abs(a) > 2.7 ? 0.5 : 1) }
	const leaf = (x, y, a, r, l) => {
		c.save(); c.translate(x, y); c.rotate(a); c.scale(1, 0.94)
		c.fillStyle = grey(l); c.beginPath(); for (let i = 0; i <= 90; i++) { const q = -Math.PI + i / 90 * Math.PI * 2, e = edge(q) * r; c[i ? 'lineTo' : 'moveTo'](Math.sin(q) * e, -Math.cos(q) * e) } c.closePath(); c.fill()
		c.save(); c.clip(); c.fillStyle = 'rgba(0,0,0,0.13)'; for (const [b] of LOBES) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(b) * r, -Math.cos(b) * r); c.lineTo(Math.sin(b + 0.42) * r * 0.8, -Math.cos(b + 0.42) * r * 0.8); c.closePath(); c.fill() } c.restore() // each lobe a little folded
		c.strokeStyle = grey(Math.min(243, l + 40), 6); for (const [b, k] of LOBES) { c.lineWidth = 2.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(b) * r * k * 0.93, -Math.cos(b) * r * k * 0.93); c.stroke(); c.lineWidth = 1; for (const t of [0.35, 0.6]) for (const q of [-0.6, 0.6]) { const px = Math.sin(b) * r * k * t, py = -Math.cos(b) * r * k * t; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.sin(b + q) * r * 0.26, py - Math.cos(b + q) * r * 0.26); c.stroke() } }
		c.restore()
	}
	c.lineCap = 'round'; const mid = t => [256 + 26 * Math.sin(t * 4.5), 508 - 400 * t]
	c.strokeStyle = 'rgb(150,140,96)'; c.lineWidth = 6; c.beginPath(); for (let i = 0; i <= 20; i++) c[i ? 'lineTo' : 'moveTo'](...mid(i / 20)); c.stroke()
	for (let i = 0; i < 7; i++) { const t = 0.1 + 0.15 * i, k = i % 2 ? 1 : -1, last = i === 6, [x, y] = mid(Math.min(1, t)), a = last ? 0.1 : k * (0.95 + 0.35 * R()), d = last ? 12 : 62 + 22 * R(), px = x + Math.sin(a) * d, py = y - Math.cos(a) * d * 0.7, r = last ? 84 : 92 + 20 * R() - 5 * i; c.strokeStyle = 'rgb(165,140,100)'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(x, y); c.lineTo(px, py); c.stroke(); leaf(clamp(px, r, SIZE - r), clamp(py, r + 2, SIZE - 40), a * 0.9 + (R() - 0.5) * 0.5, r, 165 + 50 * R()) }
	const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}
const clamp = (v, a, b) => Math.min(Math.max(v, a), b)
function material() {
	const m = new THREE.MeshStandardMaterial({ map: picture(), alphaTest: 0.42, vertexColors: true, roughness: 0.72, side: THREE.DoubleSide, envMapIntensity: 0.3 })
	m.onBeforeCompile = sh => {
		Object.assign(sh.uniforms, toonU)
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uToon, uSway; attribute float bark; varying float vBark;').replace('#include <begin_vertex>', `#include <begin_vertex>
	vBark = bark;
	if (bark < 0.5) { float ph = dot(position.xz, vec2(1.9, 1.3)) + position.y * 2.0, k = uSway * (0.35 + uv.y) * 0.022; transformed += k * vec3(sin(uToon * 2.1 + ph), 0.6 * sin(uToon * 2.9 + ph * 1.7), cos(uToon * 1.7 + ph * 1.2)); }`)
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBark;').replace('#include <map_fragment>', `
	if (vBark > 0.5) { float a = vMapUv.x * 6.283, l = vMapUv.y, k = sin(a * 5.0 + 3.0 * sin(l * 7.0)) * 0.5 + 0.5, q = sin(a * 11.0 - 2.0 * sin(l * 13.0) + l * 9.0) * 0.5 + 0.5; diffuseColor.rgb *= 0.55 + 0.6 * k * (0.5 + 0.5 * q) + 0.25 * q; } // bark in long shreds
	else { vec4 t = texture2D(map, vMapUv); vec2 d = fwidth(vMapUv) * ${SIZE}.0; t.a *= 1.0 + 0.3 * max(0.0, log2(max(d.x, d.y))); diffuseColor *= t; } // small copies thin out: made up for`)
			.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (vBark < 0.5) normal = normalize(vNormal); // a leaf is lit from above, seen from below too')
			.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
	if (vBark < 0.5 && !gl_FrontFacing) reflectedLight.directDiffuse *= vec3(1.25, 1.2, 0.55);
#if NUM_DIR_LIGHTS > 0
	if (vBark < 0.5) { float thru = pow(max(0.0, -dot(geometryViewDir, directionalLights[0].direction)), 3.0); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.15, 1.2, 0.4) * directionalLights[0].color * (0.05 + 0.3 * thru); }
#endif`)
	}
	m.customProgramCacheKey = () => 'old-vines'
	return m
}
// vines: layVines(). update(camera position) -> true when what casts shadows changed
export function buildOldVines(vines, { reach = 420 } = {}) {
	const group = new THREE.Group(), mat = material(); group.name = 'old-vines'
	for (const v of vines) {
		const g = new THREE.BufferGeometry(), P = Float32Array.from(v.pos); for (let i = 0; i < P.length; i += 3) { P[i] -= v.x; P[i + 2] -= v.z }
		g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(v.nor, n => Math.round(n * 127)), 3, true)); for (const [k, a, n] of [['uv', v.uv, 2], ['color', v.col, 3], ['bark', v.bark, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(v.idx)
		const m = new THREE.Mesh(g, mat); m.position.set(v.x, 0, v.z); m.castShadow = m.receiveShadow = true; m.name = 'old-vine'; m.userData.noLift = true; group.add(m)
	}
	terrainMode(group, 'off')
	return { group, update(cam) { let changed = false; for (const m of group.children) { const on = Math.hypot(m.position.x - cam.x, m.position.z - cam.z) < reach; if (on !== m.visible) { m.visible = on; changed = true } } return changed } }
}
