// node scripts/test_passage_house.mjs: the house over the covered passage on the lane to Fountains Square (src/passageHouseCore.mjs)
import { readFileSync } from 'node:fs'
import * as K from '../src/passageHouseCore.mjs'
import * as NEXT from '../src/scrollHouseCore.mjs'
import { HOUSES, toLocal, inside, prepare, PAVED, solids } from '../src/nizamiCore.mjs'

let bad = 0
const ok = (name, yes) => { console.log(yes ? 'ok  ' : 'FAIL', name); if (!yes) bad++ }
const area = R => Math.abs(R.reduce((s, p, i) => { const q = R[(i + 1) % R.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)) / 2
const read = () => JSON.parse(readFileSync(new URL('../data/buildings.json', import.meta.url))).buildings
const at = [172, 145], plan = read().find(b => inside(at, b.r.map(toLocal))).r.slice(0, -1).map(toLocal)
ok("its front lies on the plan's", K.WALLS[0].every(p => plan.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3)))
ok('it meets the house of scrolls', `${K.WALLS[0][1]}` === `${NEXT.WALLS[0][0]}` && `${K.PASSAGE.at(-1)}` === `${NEXT.PASSAGE[1]}`)
const apart = (L, gap) => L.every((a, i) => L.every((b, j) => j <= i || a.f !== b.f || a.x1 + gap <= b.x0 || b.x1 + gap <= a.x0))
ok('its openings stand apart', apart(K.ground, 0.8) && apart(K.windows, 0.6)); ok('and within the wall', [...K.ground, ...K.windows].every(h => h.x0 > 0.3 && h.x1 < K.END - 0.3))
ok('storeys do not run into each other', K.windows.every(w => w.y1 < [K.Y.f3, K.Y.f4, K.Y.cornice][w.f - 2] - 0.3))
ok('a door to every balcony, and none into the air', K.balconies.every(b => K.windows.some(w => w.door && w.i === b.i && w.f === b.f)) && K.windows.filter(w => w.door).length === K.balconies.length)
ok('balconies keep to their wall and to themselves', K.balconies.every((b, i) => b.d - b.w / 2 > 0.1 && b.d + b.w / 2 < K.END - 0.1 && K.balconies.every((c, j) => j <= i || c.f !== b.f || Math.abs(c.d - b.d) > (b.w + c.w) / 2)))
ok('the shops along the back follow each other from end to end', K.ALONG.every((a, i) => a[1] > a[0] && (!i || a[0] === K.ALONG[i - 1][1])) && Math.abs(K.ALONG[0][0] - K.SIDE[0]) < 0.4 && Math.abs(K.ALONG.at(-1)[1] - K.SIDE[1]) < 0.4)
const low = K.opened(plan), cut = area(plan) - area(low), hall = area([...K.PASSAGE, K.WALLS[0][1]])
ok(`the passage alone is cut out (${cut.toFixed(1)} of ${hall.toFixed(1)} m²)`, Math.abs(cut - hall) < 2); ok('turned the other way, the same', Math.abs(area(K.opened([...plan].reverse())) - area(low)) < 0.1); ok('another plan is left alone', K.opened([[0, 0], [9, 0], [9, 9], [0, 9]]) === null)
const S = [...K.solids(), ...NEXT.solids()], city = read(); prepare(city, [], { relief: true }); const R = city.filter(b => !(b.mh > 4)).map(b => b.r.map(toLocal)), clear = p => !R.some(r => inside(p, r)) && !S.some(([P]) => inside(p, P))
const way = P => P.slice(1).every((b, i) => Array.from({ length: 80 }, (_, k) => P[i].map((v, j) => v + (b[j] - v) * k / 79)).every(clear)), mid = d => K.place(0, d, -1.6)
for (const h of K.ground) ok(`in from the lane at ${h.d}`, way([K.place(0, h.d, 1.5), mid(h.d)]))
ok('all along behind the arches', way([mid(1), mid(23)])); ok('and on into the house of scrolls, out on Rəsul Rza', way([mid(20), K.place(0, 23.7, -2.6), NEXT.place(0, 2, -2.6), NEXT.place(1, NEXT.LEN[1] / 2, -2.6), NEXT.place(2, 1.5, -1.6), NEXT.place(2, 1.5, 1.5)]))
ok('to the door of the restaurant, between its tables', way([mid(6.1), K.place(0, 6.1, -4.6)])); ok('and of the shop', way([mid(19.5), K.place(0, 19.5, -4.6)]))
ok('but not through piers or tables', !clear(K.place(0, 4.3, 0)) && K.TABLES.every(t => !clear(K.place(0, t.x, t.z))))
ok('the stairs rise in steps one can take', K.STEPS.every((s, i) => s.top - (i ? K.STEPS[i - 1].top : 0.06) < 0.2 && (!i || s.z1 < K.STEPS[i - 1].z1)))
ok('tables stand on their carpets', K.TABLES.every(t => K.RUGS.some(([a, b, c, d]) => t.x > a && t.x < b && t.z > c && t.z < d)))
ok('the city knows of them all', solids().filter(s => K.solids().some(([P]) => P[0][0] === s.P[0][0] && P[0][1] === s.P[0][1])).length === K.solids().length)
ok('the passage is paved', [1, 8, 16, 23].every(d => inside(mid(d), PAVED)))
ok('nizamiCore.mjs lists its openings', HOUSES.find(H => H.relief === 'passage').walls[0].bays.length === K.ground.length)
{ const src = readFileSync(new URL('../src/passageHall.mjs', import.meta.url), 'utf8'), known = src.match(/HALL_NAMES = (\[.*\])/)[1].replace(/'/g, '"'), names = JSON.parse(known).map(n => n.join('|')), used = [...src.matchAll(/'([^']+)', '(gilded|ink|bare)'\)/g)].map(m => `${m[1]}|${m[2]}`); ok('every lettering in the passage is drawn beforehand', used.length > 7 && used.every(n => names.includes(n))) }
const phones = read(); prepare(phones, []); ok('on phones it stays whole', phones.some(b => !b.mh && inside(at, b.r.map(toLocal)) && Math.abs(area(b.r.slice(0, -1).map(toLocal)) - area(plan)) < 0.1))
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0)
