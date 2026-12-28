// node scripts/test_embankment1898.mjs: nothing on the embankment of 1898 drives into anything (src/embankment1898Core.mjs)
import { readFileSync } from 'node:fs'
import { layOut, createStreet, at, round, LEN, LAMPS, TRACKS } from '../src/embankment1898Core.mjs'
const doc = JSON.parse(readFileSync(new URL('../data/baku1898.json', import.meta.url)))
const pairs = q => { const o = []; for (let i = 0; i < q.length; i += 2) o.push([q[i], q[i + 1]]); return o }
const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c }
const houses = doc.houses.map(h => pairs(h[1])).filter(P => P.some(([x, z]) => x > -1350 && x < -950 && z > 880 && z < 1380)), coast = pairs(doc.coast)
const built = (x, z) => houses.some(P => inside(x, z, P)), sea = (x, z) => inside(x, z, coast)
let bad = 0; const ok = (what, v, note = '') => { console.log((v ? 'ok   ' : 'FAIL ') + what, note); if (!v) bad++ }
const plan = layOut(built, sea), free = p => !built(p.x, p.z) && !sea(p.x, p.z)
for (const k of ['lamps', 'poles', 'trees', 'waiting']) ok(`${k} stand on the street, clear of houses and sea`, plan[k].length > 1 && plan[k].every(free), plan[k].length)
let rails = 0; for (let s = 5; s < LEN - 5; s++) for (const t of TRACKS) for (const e of [-1.2, 1.2]) { const [x, z] = at(s, t + e); if (!free({ x, z })) rails++ }
ok('the tram has room all along', !rails, rails)
const st = createStreet(plan); let hit = 0, wet = 0, off = 0, jump = 0, last = st.cabs.map(c => round(c.u))
for (let i = 0; i < 20 * 60 * 15; i++) {
	st.step(1 / 15)
	const now = st.cabs.map(c => round(c.u))
	now.forEach((a, k) => { if (!free({ x: a[0], z: a[1] })) wet++; if (Math.hypot(a[0] - last[k][0], a[1] - last[k][1]) > 0.6) jump++; now.forEach((b, j) => { if (j > k && Math.hypot(a[0] - b[0], a[1] - b[1]) < 5.5) hit++ }) }); last = now
	if (i % 30 === 0) for (const w of st.walkers) if (!free(st.walker(w))) off++
}
ok('20 minutes: no two cabs touch', !hit, hit); ok('cabs keep to the street', !wet, wet); ok('cabs never leap', !jump, jump); ok('people keep out of walls and the water', !off, off)
ok('everything still moves', st.cabs.every(c => c.went > 300) && st.trams.every(t => t.went > 300))
const c = st.cabs[0]; for (let i = 0; i < 300; i++) { const p = round(c.u + 9); st.step(1 / 15, (x, z) => { const q = round(c.u); return Math.hypot(x - q[0], z - q[1]) < 0.01 ? 4 : Infinity }) } ok('a cab stops for someone in front of it', c.v === 0)
{ const [x, z] = at(60, 7); st.makeRoom(x, z); let d = 1e9; for (let i = 0; i < 15 * 120; i++) { st.step(1 / 15, (a, b, dx, dz) => { const ex = x - a, ez = z - b, f = ex * dx + ez * dz; return f > 0 && Math.abs(ex * dz - ez * dx) < 1.7 ? f : Infinity }); for (const c of st.cabs) { const p = round(c.u); d = Math.min(d, Math.hypot(p[0] - x, p[1] - z)) } } ok('no cab drives over the photographer', d > 4, d.toFixed(1)) }
process.exit(bad ? 1 : 0)
