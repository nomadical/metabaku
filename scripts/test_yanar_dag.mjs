// Yanar Dağ's ground (data/terrain_yanardag.json) and layout (src/yanarDagCore.mjs): that the piece meets the city's
// 30 m ground, that there is a scarp where it burns, a level plaza before it and a hill behind.
import fs from 'node:fs'
import { makeGround, unpackPatch } from '../src/groundSample.mjs'
import { terrainFromBin } from '../src/packed.mjs'
import { PLAZA, PLAZA_Y, ROAD_Y, FLAMES, SEATS, WINGS, BRIDGE, DECK_Y, PLATFORM, STAIRS, LETTERS, footAt, toFoot, treads, POSTS, yanarDagSolids } from '../src/yanarDagCore.mjs'
import { ground, stand, walker } from './lib/walker.mjs'

let bad = 0
const check = (what, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', what, more); if (!ok) bad++ }
const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), meta = read('data/terrain.json'), bin = fs.readFileSync('data/terrain.bin'), T = terrainFromBin(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length))
const plain = makeGround({ ...meta, patches: null }, Float32Array.from(T.data, d => d * meta.unit)), P = unpackPatch(read('data/terrain_yanardag.json'))
const x1 = P.x0 + (P.w - 1) * P.step, z1 = P.z0 + (P.h - 1) * P.step, whole = v => Number.isInteger(v / (2 * meta.step))
check('it lies on every second line of the 30 m grid', whole(P.x0 - meta.x0) && whole(P.z0 - meta.z0) && whole(x1 - meta.x0) && whole(z1 - meta.z0) && Number.isInteger(meta.step / P.step))
let gap = 0
for (let t = 0; t <= 1; t += 0.002) for (const [x, z] of [[P.x0 + (x1 - P.x0) * t, P.z0], [P.x0 + (x1 - P.x0) * t, z1], [P.x0, P.z0 + (z1 - P.z0) * t], [x1, P.z0 + (z1 - P.z0) * t]]) gap = Math.max(gap, Math.abs(ground(x, z) - plain(x, z)))
check('and meets it at its edge', gap < 0.02, gap.toFixed(3))
const burning = footAt(0.5).filter(c => c[4] >= FLAMES[0] && c[4] <= FLAMES[1]), rise = burning.map(([x, z]) => ground(x + 5.5, z) - ground(x - 1.5, z))
check('the scarp stands over the fire', Math.min(...rise) > 3 && Math.max(...rise) < 6.5, `${Math.min(...rise).toFixed(1)}..${Math.max(...rise).toFixed(1)} m`)
const c = PLAZA.reduce((s, p) => [s[0] + p[0] / PLAZA.length, s[1] + p[1] / PLAZA.length], [0, 0]), on = PLAZA.map(p => ground(c[0] + (p[0] - c[0]) * 0.8, c[1] + (p[1] - c[1]) * 0.8))
check('the plaza is level', on.every(y => Math.abs(y - PLAZA_Y) < 0.1))
check('the fire is before the hill, the plaza before the fire', burning.every(([x, z]) => toFoot(x + 3, z).d > 0) && toFoot(...c).d < 0)
check('no ground through the plaza or the seats', SEATS.every(([A, B]) => [0.1, 0.5, 0.9].every(s => [0.1, 0.3, 0.5, 0.7, 0.9].every(t => { const p = [0, 1].map(k => (A[0][k] + (A[1][k] - A[0][k]) * s) * (1 - t) + (B[0][k] + (B[1][k] - B[0][k]) * s) * t); return ground(...p) < ROAD_Y + 0.1 + (PLAZA_Y + 0.12 - ROAD_Y - 0.1) * Math.floor(t * 8) / 8 }))))
check('the visitor centre stands level', WINGS.flat().every(p => Math.abs(ground(...p) - ROAD_Y) < 0.6), WINGS.flat().map(p => ground(...p).toFixed(1)).join(' '))
const mid = [0, 1].map(k => (BRIDGE[0][k] + BRIDGE[1][k]) / 2); check('the bridge clears the gully', DECK_Y - ground(...mid) > 3, (DECK_Y - ground(...mid)).toFixed(1))
check('its platform lies over the ground', PLATFORM.every(p => ground(...p) < DECK_Y + 0.02), PLATFORM.map(p => ground(...p).toFixed(1)).join(' '))
const steps = STAIRS.slice(1).map(p => ground(...p)); check('the steps climb to the level hilltop', steps.every((y, i) => !i || y > steps[i - 1] - 0.45) && steps.at(-1) > steps[0] + 3, steps.map(y => y.toFixed(1)).join(' '))
check('the letters stand over the brow', LETTERS.every(p => ground(...p) > PLAZA_Y + 6))
const over = treads().flatMap(({ P, y }) => P.map(p => y - ground(...p))); check('its treads lie over the ground, their feet in it', Math.min(...over) > -0.02 && Math.max(...over) < 2.9, `${Math.min(...over).toFixed(2)}..${Math.max(...over).toFixed(2)}`)
{ // and in walk mode
	const walk = walker(stand(yanarDagSolids())), goes = (what, P, y) => { const r = walk(P); check(what, !r.stop && Math.abs(r.y - y) < 0.3, r.stop ? 'stopped at ' + r.stop : r.y.toFixed(1)) }, stops = (what, P) => check(what, !!walk(P).stop)
	const [a, b] = BRIDGE, start = [3477.5, -14044.2], over = [start, a, b, [3509, -14044.5]], hill = STAIRS.map(p => p.slice(0, 2))
	goes('from the ground up onto the bridge and over it', over, DECK_Y)
	goes('from the platform up the steps to the hilltop', [...over, ...hill], 100.6); goes('and all the way back', [...over, ...hill, ...[...hill].reverse(), ...[...over].reverse()], ground(...start))
	goes('under the bridge from the plaza', [[3496, -14030], [3498, -14038], [3500, -14047]], ground(3500, -14047))
	stops("the bridge's rails hold", [start, a, mid, [mid[0], mid[1] - 3]]); stops('on both sides', [start, a, mid, [mid[0], mid[1] + 3]]); stops("and the platform's", [...over, [3512, -14044.5], [3516, -14044.5]])
	check('each post under it stops you, and there is room between them', POSTS.every(([x, z]) => walk([[x, z + 2], [x, z - 2]]).stop) && !walk([[mid[0], mid[1] + 3], [mid[0], mid[1] - 3]]).stop)
	check('they stand in the ground', POSTS.every(p => ground(...p) > PLAZA_Y - 3 && ground(...p) < DECK_Y - 2.5), POSTS.map(p => ground(...p).toFixed(1)).join(' '))
	stops('the platform is a wall from below', [[3500, -14047], [3510, -14046]])
	stops('the visitor centre is shut', [[3486, -14020], [3477, -14020], [3468, -14020]]); stops('the letters stand in the way', [[3520, -14011], [3530, -14011]])
	goes('down between the seats to the fire', [[3476.6, -14026.4], [3478.2, -14026], [3486.4, -14024.7], [3498, -14020]], PLAZA_Y + 0.12)
}
console.log(bad ? `${bad} failed` : 'all good')
process.exit(bad ? 1 : 0)
