// node scripts/test_lane_houses.mjs: the two houses down the lane to Fountains Square (src/laneHousesCore.mjs)
import { readFileSync } from 'node:fs'
import * as H from '../src/wingedHouseCore.mjs'
import * as K from '../src/laneHousesCore.mjs'
import { toLocal, toLonLat, inside, prepare, clearPaving, PAVED, solids } from '../src/nizamiCore.mjs'

let bad = 0
const ok = (name, yes) => { console.log(yes ? 'ok  ' : 'FAIL', name); if (!yes) bad++ }
const area = R => Math.abs(R.reduce((s, p, i) => { const q = R[(i + 1) % R.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)) / 2
const read = f => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url)))
const find = (B, at) => B.buildings.find(b => inside(at, b.r.map(toLocal)))
const sideways = (list, gap) => list.every((a, i) => list.every((b, j) => j <= i || a.f !== b.f || a.x1 + gap <= b.x0 || b.x1 + gap <= a.x0))

const plain = read('buildings')
for (const [i, at] of [[0, [185, 117]], [1, [160, 107]]]) {
	const R = find(plain, at).r.slice(0, -1).map(toLocal), near = p => R.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3)
	ok(`house ${i + 1}: its front lies on the plan's`, K.WALLS[i].every(near))
	const L = K.LOGGIAS[i], O = K.opened(R), cut = area(R) - area(O), want = (L.d1 - L.d0) * L.deep; ok(`house ${i + 1}: the passage alone is cut out (${cut.toFixed(1)} of ${want.toFixed(1)} m²)`, Math.abs(cut - want) < want * 0.03)
	ok(`house ${i + 1}: turned the other way, the same`, Math.abs(area(K.opened([...R].reverse())) - area(O)) < 0.1)
}
ok('arches stand apart', sideways(K.ground, 0.5)); ok('windows stand apart', sideways(K.windows, 0.1))
ok('all openings within their wall', [...K.ground, ...K.windows].every(h => { const w = (h.x1 - h.x0) / 2; return h.d - w > 0.2 && h.d + w < K.LEN[h.side] - 0.2 }))
ok('a door to every balcony', K.balconies.every(b => K.windows.some(w => w.door && w.side === b.side && w.f === b.f && Math.abs(w.x - b.x) < b.w / 2)))
ok('no door into the air', K.windows.filter(w => w.door).every(w => K.balconies.some(b => w.side === b.side && w.f === b.f && w.x0 > b.x - b.w / 2 && w.x1 < b.x + b.w / 2)))
ok('open arches lead onto a terrace', K.ground.filter(h => ['open', 'way', 'rail', 'grille'].includes(h.kind)).every(h => { const L = K.LOGGIAS[h.side], w = (h.x1 - h.x0) / 2; return h.d - w > L.d0 && h.d + w < L.d1 }))
const S = K.solids(), free = p => !S.some(([P]) => inside(p, P))
for (const h of K.ground.filter(h => h.kind === 'open' || h.kind === 'way')) ok(`one can step in at ${h.side}/${h.d}`, [2.4, 1.6, 1, 0.2, -0.3, -1].every(z => free(K.place(h.side, h.d, z))))
ok('but not over a rail', K.ground.filter(h => h.kind === 'rail').every(h => !free(K.place(h.side, h.d, 0.05))))
ok('the city knows of it all', solids().filter(s => S.some(([P]) => P[0][0] === s.P[0][0] && P[0][1] === s.P[0][1])).length === S.length)
const near = read('buildings'); prepare(near.buildings, [], { relief: true }); const R = near.buildings.filter(b => !(b.mh > 4)).map(b => b.r.map(toLocal))
ok('the terraces are open in the city', K.LOGGIAS.every((L, k) => { const p = K.place(k, (L.d0 + L.d1) / 2, -1.2); return !R.some(r => inside(p, r)) }))
{ // from the corner house's arch on Rəsul Rza to the last one before the square, under cover all the way
	const way = [H.place(0, H.LEN[0] - 1.9, -1), H.place(2, 1.5, -2), H.place(2, H.LEN[2] - 0.3, -1.8), K.place(0, 0.3, -1.8), K.place(0, K.LEN[0], -1.8), K.place(1, 0.3, -1.8), K.place(1, 21.2, -1.8)], stop = [...S, ...H.solids()]
	ok('the passage runs unbroken from the corner to the last arch', way.slice(1).every((b, i) => Array.from({ length: 80 }, (_, k) => way[i].map((v, j) => v + (b[j] - v) * k / 79)).every(p => !R.some(r => inside(p, r)) && !stop.some(([P]) => inside(p, P)))))
}
const roads = read('roads'); clearPaving(roads); const M = K.MIDDLE.map(p => toLonLat(p).join())
ok('the footpath runs down the middle, once', roads.paths.filter(w => M.every(m => w.p.some(q => q.join() === m))).length === 1)
ok('its middle is paved and clear', K.MIDDLE.every(p => inside(p, PAVED) && !R.some(r => inside(p, r))))
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0)
