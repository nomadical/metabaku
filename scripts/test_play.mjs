#!/usr/bin/env node
// The game's cars without a browser: do they go, stop and turn as such cars do, and does nothing drive through a wall?
import assert from 'node:assert/strict'
import { CarBody, CARS } from '../src/carBody.mjs'
import { createPlayWorld, ROAD } from '../src/playWorld.mjs'

const DT = 1 / 60, done = []
const test = (name, f) => { f(); done.push(name) }
const run = (c, secs, hands, world = {}, each) => { for (let t = 0; t < secs; t += DT) { c.drive(DT, hands, world); if (each?.(t + DT)) return t + DT } return secs }
const at = (v, kind = 0) => { const c = new CarBody(CARS[kind]); c.vz = -v; return c }

test('0-100 km/h takes a Zhiguli 14 to 22 s, and it tops out near its maker\'s figure', () => {
	for (const k of [0, 1, 2]) {
		const c = new CarBody(CARS[k]), t = run(c, 60, { go: 1 }, {}, () => c.v > 100 / 3.6)
		assert.ok(t > 13 && t < 27, `${CARS[k].name}: ${t.toFixed(1)} s`)
		run(c, 60, { go: 1 })
		assert.ok(c.v * 3.6 > CARS[k].top * 3.6 - 14 && c.v <= CARS[k].top + 0.1, `${CARS[k].name}: ${(c.v * 3.6).toFixed(0)} km/h`)
	}
})
test('it stops from 80 km/h in 28 to 50 m', () => { const c = at(80 / 3.6); run(c, 10, { brake: 1 }, {}, () => c.v < 0.05); assert.ok(-c.z > 28 && -c.z < 50, `${-c.z}`) })
test('it turns a street corner and stays on its wheels\' side of a spin', () => { const c = at(9); run(c, 5, { steer: 1, go: 0.2 }, {}, () => c.yaw > Math.PI / 2); assert.ok(c.yaw > 1.5 && c.x < 20, `${c.yaw} ${c.x}`) })
test('the handbrake lets the back out', () => { const c = at(15); run(c, 0.9, { steer: 1, hold: true }); assert.ok(Math.abs(Math.atan2(c.slide, Math.abs(c.v))) > 0.25) })
test('nothing blows up at 15 or 144 frames a second', () => { for (const f of [15, 144]) for (const k of [0, 1, 2]) { const c = new CarBody(CARS[k]); for (let i = 0; i < f * 8; i++) c.drive(1 / f, { go: 1, steer: Math.sin(i / f) }, {}); assert.ok(Number.isFinite(c.x + c.y + c.nose + c.tip) && Math.abs(c.y) < 0.3, `${c.y}`) } })

// a street 200 m long, north and south, 8 m wide, a house to its right, a bridge across at 6 m
const way = (P, hw, E = null) => { const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, cum, L: cum.at(-1), u0: 0, hw, E, under: false, one: false } }
const house = { P: [[8, -60], [20, -60], [20, -20], [8, -20]], holes: [], bottom: 0, top: 12 }
const street = way([[0, 100], [0, -100]], 4), bridge = way([[-100, 60], [100, 60]], 4, { h: () => 6 })
const make = extra => createPlayWorld({ ground: () => 0, ways: [street, bridge], solids: () => [house], ...extra })
const drive = (c, W, secs, hands, blows = []) => { let y = c.y || ROAD; for (let t = 0; t < secs; t += DT) { c.drive(DT, hands, { under: W.under(c, y) }); y = c.ride.y; W.settle(c, y, b => blows.push(b)); W.update(DT, c.x, c.z) } return blows }

test('the street is where it is, and the bridge is over it', () => { const W = make(); assert.equal(W.road(0, 60, 0.3).y, ROAD); assert.equal(W.road(0, 60, 6.3).y, 6 + ROAD); assert.equal(W.road(50, 0), null) })
test('no speed takes a car through a house', () => { for (const v of [5, 15, 30, 41]) { const W = make(), c = new CarBody(CARS[0]); c.place(-12, -40, Math.PI / 2); c.vx = v; drive(c, W, 3, { go: 1 }); assert.ok(c.x < 8 - 1.9 + 0.15, `${v}: ${c.x}`) } })
test('a bridge keeps its cars', () => { const W = make(), c = new CarBody(CARS[0]); c.place(0, 60, Math.PI / 2 + 0.35); c.y = 6.3; c.vx = 14 * c.fx; c.vz = 14 * c.fz; drive(c, W, 3, { go: 0.4 }); assert.ok(c.ride.y > 6 && Math.abs(c.z - 60) < 5.2, `${c.ride.y} ${c.z}`) })
test('a parked car is knocked along by a blow and stands up to a nudge', () => {
	let hidden = null
	const W = make({ parked: [[0, 0, 0, 0]], unpark: i => { hidden = i; return 0xff0000 } }), c = new CarBody(CARS[0])
	c.place(0, 12, 0); c.vz = -0.8; drive(c, W, 14, {}); assert.equal(hidden, null)
	c.place(0, 12, 0); c.vz = -12; const blows = drive(c, W, 3, {}); assert.equal(hidden, 0); assert.ok(W.loose[0].body.z < -0.5 && Math.max(...blows) > 2, `${W.loose[0].body.z}`)
})
test('a car of the traffic leaves it when hit', () => { const q = { on: true, x: 0, z: 0, dx: 0, dz: 1, h: 0, v: 5, kind: 1, col: 1 }, W = make({ cars: [q], take: c => { c.on = false } }), c = new CarBody(CARS[2]); c.place(0, 9, 0); c.vz = -10; drive(c, W, 2, {}); assert.equal(q.on, false); assert.equal(W.loose.length, 1) })
test('one gets into the nearest car, and out of the traffic it goes', () => { const W = make({ parked: [[3, 0, 0, 2]], unpark: () => 7 }); const b = W.carBy(1, 0, 0.3); assert.equal(b.spot, 0); assert.deepEqual(W.claim(b), { x: 3, z: 0, dx: 0, dz: 1, kind: 2, col: 7 }); assert.equal(W.carBy(1, 0, 0.3), null) })
test('a car is set down on the right side of the street', () => { const p = make().lane(3, 10); assert.ok(p && Math.abs(p.x) < 4); const right = Math.cos(p.yaw) * p.x; assert.ok(right > 1, `${p.x} ${p.yaw}`) })
console.log(`${done.length} checks of the game's cars pass`)

// ---- the pigeon's flight and the jobs' sums
import { flyStep, DIVE } from '../src/birdCore.mjs'
import { pay, allow, choose, bearing, clock } from '../src/jobsCore.mjs'
import { existsSync } from 'node:fs'
const fly = (b, secs, hands) => { for (let t = 0; t < secs; t += DT) flyStep(b, DT, hands); return b }, fresh = () => ({ x: 0, y: 100, z: 0, yaw: 0, gamma: 0, roll: 0, v: 11 })
test('a pigeon left alone glides down, further than it falls', () => { const b = fly(fresh(), 6, {}); assert.ok(b.y < 99 && b.y > 60 && -b.z > 3 * (100 - b.y), `${b.y} ${b.z}`) })
test('beating its wings it holds its height, and climbs when asked', () => { const a = fly(fresh(), 8, { flap: 1 }), c = fly(fresh(), 8, { flap: 1, climb: 1 }); assert.ok(Math.abs(a.y - 100) < 2, `${a.y}`); assert.ok(c.y > 115 && c.v > 5, `${c.y} ${c.v}`) })
test('a dive is fast but has an end', () => { const b = fly({ ...fresh(), y: 900 }, 12, { climb: -1, tuck: 1 }); assert.ok(b.v > 22 && b.v <= DIVE + 6, `${b.v}`) })
test('it turns the way it leans', () => { assert.ok(fly(fresh(), 1.5, { turn: 1, flap: 1 }).yaw > 0.8); assert.ok(fly(fresh(), 1.5, { turn: -1, flap: 1 }).yaw < -0.8) })
test('a careful, punctual driver earns more', () => { assert.ok(pay(2000, 0, 0) > pay(2000, 0, 2) && pay(2000, 0, 0) > pay(2000, 60, 0) && pay(2000, 500, 50) >= 3.2); assert.ok(allow(3000) > allow(1000)) })
test('a round keeps its distances and never goes to the same place twice', () => { const L = Array.from({ length: 40 }, (_, i) => ({ name: i, x: (i % 8) * 300, z: Math.floor(i / 8) * 300 })), r = choose(L, 0, 0, 5, 300, 900, () => 0.4); assert.equal(new Set(r).size, 5); for (let i = 1; i < 5; i++) { const d = Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z); assert.ok(d >= 300 && d <= 900) } })
test('the arrow points right to what is on the right', () => { assert.ok(Math.abs(bearing(0, 0, 0, 10, 0) - Math.PI / 2) < 1e-9); assert.ok(Math.abs(bearing(0, 0, Math.PI / 2, 10, 0)) < 1e-9); assert.equal(clock(65), '1:05') })
test('Volta\'s licence goes with its code', () => assert.ok(existsSync(new URL('../lib/volta-LICENSE.txt', import.meta.url))))
console.log(`${done.length} checks pass with the pigeon and the jobs`)

// ---- the traffic waits for the player's car, whichever way it stands in the lane
import { city, PLACES, proj } from './lib/trafficCheck.mjs'
import { createTraffic } from '../src/trafficSim.mjs'
import { carTouch } from '../src/carBody.mjs'
{
	const C = await city(), [cx, cz] = proj(...PLACES.centre), box = c => ({ x: c.x, z: c.z, fx: c.dx, fz: c.dz, hl: 2.05, hw: 0.81 })
	test('nobody in the traffic drives into the player\'s car', () => {
		const sim = createTraffic(C.roads.roads, proj, { ...C, capacity: 700, radius: 500 })
		let sig = 0
		const go = (secs, player) => { let hits = 0; for (let t = 0; t < secs; t += 1 / 20) { sig += 1 / 20; sim.update(1 / 20, { cam: { x: cx, y: 5, z: cz }, sig: sig % (C.cycle?.CYCLE ?? 90), hour: 17, fwd: [0, 1], buses: player ? [player] : [], player }); if (player) for (const c of sim.cars) if (c.on && !c.under && carTouch(box(player), box(c))?.depth > 0.1) hits++ } return hits }
		go(12)
		let tried = 0
		for (const turned of [false, true, false, true, false, true]) {
			const c = sim.cars.find(q => q.on && !q.under && q.v > 6 && !sim.cars.some(o => o !== q && o.on && Math.hypot(o.x - q.x - q.dx * 25, o.z - q.z - q.dz * 25) < 12))
			if (!c) { go(2); continue }
			tried++
			const player = { x: c.x + c.dx * 25, z: c.z + c.dz * 25, dx: turned ? c.dz : c.dx, dz: turned ? -c.dx : c.dz, h: c.h }
			assert.equal(go(8, player), 0, `${turned ? 'across' : 'along'} the lane at ${player.x.toFixed()}, ${player.z.toFixed()}`); go(6)
		}
		assert.ok(tried >= 3, `${tried} tries`)
	})
}
console.log(`${done.length} checks pass, the traffic's manners too`)
