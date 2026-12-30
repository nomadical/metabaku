// node scripts/test_sapphire_houses.mjs: the Sapphire City Hotel and the narrow house beside it (src/sapphireHousesCore.mjs)
import { readFileSync } from 'node:fs'
import { HOTEL as H, LINK as L, glass, solids as own } from '../src/sapphireHousesCore.mjs'
import { HOUSES, SEEN, PAVED, TERRACES, toLocal, inside, edgeDist, prepare, solids } from '../src/nizamiCore.mjs'
let bad = 0
const ok = (name, yes) => { console.log(yes ? 'ok  ' : 'FAIL', name); if (!yes) bad++ }
const read = () => JSON.parse(readFileSync(new URL('../data/buildings.json', import.meta.url))).buildings, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const plans = read(); prepare(plans, []); const plan = p => plans.find(b => inside(p, b.r.map(toLocal))).r.slice(0, -1).map(toLocal)
for (const [name, K, at, axes, storeys] of [['hotel', H, [137, 157], 4, [2, 3, 4]], ['narrow house', L, [130, 152], 4, [3]]]) {
	const holes = [...K.ground, ...K.windows], P = plan(at)
	ok(`${name}: its front lies on the plan's`, [0.02, 0.5, 0.98].every(u => edgeDist(K.place(u * K.END, 0), P) < 0.3) && !inside(K.place(K.END / 2, 1), P))
	ok(`${name}: openings within the front, apart from each other`, holes.every(h => h.x0 > 0.25 && h.x1 < K.END - 0.25) && holes.every((a, i) => holes.every((b, j) => j <= i || a.x1 + 0.3 <= b.x0 || b.x1 + 0.3 <= a.x0 || a.y1 + 0.3 <= b.y0 || b.y1 + 0.3 <= a.y0)))
	ok(`${name}: ${axes} windows on a storey, inside it`, storeys.every(f => { const W = K.windows.filter(w => w.f === f), top = K.Y['f' + (f + 1)] ?? K.Y.cornice; return W.length === axes && W.every(w => w.y0 >= K.Y['f' + f] && w.y1 < top - 0.3) }))
	const W = HOUSES.find(q => `${q.at}` === `${at}`).walls[0]; ok(`${name}: nizamiCore.mjs knows it`, W.relief === 1 && `${[W.a, W.b]}` === `${K.WALL}`)
	for (const relief of [true, false]) { const F = []; prepare(read(), F, { relief }); const r = F.find(f => far(toLocal(f.at), at) < 0.1).faces[0].rows.join(''); ok(`${name}: ${relief ? 'plain windows give way to the relief' : 'on phones they stay'}`, relief ? /^\.+$/.test(r) : /[rf]/.test(r)) }
}
ok('a glass door gives on to every balcony of the hotel', H.balconies.every(b => H.windows.some(w => w.f === b.f && w.door && w.x0 > b.x0 && w.x1 < b.x1)) && H.windows.filter(w => w.door).every(w => H.balconies.some(b => b.f === w.f && w.x > b.x0 && w.x < b.x1)))
ok('the canopy covers the middle doorway, under the long balcony', H.CANOPY.y0 > H.ground[1].y1 && H.CANOPY.y1 + 0.18 < H.Y.f2 && H.CANOPY.x - H.CANOPY.w / 2 < H.ground[1].x0 && H.CANOPY.x + H.CANOPY.w / 2 > H.ground[1].x1)
ok('the bay hangs between the outer windows, over the glass house', L.windows.filter(w => w.f === 2).every(w => w.x1 < L.BAY.x0 || w.x0 > L.BAY.x1) && L.BAY.y0 - 0.16 > L.CAFE.top + 0.24 && L.BAY.y1 < L.Y.f3)
ok('both glass doors of the third storey open on to it', L.windows.filter(w => w.door).length === 2 && L.windows.filter(w => w.door).every(w => w.x0 > L.BAY.x0 && w.x1 < L.BAY.x1))
const T = TERRACES.filter(t => t.glazed), C = L.CAFE; ok("the café's planters leave its door free", T.length === 2 && T.every(t => t.to <= C.door[0] || t.from >= C.door[1]) && T.every(t => t.depth > C.out && t.from >= C.x0 && t.to <= C.x1))
const S = solids(), free = p => !S.some(s => inside(p, s.P)), mid = (C.door[0] + C.door[1]) / 2
ok('one bumps into its glass', own().length === glass().length && glass().every(([p, q]) => !free(L.place((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)))); ok('and walks in by the door', [5.5, 4.4, C.out, 3, 1.5].every(z => free(L.place(mid, z))))
ok('the hotel doors are free, on paving', H.ground.every(h => [0.5, 1.5, 3].every(z => free(H.place(h.x, z)))) && [2, 8, 15].every(u => inside(H.place(u, 2), PAVED)))
ok('its names are on the list of places', ['Sapphire City Hotel', 'Casual Brasserie'].every(n => SEEN.includes(n)))
const src = readFileSync(new URL('../src/sapphireHouses.mjs', import.meta.url), 'utf8'); ok('every lettering is drawn beforehand', [...src.matchAll(/sign\([^\n]*?'([A-Z ]+)', '(\w+)'\)/g)].map(m => `['${m[1]}', '${m[2]}']`).every((u, i, A) => A.length > 1 && src.match(/SAPPHIRE_NAMES = (.*)/)[1].includes(u)))
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0)
