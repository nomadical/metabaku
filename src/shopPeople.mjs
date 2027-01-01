// Staff and customers of the mall's shops (shopPeopleCore.mjs says who and where), as the figures of the streets
// (people.mjs; until those have loaded, and on phones, the box figures of pedestrians.mjs with one more that sits).
// Indoors they are lit by the room's lamps, as its furniture is.
import * as THREE from 'three'
import { figure, material, SUNK, wornBy } from './pedestrians.mjs?v=36'
import { onRound, share, open, PACE } from './shopPeopleCore.mjs?v=6'

const TOPS = [0x2f6f8f, 0x8a1c1c, 0xc9b79c, 0x3f6b4a, 0xd4883a, 0x7c3f7a, 0x9fb8d0, 0x2c3e66, 0xe0c341, 0xb34d6b], LOWS = [0x1f2a44, 0x23262b, 0x6b5b45, 0x2e3a59, 0x8b6f47], DRESS = [0x8a1c1c, 0x2c3e66, 0xc9b79c, 0x3f6b4a, 0xc46a3a, 0xb34d6b]
// who can be whom: no backpack or skirt on a chair (nor a child alone), no bag or cap behind a counter
const SEATED = ['man', 'girlfriend', 'boss', 'mother', 'beard', 'elder'], SERVING = ['man', 'woman', 'beard'], SHOPPING = ['girlfriend', 'man', 'scarf', 'student', 'mother', 'beard', 'woman', 'matron', 'boss', 'elder']
const STRIDE = 1.45, NEAR = 170 // m per gait cycle; drawn within this far of the shops
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
// the last number of aLow: what the hands do while standing (pedestrians.mjs: a phone below 0.3, talking to 0.7, then at rest)
const manner = (i, who) => (Math.floor(rnd(i + 0.5) * 16) + who) / 17.31

// F: the frame of the shops' wall (nizami.mjs); uIn: how bright the rooms are; the rest: who is there (MALL, MINISO)
export function buildShopPeople(F, uIn, { STAFF, STANDING, SITTING, ROUNDS, mid: middle }) {
	const group = new THREE.Group(); group.name = 'shop people'; group.matrixAutoUpdate = false; group.matrix.copy(F.m)
	const customers = [...STANDING, ...SITTING, ...ROUNDS.flatMap(R => Array.from({ length: R.n }, (_, i) => ({ R, i, y: R.y })))]
	const all = [...STAFF, ...customers].map((p, i) => {
		const kind = p.sits ? 2 : rnd(i + 90) < 0.45 && !p.staff ? 1 : 0, r = rnd(i + 40)
		return { ...p, kind, top: p.top ?? TOPS[i * 7 % TOPS.length], low: p.low ?? (kind === 1 ? DRESS : LOWS)[i * 3 % (kind === 1 ? DRESS : LOWS).length], hand: manner(i, p.staff ? 0.85 : p.sits ? (r < 0.4 ? 0.1 : 0.55) : r < 0.3 ? 0.15 : 0.85), size: p.sits ? 1 : 0.94 + 0.1 * r, rank: (i * 0.618) % 1, face: p.h ?? 0 }
	})
	const mat = material(), before = mat.onBeforeCompile
	mat.onBeforeCompile = (sh, r) => {
		before(sh, r); sh.uniforms.uIn = uIn
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aIn; varying float vIn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = aIn;')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uIn; varying float vIn;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.86, 0.68) * uIn * vIn;')
	}
	mat.customProgramCacheKey = () => 'shop-people'
	const meshes = [0, 1, 3].map((f, kind) => {
		const n = all.filter(p => p.kind === kind).length, g = figure(f), dyn = (k, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a }
		dyn('aLow', 4); dyn('aWalk', 2); dyn('aIn', 1)
		const m = new THREE.InstancedMesh(g, mat, Math.max(1, n)); m.setColorAt(0, new THREE.Color()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = n; m.visible = n > 0; group.add(m); return m
	})
	const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color(), mid = new THREE.Vector3(...middle).applyMatrix4(F.m)
	let last = null
	const yaw = Math.atan2(F.m.elements[8], F.m.elements[10])
	all.forEach((p, i) => { p.names = p.staff ? SERVING : p.sits ? SEATED : SHOPPING; p.own = rnd(i + 7); p.nth = i + Math.round(middle[0]) })
	function asPerson(p, at, dt, turn, camera, folk) {
		p.who ??= Math.max(0, folk.who.findIndex(w => w.name === p.names[p.nth % p.names.length]))
		const w = folk.who[p.who], goes = at.going ? 1 : 0
		p.go = (p.go ?? goes) + (goes - (p.go ?? goes)) * turn; p.ph = (p.ph ?? 0) + (at.going ? PACE * dt / (w.clips.stride * p.size) : 0) * Math.PI * 2
		v.set(at.u, p.y + 0.02, at.d).applyMatrix4(F.m)
		const does = p.sits ? p.hand * 17.31 % 1 < 0.55 ? 'eat' : 'sit' : p.staff ? p.waits ? 'idle' : 'work' : at.d < 0 ? 'browse' : undefined // out before the door: as in the street
		folk.add(p.who, { x: v.x, y: v.y, z: v.z, h: p.face + yaw, size: p.sits ? 1 : p.size, wide: 1, top: p.staff ? p.top : wornBy(w, 0, p.own), low: p.staff ? p.low : wornBy(w, 1, p.own), tone: 0.05 + 0.3 * p.own, ph: p.ph, go: p.sits ? 0 : p.go < 0.02 ? 0 : p.go > 0.98 ? 1 : p.go, does, sits: p.sits, own: p.own, lit: at.d < 0 ? 1 : 0.3 }, v.distanceTo(camera.position))
	}
	return {
		group,
		// t: seconds; folk: people.mjs' drawer for rooms, once loaded; false: on its way
		update(t, hour, camera, folk) {
			const near = open(hour) && camera.position.distanceTo(mid) * Math.tan(camera.fov * Math.PI / 360) / 0.466 < NEAR
			group.visible = near && folk === undefined
			if (!near || folk === false) { last = null; return }
			const dt = last === null ? 0 : Math.min(0.2, Math.max(0, t - last)), turn = last === null ? 1 : 1 - Math.exp(-6 * Math.min(0.2, Math.max(0, t - last))), here = share(hour), n = [0, 0, 0]; last = t
			for (const p of all) {
				if (!p.staff && p.rank >= here) continue
				const at = p.R ? onRound(p.R, p.i, t) : p, m = meshes[p.kind], j = n[p.kind]++, a = m.geometry.attributes
				const off = at.h - p.face; p.face += Math.atan2(Math.sin(off), Math.cos(off)) * turn
				m.setMatrixAt(j, m4.compose(v.set(at.u, p.y + 0.02 - (p.sits ? SUNK : 0), at.d), q.setFromAxisAngle(up, p.face), sc.setScalar(p.size)))
				m.setColorAt(j, col.setHex(p.top)); col.setHex(p.low); a.aLow.setXYZW(j, col.r, col.g, col.b, p.hand)
				if (folk) { asPerson(p, at, dt, turn, camera, folk); continue }
				p.gait = (p.gait ?? 0) + ((at.going ? p.kind === 1 ? 0.34 : 0.42 : 0) - (p.gait ?? 0)) * turn
				a.aWalk.setXY(j, (at.way || 0) / STRIDE * Math.PI * 2, p.gait); a.aIn.setX(j, at.d < 0 ? 1 : 0.4) // some of it falls out onto the terrace
			}
			if (!folk) meshes.forEach((m, k) => { m.count = n[k]; m.visible = n[k] > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; for (const key of ['aLow', 'aWalk', 'aIn']) m.geometry.attributes[key].needsUpdate = true })
		},
	}
}
