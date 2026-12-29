// Checks Fountains Square's layout (src/fountainsSquareCore.mjs): node scripts/test_fountains_square.mjs
import fs from 'node:fs'
import * as S from '../src/fountainsSquareCore.mjs'
let bad = 0
const ok = (what, pass, got = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', what, pass ? '' : got) }
const roads = JSON.parse(fs.readFileSync(new URL('../data/roads.json', import.meta.url)))
const walks = []
for (const w of roads.paths) {
	const P = w.p.map(S.toLocal)
	for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Math.min(Math.hypot(...a), Math.hypot(...b)) > 400) continue
		for (let u = 0; u <= L; u += 0.5) { const p = [a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L]; if (S.inside(p, S.SQUARE)) walks.push(p) } }
}
ok('footpaths cross the square', walks.length > 500, walks.length)
S.BEDS.forEach((b, i) => { const hit = walks.filter(p => S.inside(p, b)); ok(`no footpath through bed ${i}`, !hit.length, hit.slice(0, 3)) })
const B = S.built()
const cols = S.columns().length, solid = B.slice(0, -cols) // the mapped walk along the colonnade runs between its columns
ok('no footpath through a pool or the carousel', !walks.some(p => solid.some(b => S.inside(p, b))), walks.filter(p => solid.some(b => S.inside(p, b))).slice(0, 4))
S.BEDS.forEach((b, i) => {
	ok(`bed ${i} lies in the square`, b.every(p => S.inside(p, S.SQUARE)))
	ok(`bed ${i} clear of what is built`, !B.some(o => o.some(p => S.inside(p, b)) || b.some(p => S.inside(p, o))))
	ok(`bed ${i} clear of the other beds`, !S.BEDS.some((o, j) => j !== i && b.some(p => S.inside(p, o))))
})
ok('everything built is in the square', B.every(o => o.every(p => S.inside(p, S.SQUARE))))
const f = S.furniture()
ok('lamps and benches', f.lamps.length > 15 && f.benches.length > 40 && f.red.length > 3, [f.lamps.length, f.benches.length, f.red.length])
ok('none in a bed or a pool', [...f.lamps, ...f.benches, ...f.red].every(l => !S.BEDS.some(b => S.inside(l.p, b)) && !B.some(b => S.inside(l.p, b))))
const inv = JSON.parse(fs.readFileSync(new URL('../data/tree_inventory.json', import.meta.url))).trees.filter(t => Number.isFinite(t[1]) && S.inSquare(t[1], t[2])).map(t => S.toLocal([t[1], t[2]]))
const put = inv.map(p => S.plant(p)), kept = put.filter(Boolean), moved = inv.map((p, i) => put[i] ? Math.hypot(put[i][0] - p[0], put[i][1] - p[1]) : 0)
ok('nearly all registered trees stand', kept.length >= inv.length - 3, [inv.length, kept.length])
ok('none in a pool or on a column', kept.every(p => !B.some(b => S.inside(p, b))))
ok('none moved over 11 m', Math.max(...moved) <= 11, Math.max(...moved))
console.log({ trees: inv.length, inBeds: kept.filter(p => S.BEDS.some(b => S.inside(p, b))).length, moved: moved.filter(d => d > 0).length })
console.log(bad ? `${bad} failed` : 'all passed', { lamps: f.lamps.length, benches: f.benches.length, red: f.red.length })
process.exit(bad ? 1 : 0)
