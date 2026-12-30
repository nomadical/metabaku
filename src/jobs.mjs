// Things to do about the city (jobsCore.mjs): J at the wheel takes a taxi fare, a round of parcels or a race along the
// boulevard; as a pigeon, rings from tower to tower; as a cat, fish left out in the Old City. What is earned and the best times
// stay in this browser.
import * as THREE from 'three'
import { KINDS, FARES, pay, allow, choose, bearing, clock, metres } from './jobsCore.mjs?v=1'
import { terrainMode } from './terrain.mjs?v=17'

const KEY = 'metabaku.play'
// checkpoints of the race: along Neftçilər prospekti, there and back; [lon, lat]
const RACE = [[49.8349, 40.3617], [49.8394, 40.3650], [49.8440, 40.3672], [49.8495, 40.3697], [49.8556, 40.3722], [49.8611, 40.3737], [49.8556, 40.3722], [49.8495, 40.3697], [49.8440, 40.3672], [49.8394, 40.3650], [49.8349, 40.3617]]

export function createJobs({ scene, world, ground, proj, places, oldCity, walk, sound, toast }) {
	let saved = { manat: 0, best: {} }
	try { saved = { ...saved, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { /* none kept */ }
	const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)) } catch { /* private window */ } }
	let job = null, last = -1
	// a pillar of light over where to go, and rings for the bird
	const glow = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(0xffb52e) } },
		vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying float vH; varying float vA; void main() { vH = uv.y; vA = uv.x; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <logdepthbuf_vertex>\n}',
		fragmentShader: '#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform float uT; uniform vec3 uC; varying float vH; varying float vA; void main() {\n#include <logdepthbuf_fragment>\nfloat a = pow(1.0 - vH, 2.2) * (0.42 + 0.16 * sin(vA * 75.4 + uT * 2.0)) + smoothstep(0.03, 0.0, abs(fract(vH * 1.0 - uT * 0.25) - 0.5) * 0.4) * 0.12 * (1.0 - vH); gl_FragColor = vec4(uC * a, a); }' })
	const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, 0.5, 0), glow); beam.visible = false; beam.frustumCulled = false; beam.renderOrder = 4; scene.add(beam)
	const hoop = new THREE.Group(), ringMat = new THREE.MeshStandardMaterial({ color: 0xffb52e, emissive: 0xff9a14, emissiveIntensity: 0.9, roughness: 0.4 }), ring = new THREE.Mesh(new THREE.TorusGeometry(9, 0.32, 12, 64), ringMat), after = new THREE.Mesh(new THREE.TorusGeometry(9, 0.16, 8, 48), new THREE.MeshStandardMaterial({ color: 0xffdf9a, transparent: true, opacity: 0.5 }))
	hoop.add(ring, after); hoop.visible = false; terrainMode(hoop, 'off'); scene.add(hoop)
	const fish = (() => {
		const g = new THREE.Group(), silver = new THREE.MeshPhysicalMaterial({ color: 0x9fb0b8, roughness: 0.28, metalness: 0.55, clearcoat: 0.6 }), m = (q, mat = silver) => { const o = new THREE.Mesh(q, mat); o.castShadow = true; g.add(o); return o }
		m(new THREE.SphereGeometry(1, 24, 14).scale(0.022, 0.034, 0.1).rotateZ(Math.PI / 2).translate(0, 0.024, 0)); m(new THREE.ConeGeometry(0.036, 0.05, 4).scale(1, 1, 0.16).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, 0.024, -0.115)); m(new THREE.SphereGeometry(0.006, 10, 8).translate(0.014, 0.04, 0.066), new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.1 }))
		m(new THREE.BoxGeometry(0.2, 0.002, 0.29).translate(0, 0.002, 0), new THREE.MeshStandardMaterial({ color: 0xcfc6b2, roughness: 1 })) // on a sheet of newspaper
		g.visible = false; terrainMode(g, 'off'); scene.add(g); return g
	})()
	const lane = (x, z) => world().lane(x, z, 220)
	const target = p => { const l = lane(p.x, p.z); return l ? { name: p.name, x: l.x, z: l.z, y: l.y } : null }
	const by = (kind) => (saved.best[kind] ? ` · best ${clock(saved.best[kind])}` : '')

	function begin(mode, at) {
		if (job) { stop('given up'); return }
		const kinds = Object.keys(KINDS).filter(k => KINDS[k].mode === mode)
		if (!kinds.length) return
		start(kinds[last = (last + 1) % kinds.length], at)
	}
	function start(kind, at) {
		const K = KINDS[kind]; let route = [], title = K.name
		if (kind === 'taxi') {
			const from = choose(places, at.x, at.z, 1, 150, 700)[0], to = from && choose(places.filter(p => p !== from), from.x, from.z, 1, 900, 3600)[0]
			route = [from, to].map(p => p && target(p)); title = FARES[Math.floor(Math.random() * FARES.length)]
		} else if (kind === 'parcel') route = choose(places, at.x, at.z, K.stops, 350, 1500).map(target)
		else if (kind === 'race') route = RACE.map(([lon, lat], i) => { const [x, z] = proj(lon, lat); return target({ x, z, name: i === RACE.length - 1 ? 'Finish' : `Gate ${i + 1}` }) })
		else if (kind === 'rings') route = choose(places.filter(p => p.y > 20), at.x, at.z, 8, 180, 1300).map(p => ({ name: p.name, x: p.x + p.r * 0.5, z: p.z + p.r * 0.5, y: 0 })).map(p => { let y = ground(p.x, p.z) + 38; while (walk.stops(p.x, p.z, y - 12, 26, 10, 0) && y < 400) y += 8; return { ...p, y } })
		else if (kind === 'fish') route = morsels(at)
		route = route.filter(Boolean)
		if (route.length < (kind === 'taxi' ? 2 : 1)) { toast('nothing going here: try nearer the centre'); return }
		const long = route.reduce((a, p, i) => a + (i ? Math.hypot(p.x - route[i - 1].x, p.z - route[i - 1].z) : 0), 0)
		job = { kind, K, route, i: 0, t: 0, title, long, limit: kind === 'taxi' ? allow(long) : 0, blows: 0, hold: 0, running: kind !== 'taxi' && kind !== 'race' }
		say(kind === 'taxi' ? `${title} is waiting by ${route[0].name}` : kind === 'race' ? `Race: to the first gate${by(kind)}` : `${title}: ${route.length} ${kind === 'fish' ? 'fish' : kind === 'rings' ? 'rings' : 'addresses'}${by(kind)}`)
		show()
	}
	// fish on the walls and sills of the Old City, or round about where the cat is
	function morsels(at) {
		const out = [], free = (x, z, y) => !walk.stops(x, z, y + 0.02, 0.4, 0.2, 0.05) && !out.some(p => Math.hypot(p.x - x, p.z - z) < 25), [cx, cz] = oldCity && Math.hypot(at.x - oldCity[0], at.z - oldCity[1]) < 700 ? oldCity : [at.x, at.z]
		// up on something: a wall, a ledge or a low roof that one leap from the ground reaches
		const tops = [...walk.solids(cx, cz, 165)].map(c => { const x = c.P.reduce((a, p) => a + p[0], 0) / c.P.length, z = c.P.reduce((a, p) => a + p[1], 0) / c.P.length; return { x, z, y: c.top, up: c.top - ground(x, z), k: Math.random() } }).filter(c => c.up > 0.6 && c.up < 2.3 && Math.hypot(c.x - cx, c.z - cz) < 165).sort((a, b) => a.k - b.k)
		for (const c of tops) { if (out.length >= 3) break; if (Math.abs(walk.floor(c.x, c.z, c.y + 0.05, 0.08) - c.y) < 0.02 && free(c.x, c.z, c.y)) out.push({ name: 'fish', x: c.x, z: c.z, y: c.y }) }
		for (let k = 0; k < 2500 && out.length < 6; k++) {
			const a = Math.random() * 7, r = 15 + Math.random() * 150, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, g = ground(x, z), y = walk.floor(x, z, g + 0.9, 0.08)
			if (free(x, z, y)) out.push({ name: 'fish', x, z, y: Math.max(y, g + 0.2) })
		}
		out.sort((a, b) => Math.atan2(a.z - cz, a.x - cx) - Math.atan2(b.z - cz, b.x - cx)) // round the quarter, not to and fro
		const d = out.map(p => Math.hypot(p.x - at.x, p.z - at.z)), first = d.indexOf(Math.min(...d))
		return [...out.slice(first), ...out.slice(0, first)] // from the nearest
	}
	function show() {
		const p = job?.route[job.i], q = job?.route[job.i + 1], air = job?.kind === 'rings', sea = job?.kind === 'fish'
		beam.visible = !!p && !air; hoop.visible = !!p && air; fish.visible = !!p && sea
		if (!p) return
		glow.uniforms.uC.value.set(job.kind === 'race' ? 0x38c7ff : sea ? 0x86d8ff : 0xffb52e)
		beam.position.set(p.x, p.y - 0.1, p.z); beam.scale.set(sea ? 0.3 : job.kind === 'race' ? 9 : 4, sea ? 5 : 26, sea ? 0.3 : job.kind === 'race' ? 9 : 4)
		if (sea) { fish.position.set(p.x, p.y, p.z); fish.rotation.y = p.x * 7 }
		if (air) { ring.position.set(p.x, p.y, p.z); const from = job.i ? job.route[job.i - 1] : q || p; ring.rotation.y = Math.atan2(p.x - from.x, p.z - from.z); after.visible = !!q; if (q) { after.position.set(q.x, q.y, q.z); after.rotation.y = Math.atan2(q.x - p.x, q.z - p.z) } }
	}
	let line = '', lineT = 0
	const say = s => { line = s; lineT = 5 }
	function stop(why) { if (!job) return; job = null; show(); beam.visible = hoop.visible = fish.visible = false; if (why) { say(why); sound.missed() } }
	function finish() {
		const j = job, t = j.t; let text
		if (j.kind === 'taxi' || j.kind === 'parcel') { const m = j.kind === 'taxi' ? pay(j.long, t - j.limit, j.blows) : pay(j.long, 0, j.blows) + j.route.length; saved.manat = Math.round((saved.manat + m) * 100) / 100; text = `${j.kind === 'taxi' ? 'Paid' : 'All delivered'}: ₼${m.toFixed(2)}${j.blows ? ` · ${j.blows} bump${j.blows > 1 ? 's' : ''}` : ' · not a scratch'}` } else text = `${j.title}: ${clock(t)}`
		if (j.kind !== 'taxi') { const b = saved.best[j.kind]; if (!b || t < b) { saved.best[j.kind] = Math.round(t * 10) / 10; if (b) text += ' · a new best' } }
		keep(); job = null; show(); beam.visible = hoop.visible = fish.visible = false; say(text); sound.done()
	}
	return {
		begin, start, stop, blow(v) { if (job && v > 1.5) job.blows++ },
		get job() { return job }, get manat() { return saved.manat }, get target() { return job?.route[job.i] ?? null },
		// at: { x, y, z, speed, yaw }; returns what to write: { line, arrow, far }
		update(dt, mode, at, view) {
			if (job && job.K.mode !== mode) stop()
			lineT = Math.max(0, lineT - dt); glow.uniforms.uT.value += dt
			if (!job) return { line: lineT ? line : '', arrow: null }
			if (job.running) job.t += dt
			const p = job.route[job.i], d = Math.hypot(p.x - at.x, p.z - at.z), high = Math.abs(p.y - at.y), near = job.kind === 'rings' ? Math.hypot(d, high) < job.K.near : d < job.K.near && high < (job.kind === 'fish' ? 0.8 : 6)
			if (near && (!job.K.stop || at.speed < 0.8)) job.hold += dt; else job.hold = 0
			if (near && job.hold > (job.K.stop ? 1.1 : 0)) {
				job.hold = 0; job.i++
				if (job.i >= job.route.length) finish()
				else { sound.clink(); if (job.kind === 'taxi') { job.running = true; job.t = 0; job.blows = 0; say(`To ${job.route[1].name}, please`) } else if (job.kind === 'race' && !job.running) { job.running = true; job.t = 0; say('Go!') } show() }
			}
			if (!job) return { line, arrow: null }
			if (job.kind === 'taxi' && job.running && job.t > job.limit * 2) { stop('The fare got out and walked'); return { line, arrow: null } }
			ring.rotation.z += dt * 0.6
			const q = job.route[job.i], left = job.kind === 'taxi' && job.running ? job.limit - job.t : null, count = job.kind === 'taxi' ? '' : ` · ${job.i + 1}/${job.route.length}`
			return { line: lineT ? line : near && job.K.stop ? 'stop here' : `${job.kind === 'fish' ? 'fish' : q.name}${count}${job.running ? ` · ${left === null ? clock(job.t) : left >= 0 ? clock(left) : `late ${clock(-left)}`}` : ''}`, arrow: bearing(at.x, at.z, view, q.x, q.z), far: metres(Math.hypot(q.x - at.x, q.z - at.z)) }
		},
	}
}
