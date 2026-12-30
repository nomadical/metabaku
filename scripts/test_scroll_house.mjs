// node scripts/test_scroll_house.mjs: the house of scrolls between the lane, Rəsul Rza and Nizami (src/scrollHouseCore.mjs)
import { readFileSync } from 'node:fs'
import * as K from '../src/scrollHouseCore.mjs'
import { HOUSES, toLocal, inside, prepare, PAVED, solids } from '../src/nizamiCore.mjs'

let bad = 0
const ok = (name, yes) => { console.log(yes ? 'ok  ' : 'FAIL', name); if (!yes) bad++ }
const area = R => Math.abs(R.reduce((s, p, i) => { const q = R[(i + 1) % R.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)) / 2
const read = () => JSON.parse(readFileSync(new URL('../data/buildings.json', import.meta.url))).buildings
const apart = (list, gap) => list.every((a, i) => list.every((b, j) => j <= i || a.f !== b.f || a.x1 + gap <= b.x0 || b.x1 + gap <= a.x0))

const plan = read().find(b => inside([180, 172], b.r.map(toLocal))).r.slice(0, -1).map(toLocal)
ok("its front lies on the plan's", K.WALLS.every(w => w.every(p => plan.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3))))
ok('doors and shops stand apart', apart(K.ground, 0.4)); ok('windows stand apart', apart(K.windows, 0.6))
ok('all openings within their wall', [...K.ground, ...K.windows].every(h => { const w = (h.x1 - h.x0) / 2; return h.d - w > 0.2 && h.d + w < K.LEN[h.side] - 0.2 }))
ok('storeys do not run into each other', K.windows.every(w => w.y1 < [K.Y.f3, K.Y.f4, K.Y.cornice][w.f - 2] - 0.3 && w.y0 > K.Y['f' + w.f]))
ok('a door to every balcony, and none into the air', K.balconies.every(b => K.windows.some(w => w.door && w.side === b.side && w.i === b.i && w.f === b.f)) && K.windows.filter(w => w.door).length === K.balconies.length)
ok('balconies keep to their wall and to themselves', K.balconies.every((b, i) => b.d - b.w / 2 > 0.1 && b.d + b.w / 2 < K.LEN[b.side] - 0.1 && K.balconies.every((c, j) => j <= i || c.side !== b.side || c.f !== b.f || Math.abs(c.d - b.d) > (b.w + c.w) / 2)))
const H = HOUSES.find(H => H.relief === 'scroll')
ok('its shops and doors are the ones nizamiCore.mjs lists', H.walls.every((w, k) => w.bays.length === K.AXES[k].length && w.bays.every((b, i) => (b.t === 'shop') === (K.AXES[k][i][1] === 'shop'))))
const low = K.opened(plan), cut = area(plan) - area(low), hall = area([K.PASSAGE[0], K.PASSAGE[1], K.PASSAGE[2], K.PASSAGE[3], K.WALLS[1][1], K.WALLS[1][0]])
ok(`the passage alone is cut out (${cut.toFixed(1)} of ${hall.toFixed(1)} m²)`, Math.abs(cut - hall) < 2); ok('turned the other way, the same', Math.abs(area(K.opened([...plan].reverse())) - area(low)) < 0.1)
ok('another plan is left alone', K.opened([[0, 0], [9, 0], [9, 9], [0, 9]]) === null)
const S = K.solids(), city = read(); prepare(city, [], { relief: true }); const R = city.filter(b => !(b.mh > 4)).map(b => b.r.map(toLocal)), clear = p => !R.some(r => inside(p, r)) && !S.some(([P]) => inside(p, P))
const way = P => P.slice(1).every((b, i) => Array.from({ length: 60 }, (_, k) => P[i].map((v, j) => v + (b[j] - v) * k / 59)).every(clear)), mid = K.place(1, K.LEN[1] / 2, -2.6)
ok('in at the corner and out on Rəsul Rza', way([K.place(1, K.LEN[1] / 2, 1.5), mid, K.place(2, 1.5, -1.6), K.place(2, 1.5, 1.5)]))
for (const [d] of K.AXES[0]) ok(`in at the corner and out on the lane at ${d}`, way([mid, K.place(0, d, -2), K.place(0, d, 1.5)]))
ok('but not through its piers', [[0, 3.9], [1, 0.8], [2, 2.9]].every(([k, d]) => !clear(K.place(k, d, 0))))
ok('the city knows of them all', solids().filter(s => S.some(([P]) => P[0][0] === s.P[0][0] && P[0][1] === s.P[0][1])).length === S.length)
ok('the passage is paved', inside(mid, PAVED) && inside(K.place(0, 2, -2), PAVED))
const plainOnes = read(); prepare(plainOnes, []); ok('on phones it stays whole', plainOnes.some(b => !b.mh && inside([180, 172], b.r.map(toLocal)) && Math.abs(area(b.r.slice(0, -1).map(toLocal)) - area(plan)) < 0.1))
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0)
