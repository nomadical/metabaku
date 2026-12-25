// The məhəllə, Baku's old neighbourhood of one-storey houses round shared yards, as two things set out in the
// street where such neighbourhoods were (and were filmed):
// - a nard table at Papanin, the məhəllə off Cəlil Məmmədquluzadə street in Nəsimi (named after the street the
//   polar explorer's name once stood on; its yard houses have been coming down since 2023). The spot is on
//   Novruzov qardaşları street (OSM w178592461), a step north of Həsən Əliyev street;
// - a tea table behind the Təzəpir mosque, on Nabat Aşurbəyova street (OSM w116321430; Mustafa Sübhi street
//   until the 1990s), where Eldar Quliyev says all of «Bir cənub şəhərində» (1969) was shot.
// Both are ours: a table, stools, a board, a samovar, nothing taken from a film. Walk up to one and it says where
// you are; the dice on the nard board are thrown again each time.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { terrainMode } from './terrain.mjs?v=12'

export const SPOTS = [
	{ id: 'papanin', kind: 'nard', at: [49.828436, 40.398728], side: -6.6, say: 'Papanin · the məhəllə off Cəlil Məmmədquluzadə street; a game of nard is always on' },
	{ id: 'taza-pir-yard', kind: 'tea', at: [49.828389, 40.371831], side: 6, say: '«Bir cənub şəhərində», 1969 · shot in these streets behind Təzəpir' },
]
const NEAR = 2.6, REARM = 8, SHOWN = 300 // m
const UP = 0.3, DOWN = 0.5 // m: stood this far over the bare ground (the paving's height), legs run this far under it

const paint = (g, color) => { g = g.toNonIndexed(); g.deleteAttribute('uv'); const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }
const box = (w, h, d, x, y, z, color) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), color)
const cyl = (r0, r1, h, x, y, z, color, seg = 10) => paint(new THREE.CylinderGeometry(r0, r1, h, seg).translate(x, y + h / 2, z), color)
// a wooden table or stool: a top at height h on four legs that run on under the ground
function legged(w, d, h, x, z, color) {
	const t = 0.035, leg = (sx, sz) => box(0.04, h + DOWN, 0.04, x + sx * (w / 2 - 0.04), -DOWN, z + sz * (d / 2 - 0.04), 0x3d2c1e)
	return [box(w, t, d, x, h - t, z, color), leg(-1, -1), leg(1, -1), leg(-1, 1), leg(1, 1)]
}

// the nard board open on a table, two stools; the dice are their own meshes (thrown again by throwDice)
function nard() {
	const H = 0.72, parts = [...legged(0.8, 0.6, H, 0, 0, 0x6e4f33), ...legged(0.32, 0.32, 0.44, -0.72, 0, 0x7a5a3c), ...legged(0.32, 0.32, 0.44, 0.72, 0, 0x7a5a3c)]
	parts.push(box(0.62, 0.02, 0.42, 0, H, 0, 0x8a5a2b), box(0.58, 0.006, 0.38, 0, H + 0.02, 0, 0xd8b98a), box(0.02, 0.012, 0.38, 0, H + 0.02, 0, 0x5a3718)) // frame, field, bar
	for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { // the points, six to a quarter, alternating
		const x = (i < 6 ? -0.265 : 0.035) + (i % 6) * 0.046, g = new THREE.ConeGeometry(0.019, 0.15, 3).rotateX(s * Math.PI / 2).scale(1, 0.05, 1).translate(x, H + 0.027, s * 0.115)
		parts.push(paint(g, (i + (s > 0)) % 2 ? 0x7a2f22 : 0x2a2420))
	}
	for (let i = 0; i < 10; i++) { // counters stacked on two points a side
		const dark = i < 5, k = i % 5
		parts.push(cyl(0.017, 0.017, 0.008, dark ? -0.265 : 0.265, H + 0.027 + (k > 2 ? 0.008 : 0), (dark ? -1 : 1) * (0.17 - Math.min(k, 2) * 0.036 - (k > 2 ? (k - 3) * 0.036 : 0)), dark ? 0x1b1716 : 0xefe6d4, 12))
	}
	return { geo: mergeGeometries(parts), diceY: H + 0.036 }
}
// a samovar on a table with a tray of pear-shaped glasses and a sugar bowl, and a stool beside it
function tea() {
	const H = 0.72, brass = 0xb98a3a, parts = [...legged(0.7, 0.55, H, 0, 0, 0x6e4f33), ...legged(0.32, 0.32, 0.44, 0.66, 0.1, 0x7a5a3c), box(0.62, 0.006, 0.47, 0, H, 0, 0xa5352b)] // cloth
	parts.push(cyl(0.07, 0.09, 0.04, -0.17, H, 0, brass), cyl(0.045, 0.06, 0.05, -0.17, H + 0.04, 0, brass), cyl(0.1, 0.085, 0.2, -0.17, H + 0.09, 0, brass, 14)) // foot, neck, body
	parts.push(cyl(0.06, 0.1, 0.03, -0.17, H + 0.29, 0, brass, 14), cyl(0.035, 0.045, 0.08, -0.17, H + 0.32, 0, brass), cyl(0.05, 0.04, 0.07, -0.17, H + 0.4, 0, 0xe8e2d2)) // lid, chimney, the teapot on top
	parts.push(box(0.03, 0.016, 0.07, -0.17, H + 0.13, 0.12, brass), box(0.014, 0.07, 0.014, -0.29, H + 0.19, 0, brass), box(0.014, 0.07, 0.014, -0.05, H + 0.19, 0, brass)) // tap, handles
	parts.push(cyl(0.15, 0.15, 0.008, 0.13, H + 0.006, 0.02, 0xc8c8c8, 16)) // tray
	for (const [x, z] of [[0.07, -0.02], [0.18, -0.03], [0.13, 0.09]]) parts.push( // armudu glasses on saucers, tea in them
		cyl(0.035, 0.035, 0.004, x, H + 0.014, z, 0xf2f2f2, 12), cyl(0.02, 0.017, 0.03, x, H + 0.018, z, 0x9c3f12), cyl(0.014, 0.02, 0.02, x, H + 0.048, z, 0xa8481a), cyl(0.021, 0.014, 0.02, x, H + 0.068, z, 0xc9a070))
	parts.push(cyl(0.035, 0.025, 0.035, 0.12, H + 0.006, -0.16, 0xf2f2f2), box(0.04, 0.012, 0.04, 0.12, H + 0.041, -0.16, 0xffffff)) // sugar
	return { geo: mergeGeometries(parts) }
}

// the spot beside the street, on its pavement: `side` m to the left of the way a → b through the nearest stretch of `line`
export function beside(at, line, proj, side) {
	const p = proj(at[0], at[1]), L = line.map(q => proj(q[0], q[1]))
	let best = 0, bd = Infinity
	for (let i = 0; i + 1 < L.length; i++) { const d = Math.hypot((L[i][0] + L[i + 1][0]) / 2 - p[0], (L[i][1] + L[i + 1][1]) / 2 - p[1]); if (d < bd) { bd = d; best = i } }
	const dx = L[best + 1][0] - L[best][0], dz = L[best + 1][1] - L[best][1], l = Math.hypot(dx, dz) || 1
	return { x: p[0] + dz / l * side, z: p[1] - dx / l * side, turn: Math.atan2(dx, dz) }
}
export const LINES = { // the stretch of street each spot stands by (OSM)
	papanin: [[49.828377, 40.39901], [49.828389, 40.398927], [49.828436, 40.398728], [49.828452, 40.398676]],
	'taza-pir-yard': [[49.828452, 40.371566], [49.828389, 40.371831], [49.828376, 40.371887]],
}

// onMeet(spot): someone on foot came up to it. update(cam, onFoot) once a frame
export function buildMehelle(proj, ground, onMeet) {
	const group = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })
	group.name = 'mehelle'
	const spots = SPOTS.map(s => {
		const { x, z, turn } = beside(s.at, LINES[s.id], proj, s.side), made = s.kind === 'nard' ? nard() : tea()
		const holder = new THREE.Group(), m = new THREE.Mesh(made.geo, mat)
		holder.name = s.id; holder.position.set(x, ground(x, z) + UP, z); holder.rotation.y = turn
		m.castShadow = true; holder.add(m)
		const dice = made.diceY ? [0, 1].map(() => { const d = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.016, 0.016), new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.5 })); holder.add(d); return d }) : []
		const st = { s, holder, dice, diceY: made.diceY, armed: true }
		throwDice(st)
		group.add(holder)
		return st
	})
	terrainMode(group, 'off')
	function throwDice(st) {
		st.dice.forEach((d, i) => { d.position.set(0.08 + Math.random() * 0.14, st.diceY, (i ? 1 : -1) * (0.02 + Math.random() * 0.09)); d.rotation.y = Math.random() * 6.28 })
	}
	function update(cam, onFoot) {
		for (const st of spots) {
			const p = st.holder.position, d = Math.hypot(cam.x - p.x, cam.z - p.z, cam.y - p.y - 1.3)
			st.holder.visible = d < SHOWN
			if (d > REARM) st.armed = true
			else if (onFoot && st.armed && d < NEAR) { st.armed = false; throwDice(st); onMeet?.(st.s) }
		}
	}
	return { group, update }
}
