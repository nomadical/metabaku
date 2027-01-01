// Checks the Nizami crossing (src/nizamiCore.mjs): node scripts/test_nizami.mjs
import { PASSAGE } from '../src/wingedHouseCore.mjs?v=3'
import { PASSAGE as THROUGH } from '../src/scrollHouseCore.mjs?v=2'
import { PASSAGE as BEHIND } from '../src/passageHouseCore.mjs?v=2'
import { PASSAGE as MADO } from '../src/madoHouseCore.mjs?v=2'
import { PASSAGE as ONWARD } from '../src/laneHousesCore.mjs?v=3'
import fs from 'node:fs'
import * as N from '../src/nizamiCore.mjs'
let bad = 0
const ok = (what, pass, got = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', what, pass ? '' : JSON.stringify(got)) }
const read = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)))
const B = read('buildings.json').buildings, count = B.length + 1, fronts = [] // the first one added is the taller part of the house on the lane
const before = B.map(b => b.r.slice(0, -1).map(N.toLocal))
const found = N.prepare(B, fronts), laid = N.HOUSES.filter(H => !H.keep).length
ok('all the houses and the mall are on the map', found === N.HOUSES.length + 1 && fronts.length === laid, [found, fronts.length])
ok('the arcade house and the mall have ground floors of their own', B.length === count + 5)
const area = P => Math.abs(P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0) / 2)
const low = B[count].r.slice(0, -1).map(N.toLocal), whole = before.find(P => N.inside(N.HOUSES.find(H => H.arcade).at, P))
ok('with the arcade and bakery cut out of it', area(whole) - area(low) > 170 && area(whole) - area(low) < 260, [area(whole), area(low)])
ok('and inside its outline', low.every(p => N.inside(p, whole) || N.edgeDist(p, whole) < 0.3), low.filter(p => !N.inside(p, whole) && N.edgeDist(p, whole) >= 0.3))
for (const H of [...N.HOUSES, N.MALL]) for (const w of H.walls) {
	const P = before.find(P => N.inside(H.at, P)), at = t => [w.a[0] + (w.b[0] - w.a[0]) * t, w.a[1] + (w.b[1] - w.a[1]) * t], L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), n = [(w.b[1] - w.a[1]) / L, -(w.b[0] - w.a[0]) / L]
	const off = Math.max(...[0.05, 0.3, 0.5, 0.7, 0.95].map(t => N.edgeDist(at(t), P)))
	ok(`front at ${w.a} lies on its house's wall`, off < 0.35, off)
	const q = at(0.5); ok('  and faces out', !N.inside([q[0] + n[0], q[1] + n[1]], P)); ok('  with bays of 3 to 6 m', L / w.bays.length > 3 && L / w.bays.length < 7, L / w.bays.length)
	ok('  nothing built before it', ![0.1, 0.35, 0.6, 0.9].some(t => { const c = at(t), s = [c[0] + n[0] * 1.5, c[1] + n[1] * 1.5]; return before.some(P => Math.hypot(P[0][0] - s[0], P[0][1] - s[1]) < 90 && N.inside(s, P)) }))
}
// a walker of 0.35 m gets from the street through an arch and the door to the counter
const S = N.solids(), house = [...before.filter(P => Math.hypot(P[0][0] - 180, P[0][1] - 200) < 90 && P !== whole), low], hit = p => S.some(s => s.bottom < 1 && s.top > 0.3 && (N.inside(p, s.P) || N.edgeDist(p, s.P) < 0.35)) || house.some(P => N.inside(p, P) || N.edgeDist(p, P) < 0.35)
const reach = (from, to) => { const key = p => p.map(v => Math.round(v * 4)).join(), seen = new Set([key(from)]), q = [from]; while (q.length && seen.size < 60000) { const p = q.shift(); if (Math.hypot(p[0] - to[0], p[1] - to[1]) < 0.4) return true; for (const [x, y] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) { const r = [p[0] + x, p[1] + y]; if (Math.hypot(r[0] - 183, r[1] - 200) > 30 || seen.has(key(r)) || hit(r)) continue; seen.add(key(r)); q.push(r) } } return false }
ok('one can walk from the street into the bakery', reach([176, 192], N.uv(4.6, 8.6)))
ok('and along the arcade', reach([176, 192], N.uv(27, 2.5)))
ok('but not through its walls', !reach([176, 192], N.uv(12, 9)))
// the same walker goes on along the arcade to the open corner, and into Miniso up to its counter
{
	const long = N.HOUSES.find(H => H.long).at, mini = N.HOUSES.find(H => H.walls.some(w => w.bays.some(b => b.t === 'real'))).at, cut = B.slice(count).map(b => b.r.slice(0, -1).map(N.toLocal)), own = before.filter(P => N.inside(long, P) || N.inside(mini, P) || N.inside([381, 249], P) || P === whole)
	const near = [...before.filter(P => Math.hypot(P[0][0] - 240, P[0][1] - 215) < 130 && !own.includes(P)), ...cut], T = S.filter(s => s.bottom < 1 && s.top > 0.3), hits = p => T.some(s => N.inside(p, s.P) || N.edgeDist(p, s.P) < 0.3) || near.some(P => N.inside(p, P) || N.edgeDist(p, P) < 0.3)
	const walk = (from, to, reachOut) => { const key = p => p.map(v => Math.round(v * 5)).join(), seen = new Set([key(from)]), q = [from]; for (let i = 0; i < q.length && i < 60000; i++) { const p = q[i]; if (Math.hypot(p[0] - to[0], p[1] - to[1]) < 0.4) return true; for (const [x, y] of [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]]) { const r = [p[0] + x, p[1] + y]; if (reachOut(r) || seen.has(key(r)) || hits(r)) continue; seen.add(key(r)); q.push(r) } } return false }
	const [R0, R1] = [N.longUV(0, 0), N.longUV(1, 0)], v = p => -(p[0] - R0[0]) * (R1[1] - R0[1]) + (p[1] - R0[1]) * (R1[0] - R0[0]) // how far in from the street front
	ok('one can walk the whole arcade under both houses', walk(N.uv(20, 2.2), N.longUV(N.LONG.len + 1.5, 2.2), p => v(p) < 0.6 || v(p) > 4))
	const out = N.inMini(11.4, 2), off = p => Math.hypot(p[0] - out[0], p[1] - out[1]) > 13
	ok('and from the street to the counter in Miniso', walk(out, N.inMini(7, -7.4), off)); ok('but not into its walls', !walk(out, N.inMini(9.05, -6.6), off))
	const U = (x, z) => N.roomAt(N.URFA, x, z), away = p => Math.hypot(p[0] - U(7.3, 2)[0], p[1] - U(7.3, 2)[1]) > 13
	near.push(...before.filter(P => Math.hypot(P[0][0] - 380, P[0][1] - 250) < 60 && !N.inside([381, 249], P) && !near.includes(P)))
	ok('and into Urfa Sofrası up to its grill', walk(U(7.3, 2), U(9.6, -7.1), away)); ok('and between its tables', walk(U(7.3, 2), U(11.85, -3), away)); ok('but not behind the grill', !walk(U(7.3, 2), U(11.5, -8.9), away))
}
ok('street furniture stands clear of the houses', N.street().every(s => !house.some(P => N.inside(s.p, P) || N.edgeDist(s.p, P) < 1)), N.street().filter(s => house.some(P => N.inside(s.p, P) || N.edgeDist(s.p, P) < 1)))
ok('and on the paving', N.street().every(s => N.inside(s.p, N.PAVED)), N.street().filter(s => !N.inside(s.p, N.PAVED)))
ok('the paving keeps out of the houses, but for the open passage', !before.some(P => Math.hypot(P[0][0] - 250, P[0][1] - 200) < 250 && N.PAVED.some(p => ![...PASSAGE, ...ONWARD, ...THROUGH, ...BEHIND, ...MADO].some(q => q[0] === p[0] && q[1] === p[1]) && N.inside(p, P) && N.edgeDist(p, P) > 0.5)))
const walks = read('roads.json').paths.flatMap(w => { const P = w.p.map(N.toLocal); return P.slice(1).flatMap((b, i) => { const a = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return L > 400 ? [] : Array.from({ length: Math.ceil(L * 2) + 1 }, (_, k) => [a[0] + (b[0] - a[0]) * k / Math.ceil(L * 2), a[1] + (b[1] - a[1]) * k / Math.ceil(L * 2)]) }) }).filter(p => p[0] > 80 && p[0] < 425 && p[1] > 100 && p[1] < 300)
for (const t of N.TERRACES) { const P = N.planters(t); ok(`terrace at ${t.a} clear of the footpaths and houses`, !walks.some(p => N.inside(p, P) || N.edgeDist(p, P) < 0.5) && !before.some(H => P.some(p => N.inside(p, H)))) }
ok('no footpath through the lion fountain', !walks.some(p => Math.hypot(p[0] - N.LIONS.at[0], p[1] - N.LIONS.at[1]) < N.LIONS.r + 0.3))
ok('no lamp or bench in a terrace or on a footpath', N.street().every(s => !N.TERRACES.some(t => N.edgeDist(s.p, N.planters(t)) < s.r + 0.2) && !(s.k !== 'post' && walks.some(p => Math.hypot(p[0] - s.p[0], p[1] - s.p[1]) < 0.4))), N.street().filter(s => walks.some(p => Math.hypot(p[0] - s.p[0], p[1] - s.p[1]) < 0.4)))
{ // the terrace before the mall
	const T = N.TERRACE, near = (a, b) => Math.abs(a - b) < 1e-6, rise = (ds, u, step) => { let last = -0.25, worst = 0; for (const [a, b] of ds) { const t = N.terraceTop(N.onTerrace(a, b)) ?? -0.25; worst = Math.max(worst, t - last); last = t } return [worst, last] }
	const up = Array.from({ length: 60 }, (_, i) => [T.east + 1.5 - i * 0.05, 10]), [w1, l1] = rise(up); ok('the wide flight climbs in steps one can walk', w1 < 0.2 && near(l1, T.top), [w1, l1])
	for (const [a, b] of T.food.stairs) { const [w, l] = rise(Array.from({ length: 60 }, (_, i) => [(a + b) / 2, T.food.d + 1.5 - i * 0.04])); ok("McDonald's stairs climb in steps", w < 0.2 && near(l, T.top), [w, l]) }
	for (const [a, b] of T.shop.doors) { const [w, l] = rise(Array.from({ length: 40 }, (_, i) => [(a + b) / 2, 4 - i * 0.05]).map(q => q)); ok("Zara's steps", l === T.shop.top) }
	ok('uv and back', [[3, 4], [50, 9]].every(([u, d]) => { const q = N.terraceUV(N.onTerrace(u, d)); return near(q[0], u) && near(q[1], d) }))
	ok('nothing raised inside a house', N.terrace().every(([a, b, c, d]) => ![[a, d], [b, d]].some(q => B.some(h => !h.mh && N.inside(N.onTerrace(...q), h.r.map(N.toLocal))))))
	ok('no tree in the wall or on the steps', read('tree_inventory.json').trees.every(t => { if (!Number.isFinite(t[1])) return true; const [u, d] = N.terraceUV(N.offSteps(N.toLocal([t[1], t[2]]))); return !(u > -1 && u < 69 && d > -3 && d < 2.6) && !(u > T.east && u < T.east + 1.44 && d > T.d[0] && d < T.d[1]) }))
}
{ // the mall's two rooms: from the terrace through the doors to the counters, and nowhere through a wall
	const lowMall = B[count + 1].r.slice(0, -1).map(N.toLocal), R = N.ROOMS, mall = before.find(P => N.inside(N.MALL.at, P))
	ok('the rooms are cut out of the mall', Math.abs(area(mall) - area(lowMall) - 26.2 * 14 - 13.57 * 12.2 - 12.5 * 13 - 5.81 * 3.5) < 6, area(mall) - area(lowMall))
	const box = N.roomSolids().filter(s => s[4] > 1.45), known = new Map(), hits = p => { const k = p.map(v => Math.round(v * 5)).join(); if (!known.has(k)) known.set(k, stops(p)); return known.get(k) }, stops = p => { const q = N.onTerrace(...p); return box.some(([a, b, c, d]) => p[0] > a - 0.35 && p[0] < b + 0.35 && p[1] > c - 0.35 && p[1] < d + 0.35) || N.inside(q, lowMall) || N.edgeDist(q, lowMall) < 0.3 }
	const go = (from, to) => { const key = p => p.map(v => Math.round(v * 5)).join(), seen = new Set([key(from)]), q = [from]; for (let i = 0; i < q.length; i++) { const p = q[i]; if (Math.hypot(p[0] - to[0], p[1] - to[1]) < 0.3) return true; for (const [x, y] of [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]]) { const n = [p[0] + x, p[1] + y]; if (n[0] < -1 || n[0] > 69 || n[1] < -38 || n[1] > 6.5 || seen.has(key(n)) || hits(n)) continue; seen.add(key(n)); q.push(n) } } return false }
	ok("one can walk to McDonald's counter", go([57, 3], [59, -8.7])); ok('and to McCafé', go([57, 3], [65.4, -8.7])); ok("and to Zara's desk", go([24, 3], [27, -11])); ok("and to Zara's back wall", go([30, 3], [16, -12.5]))
	ok("to Bershka's desk", go([6, 3], [5.4, -10])); ok('through the planters and the gate to the revolving door', go([44, 6], [44.2, -1.7])); ok('and to a table there', go([44, 6], [42.9, 2]))
	ok('the mall\'s upper floors keep clear of the entrance', !N.inside(N.onTerrace(44.2, -2), before.length && B.find(b => b.mh === R.h).r.slice(0, -1).map(N.toLocal)))
	ok('but not into the rest of the mall', !go([30, 3], [47, -10]))
	const all = [...R.food.tables, ...R.food.kiosks]; ok('tables stand apart', all.every((a, i) => all.every((b, k) => i === k || Math.hypot(a[0] - b[0], a[1] - b[1]) > 1.05)))
}
{ const R = read('roads.json'), was = R.minor.map(w => w.p.length), n = N.clearPaving(R); ok('the side street stops at the paving', n > 0 && n < 6 && R.minor.every((w, i) => w.p.length > 1 && w.p.length <= was[i] && !w.p.some(p => { const q = N.toLocal(p); return Math.abs(q[0] - 378) < 30 && Math.abs(q[1] - 272) < 15 && N.inside(q, N.PAVED) && N.edgeDist(q, N.PAVED) > 0.1 })), n) }
const places = fs.readFileSync(new URL('./nizami_places.csv', import.meta.url), 'utf8'), names = new Set(N.HOUSES.flatMap(H => H.walls.flatMap(w => w.bays.map(b => b.name).filter(Boolean))))
ok('every named shop is on the list of places', [...names].every(n => ['Aptek', 'Restoran', 'Kitab', 'Gül', 'Kafe', ...N.SEEN].includes(n) || places.toLowerCase().includes(n.toLowerCase().replace('optik', 'optika'))), [...names])
console.log(bad ? `${bad} failed` : 'all passed', { shops: names.size, furniture: N.street().length })
process.exit(bad ? 1 : 0)
