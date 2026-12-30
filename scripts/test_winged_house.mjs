// Checks the house with the harpies and the press kiosk on Rəsul Rza (src/wingedHouseCore.mjs): node scripts/test_winged_house.mjs
import fs from 'node:fs'
import * as K from '../src/wingedHouseCore.mjs'
import * as X from '../src/xaqaniCore.mjs'
import * as N from '../src/nizamiCore.mjs'
let bad = 0
const ok = (what, pass, got = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', what, pass ? '' : JSON.stringify(got)) }
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), H = N.HOUSES.find(h => h.relief === 'winged'), read = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)))
const local = b => b.r.slice(0, -1).map(N.toLocal), near = b => Math.abs(b.r[0][0] - 49.8395) < 0.003 && Math.abs(b.r[0][1] - 40.3726) < 0.002, house = B => B.find(b => near(b) && N.inside(H.at, local(b))), area = P => Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0) / 2)
const plain = read('buildings.json').buildings, ring = local(house(plain))
ok('its walls end where the map has corners', K.WALLS.flat().every(p => ring.some(q => far(p, q) < 0.2)))
ok('and are the walls the shops are listed on', H.walls.every((w, i) => far(w.a, K.WALLS[i][0]) < 1e-6 && far(w.b, K.WALLS[i][1]) < 1e-6))
{ let off = 0, inn = 0; for (let x = 0.1; x < K.END; x += 0.1) { const b = K.bend(x); off = Math.max(off, N.edgeDist(b.p, ring)); if (N.inside([b.p[0] + b.n[0] * 0.3, b.p[1] + b.n[1] * 0.3], ring)) inn++ } ok('the front follows them and faces the street', off < 0.25 && !inn, [off, inn]) }
const apart = (L, gap) => L.every((o, i) => !i || o.x0 - L[i - 1].x1 > gap)
ok('there is wall between the arches', apart(K.ground, 0.5) && K.ground[0].x0 > 0.4 && K.ground.at(-1).x1 < K.END - 0.4, K.ground.map(h => [h.x0, h.x1]))
ok('and between the windows of each storey', [2, 3].every(f => apart(K.windows.filter(w => w.f === f), 0.4)))
ok('no opening runs over a corner', [...K.ground, ...K.windows].every(o => [K.on(1, 0), K.on(2, 0)].every(c => c < o.x0 - 0.2 || c > o.x1 + 0.2)))
ok('every balcony has a door and every door a balcony', K.balconies.every(b => K.windows.some(w => w.door && w.f === b.f && Math.abs(w.x - b.x) < b.w / 2)) && K.windows.filter(w => w.door).every(w => K.balconies.some(b => b.f === w.f && w.x0 > b.x - b.w / 2 && w.x1 < b.x + b.w / 2)))
ok('the harpies perch beside the door, under the balcony', K.FIGURES.every(x => { const d = K.ground.find(h => h.kind === 'corner'), b = K.balconies.find(b => b.side === 1 && b.f === 2); return (x + 0.35 < d.x0 || x - 0.35 > d.x1) && Math.abs(x - b.x) + 0.3 < b.w / 2 }))
ok('the storeys lie one over the other', K.Y.arch < K.Y.frieze && K.Y.frieze < K.Y.ledge && K.windows.every(w => w.f === 2 ? w.y0 > K.Y.ledge && w.y1 < K.Y.f3 - 0.6 : w.y0 > K.Y.f3 && w.y1 < K.Y.cornice - 0.8))
const open = read('buildings.json').buildings, whole = read('buildings.json').buildings; N.prepare(open, [], { relief: true }); N.prepare(whole, []); const parts = open.filter(b => near(b) && b.h < 6 && local(b).some(q => K.WALLS[0].some(w => far(q, w) < 0.1) || far(q, K.PASSAGE[1]) < 0.1) && !b.mh).map(local), cut = parts.find(r => r.some(q => far(q, K.PASSAGE[1]) < 0.1)), blocked = p => parts.some(r => N.inside(p, r))
{
	const Y = K.YARD.cut, want = area([...K.PASSAGE, K.WALLS[2][1], K.WALLS[1][1], K.WALLS[1][0]]) + area([K.place(0, Y.near, 0), K.place(0, Y.near, -Y.deep[0]), K.place(0, Y.far, -Y.deep[1]), K.place(0, Y.far, 0)]); const got = area(ring) - parts.reduce((s, r) => s + area(r), 0); ok('the passage and the archway are cut out of the ground floor', parts.length === 2 && Math.abs(got - want) < 1, [parts.length, got, want])
	const crosses = (a, b, c, d) => { const s = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return s(a, b, c) !== s(a, b, d) && s(c, d, a) !== s(c, d, b) }, n = cut.length
	ok('and its outline does not cross itself', !cut.some((a, i) => cut.some((c, k) => k > i + 1 && (k + 1) % n !== i && crosses(a, cut[(i + 1) % n], c, cut[(k + 1) % n]))))
	ok('every arch on the lane opens onto it', K.ground.filter(h => h.side === 2).every(h => h.d + (h.x1 - h.x0) / 2 < K.LOGGIA.d1)); ok('Entrée is no deeper than its window is wide, wall to wall', K.STAIRS.d1 - K.FROM < 3.4 && K.FROM < K.ground.find(h => h.kind === 'shop').d - 1.05); ok('turned the other way round it is cut alike', Math.abs(K.opened([...ring].reverse()).reduce((s, r) => s + area(r), 0) - parts.reduce((s, r) => s + area(r), 0)) < 1e-6); ok('the storeys over it are whole', house(open).mh > 4 && Math.abs(area(local(house(open))) - area(ring)) < 0.01); ok('phones keep the whole plan', Math.abs(area(local(house(whole))) - area(ring)) < 0.01); ok('the roof stays under the top of the front', house(open).h < K.Y.top)
}
{ // the passage: in at the corner, at the arch beside it, at the lane's, and round from one to the other
	const S = K.solids(), free = p => !S.some(([P]) => N.inside(p, P)) && !blocked(p), way = K.ground.find(h => h.kind === 'way'), L0 = K.LEN[0], mid = K.LEN[1] / 2
	ok('one walks in at the corner', [1, 0.5, 0, -0.6, -1.2].every(z => free(K.place(1, mid, z)))); ok('and at the arch beside it', [1, 0.5, 0, -0.6, -1.2].every(z => free(K.place(0, L0 - way.d, z))))
	const round = [K.place(0, L0 - way.d, -1.2), K.place(1, mid, -2.5), K.place(2, 1.5, -4), K.place(2, 9, -7.5), K.place(2, 9, -1), K.place(2, 1.95, -1)]; ok('and across the whole hall, nothing in the way', round.slice(1).every((b, i) => Array.from({ length: 30 }, (_, k) => round[i].map((v, j) => v + (b[j] - v) * k / 29)).every(free)))
	const shop = K.ground.find(h => h.kind === 'shop'), yard = K.ground.filter(h => h.kind === 'yard'), Q = K.STAIRS; ok("Entrée's window comes after the way in, then one archway", yard.length === 1 && way.d < shop.d && shop.d < yard[0].d && K.ground.filter(h => !h.side).length === 3)
	ok('the stairs reach from the column before that window to the one after', Q.d0 > way.d + 0.63 && Q.d0 < shop.d - 1.05 && Q.d1 > shop.d + 1.05 && Q.d1 < yard[0].d - 1.05)
	ok('one walks through the archway into the yard', Array.from({ length: 38 }, (_, i) => K.place(0, L0 - yard[0].d + 0.35, 1 - i * 0.5)).every(p => free(p) && !plain.filter(near).some(b => { const P = local(b); return P.length !== ring.length && N.inside(p, P) })))
	const P = N.solids().filter(s => S.some(([q]) => q[0][0] === s.P[0][0] && q[0][1] === s.P[0][1])); ok('the city knows of it all', P.length === S.length)
	const kiosk = [K.kioskAt(-K.KIOSK.w / 2, 0), K.kioskAt(K.KIOSK.w / 2 + 0.5, 0)], gaps = [N.edgeDist(kiosk[1], ring), N.edgeDist(kiosk[0], local(plain.find(b => near(b) && N.inside([240, 142], local(b)))))].map(v => +v.toFixed(1)); ok(`as much room on either side of the kiosk (${gaps.join(' and ')} m)`, Math.min(...gaps) > 2.8 && Math.abs(gaps[0] - gaps[1]) < 0.6)
}
{ // the kiosk
	const Q = K.KIOSK, foot = N.solids().find(s => s.top === Q.top && far(s.P[0], K.kioskAt(-Q.w / 2, -Q.d / 2)) < 0.01); ok('the kiosk stops a walker', !!foot)
	ok('it stands on the paving, clear of every house', foot.P.every(p => N.inside(p, N.PAVED)) && plain.filter(near).every(b => { const P = local(b); return foot.P.every(p => !N.inside(p, P) && N.edgeDist(p, P) > 2) }), foot.P.map(p => N.edgeDist(p, ring)))
	ok('its front looks up the street to the crossing', far(K.kioskAt(0, 5), [201, 146]) < far(K.kioskAt(0, -5), [201, 146])); { const [a, b] = [K.kioskAt(0, 0), K.kioskAt(1, 0)], f = K.kioskAt(0, 1); ok('left and right as one faces it', (b[0] - a[0]) * (f[1] - a[1]) - (b[1] - a[1]) * (f[0] - a[0]) < 0) }
	const R = read('roads.json'), seg = R => R.paths.flatMap(w => { const P = w.p.map(N.toLocal); return P.slice(1).map((b, i) => [P[i], b]) }), hit = L => L.filter(([a, b]) => far(a, b) < 300 && Array.from({ length: 200 }, (_, i) => a.map((v, k) => v + (b[k] - v) * i / 199)).some(p => N.inside(p, foot.P) || N.edgeDist(p, foot.P) < 0.6))
	ok('the map leads a footpath through it', hit(seg(R)).length > 0); N.clearPaving(R); ok('which goes round it', hit(seg(R)).length === 0, hit(seg(R)))
	const by = seg(R).filter(([a, b]) => far(a, Q.at) < 40 && far(b, Q.at) < 40); ok('and through no wall', by.every(([a, b]) => Array.from({ length: 100 }, (_, i) => a.map((v, k) => v + (b[k] - v) * i / 99)).every(p => !N.inside(p, ring) && !N.inside(p, [X.A, X.B, X.C, X.D, [257.4, 167.5], [223.9, 156.4]]))))
}
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0)
