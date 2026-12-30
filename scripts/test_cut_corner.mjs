// Checks the relief front of the house with the cut corner (src/cutCornerCore.mjs): node scripts/test_cut_corner.mjs
import fs from 'node:fs'
import * as K from '../src/cutCornerCore.mjs'
import * as N from '../src/nizamiCore.mjs'
let bad = 0
const ok = (what, pass, got = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', what, pass ? '' : JSON.stringify(got)) }
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), H = N.HOUSES.find(h => h.relief === 'cut')
const load = () => JSON.parse(fs.readFileSync(new URL('../data/buildings.json', import.meta.url))).buildings, ringOf = B => { const b = B.find(b => N.inside(H.at, b.r.slice(0, -1).map(N.toLocal))); return { b, P: b.r.slice(0, -1).map(N.toLocal) } }
const area = P => Math.abs(P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0) / 2)
const map = ringOf(load()), A = load(), B = load(); N.prepare(A, [], { relief: true }); N.prepare(B, []); const cut = ringOf(A), whole = ringOf(B)
ok('its walls end where the map has corners', [K.WALLS[0][0], K.CORNER, K.WALLS[2][1]].every(p => map.P.some(q => far(p, q) < 0.2)))
ok('the corner is cut off the house', cut.P.length === map.P.length + 1 && Math.abs(area(map.P) - area(cut.P) - 2.2) < 1 && !cut.P.some(q => far(q, K.CORNER) < 0.5), [area(map.P), area(cut.P)])
ok('and its outline still closes', far(cut.b.r[0], cut.b.r.at(-1)) < 1e-9)
ok('on phones it stays whole', whole.P.length === map.P.length)
let off = 0, hidden = 0; for (let x = 0; x <= K.END; x += 0.05) { const { p, n } = K.bend(x); off = Math.max(off, N.edgeDist(p, cut.P)); if (N.inside([p[0] + n[0] * 0.3, p[1] + n[1] * 0.3], cut.P)) hidden++ }
ok('the front keeps to the walls and stands before them', off < 0.2 && !hidden, [off, hidden])
const low = K.ground([H.walls[1].bays, H.walls[0].bays]), clear = (L, gap) => L.every((o, i) => !i || o.x0 - L[i - 1].x1 > gap)
ok('ground floor openings are apart and on the front', clear(low, 0.8) && low[0].x0 > 0.5 && low.at(-1).x1 < K.END - 0.5)
for (const f of [1, 2]) ok(`windows of storey ${f} are apart and on the front`, clear(K.openings.filter(o => o.f === f), 0.3) && K.openings.every(o => o.x0 > 0.4 && o.x1 < K.END - 0.4))
ok('every door above has a balcony, no two meet', K.openings.filter(o => o.door).every(o => K.balconies.some(b => b.f === o.f && b.x0 < o.x0 && b.x1 > o.x1)) && [1, 2].every(f => clear(K.balconies.filter(b => b.f === f).sort((a, b) => a.x0 - b.x0), 0.3)))
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0)
