#!/usr/bin/env node
// People at the zebras among the city's cars and buses, without a browser: fails if anyone is run over, if hardly
// anyone gets across, or if the cars jam.   node scripts/test_crossings.mjs [place...] [--seconds 90]
import fs from 'node:fs'
import { city, drive, proj, PLACES } from './lib/trafficCheck.mjs'
import { createTraffic } from '../src/trafficSim.mjs'
import { cityPaths, walking } from '../src/cityWalkCore.mjs'
const { hwOf } = await import('../src/streetsCore.mjs') // after trafficCheck.mjs has seen to its import from the web

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const run = g => { let s; do s = g.next(); while (!s.done); return s.value }

// a street with a zebra, and an avenue in two halves
const flat = (x, z) => [x, z], hw = () => 5
{
	const doc = { roads: [{ k: 3, p: [[-100, 0], [0, 0], [100, 0]] }] }
	const N = run(cityPaths(doc, flat, { hwOf: hw, zebras: new Set(['0,0']) })), Z = N.edges.filter(e => e.zebra)
	check('a zebra joins the two pavements', Z.length === 1 && Math.abs(Z[0].L - 12.5) < 0.01 && N.edges.length === 5, `${N.edges.length} edges`)
	check('and knows its carriageway', Math.abs(Z[0].k0 - 1.25) < 0.01 && Math.abs(Z[0].k1 - 11.25) < 0.01)
	const two = { roads: [{ k: 1, o: 1, p: [[-100, 0], [0, 0], [100, 0]] }, { k: 1, o: 1, p: [[100, -14], [1, -14], [-100, -14]] }] }
	const M = run(cityPaths(two, flat, { hwOf: hw, zebras: new Set(['0,0', '1,-14']) })), Y = M.edges.filter(e => e.zebra)
	check('an avenue is crossed one half at a time', Y.length === 2 && [Y[0].a, Y[0].b].some(n => n === Y[1].a || n === Y[1].b))
	const X = run(cityPaths({ roads: [...doc.roads, { k: 3, p: [[0, 0], [0, 100]] }] }, flat, { hwOf: hw, zebras: new Set(['0,0']) }))
	const S = run(cityPaths({ roads: [{ k: 3, p: [[-100, -40], [0, 0], [100, 40]] }] }, flat, { hwOf: hw, zebras: new Set(['0,0']) })), V = S.edges.find(e => e.zebra)
	check('people walk straight over the stripes', V && Math.abs(V.dx * 100 + V.dz * 40) < 3)
	check('none in the middle of a junction', !X.edges.some(e => e.zebra))
}

const args = process.argv.slice(2), i = args.indexOf('--seconds'), seconds = i < 0 ? 90 : +args.splice(i, 2)[1]
const C = await city(), B = JSON.parse(fs.readFileSync('data/buildings.json', 'utf8')).buildings
const walls = B.map(b => ({ P: b.r.slice(0, -1).map(p => proj(...p)), holes: (b.i || []).map(h => h.map(p => proj(...p))), bottom: b.mh }))
for (const name of args.length ? args : ['station', 'centre']) {
	const sim = createTraffic(C.roads.roads, proj, { ...C, zebraNodes: C.roads.crossings, capacity: 2600, radius: 1400 }), X = sim.crossings
	const N = run(cityPaths(C.roads, proj, { hwOf, walls, centre: PLACES.centre && proj(...PLACES.centre), zebras: new Set(X.keys()) }))
	let seed = 5
	const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, advance = walking(rnd, X)
	const [cx, cz] = proj(...PLACES[name]), L = N.near(cx, cz, 500).filter(e => N.open(e) && !N.edges[e].zebra), all = N.edges.filter(e => e.zebra).length
	const crowd = [], R = { crossed: 0, waits: [], gaveUp: 0, car: 0, bus: 0, onRoad: 0 }
	while (crowd.length < 600) { const e = L[Math.floor(rnd() * L.length)]; if (rnd() < N.edges[e].L / 40) crowd.push({ net: N, e, dir: rnd() < 0.5 ? 0 : 1, s: rnd() * N.edges[e].L, v0: 1.05 + rnd() * 0.45 }) }
	let f = 0
	const step = (dt, o) => {
		sim.update(dt, o)
		f++
		for (const w of crowd) {
			const was = w.e, wait = w.waited || 0, had = w.next
			if (!w.next) w.s += (N.edges[w.e].zebra ? Math.max(w.v0, 1.25) : w.v0) * dt
			advance(w, dt)
			if (had && !w.next) { if (N.edges[w.e].zebra) R.waits.push(wait); else R.gaveUp++ }
			const E = N.edges[w.e]
			if (E.zebra && w.e !== was) R.crossed++
			if (!E.zebra) continue
			const s = w.dir ? E.L - w.s : w.s, a = N.nodes[E.a], x = a[0] + E.dx * s, z = a[1] + E.dz * s
			if (s < E.k0 || s > E.k1 || w.next) continue
			R.onRoad++
			const hit = (c, l, b) => { const p = x - c.x, q = z - c.z; return c.h < 3 && Math.abs(p * c.dx + q * c.dz) < l && Math.abs(p * c.dz - q * c.dx) < b }
			const c = sim.cars.find(c => c.on && hit(c, 2.2, 1.05))
			if (c) { R.car++; if (process.env.HITS) console.log('car', E.zebra, 'v', c.v.toFixed(1), 's', (s - E.k0).toFixed(1), 'w', (E.k1 - E.k0).toFixed(1), 'lights', E.q.lights.length, 'on zebra way', sim.ways[c.w].zebras[c.dir].some(o => o.z === E.q), 't', (f / 30).toFixed(1)) }
			if (sim.buses.some(b => hit(b, 6, 1.4))) R.bus++
		}
	}
	const r = drive({ ...C, place: PLACES[name], seconds, step, cars: () => sim.cars.filter(c => c.on).map(c => ({ ...c, id: c.i, ref: c })) })
	R.waits.sort((a, b) => a - b)
	const T = R.onRoad / 30, wait = R.waits[R.waits.length >> 1] || 0
	console.log(name, JSON.stringify(r), `zebras in the city ${all} of ${C.roads.crossings.length}; crossed ${R.crossed}, waited, median ${wait.toFixed(0)} s, longest tenth ${(R.waits[Math.floor(R.waits.length * 0.9)] || 0).toFixed(0)} s, gave up ${R.gaveUp}`)
	check(`${name}: people get across`, R.crossed > 50 && wait < 25 && R.gaveUp < R.crossed * 0.25)
	check(`${name}: no car drives through anyone`, R.car <= 3, `${(R.car / 30).toFixed(1)} s of ${T.toFixed(0)} s on the road`)
	check(`${name}: hardly any bus does`, R.bus / 30 < T * 0.01, `${(R.bus / 30).toFixed(1)} s`)
	check(`${name}: the cars don't jam`, r.carOverlapPct < 2 && r.stuckPct < 3 && r.busOverlapPct < 12)
}
process.exit(bad ? 1 : 0)
