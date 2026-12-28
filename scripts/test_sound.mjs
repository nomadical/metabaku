#!/usr/bin/env node
// Checks what is heard where (src/soundCore.mjs):  node scripts/test_sound.mjs
import { levels, loudest, vehicleLevel, shoreDistance, trafficEnergy, carriages } from '../src/soundCore.mjs'

let bad = 0
const check = (what, ok, ...show) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, ...show.map(v => typeof v === 'number' ? v.toFixed(3) : JSON.stringify(v))) }
const S = { h: 2, windSpeed: 4, rain: 0, wet: 0, snow: 0, shore: 2000, inside: false, trainSpeed: 0, airSpeed: 0, traffic: 0.03, fountain: 0 }
const L = o => levels({ ...S, ...o })
check('all levels stay within 0..1 at the extremes', [{}, { h: 0, windSpeed: 40, rain: 1, shore: 0, airSpeed: 400, traffic: 9, fountain: 50 }, { h: 30000 }, { shore: Infinity }, { inside: true, trainSpeed: 25 }].every(o => Object.values(L(o)).every(v => v >= 0 && v <= 1)))
check('dry: no rain; raining: rain, but not above the clouds', !L().rain && L({ rain: 0.65 }).rain > 0.2 && !L({ rain: 1, h: 2500 }).rain)
check('waves at the water, not 1 km inland', L({ shore: 5 }).waves > 0.2 && L({ shore: 1000 }).waves < 0.002)
check('the hum fades with height and under snow', L({ h: 1500 }).hum < L().hum && L({ snow: 1 }).hum < L().hum)
check('more wind up high and when flying', L({ h: 300 }).wind > L().wind && L({ airSpeed: 60 }).wind > L().wind)
check('in the metro car: the train, nothing of the street', (m => m.train > 0.3 && !m.outside && !m.hum && !m.rain)(L({ inside: true, trainSpeed: 20, rain: 1 })))
check('a car 5 m away is louder than one 50 m away, a waiting bus than a waiting car', vehicleLevel(5, 10) > 5 * vehicleLevel(50, 10) && vehicleLevel(10, 0, true) > vehicleLevel(10, 0, false))

const car = (x, v = 10, on = true) => ({ x, z: 0, h: 0, v, on }), flat = () => 0
const cars = Array.from({ length: 60 }, (_, i) => car(60 - i)), bus = { x: 12, z: 0, h: 0, v: 0 }, off = car(1, 10, false)
const near = loudest([off, ...cars], [bus], 0, 1, 0, flat, new Map(), 8)
check('eight voices, the loudest first, none for cars not on the road', near.length === 8 && near.every((n, i) => !i || n.rank <= near[i - 1].rank) && !near.some(n => n.who === off) && near[0].d <= 2, near.map(n => n.d))
const a = car(20), b = car(-19.8)
check('no swapping between two equally loud', loudest([a, b], [], 0, 1, 0, flat, new Map([[a, 1]]), 1)[0].who === a)
check('nothing on an empty street', loudest([], [], 0, 1, 0, flat, new Map(), 8).length === 0 && trafficEnergy([], 0, 0, 2) === 0)
check('distance to the shore', Math.abs(shoreDistance([[[0, 0], [100, 0]]], 50, 30) - 30) < 1e-9 && Math.abs(shoreDistance([[[0, 0], [100, 0]]], 103, 4) - 5) < 1e-9)
{
	const c = { x: 6, z: 0, v: 3.5, went: 0 }, gone = new Map(); let beats = 0, ok = true
	for (let i = 0; i < 150; i++) { for (const n of carriages([c], 0, 1, 0, flat, gone)) { beats += n.beats.length; ok &&= n.beats.every(b => b >= 0 && b <= 1) } c.went += 3.5 / 15 }
	check('a pair at a trot: six hooves a second, each within its step', ok && Math.abs(beats / 10 - 6) < 0.3, beats / 10)
	check('a standing carriage is silent, one 100 m off is not heard', (c.v = 0, carriages([c], 0, 1, 0, flat, gone), carriages([c], 0, 1, 0, flat, gone)[0].beats.length === 0) && !carriages([{ ...c, x: 100 }], 0, 1, 0, flat, gone).length)
}
process.exit(bad ? 1 : 0)
