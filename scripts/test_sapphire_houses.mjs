// node scripts/test_sapphire_houses.mjs: the Sapphire City Hotel, its twin and the narrow house (src/sapphireHousesCore.mjs)
import { readFileSync } from 'node:fs'
import { HOTEL as H, TWIN as W, LINK as L, rails, solids as own } from '../src/sapphireHousesCore.mjs'
import { HOUSES, SEEN, PAVED, TERRACES, toLocal, inside, edgeDist, prepare, solids } from '../src/nizamiCore.mjs'
let bad = 0
const ok = (name, yes) => { console.log(yes ? 'ok  ' : 'FAIL', name); if (!yes) bad++ }
const read = () => JSON.parse(readFileSync(new URL('../data/buildings.json', import.meta.url))).buildings, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const plans = read(); prepare(plans, []); const plan = p => plans.find(b => inside(p, b.r.map(toLocal))).r.slice(0, -1).map(toLocal)
for (const [name, K, at, axes, storeys] of [['hotel', H, [137, 157], 4, [2, 3, 4]], ['its twin', W, [153.5, 165], 7, [2, 3, 4]], ['narrow house', L, [130, 152], 4, [3]]]) {
	const holes = [...K.ground, ...K.windows], P = plan(at)
	ok(`${name}: its front lies on the plan's`, [0.02, 0.5, 0.98].every(u => edgeDist(K.place(u * K.END, 0), P) < 0.3) && !inside(K.place(K.END / 2, 1), P))
	ok(`${name}: openings within the front, apart from each other`, holes.every(h => h.x0 > 0.25 && h.x1 < K.END - 0.25) && holes.every((a, i) => holes.every((b, j) => j <= i || a.x1 + 0.3 <= b.x0 || b.x1 + 0.3 <= a.x0 || a.y1 + 0.3 <= b.y0 || b.y1 + 0.3 <= a.y0)))
	ok(`${name}: ${axes} windows on a storey, inside it`, storeys.every(f => { const row = K.windows.filter(w => w.f === f), top = K.Y['f' + (f + 1)] ?? K.Y.cornice; return row.length === axes && row.every(w => w.y0 >= K.Y['f' + f] && w.y1 < top - 0.3) }))
	const wall = HOUSES.find(q => `${q.at}` === `${at}`).walls[0]; ok(`${name}: nizamiCore.mjs knows it`, wall.relief === 1 && `${[wall.a, wall.b]}` === `${K.WALL}`)
	for (const relief of [true, false]) { const F = []; prepare(read(), F, { relief }); const r = F.find(f => far(toLocal(f.at), at) < 0.1).faces[0].rows.join(''); ok(`${name}: ${relief ? 'plain windows give way to the relief' : 'on phones they stay'}`, relief ? /^\.+$/.test(r) : /[rf]/.test(r)) }
}
for (const [name, K] of [['hotel', H], ['its twin', W]]) ok(`${name}: a glass door gives on to every balcony`, K.balconies.every(b => K.windows.some(w => w.f === b.f && w.door && w.x0 > b.x0 && w.x1 < b.x1)) && K.windows.filter(w => w.door).every(w => K.balconies.some(b => b.f === w.f && w.x > b.x0 && w.x < b.x1)))
ok('the twin is the same on both sides of its middle', W.AXES.every((x, i) => Math.abs(x + W.AXES[6 - i] - W.END) < 1e-9) && W.balconies.every(b => W.balconies.some(c => c.f === b.f && c.i === 6 - b.i)))
ok('its awnings hang under the beam, apart, clear of heads', W.AWN.y1 < W.Y.beam && W.AWN.y0 - 0.3 > 2.2 && W.AWNINGS[0][1] < W.AWNINGS[1][0] && W.AWNINGS.every(([a, b]) => a > 0 && b < W.AXES[6] - 0.65))
ok('the canopy covers the middle doorway, under the long balcony', H.CANOPY.y0 > H.ground[1].y1 && H.CANOPY.y1 + 0.18 < H.Y.f2 && H.CANOPY.x - H.CANOPY.w / 2 < H.ground[1].x0 && H.CANOPY.x + H.CANOPY.w / 2 > H.ground[1].x1)
ok('the bay hangs between the outer windows, over the terrace roof', L.windows.filter(w => w.f === 2).every(w => w.x1 < L.BAY.x0 || w.x0 > L.BAY.x1) && L.BAY.y0 - 0.16 > L.CAFE.top + 0.16 && L.BAY.y1 < L.Y.f3)
ok('both glass doors of the third storey open on to it', L.windows.filter(w => w.door).length === 2 && L.windows.filter(w => w.door).every(w => w.x0 > L.BAY.x0 && w.x1 < L.BAY.x1))
const of = K => TERRACES.filter(t => far(t.a, K.WALL[0]) + far(t.b, K.WALL[1]) < 0.1), C = L.CAFE, T = of(L), A = of(W)
ok("the café's planters leave its way in free", T.length === 2 && T.every(t => t.own) && T.every(t => t.to <= C.door[0] || t.from >= C.door[1]) && T.every(t => t.depth > C.out && t.from >= C.x0 && t.to <= C.x1))
ok("the restaurant's tables stand under its awnings, off the door with the number and the steps", A.length === 1 && A[0].own === 1 && A[0].from > W.ground[2].x1 && A[0].to < W.ground[6].x0 && A[0].from >= W.AWNINGS[0][0] && A[0].to <= W.AWNINGS[1][1])
const S = solids(), free = p => !S.some(s => inside(p, s.P)), mid = (C.door[0] + C.door[1]) / 2
ok('one bumps into its rails', own().length === rails().length && rails().every(([p, q]) => !free(L.place((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)))); ok('and walks in between them to the middle arch', [5.5, 4.4, C.out, 3, 1.5].every(z => free(L.place(mid, z))) && mid > L.ground[1].x0 && mid < L.ground[1].x1 && L.ground[1].door)
ok('the hotel doors are free, on paving', H.ground.every(h => [0.5, 1.5, 3].every(z => free(H.place(h.x, z)))) && [2, 8, 15].every(u => inside(H.place(u, 2), PAVED)))
ok('its names are on the list of places', ['Sapphire City Hotel', 'Abrau-Durso', 'Özsüt'].every(n => SEEN.includes(n)))
const src = readFileSync(new URL('../src/sapphireHouses.mjs', import.meta.url), 'utf8'); ok('every lettering is drawn beforehand', [...src.matchAll(/sign\([^\n]*?'([A-ZÖÜ0-9 -]+)', '(\w+)'\)/g)].map(m => `['${m[1]}', '${m[2]}']`).every((u, i, A) => A.length > 1 && src.match(/SAPPHIRE_NAMES = (.*)/)[1].includes(u)))
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0)
