// Road signs and bus stops near the eye (signsCore.mjs says where and which). The shelter is the one Baku's streets have, after photos: tubes
// of steel, a vaulted smoked roof with a dark green edge, glass with a row of white triangles to see it by, a lit poster at the end the bus comes
// from, a bench, a bin, and under the roof a box with the stop's name and its buses. The posters are ours, no brand's. The signs' faces follow
// the Vienna convention, as Azerbaijan's do; they shine back a little at night.
// small (phones, light mode): signs close by only, shelters without names.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { SHOP } from './furniture.mjs?v=3'
import { wallBy } from './lampPostsCore.mjs?v=3'
import { SHELTER } from './signsCore.mjs?v=2'
import { surfaceKind } from './surfaceWeather.mjs?v=4'

const { IRON, STEEL, SLAT, CONCRETE, GLASS, turn, rod, bar, ring, whole, stuffs } = SHOP
const CELL = 96, STEP = 8, POLES = 300, SHEDS = 480, NEAR = 42, NAMED = 70, SLOTS = 24 // m: a square; filled anew after this much way; how far each is drawn; in full; with its name
const L = SHELTER.l / 2, D = SHELTER.d / 2, ROOF = 2.42, ZINC = 0x9a9ea0, DARK = 0x1b2b25, SMOKE = 0x39413f

// ---------- pictures ----------
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')] }
const texture = (c, sharp = 8) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = sharp; return t }
const RED = '#c4161c', BLUE = '#1258a8', WHITE = '#f4f3ee', INK = '#17181a'
function plates() { // 4 x 4, as PLATES
	const S = 256, [cv, g] = canvas(S * 4, S * 4); let at = 0
	const draw = f => { g.save(); g.translate((at % 4) * S + S / 2, Math.floor(at / 4) * S + S / 2); g.beginPath(); g.rect(-S / 2, -S / 2, S, S); g.clip(); f(); g.restore(); at++ }
	const disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill() }, poly = (P, c) => { g.fillStyle = c; g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fill() }
	const many = (n, r, a0, c) => poly(Array.from({ length: n }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r] }), c)
	const square = (r, c, e) => { g.fillStyle = e; g.beginPath(); g.roundRect(-r, -r, r * 2, r * 2, 14); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(-r + 7, -r + 7, r * 2 - 14, r * 2 - 14, 10); g.fill() }
	const text = (t, px, c, y = 0) => { g.fillStyle = c; g.font = `700 ${px}px "Arial Narrow", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, y) }
	// an arrow from the foot up, ending at angle a (0 up, 1 right, -1 left)
	const arrow = (a, x = 0) => { g.strokeStyle = g.fillStyle = WHITE; g.lineWidth = 23; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, 76); if (!a) { g.lineTo(x, -34); g.stroke(); poly([[x, -84], [x + 40, -26], [x - 40, -26]], WHITE) } else { g.lineTo(x, 6); g.quadraticCurveTo(x, -18, x + a * 24, -18); g.lineTo(x + a * 36, -18); g.stroke(); const q = x + a * 82; poly([[q, -18], [q - a * 54, -56], [q - a * 54, 20]], WHITE) } }
	draw(() => { many(8, 122, Math.PI / 8, WHITE); many(8, 115, Math.PI / 8, RED); text('STOP', 92, WHITE, 5) })
	draw(() => { const T = r => [[0, r], [-r * 0.94, -r * 0.63], [r * 0.94, -r * 0.63]]; g.lineJoin = 'round'; poly(T(124).map(([x, y]) => [x, y - 20]), RED); poly(T(80).map(([x, y]) => [x, y - 20]), WHITE) })
	draw(() => { disc(120, WHITE); disc(114, RED); g.fillStyle = WHITE; g.fillRect(-82, -20, 164, 40) })
	draw(() => { disc(120, WHITE); disc(117, RED); disc(91, BLUE); g.strokeStyle = RED; g.lineWidth = 25; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-68, -68 * s); g.lineTo(68, 68 * s); g.stroke() } })
	draw(() => { many(4, 124, 0, INK); many(4, 119, 0, WHITE); many(4, 84, 0, '#e9b012') })
	draw(() => { square(116, BLUE, WHITE); poly([[0, -92], [98, 80], [-98, 80]], WHITE); g.strokeStyle = g.fillStyle = INK; g.lineCap = 'round'; g.lineWidth = 13; g.beginPath(); g.arc(4, -38, 11, 0, 7); g.fill(); const P = Q => { g.beginPath(); Q.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.stroke() }; P([[2, -18], [-2, 18], [-22, 56]]); P([[-2, 18], [20, 34], [26, 56]]); g.lineWidth = 8; P([[2, -14], [-22, 4], [-26, 16]]); P([[2, -14], [20, 6], [32, 6]]); g.lineCap = 'butt'; for (let i = -3; i < 4; i++) g.fillRect(i * 25 - 8, 64, 15, 12) })
	draw(() => { square(116, BLUE, WHITE); text('P', 190, WHITE, 10) })
	draw(() => { square(116, BLUE, WHITE); g.fillStyle = WHITE; g.fillRect(-78, -78, 156, 156); g.fillStyle = INK; g.beginPath(); g.roundRect(-58, -62, 116, 108, 14); g.fill(); g.fillRect(-48, 40, 24, 24); g.fillRect(24, 40, 24, 24); g.fillStyle = WHITE; g.fillRect(-47, -42, 94, 46); g.beginPath(); g.arc(-38, 24, 8, 0, 7); g.arc(38, 24, 8, 0, 7); g.fill(); g.fillRect(-26, -56, 52, 8) })
	draw(() => { square(116, BLUE, WHITE); arrow(0) })
	const round = f => draw(() => { disc(120, WHITE); disc(114, BLUE); f() })
	round(() => { arrow(0, -22); g.save(); g.beginPath(); g.rect(-22, -60, 130, 140); g.clip(); arrow(1, -22); g.restore() }); round(() => { arrow(0, 22); g.save(); g.beginPath(); g.rect(-108, -60, 130, 140); g.clip(); arrow(-1, 22); g.restore() })
	round(() => arrow(0)); round(() => arrow(1, -24)); round(() => arrow(-1, 24))
	return texture(cv)
}
function posters() { // six sheets, 3 x 2, each 2 wide to 3 high
	const W = 340, H = 510, [cv, g] = canvas(W * 3, H * 2); let seed = 9, at = 0
	const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647
	const sheet = (bg, f) => { g.save(); g.translate((at % 3) * W, Math.floor(at / 3) * H); g.beginPath(); g.rect(0, 0, W, H); g.clip(); const G = g.createLinearGradient(0, 0, 0, H); bg.forEach((c, i) => G.addColorStop(i / (bg.length - 1), c)); g.fillStyle = G; g.fillRect(0, 0, W, H); f(); g.restore(); at++ }
	const text = (t, y, px, c, font = 'Georgia, serif', w = 700) => { g.fillStyle = c; g.textAlign = 'center'; g.font = `${w} ${px}px ${font}`; g.fillText(t, W / 2, y, W - 30) }
	sheet(['#f3b562', '#e9785a', '#3b4f7c', '#1b2e57'], () => { g.fillStyle = '#ffe9b5'; g.beginPath(); g.arc(W / 2, 215, 52, 0, 7); g.fill(); for (let i = 0; i < 46; i++) { const y = 262 + i * 5.4; g.fillStyle = `rgba(255,226,170,${0.5 - i * 0.009})`; const w = 20 + R() * 90; g.fillRect(W / 2 - w / 2 + (R() - 0.5) * 40, y, w, 2.4) } text('Xəzər', 90, 74, '#fff6df'); text('sahilində axşam', 124, 24, '#fff6df', 'Georgia, serif', 400); text('Dənizkənarı Milli Park', 480, 20, '#f6dca8', 'Arial, sans-serif', 400) })
	sheet(['#2f7a3d', '#1e5a2e'], () => { for (let i = 0; i < 190; i++) { const a = R() * 6.3, r = Math.sqrt(R()) * 92; g.strokeStyle = `hsl(${95 + R() * 25},55%,${34 + R() * 28}%)`; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * r * 0.9, 372); g.quadraticCurveTo(W / 2 + Math.cos(a) * r, 320, W / 2 + Math.cos(a) * r * 1.2, 252 - R() * 50); g.stroke() } g.fillStyle = '#c9302c'; g.fillRect(W / 2 - 100, 322, 200, 24); g.fillStyle = '#efe6d2'; g.beginPath(); g.ellipse(W / 2, 380, 128, 26, 0, 0, 7); g.fill(); text('Novruz', 92, 72, '#fbe7a6'); text('bayramınız mübarək!', 130, 28, '#fbe7a6') })
	sheet(['#8d1f24', '#6d1419'], () => { const Q = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.72, y); g.lineTo(x, y + r); g.lineTo(x - r * 0.72, y); g.fill() }; g.strokeStyle = '#e6cf9c'; g.lineWidth = 9; g.strokeRect(20, 20, W - 40, H - 40); g.lineWidth = 2; g.strokeRect(34, 34, W - 68, H - 68); for (const y of [150, 265, 380]) { Q(W / 2, y, 74, '#1d2f55'); Q(W / 2, y, 56, '#e6cf9c'); Q(W / 2, y, 42, '#8d1f24'); Q(W / 2, y, 20, '#e6cf9c'); for (const s of [-1, 1]) { Q(W / 2 + s * 92, y, 34, '#c98a3a'); Q(W / 2 + s * 92, y, 18, '#1d2f55') } } text('XALÇA', 76, 42, '#f4e3b8'); text('Muzeydə yeni sərgi', 462, 22, '#f4e3b8', 'Georgia, serif', 400) })
	sheet(['#141b33', '#2b2350', '#5a2f5c'], () => { for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${R() * 0.8})`; g.fillRect(R() * W, R() * 300, 1.8, 1.8) } g.fillStyle = '#f2e3b4'; g.beginPath(); g.arc(250, 120, 34, 0, 7); g.fill(); g.fillStyle = '#1c2140'; g.beginPath(); g.arc(238, 113, 31, 0, 7); g.fill(); g.fillStyle = '#0c0f1d'; for (const [x, s] of [[120, 1], [214, -1]]) { g.beginPath(); g.arc(x, 270, 19, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 20, 292); g.quadraticCurveTo(x + s * 22, 284, x + s * 26, 330); g.lineTo(x + 46, 430); g.lineTo(x - 46, 430); g.fill() } g.fillRect(0, 428, W, 90); text('Leyli və Məcnun', 212, 38, '#f2e3b4'); text('Opera və Balet Teatrı', 474, 23, '#d9c7a0', 'Georgia, serif', 400) })
	sheet(['#f3ead6', '#e6d3ac'], () => { g.fillStyle = '#b3541e'; g.beginPath(); g.moveTo(118, 210); g.quadraticCurveTo(140, 290, 124, 392); g.lineTo(216, 392); g.quadraticCurveTo(200, 290, 222, 210); g.fill(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#f7f3ea'; g.beginPath(); g.ellipse(W / 2, 398, 92, 15, 0, 0, 7); g.fill(); g.strokeStyle = '#c7a466'; g.lineWidth = 3; g.stroke(); g.strokeStyle = 'rgba(120,90,60,.35)'; g.lineWidth = 7; for (const x of [150, 172, 194]) { g.beginPath(); g.moveTo(x, 196); g.bezierCurveTo(x - 18, 170, x + 18, 156, x, 130); g.stroke() } text('Bir stəkan çay', 86, 46, '#7a2d16'); text('Çayxanada görüşək', 462, 26, '#7a2d16', 'Georgia, serif', 400) })
	sheet(['#cfe6ef', '#8fc1d6', '#dcc9a0'], () => { g.fillStyle = '#c9ae7c'; g.beginPath(); g.moveTo(126, 420); g.lineTo(132, 190); g.quadraticCurveTo(170, 174, 208, 190); g.lineTo(214, 420); g.fill(); g.fillRect(206, 196, 40, 224); g.fillStyle = 'rgba(90,64,34,.28)'; for (let y = 196; y < 416; y += 11) g.fillRect(128, y, 118, 3.4); g.fillStyle = '#4b3a25'; for (const y of [226, 276, 326]) g.fillRect(166, y, 10, 18); g.fillStyle = '#d8c093'; g.fillRect(0, 416, W, 100); text('İçərişəhər', 96, 56, '#1f4257'); text('gəzintiyə çıxın', 132, 26, '#1f4257', 'Georgia, serif', 400) })
	return texture(cv)
}
function paneGlass() { // one metre of it: nearly clear, dusty below, the row of white triangles at the chest
	const [c, g] = canvas(256, 512); g.fillStyle = 'rgba(196,214,208,.15)'; g.fillRect(0, 0, 256, 512)
	const d = g.createLinearGradient(0, 512, 0, 330); d.addColorStop(0, 'rgba(170,160,140,.4)'); d.addColorStop(1, 'rgba(170,160,140,0)'); g.fillStyle = d; g.fillRect(0, 330, 256, 182)
	g.fillStyle = 'rgba(240,244,240,.9)'; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 32 + 3, 214); g.lineTo(i * 32 + 29, 214); g.lineTo(i * 32 + 16, 240); g.fill() }
	for (const x of [0, 252]) { g.fillStyle = 'rgba(150,185,172,.7)'; g.fillRect(x, 0, 4, 512) }
	const t = texture(c); t.wrapS = THREE.RepeatWrapping; return t
}

// ---------- shapes ----------
// the vault: an arch over the depth, drawn out along the street
const vault = (w, rise, thick, len, n = 10) => { const s = new THREE.Shape(), q = (i, k) => { const t = i / n * 2 - 1; return [t * (w + k), rise * (1 - t * t) + k] }; for (let i = 0; i <= n; i++) s[i ? 'lineTo' : 'moveTo'](...q(i, thick)); for (let i = n; i >= 0; i--) s.lineTo(...q(i, 0)); return new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, steps: 1 }).translate(0, 0, -len / 2).rotateY(Math.PI / 2) }
// +x is the end the bus comes from, +z the street
function shed(fine) {
	const P = [[bar(L * 2 + 0.3, 0.5, D * 2 + 0.2, 0, -0.235, 0), 0x9b968c, CONCRETE], [vault(D + 0.22, 0.24, 0.025, L * 2 + 0.3, fine ? 10 : 4).translate(0, ROOF, 0), SMOKE, IRON]]
	for (const z of [-D - 0.2, D + 0.2]) P.push([bar(L * 2 + 0.34, 0.07, 0.06, 0, ROOF + 0.01, z), DARK, IRON])
	for (const x of [-L, L]) for (const z of [-D + 0.05, D - 0.05]) {
		P.push([new THREE.CylinderGeometry(0.038, 0.038, ROOF, fine ? 10 : 4).translate(x, ROOF / 2, z), ZINC, STEEL]); if (!fine) continue
		for (const y of [0.35, 1.2, 2.05]) P.push([ring(0.036, 0.014, y, 8).translate(x, 0, z), ZINC, STEEL], [bar(0.03, 0.05, 0.05, x - Math.sign(x) * 0.045, y, z), ZINC, STEEL])
		P.push([bar(0.16, 0.012, 0.16, x, 0.022, z), ZINC, STEEL]); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) P.push([new THREE.CylinderGeometry(0.011, 0.011, 0.03, 6).translate(x + a * 0.06, 0.04, z + b * 0.06), ZINC, STEEL])
	}
	for (const x of fine ? [-L, 0, L] : [-L, L]) P.push([vault(D + 0.2, 0.235, 0.03, 0.06, fine ? 8 : 4).translate(x, ROOF - 0.035, 0), DARK, IRON])
	if (fine) { for (const x of [-L / 3, L / 3]) P.push([new THREE.CylinderGeometry(0.028, 0.028, ROOF, 8).translate(x, ROOF / 2, -D + 0.05), ZINC, STEEL]); for (const y of [0.24, 2.2]) P.push([bar(L * 2, 0.03, 0.03, 0, y, -D + 0.05), ZINC, STEEL]) }
	// the poster's case at the end
	P.push([bar(0.16, 1.92, 1.26, L - 0.06, 1.22, 0), 0x16191a, IRON])
	// a bench of steel slats, the bin, the box with the name
	for (const z of fine ? [-0.5, -0.4, -0.3, -0.2] : [-0.35]) P.push([bar(2.1, 0.022, fine ? 0.075 : 0.4, -0.45, 0.46, z), 0x86643f, SLAT])
	if (fine) for (const x of [-1.3, 0.4]) P.push([rod([[x, 0.02, -0.35], [x, 0.44, -0.35]], 0.024, 1, 8), ZINC, STEEL], [bar(0.05, 0.02, 0.4, x, 0.44, -0.35), ZINC, STEEL], [bar(0.14, 0.012, 0.2, x, 0.024, -0.35), ZINC, STEEL])
	P.push([bar(0.36, 0.84, 0.3, -L - 0.42, 0.44, -0.3), 0x4a5152, STEEL], [bar(0.4, 0.05, 0.34, -L - 0.42, 0.88, -0.3), 0x2b3031, IRON]); if (fine) P.push([bar(0.26, 0.13, 0.01, -L - 0.42, 0.75, -0.146), 0x060606, IRON], [bar(0.3, 0.02, 0.02, -L - 0.42, 0.66, -0.14), ZINC, STEEL])
	P.push([bar(1.3, 0.3, 0.12, -0.3, ROOF - 0.19, D - 0.12), 0x1e2624, IRON]); if (fine) for (const x of [-0.8, 0.2]) P.push([bar(0.02, 0.12, 0.02, x, ROOF + 0.02, D - 0.12), ZINC, STEEL])
	P.push([bar(L * 1.6, 0.03, 0.07, 0, ROOF + 0.16, 0), 0xf1ead9, GLASS]) // its light
	return P
}
const pane = (w, h, x, y, z, turn = 0) => { const g = new THREE.PlaneGeometry(w, h); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * w); return g.rotateY(turn).translate(x, y, z) }
const panes = () => mergeGeometries([...[-1, 0, 1].map(i => pane(L * 2 / 3 - 0.08, 1.94, i * L * 2 / 3, 1.22, -D + 0.05)), pane(D * 2 - 0.2, 1.94, -L, 1.22, 0, Math.PI / 2)])
const pole = fine => [[turn([[0.03, -0.5], [0.03, 2.86], [0, 2.87]], fine ? 10 : 4), 0xa3a7a8, STEEL], ...(fine ? [[turn([[0.09, -0.02], [0.09, 0.02], [0.035, 0.03]], 10), 0x8b8781, CONCRETE]] : [])]
// a plate of half a metre and more: its face to +z, grey behind, the clamps that hold it
function plate(s, h = s, off = 0.045) { const a = new THREE.PlaneGeometry(s, h).translate(0, 0, off), b = new THREE.PlaneGeometry(s, h).rotateY(Math.PI).translate(0, 0, off - 0.006), u = b.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); const k = (g, v) => g.setAttribute('aBack', new THREE.Float32BufferAttribute(new Float32Array(4).fill(v), 1)); return mergeGeometries([k(a, 0), k(b, 1)]) }

// a picture of a sheet, one cell to a copy; glow: how brightly it shines by night
export function pictured(map, cols, rows, glow, key) {
	const m = new THREE.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0, envMapIntensity: 0.4, alphaTest: 0.5 }), u = { value: 0 }
	m.onBeforeCompile = sh => {
		sh.uniforms.uNight = m.userData.night || u
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCell, aBack; varying float vBack;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvBack = aBack; vMapUv = (vMapUv + vec2(mod(aCell, ${cols}.0), ${rows - 1}.0 - floor(aCell / ${cols}.0 + 0.001))) / vec2(${cols}.0, ${rows}.0);`)
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBack; uniform float uNight;').replace('#include <map_fragment>', '#include <map_fragment>\nif (vBack > 0.5) diffuseColor.rgb = vec3(0.3, 0.31, 0.315);')
			.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (1.0 - vBack) * ${glow.toFixed(2)} * smoothstep(0.25, 0.6, uNight);`)
	}
	m.customProgramCacheKey = () => 'signs-' + key
	m.defines = { ...m.defines, TERRAIN_OFF: '' }
	return m
}

export function createSigns({ scene, ground, uNight, signs, stops, houses = null, small = false }) {
	const group = new THREE.Group(), cells = new Map(), last = new THREE.Vector3(1e9, 0, 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), ax = new THREE.Vector3(), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), off = new THREE.Vector3()
	group.name = 'signs'; scene.add(group)
	const cell = (x, z) => { const k = Math.floor(x / CELL) * 65536 + Math.floor(z / CELL); let c = cells.get(k); if (!c) cells.set(k, c = { x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL, signs: [], sheds: [] }); return c }
	const lot = (x, z) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v) }
	for (const s of signs) { s.turn = Math.atan2(s.nx, s.nz); s.g = ground(s.x, s.z) + s.y; cell(s.x, s.z).signs.push(s) }
	stops.forEach((s, i) => { s.i = i; s.turn = Math.atan2(s.nx, s.nz); if (s.shelter) { // level, on the higher end's ground; no raised kerbs on phones
		s.g = Math.max(...[-L, 0, L].map(a => ground(s.x + s.nz * a, s.z - s.nx * a))) + s.y - (small ? 0.14 : 0); cell(s.x, s.z).sheds.push(s) } })
	const stuff = surfaceKind(stuffs(uNight), 'wall'), pool = (g, mat, n, name, pic = false, cast = true) => { const M = new THREE.InstancedMesh(g, mat, n); if (pic) g.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); M.count = 0; M.frustumCulled = false; M.castShadow = cast; M.receiveShadow = true; M.name = name; M.matrixAutoUpdate = false; group.add(M); return M }
	const picture = (...a) => { const m = pictured(...a); m.userData.night = uNight; return m }, far = small ? 140 : POLES
	const poleNear = pool(whole(pole(true)), stuff, 60, 'sign-poles-near'), poleFar = pool(whole(pole(false)), stuff, 700, 'sign-poles'), faces = pool(plate(0.68), surfaceKind(picture(plates(), 4, 4, 0.1, 'plates'), 'wall'), 1100, 'sign-plates', true)
	const shedNear = pool(whole(shed(true)), stuff, 12, 'shelters-near'), shedFar = pool(whole(shed(false)), stuff, 90, 'shelters')
	const glass = new THREE.MeshStandardMaterial({ map: paneGlass(), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.08, metalness: 0.1, envMapIntensity: 1 }); glass.defines = { ...glass.defines, TERRAIN_OFF: '' }
	const window_ = pool(panes(), glass, 40, 'shelter-glass', false, false); window_.receiveShadow = false
	const sheets = pool(mergeGeometries([0, 1].map(i => { const g = new THREE.PlaneGeometry(1.1, 1.74).rotateY(i ? -Math.PI / 2 : Math.PI / 2).translate(L - 0.06 + (i ? -0.085 : 0.085), 1.22, 0); g.setAttribute('aBack', new THREE.Float32BufferAttribute(new Float32Array(4), 1)); return g })), picture(posters(), 3, 2, 1.15, 'posters'), 90, 'shelter-posters', true, false)
	// the names: a strip for each of the stops close by, painted when one comes near
	const W = 512, H = 118, strips = small ? null : canvas(W * 2, H * SLOTS / 2), sheetOf = strips && texture(strips[0]), slots = new Array(SLOTS).fill(-1), slotOf = new Map()
	const names = small ? null : pool(mergeGeometries([0, 1].map(i => { const g = new THREE.PlaneGeometry(1.24, 0.28); if (i) g.rotateY(Math.PI); g.translate(0, 0, i ? -0.066 : 0.066); g.setAttribute('aBack', new THREE.Float32BufferAttribute(new Float32Array(4), 1)); return g })), picture(sheetOf, 2, SLOTS / 2, 0.75, 'names'), SLOTS, 'stop-names', true, false)
	function strip(stop, want) {
		let k = slotOf.get(stop.i); if (k !== undefined) return k
		k = slots.findIndex(i => i < 0 || !want.has(i)); if (k < 0) return -1
		slotOf.delete(slots[k]); slots[k] = stop.i; slotOf.set(stop.i, k)
		const g = strips[1], x = (k % 2) * W, y = Math.floor(k / 2) * H
		g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.fillStyle = '#12447f'; g.fillRect(x, y, W, H); g.fillStyle = WHITE; g.fillRect(x, y + 66, W, H - 66)
		g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = WHITE; g.font = '700 42px "Arial Narrow", Arial, sans-serif'; g.fillText(stop.name || 'Dayanacaq', x + 16, y + 35, W - 32)
		let t = ''; g.fillStyle = INK; g.font = '700 35px "Arial Narrow", Arial, sans-serif'; for (const n of stop.lines) { const more = t ? t + '   ' + n : n; if (g.measureText(more).width > W - 60) { t += ' …'; break } t = more } g.fillText(t, x + 16, y + 94)
		g.restore(); sheetOf.needsUpdate = true; return k
	}
	const into = (M, x, y, z, turn, pic = null, dx = 0, dy = 0, dz = 0, lean = 0) => { if (M.count >= M.instanceMatrix.count) return; q.setFromAxisAngle(up, turn); if (lean) q.premultiply(q2.setFromAxisAngle(ax.set(Math.cos(lean * 999), 0, Math.sin(lean * 999)), lean)); off.set(dx, dy, dz).applyQuaternion(q); if (pic !== null) M.geometry.attributes.aCell.setX(M.count, pic); M.setMatrixAt(M.count++, m4.compose(pos.set(x, y, z).add(off), q, one)) }
	// one of the satellite's houses, which come late, may stand there
	const free = s => { if (s.free !== undefined) return s.free; s.free = true; if (!houses) return true; const P = s.shelter ? [-1, 0, 1].flatMap(a => [-1, 1].map(b => [s.x + s.nz * a * L + s.nx * b * D, s.z - s.nx * a * L + s.nz * b * D])) : [[s.x, s.z]]; for (const [x, z] of P) for (const R of houses(x - 1, z - 1, x + 1, z + 1)) if (wallBy(R, x, z).d < 0.3) return s.free = false; return true }
	const all = [poleNear, poleFar, faces, shedNear, shedFar, window_, sheets, names].filter(Boolean), out = { group, signs, stops, near: 0, shown: 0 }
	return Object.assign(out, {
		// once a frame; true when what casts a shadow changed
		update(camera, show = true) {
			const p = camera.position, on = show && p.y - ground(p.x, p.z) < 400; group.visible = on
			if (!on || Math.hypot(last.x - p.x, last.y - p.y, last.z - p.z) < STEP) return false
			last.copy(p); for (const M of all) M.count = 0
			const C = [], sheds = [], named = [], R = Math.ceil(SHEDS / CELL), ci = Math.floor(p.x / CELL), cj = Math.floor(p.z / CELL), L0 = []
			for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) { const c = cells.get(i * 65536 + j); if (c) C.push(c) }
			for (const c of C) { for (const s of c.signs) { const d = Math.hypot(s.x - p.x, s.g - p.y, s.z - p.z); if (d < far && free(s)) { s.d = d; L0.push(s) } } for (const s of c.sheds) { const d = Math.hypot(s.x - p.x, s.g - p.y, s.z - p.z); if (d < SHEDS && free(s)) { s.d = d; sheds.push(s) } } }
			L0.sort((a, b) => a.d - b.d); sheds.sort((a, b) => b.d - a.d) // the glass from the far end on
			for (const s of L0) {
				const own = lot(s.x, s.z), lean = own < 0.75 ? 0.004 : 0.03 * own // some were leant on by a car
				into(s.d < NEAR && poleNear.count < 60 ? poleNear : poleFar, s.x, s.g, s.z, s.turn, null, 0, 0, 0, lean)
				s.plates.forEach((k, i) => into(faces, s.x, s.g, s.z, s.turn, k, 0, 2.5 - i * 0.7, 0, lean)); if (s.stop >= 0 && s.d < NAMED) named.push([stops[s.stop], s, 1.98])
			}
			for (const s of sheds) { into(s.d < NEAR ? shedNear : shedFar, s.x, s.g, s.z, s.turn); into(sheets, s.x, s.g, s.z, s.turn, Math.floor(lot(s.z, s.x) * 6)); if (s.d < NAMED) named.push([s, null]) }
			for (const s of sheds.slice(-40)) into(window_, s.x, s.g, s.z, s.turn)
			if (names) { named.sort((a, b) => a[0].d - b[0].d || 0); named.length = Math.min(named.length, SLOTS); const want = new Set(named.map(n => n[0].i)); for (const [s, post, h] of named) { const k = strip(s, want); if (k < 0) continue; if (post) into(names, post.x, post.g, post.z, post.turn, k, 0, h, 0.02); else into(names, s.x, s.g, s.z, s.turn, k, -0.3, ROOF - 0.19, D - 0.12) } }
			for (const M of all) { M.visible = M.count > 0; M.instanceMatrix.needsUpdate = true; if (M.geometry.attributes.aCell) M.geometry.attributes.aCell.needsUpdate = true }
			out.near = shedNear.count; out.shown = L0.length; return true
		},
		again() { for (const s of signs) s.free = undefined; for (const s of stops) s.free = undefined; last.set(1e9, 0, 0) },
		triangles: () => all.reduce((t, M) => t + M.count * (M.geometry.index ? M.geometry.index.count : M.geometry.attributes.position.count) / 3, 0),
	})
}
