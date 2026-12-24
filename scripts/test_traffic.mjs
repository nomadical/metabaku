#!/usr/bin/env node
// Drives the city's traffic without a browser and fails if cars run through each other, snap round, jam
// or do not come out of the tunnels they drive into.
//   node scripts/test_traffic.mjs [place...] [--seconds 60]     places: station centre narimanov airport (all)
import { city, drive, proj, PLACES } from './lib/trafficCheck.mjs'
import { createTraffic } from '../src/trafficSim.mjs'

const args = process.argv.slice(2), at = args.indexOf('--seconds'), seconds = at < 0 ? 60 : +args.splice(at, 2)[1]
const LIMITS = { carOverlapPct: 2, busOverlapPct: 5, busBehindPct: 15, snapsPerMin: 30, jumpsPerMin: 5, stuckPct: 3 } // where mapped streets overlap, cars still brush past a bus. busBehindPct: for the 60 s; at rush hour delays go on growing
const C = await city()
let bad = 0
for (const name of args.length ? args : Object.keys(PLACES)) {
	const sim = createTraffic(C.roads.roads, proj, { ...C, capacity: 2600, radius: 1400 })
	// tunnels: a car that drives into one is to come out of it (it used to end at the mouth)
	const was = new Map(), tunnel = { in: 0, out: 0, lost: 0 }
	const step = (...a) => {
		const r = sim.update(...a)
		for (const c of sim.cars) {
			const now = c.on ? (c.under ? 2 : 1) : 0, before = was.get(c.i) || 0
			if (before === 1 && now === 2) tunnel.in++; else if (before === 2 && now === 1) tunnel.out++; else if (before === 2 && now === 0) tunnel.lost++
			was.set(c.i, now)
		}
		return r
	}
	const r = drive({ ...C, place: PLACES[name], seconds, step, cars: () => sim.cars.filter(c => c.on).map(c => ({ ...c, id: c.i, ref: c })) , onHit: process.env.HITS && ((a, b) => console.log(JSON.stringify([a, b].map(o => o.ref ? { i: o.i, w: o.w, d: o.dir, s: +o.s.toFixed(1), L: +sim.ways[o.w].L.toFixed(1), lane: o.lane, v: +o.v.toFixed(1), sh: +o.shift.toFixed(1), in: !!o.in && o.s < o.in.rB, cl: o.claims.length } : { bus: o.id })))) })
	const over = Object.keys(LIMITS).filter(k => r[k] > LIMITS[k])
	if (tunnel.in > 20 && tunnel.out < tunnel.in / 2) over.push('tunnels')
	console.log(name.padEnd(10), JSON.stringify({ ...r, removed: sim.removed, tunnel }), over.length ? 'FAIL ' + over : 'ok')
	bad += over.length
}
process.exit(bad ? 1 : 0)
