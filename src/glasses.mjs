// The tea hunt: seven armudu glasses (the pear-shaped tea glass) left about the city, each on its saucer, turning
// slowly under a thin column of light so it can be found. Come within a few metres of one, in any mode, and it is
// yours. What has been found is kept between visits (localStorage); with all seven the table is laid.
// ?glasses=reset in the address puts them all back.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { terrainMode } from './terrain.mjs?v=10'

// [lon, lat, metres above the ground, where] - each beside something else worth finding, on ground known to be open
const SPOTS = [
	[49.828295, 40.398447, 0.3, 'Papanin'], // the yard of the kickabout
	[49.834698, 40.359388, 0.3, 'the boulevard'], // by the chess players
	[49.837483, 40.362591, 0.3, 'the promenade'], // along from the kite
	[49.8383, 40.36225, 1.4, 'the pier'], // on the fishermen's deck
	[49.822563, 40.310478, 0.1, 'Bibiheybət'], // among the pumpjacks
	[49.83705, 40.36624, 0.3, 'Qız Qalası'], // by the carpets
	[49.836717, 40.3708, 0.3, 'Fountains Square'],
]
const KEY = 'metabaku.glasses', HOVER = 1.1, TAKE = 3.5, SHOWN = 400, BEAM = 14 // m

const paint = (g, color) => { g = g.toNonIndexed(); g.deleteAttribute('uv'); const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }
const lathe = (profile, color) => paint(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 14), color)

// 0.34 m tall, three times life size so it reads from across a square: a foot, a waist, a belly, a flared lip
const glass = () => mergeGeometries([
	paint(new THREE.CylinderGeometry(0.17, 0.15, 0.02, 16).translate(0, 0.01, 0), 0xf4f1e8), // saucer
	lathe([[0, 0.02], [0.075, 0.02], [0.085, 0.07], [0.062, 0.15], [0.058, 0.19], [0.09, 0.27], [0.094, 0.31]], 0xa8431a), // the tea, to a finger below the lip
	lathe([[0.094, 0.31], [0.1, 0.36], [0.094, 0.36], [0.088, 0.31]], 0xe9f1f2), // the lip above it
])

// on(found, total, where): one more is in hand. update(cam, dt) once a frame
export function buildGlasses(proj, ground, on, store = globalThis.localStorage, search = globalThis.location?.search ?? '') {
	const group = new THREE.Group(); group.name = 'glasses'
	let have = new Set()
	try { if (/[?&]glasses=reset\b/.test(search)) store.removeItem(KEY); have = new Set(JSON.parse(store.getItem(KEY) || '[]')) } catch { /* private window */ }
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, emissive: 0x3a1a08, emissiveIntensity: 0.9 })
	const beam = new THREE.MeshBasicMaterial({ color: 0xffc46a, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })
	const gGlass = glass(), gBeam = new THREE.CylinderGeometry(0.05, 0.22, BEAM, 10, 1, true).translate(0, BEAM / 2 + 0.3, 0)
	const items = SPOTS.map(([lon, lat, up, where], i) => {
		const [x, z] = proj(lon, lat), g = new THREE.Group(), cup = new THREE.Mesh(gGlass, mat)
		g.position.set(x, ground(x, z) + up + HOVER, z); g.add(cup, new THREE.Mesh(gBeam, beam)); g.visible = !have.has(i)
		group.add(g)
		return { g, cup, x, z, where, i, gone: have.has(i), y0: g.position.y }
	})
	terrainMode(group, 'off')
	let clock = 0
	function update(cam, dt) {
		clock += dt
		for (const it of items) {
			if (it.gone) continue
			const d = Math.hypot(cam.x - it.x, cam.z - it.z, cam.y - it.y0)
			it.g.visible = d < SHOWN
			if (!it.g.visible) continue
			it.cup.rotation.y = clock * 0.9 + it.i; it.g.position.y = it.y0 + 0.06 * Math.sin(clock * 1.7 + it.i)
			if (d < TAKE) {
				it.gone = true; it.g.visible = false; have.add(it.i)
				try { store.setItem(KEY, JSON.stringify([...have])) } catch { /* private window */ }
				on?.(have.size, items.length, it.where)
			}
		}
	}
	return { group, update, items, get found() { return have.size } }
}
