// Checks the Xaqani shopping centre's front in relief (src/xaqaniCore.mjs): node scripts/test_xaqani.mjs
import fs from 'node:fs'
import * as K from '../src/xaqaniCore.mjs'
import * as N from '../src/nizamiCore.mjs'
let bad = 0
const ok = (what, pass, got = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', what, pass ? '' : JSON.stringify(got)) }
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), H = N.HOUSES.find(h => h.relief === 'xaqani')
const load = () => JSON.parse(fs.readFileSync(new URL('../data/buildings.json', import.meta.url))).buildings
const near = b => Math.abs(b.r[0][0] - 49.8395) < 0.003 && Math.abs(b.r[0][1] - 40.3726) < 0.002, local = b => b.r.slice(0, -1).map(N.toLocal), house = B => B.find(b => near(b) && N.inside(H.at, local(b)))
const area = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + (p[0] * q[1] - q[0] * p[1]) / 2 }, 0)
const plain = house(load()), ring = plain && local(plain)
ok('the building is on the map', !!ring)
ok('its walls end where the map has corners', [K.A, K.B, K.C, K.D].every(p => ring.some(q => far(p, q) < 0.2)))
ok('and are the walls the shops are listed on', H.walls.every((w, i) => far(w.a, K.WALLS[i][0]) < 1e-6 && far(w.b, K.WALLS[i][1]) < 1e-6))
{ let off = 0, inn = 0; for (let x = 0.1; x < K.END; x += 0.1) { const b = K.bend(x); off = Math.max(off, N.edgeDist(b.p, ring)); if (N.inside([b.p[0] + b.n[0] * 0.3, b.p[1] + b.n[1] * 0.3], ring)) inn++ } ok('the front follows them and faces the street', off < 0.25 && !inn, [off, inn]) }
ok('what is measured along a wall is where the front has it', [0, 1, 2].every(w => [1, K.LONG[w] - 1].every(d => far(K.bend(K.on(w, d)).p, K.place(w, d, 0)) < 0.05)), [0, 1, 2].map(w => far(K.bend(K.on(w, 1)).p, K.place(w, 1, 0))))
const gaps = [[K.PORCH.x - K.PORCH.half, K.PORCH.x + K.PORCH.half], [K.on(2, K.GATE.x0), K.on(2, K.GATE.x1)]], open = [...K.arches.map(a => [a.x - K.HALF, a.x + K.HALF]), ...gaps].sort((a, b) => a[0] - b[0])
ok('the arches and entrances leave wall between them', open.every((o, i) => i ? o[0] - open[i - 1][1] > 0.35 : o[0] > 0.35) && open.at(-1)[1] < K.END - 0.35, open)
ok('no column stands before an opening', K.columns.every(x => open.every(o => x > o[1] + 0.1 || x < o[0] - 0.1)), K.columns.filter(x => open.some(o => x < o[1] + 0.1 && x > o[0] - 0.1)))
ok('windows and panels take turns up to the cornice', K.Y.glass.every(([a, b], i) => b > a && (!K.Y.bands[i] || (K.Y.bands[i][0] === b && K.Y.bands[i][1] === K.Y.glass[i + 1][0]))) && K.Y.glass[3][1] === K.Y.cornice)
{ // the entrances cut out of the building, on computers only
	const a = load(), b = load(); N.prepare(a, [], { relief: true }); N.prepare(b, []); const cut = local(house(a)), whole = local(house(b)), want = K.PORCH.half * 2 * K.PORCH.deep + (K.GATE.x1 - K.GATE.x0) * K.GATE.deep
	ok('the two entrances are cut out of the plan', Math.abs(Math.abs(area(ring)) - Math.abs(area(cut)) - want) < 3 && Math.sign(area(ring)) === Math.sign(area(cut)), [area(ring), area(cut), want])
	ok('one can step into the porch, not through the shops', !N.inside(K.place(0, K.PORCH.x, -1.5), cut) && N.inside(K.place(0, K.PORCH.x, -3.2), cut))
	ok('phones keep the whole plan', Math.abs(area(whole) - area(ring)) < 0.01 && whole.length === ring.length); ok('the roof stays under the cornice', house(a).h < K.Y.top && house(a).h > K.Y.cornice)
	ok('turned the other way round it is cut alike', Math.abs(Math.abs(area(K.hollowed([...ring].reverse()))) - Math.abs(area(cut))) < 1e-6)
}
ok('the paving reaches both sides of the porch', [2, 15, 30].every(d => N.inside(K.place(0, d, 2), N.PAVED)))
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0)
