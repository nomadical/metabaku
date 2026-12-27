// The kiosks of the 1990s: a painted tin box by the bus stop with one bright window, open when everything else is shut.
// Newspapers, bread, ice cream, flowers, chewing gum; some signs in the new Latin letters, some still in the Cyrillic
// ones. The places are worked out offline, clear of houses, trees and walkways (scripts/build_kiosks.mjs, data/kiosks.json).
// The goods and the lettering are ours and no brand's. The light they throw on the pavement is lampLight.mjs's.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const KIOSK = { w: 2.8, d: 2, h: 2.62 } // m: its box; the counter and the awning stand out in front
const TILE = 600, FAR = 1100, SHADOW = 300
const { w: W, d: D, h: H } = KIOSK
// sign, what lies in the window (goods 0, papers 1, bread 2, flowers and ice cream 3), the sign's ground and letters
const SORTS = [['QƏZETLƏR', 1, '#27517a', '#f7ead0'], ['ГӘЗЕТ', 1, '#8e2f26', '#f7ead0'], ['KÖŞK', 0, '#d99a2b', '#3a2012'], ['КӨШК', 0, '#2f6a5a', '#f7ead0'],
	['DONDURMA', 3, '#e8dcc0', '#a5352b'], ['ÇÖRƏK', 2, '#b5662a', '#fff0cf'], ['SAQQIZ', 0, '#a5352b', '#ffe39a'], ['GÜL', 3, '#3f6b3a', '#ffe0d0']]
export const SORT_N = SORTS.length
const PAINTS = [0x4f8f98, 0x3f6ea0, 0x5f8a55, 0xb0503a, 0xd8bf88, 0x8fb0a0]
const SHELF_H = 192, SIGN_H = 64, TW = 1024, TH = SIGN_H * 4 + SHELF_H * 2

// one picture: eight signs, two across; under them four windows, two across
function picture() {
	const c = document.createElement('canvas'); c.width = TW; c.height = TH
	const g = c.getContext('2d')
	let seed = 5
	const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, of = a => a[Math.floor(R() * a.length)]
	SORTS.forEach(([t, , ground, ink], i) => {
		const x = (i % 2) * 512, y = (i >> 1) * SIGN_H
		g.fillStyle = ground; g.fillRect(x, y, 512, SIGN_H)
		g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(x + 6, y + 6, 500, SIGN_H - 12)
		g.fillStyle = ink; g.font = '700 42px "Trebuchet MS", "Segoe UI", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
		g.fillText(t.split('').join('\u200a'), x + 256, y + SIGN_H / 2 + 2)
	})
	const BRIGHT = ['#d2452f', '#f0b23a', '#3f7fb0', '#4f9a5a', '#f3e6c6', '#e27f9a', '#7a4a9a', '#e8822e']
	for (let k = 0; k < 4; k++) {
		const x = (k % 2) * 512, y = SIGN_H * 4 + (k >> 1) * SHELF_H
		g.save(); g.beginPath(); g.rect(x, y, 512, SHELF_H); g.clip()
		g.fillStyle = '#f2cf8c'; g.fillRect(x, y, 512, SHELF_H)
		for (let r = 0; r < 3; r++) {
			const base = y + (r + 1) * 60 + 4
			for (let px = x + 8; px < x + 500;) {
				if (k === 1) { const w = 44 + R() * 16; g.fillStyle = of(['#f4ecd8', '#e9dcbc', '#f7f1e2']); g.fillRect(px, base - 52, w, 50); g.fillStyle = of(['#3a2c22', '#8e2f26', '#27517a']); g.fillRect(px + 4, base - 48, w - 8, 8); g.fillStyle = '#8d8070'; for (let l = 0; l < 4; l++) g.fillRect(px + 4, base - 34 + l * 7, (w - 8) * (0.6 + R() * 0.4), 3); px += w + 6 }
				else if (k === 2) { const w = 40 + R() * 26; g.fillStyle = of(['#b8722c', '#c98a3f', '#a5601f']); g.beginPath(); g.ellipse(px + w / 2, base - 17, w / 2, 16, 0, 0, 7); g.fill(); g.strokeStyle = '#e9b86c'; g.lineWidth = 3; for (let l = -1; l < 2; l++) { g.beginPath(); g.moveTo(px + w / 2 + l * 10 - 4, base - 25); g.lineTo(px + w / 2 + l * 10 + 4, base - 11); g.stroke() } px += w + 5 }
				else if (k === 3) { const w = 26 + R() * 10; g.fillStyle = '#4f7f45'; g.fillRect(px + w / 2 - 2, base - 26, 4, 24); g.fillStyle = of(['#e27f9a', '#d2452f', '#f7ead0', '#f0b23a']); g.beginPath(); g.arc(px + w / 2, base - 34, w / 2.4, 0, 7); g.fill(); px += w }
				else { const w = 12 + R() * 24, h = 22 + R() * 28; g.fillStyle = of(BRIGHT); g.fillRect(px, base - h - 2, w, h); g.fillStyle = 'rgba(255,244,214,.75)'; g.fillRect(px + 2, base - h * 0.65, w - 4, h * 0.22); px += w + 3 }
			}
			g.fillStyle = '#7a5232'; g.fillRect(x, base - 2, 512, 6)
		}
		g.restore()
	}
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
	return t
}

const BODY = 0, PLAIN = 1, SIGN = 2, SHELF = 3, BULB = 4
function part(g, p, rgb = [1, 1, 1]) {
	g = g.index ? g.toNonIndexed() : g
	const n = g.attributes.position.count
	g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => rgb).flat(), 3))
	g.setAttribute('aPart', new THREE.Float32BufferAttribute(new Float32Array(n).fill(p), 1))
	return g
}
const box = (x0, x1, y0, y1, z0, z1, p, rgb) => part(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), p, rgb)
// faces +z; y = 0 is the ground, the pavement is at 0.3
function kiosk() {
	const h = W / 2, F = D / 2, FRAME = [0.86, 0.8, 0.66], DARK = [0.2, 0.15, 0.12], o = [
		box(-h - 0.04, h + 0.04, -0.7, 0.36, -F - 0.04, F + 0.04, PLAIN, [0.42, 0.38, 0.33]),
		box(-h, h, 0.36, 2.2, -F, F, BODY),
		box(-h - 0.12, h + 0.12, 2.2, H, -F - 0.08, F + 0.14, BODY, [0.92, 0.92, 0.92]),
		box(-h - 0.17, h + 0.17, H, H + 0.06, -F - 0.13, F + 0.19, PLAIN, DARK),
		box(-h + 0.08, h - 0.08, 1.12, 1.17, F, F + 0.28, PLAIN, FRAME), // the counter
		box(-0.45, 0.45, 0.4, 2.12, -F - 0.03, -F, PLAIN, [0.5, 0.42, 0.34]), // the door, behind
	]
	for (const x of [-h + 0.12, -0.42, 0.42, h - 0.12]) o.push(box(x - 0.03, x + 0.03, 1.17, 2.12, F, F + 0.05, PLAIN, FRAME))
	o.push(box(-h + 0.09, h - 0.09, 2.1, 2.16, F, F + 0.05, PLAIN, FRAME))
	for (let y = 0.5; y < 1.05; y += 0.17) o.push(box(-h + 0.1, h - 0.1, y, y + 0.03, F, F + 0.02, BODY, [0.72, 0.72, 0.72])) // ribs in the tin
	o.push(part(new THREE.PlaneGeometry(W - 0.24, 0.95).translate(0, 1.645, F + 0.012), SHELF))
	for (const s of [-1, 1]) o.push(part(new THREE.PlaneGeometry(1.1, 0.8).rotateY(s * Math.PI / 2).translate(s * (h + 0.012), 1.65, 0.3), SHELF))
	o.push(part(new THREE.PlaneGeometry(W + 0.1, 0.36).translate(0, 2.41, F + 0.152), SIGN))
	const n = 10, aw = (W + 0.1) / n // the awning: stripes, a scalloped edge
	for (let i = 0; i < n; i++) {
		const x0 = -(W + 0.1) / 2 + i * aw, c = i % 2 ? [0.93, 0.87, 0.72] : [0.72, 0.22, 0.15], g = new THREE.BufferGeometry()
		const a = [x0, 2.19, F + 0.15], b = [x0 + aw, 2.19, F + 0.15], d = [x0 + aw, 2.0, F + 0.8], e = [x0, 2.0, F + 0.8], v = [x0 + aw * 0.5, 1.85, F + 0.8]
		g.setAttribute('position', new THREE.Float32BufferAttribute([a, e, d, a, d, b, e, v, d].flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(18), 2)); g.computeVertexNormals()
		o.push(part(g, PLAIN, c))
	}
	for (const x of [-0.8, 0.8]) o.push(part(new THREE.IcosahedronGeometry(0.06, 1).translate(x, 2.02, F + 0.3), BULB, [1, 0.9, 0.7]))
	return mergeGeometries(o)
}

// doc: data/kiosks.json: [lon, lat, turn (rad, the front's way round from +z towards +x), sort]
export function buildKiosks(doc, proj, ground, uNight) {
	const group = new THREE.Group(); group.name = 'kiosks'
	const mat = new THREE.MeshStandardMaterial({ map: picture(), vertexColors: true, roughness: 0.75, metalness: 0.05, envMapIntensity: 0.4, side: THREE.DoubleSide })
	mat.onBeforeCompile = sh => {
		sh.uniforms.uNight = uNight
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPart, aSort, aShelf; varying float vPart;')
			.replace('#include <uv_vertex>', `#include <uv_vertex>
	vPart = aPart;
	{ // its own sign and window out of the picture
		bool sg = aPart < 2.5; float k = sg ? aSort : aShelf, row = floor(k / 2.0 + 0.01), hh = sg ? ${SIGN_H}.0 : ${SHELF_H}.0;
		vMapUv = vec2((mod(k, 2.0) + mix(0.004, 0.996, uv.x)) * 0.5, 1.0 - ((sg ? 0.0 : ${SIGN_H * 4}.0) + (row + mix(0.99, 0.01, uv.y)) * hh) / ${TH}.0);
	}`)
			.replace('#include <color_vertex>', 'vColor = vec4(color, 1.0);\n#ifdef USE_INSTANCING_COLOR\n	if (aPart < 0.5) vColor.rgb *= instanceColor.rgb;\n#endif')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; varying float vPart;')
			.replace('#include <map_fragment>', 'vec3 kPic = texture2D(map, vMapUv).rgb; bool kLit = vPart > 1.5 && vPart < 3.5; if (kLit) diffuseColor.rgb = kPic;')
			.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
	if (vPart > 3.5) totalEmissiveRadiance += vec3(1.0, 0.7, 0.34) * (0.1 + 5.0 * uNight);
	else if (vPart > 2.5) totalEmissiveRadiance += kPic * vec3(1.0, 0.76, 0.46) * (0.12 + 1.7 * uNight);
	else if (vPart > 1.5) totalEmissiveRadiance += kPic * vec3(1.0, 0.82, 0.58) * 0.95 * uNight;`)
	}
	mat.customProgramCacheKey = () => 'kiosk'
	const base = kiosk(), tiles = new Map(), list = [], solids = [], lamps = [], M = new THREE.Matrix4(), c = new THREE.Color()
	for (const [lon, lat, turn, sort] of doc.kiosks) {
		const [x, z] = proj(lon, lat), y = ground(x, z), f = [Math.sin(turn), Math.cos(turn)], k = Math.floor(x / TILE) + ',' + Math.floor(z / TILE)
		if (!tiles.has(k)) tiles.set(k, [])
		tiles.get(k).push({ x, y, z, turn, sort })
		solids.push({ P: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + f[1] * a * W / 2 + f[0] * b * D / 2, z - f[0] * a * W / 2 + f[1] * b * D / 2]), on: [x, z], bottom: -1, top: H, holes: [] })
		lamps.push([x + f[0] * (D / 2 + 1.1), y, z + f[1] * (D / 2 + 1.1), 2.6, 0.75, 0.25])
	}
	for (const [k, K] of tiles) {
		const g = base.clone(), m = new THREE.InstancedMesh(g, mat, K.length), [a, b] = k.split(',').map(Number)
		g.setAttribute('aSort', new THREE.InstancedBufferAttribute(Float32Array.from(K, i => i.sort), 1))
		g.setAttribute('aShelf', new THREE.InstancedBufferAttribute(Float32Array.from(K, i => SORTS[i.sort][1]), 1))
		K.forEach((i, j) => { m.setMatrixAt(j, M.makeRotationY(i.turn).setPosition(i.x, i.y, i.z)); m.setColorAt(j, c.setHex(PAINTS[Math.abs(Math.round(i.x * 7 + i.z * 3)) % PAINTS.length])) })
		m.receiveShadow = true; m.name = 'kiosks'; m.computeBoundingSphere(); group.add(m)
		list.push({ m, x: (a + 0.5) * TILE, z: (b + 0.5) * TILE })
	}
	return {
		group, solids, lamps, count: doc.kiosks.length,
		update(cam) { // true: a tile started or stopped casting shadows
			let changed = false
			for (const t of list) { const d = Math.hypot(t.x - cam.x, t.z - cam.z), s = d < SHADOW + TILE / 2; t.m.visible = d < FAR; if (t.m.castShadow !== s) { t.m.castShadow = s; changed = true } }
			return changed
		},
	}
}
