// node scripts/test_mado_house.mjs: the last three fronts on the lane to Fountains Square: the four-storey house over the café
// Mado and the narrow one beside it (src/madoHouseCore.mjs), the café on the corner (src/cornerCafeCore.mjs)
import { readFileSync } from 'node:fs'
import * as K from '../src/madoHouseCore.mjs'
import * as C from '../src/cornerCafeCore.mjs'
import * as NEXT from '../src/passageHouseCore.mjs'
import { HOUSES, SEEN, toLocal, inside, edgeDist, prepare, PAVED, solids } from '../src/nizamiCore.mjs'

let bad = 0
const ok = (name, yes) => { console.log(yes ? 'ok  ' : 'FAIL', name); if (!yes) bad++ }
const area = R => Math.abs(R.reduce((s, p, i) => { const q = R[(i + 1) % R.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)) / 2, ring = b => b.r.slice(0, -1).map(toLocal)
const read = () => JSON.parse(readFileSync(new URL('../data/buildings.json', import.meta.url))).buildings
const city = read(), find = p => ring(city.find(b => inside(p, b.r.map(toLocal)))), big = find([146, 140]), slim = find([154, 142]), cafe = find([119, 141])
ok("the fronts lie on the plan's", K.WALLS.every((w, k) => [0.02, 0.5, 0.98].every(u => edgeDist(w[0].map((v, i) => v + (w[1][i] - v) * u), k < 2 ? big : slim) < 0.35)) && C.WALLS[0].every(p => edgeDist(p, cafe) < 0.3))
ok('and join the house over the passage', `${K.WALLS[2][1]}` === `${NEXT.WALLS[0][0]}` && Math.hypot(...K.PASSAGE.at(-1).map((v, i) => v - NEXT.PASSAGE[1][i])) < 1e-6)
const apart = (L, gap) => L.every((a, i) => L.every((b, j) => j <= i || a.f !== b.f || a.x1 + gap <= b.x0 || b.x1 + gap <= a.x0))
ok('openings stand apart', apart(K.ground, 0.7) && apart(K.windows, 0.6) && apart(C.ground, 0.9) && apart([...C.windows, C.NICHE], 0.4)); ok('and within their walls', K.windows.every(w => w.d > 1 && w.d < K.LEN[w.side] - 1) && K.ground.every(h => h.d - h.w / 2 > 0.4 && h.d + h.w / 2 < K.LEN[h.side] - 0.4) && [...C.ground, ...C.windows, C.NICHE].every(h => h.x0 > 0.3 && h.x1 < C.END - 0.3))
ok('storeys do not run into each other', K.windows.every(w => w.y1 < [K.Y.f3, K.Y.f4, K.Y.cornice][w.f - 2] - 0.3) && C.ground.every(h => h.y1 < C.Y.ledge - 0.4) && C.windows.every(w => w.y0 > C.Y.f2 && w.y1 < C.Y.cornice))
ok('a door to every balcony, and none into the air', K.balconies.every(b => K.windows.some(w => w.door && w.side === b.side && w.i === b.i && w.f === b.f)) && K.windows.filter(w => w.door).length === K.balconies.length)
ok('balconies keep to their wall', K.balconies.every(b => b.d - b.w / 2 > 0.3 && b.d + b.w / 2 < K.LEN[b.side] - 0.3)); ok("the brackets of the lowest one miss the arches under it", (b => K.ground.every(h => h.side !== b.side || [-1, 1].every(s => { const x = b.d + s * (b.w / 2 - 0.5); return x + 0.16 < h.d - h.w / 2 || x - 0.16 > h.d + h.w / 2 })))(K.balconies.find(b => b.f === 2)))
ok("the café's piers stand between its openings", C.PIERS.every(([a, b]) => [...C.ground, ...C.windows, C.NICHE].every(h => h.x1 <= a + 0.02 || h.x0 >= b - 0.02)))
ok('the shops along the back follow each other from end to end', K.ALONG.every((a, i) => a[1] > a[0] && (!i || a[0] === K.ALONG[i - 1][1])) && Math.abs(K.ALONG[0][0] - K.WEST) < 0.1 && Math.abs(K.ALONG.at(-1)[1] - K.EAST) < 0.4)
// ---- the plan: one house becomes two, the passage is cut out of both on the lane
const two = K.split([...big, big[0]]); ok('the plan falls in two without loss', two && Math.abs(area(two[0]) + area(two[1]) - area(big)) < 1); ok('another plan is left alone', K.split(cafe) === null && K.opened(cafe) === null)
const cut = area(two[1]) - area(K.opened(two[1])) + area(slim) - area(K.opened(slim)), room = area([...K.PASSAGE, K.WALLS[2][1]])
ok(`the passage alone is cut out (${cut.toFixed(1)} of ${room.toFixed(1)} m²)`, Math.abs(cut - room) < 2.5); ok('turned the other way, the same', Math.abs(area(K.opened([...slim].reverse())) - area(K.opened(slim))) < 0.1 && Math.abs(area(K.split([...big].reverse())[1]) - area(two[1])) < 0.1)
const relief = read(), phones = read(), n = city.length; prepare(relief, [], { relief: true }); prepare(phones, [])
const at = (B, p) => B.filter(b => inside(p, b.r.map(toLocal))); ok('the wing on Nizami stays lower than the house on the lane', [relief, phones].every(B => at(B, [126.5, 156]).some(b => b.h === 12) && at(B, [146, 140]).some(b => b.h === 17.6)))
ok('on phones the houses stay closed', phones.length > n && at(phones, K.hall(8, -2)).some(b => !b.mh)); ok('else one walks in under them', !at(relief, K.hall(8, -2)).some(b => !(b.mh > 4)))
// ---- on foot
const S = [...K.solids(), ...NEXT.solids()], R = relief.filter(b => !(b.mh > 4)).map(b => b.r.map(toLocal)).filter(r => Math.hypot(r[0][0] - 150, r[0][1] - 125) < 120), clear = p => !R.some(r => inside(p, r)) && !S.some(([P]) => inside(p, P))
const way = P => P.slice(1).every((b, i) => Array.from({ length: 80 }, (_, k) => P[i].map((v, j) => v + (b[j] - v) * k / 79)).every(clear)), mid = x => K.hall(x, -1.7)
for (const h of K.ground) if (!h.rail) { const x = K.along(K.place(h.side, h.d, 0)); ok(`in from the lane at ${h.d}`, way([K.place(h.side, h.d, 1.4), mid(x)])) }
ok('the balustrade bars the first arch', !way([K.place(1, K.ground[0].d, 1.4), mid(2.7)]))
ok('all along behind the arches, through the portal into Passage 145', way([mid(1.5), mid(22), K.hall(23.2, -2.6), NEXT.place(0, 1.2, -2.6), NEXT.place(0, 3, -1.6)]))
ok("to the café's doors", K.ALONG.filter(a => a[2] === 'door').every(([a, b]) => way([mid((a + b) / 2), K.hall((a + b) / 2, -4.6)]))); ok('but not through piers, tables or tubs', !clear(K.place(1, 4.4, 0)) && K.TABLES.every(t => !clear(K.hall(t.x, t.z))) && K.TUBS.every(t => !clear(K.hall(...t))))
ok('the city knows of them all', solids().filter(s => K.solids().some(([P]) => P[0][0] === s.P[0][0] && P[0][1] === s.P[0][1])).length === K.solids().length)
ok('passage, lane and the way to the square are paved', [mid(2), mid(12), mid(23), C.place(0, 5, 2), C.place(0, 18, 2), K.place(1, 3, 3)].every(p => inside(p, PAVED))); ok('and the houses are not', ![[146, 140], [119, 141], [130, 152], [154, 142]].some(p => inside(p, PAVED)))
ok('nizamiCore.mjs knows the houses', HOUSES.filter(H => H.relief === 'mado').length === 2 && HOUSES.some(H => H.walls.some(w => w.relief && `${w.a}` === `${C.WALLS[0][0]}`)) && C.ground.every(h => !h.name || SEEN.includes(h.name)))
for (const [f, name] of [['madoHall', 'MADO_NAMES'], ['cornerCafe', 'CORNER_NAMES']]) { const src = readFileSync(new URL(`../src/${f}.mjs`, import.meta.url), 'utf8') + (f === 'madoHall' ? readFileSync(new URL('../src/madoHouse.mjs', import.meta.url), 'utf8') : ''), known = src.match(new RegExp(name + " = (\\[.*\\])"))[1], used = [...src.matchAll(/'([^']+)', '(mado|ink|gilded|chill|bare)'\)/g)].map(m => `['${m[1]}', '${m[2]}']`); ok(`every lettering of ${f}.mjs is drawn beforehand`, used.length > 1 && used.every(u => known.includes(u))) }
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0)
