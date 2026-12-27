#!/usr/bin/env node
// Checks data/kiosks.json against the city's data: nothing in the way, none touching, facing their street. And that a
// walker (lib/walker.mjs) is stopped at every wall of each and can walk past it.
//   node scripts/test_kiosks.mjs
import { city } from './lib/kioskGround.mjs'
import { ground, stand, walker } from './lib/walker.mjs'
import { KIOSK, kioskSolid } from '../src/kiosksCore.mjs'
let bad = 0
const none = (what, l) => { if (l.length) bad++; console.log(l.length ? 'FAIL' : 'ok  ', what, l.length ? `${l.length}, first ${JSON.stringify(l[0])}` : '') }
const C = city(), K = C.read('data/kiosks.json').kiosks.map(k => ({ k, p: C.pt(k) }))
console.log(K.length + ' kiosks')
none('there are kiosks', K.length > 80 ? [] : [K.length])
none('nothing stands in their way', K.map(({ k, p }) => [k, C.trouble(p, k[2])]).filter(t => t[1]))
none('each faces a street close by', K.filter(({ k, p }) => { const s = C.street(...p); return !s || Math.sin(k[2]) * -s.side[0] + Math.cos(k[2]) * -s.side[1] < 0.9 }).map(q => q.k))
none('no two are close together', K.filter((a, i) => K.some((b, j) => j < i && Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) < 60)).map(q => q.k))
none('the sorts exist', K.filter(({ k }) => !(Number.isInteger(k[3]) && k[3] >= 0 && k[3] < 8)).map(q => q.k))

// on foot, one kiosk at a time: straight at the middle and near both ends of each wall, from 2.5 m off
const RADIUS = 0.4064, JUMP = 1.143 + 0.457 // m: the walker's, and its jump with a step on top (walk.mjs)
const through = [], early = [], held = [], roof = []
for (const { k, p } of K) {
	const solid = stand([kioskSolid(...p, k[2])]), go = walker(solid), s = Math.sin(k[2]), c = Math.cos(k[2])
	const at = (a, b) => [p[0] + c * a + s * b, p[1] - s * a + c * b] // a: along the front, b: out of it
	const { w, d } = KIOSK
	for (const [name, half, wide, to] of [['front', d / 2, w / 2, (o, v) => at(v, o)], ['back', d / 2, w / 2, (o, v) => at(v, -o)], ['right', w / 2, d / 2, (o, v) => at(o, v)], ['left', w / 2, d / 2, (o, v) => at(-o, v)]]) {
		for (const v of [0, 0.9, -0.9]) {
			const r = go([to(half + 2.5, v * wide), to(-half - 2.5, v * wide)])
			if (!r.stop) { through.push([k, name]); continue }
			if (r.stop[3] === 'ground') { early.push([k, name, 'ground']); continue }
			const x = r.stop[0] - p[0], z = r.stop[1] - p[1], off = Math.abs(name === 'front' || name === 'back' ? x * s + z * c : x * c - z * s) - half
			if (Math.abs(off - RADIUS) > 0.15) early.push([k, name, +off.toFixed(2)]) // the walker goes in 5 cm steps and tells its place to 10 cm
		}
	}
	for (const v of [w / 2 + 0.5, -w / 2 - 0.5]) if (go([at(v, d / 2 + 2.5), at(v, -d / 2 - 2.5)]).stop) held.push([k, v])
	for (const q of [at(0, 1.5), at(0, -1.5), at(1.9, 0), at(-1.9, 0)]) if (solid[0].top - ground(...q) <= JUMP) { roof.push(k); break }
}
none('no wall lets a walker in', through)
none('the walker stops at the wall itself', early)
none('there is a way past on both sides', held)
none('no roof can be jumped on', roof)
process.exit(bad ? 1 : 0)
