// Checks the Nizami crossing (src/nizamiCore.mjs): node scripts/test_nizami.mjs
import fs from 'node:fs'
import * as N from '../src/nizamiCore.mjs'
let bad = 0
const ok = (what, pass, got = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', what, pass ? '' : JSON.stringify(got)) }
const read = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)))
const B = read('buildings.json').buildings, count = B.length, fronts = []
const before = B.map(b => b.r.slice(0, -1).map(N.toLocal))
ok('all five houses are on the map', N.prepare(B, fronts) === 5 && fronts.length === 5)
ok('the arcade house has a ground floor of its own', B.length === count + 1)
const area = P => Math.abs(P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0) / 2)
const low = B[count].r.slice(0, -1).map(N.toLocal), whole = before[B.findIndex(b => b.mh === N.GH && b.ph)]
ok('with the arcade and bakery cut out of it', area(whole) - area(low) > 170 && area(whole) - area(low) < 260, [area(whole), area(low)])
ok('and inside its outline', low.every(p => N.inside(p, whole) || N.edgeDist(p, whole) < 0.3), low.filter(p => !N.inside(p, whole) && N.edgeDist(p, whole) >= 0.3))
for (const H of N.HOUSES) for (const w of H.walls) {
	const P = before.find(P => N.inside(H.at, P)), at = t => [w.a[0] + (w.b[0] - w.a[0]) * t, w.a[1] + (w.b[1] - w.a[1]) * t], L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), n = [(w.b[1] - w.a[1]) / L, -(w.b[0] - w.a[0]) / L]
	const off = Math.max(...[0.05, 0.3, 0.5, 0.7, 0.95].map(t => N.edgeDist(at(t), P)))
	ok(`front at ${w.a} lies on its house's wall`, off < 0.35, off)
	const q = at(0.5); ok('  and faces out', !N.inside([q[0] + n[0], q[1] + n[1]], P)); ok('  with bays of 3 to 6 m', L / w.bays.length > 3 && L / w.bays.length < 6, L / w.bays.length)
	ok('  nothing built before it', ![0.1, 0.35, 0.6, 0.9].some(t => { const c = at(t), s = [c[0] + n[0] * 1.5, c[1] + n[1] * 1.5]; return before.some(P => Math.hypot(P[0][0] - s[0], P[0][1] - s[1]) < 90 && N.inside(s, P)) }))
}
// a walker of 0.35 m gets from the street through an arch and the door to the counter
const S = N.solids(), house = [...before.filter(P => Math.hypot(P[0][0] - 180, P[0][1] - 200) < 90 && P !== whole), low], hit = p => S.some(s => s.bottom < 1 && s.top > 0.3 && (N.inside(p, s.P) || N.edgeDist(p, s.P) < 0.35)) || house.some(P => N.inside(p, P) || N.edgeDist(p, P) < 0.35)
const reach = (from, to) => { const key = p => p.map(v => Math.round(v * 4)).join(), seen = new Set([key(from)]), q = [from]; while (q.length && seen.size < 60000) { const p = q.shift(); if (Math.hypot(p[0] - to[0], p[1] - to[1]) < 0.4) return true; for (const [x, y] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) { const r = [p[0] + x, p[1] + y]; if (Math.hypot(r[0] - 183, r[1] - 200) > 30 || seen.has(key(r)) || hit(r)) continue; seen.add(key(r)); q.push(r) } } return false }
ok('one can walk from the street into the bakery', reach([176, 192], N.uv(4.6, 8.6)))
ok('and along the arcade', reach([176, 192], N.uv(27, 2.5)))
ok('but not through its walls', !reach([176, 192], N.uv(12, 9)))
ok('street furniture stands clear of the houses', N.street().every(s => !house.some(P => N.inside(s.p, P) || N.edgeDist(s.p, P) < 1)), N.street().filter(s => house.some(P => N.inside(s.p, P) || N.edgeDist(s.p, P) < 1)))
ok('and on the paving', N.street().every(s => N.inside(s.p, N.PAVED)), N.street().filter(s => !N.inside(s.p, N.PAVED)))
ok('the paving keeps out of the houses', !before.some(P => Math.hypot(P[0][0] - 180, P[0][1] - 190) < 120 && N.PAVED.some(p => N.inside(p, P) && N.edgeDist(p, P) > 0.5)))
const places = fs.readFileSync(new URL('./nizami_places.csv', import.meta.url), 'utf8'), names = new Set(N.HOUSES.flatMap(H => H.walls.flatMap(w => w.bays.map(b => b.name).filter(Boolean))))
ok('every named shop is on the list of places', [...names].every(n => ['Aptek', 'Restoran', 'Kitab', 'Gül'].includes(n) || places.toLowerCase().includes(n.toLowerCase().replace('optik', 'optika'))), [...names])
console.log(bad ? `${bad} failed` : 'all passed', { shops: names.size, furniture: N.street().length })
process.exit(bad ? 1 : 0)
