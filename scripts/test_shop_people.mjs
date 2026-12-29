// the people in the mall's shops: no one stands in or walks through a fixture, a chair or another person
import * as N from '../src/nizamiCore.mjs'
import * as P from '../src/shopPeopleCore.mjs'
let bad = 0; const ok = (what, yes, more = '') => { if (!yes) { bad++; console.error('FAILED', what, more) } }
const { food } = N.ROOMS, mall = [...food.tables.map((t, i) => [t, P.foodTurn(i)]), ...food.porch.map(t => [t, P.porchTurn(t[0])]), ...N.COSTA.tables.map(t => [t, P.COSTA_TURN])].flatMap(([[u, d], a]) => [-1, 1].map(s => [u + Math.sin(a) * s * 0.68, d + Math.cos(a) * s * 0.68]))
for (const [where, who, fixtures, chairs] of [['mall', P.MALL, N.roomSolids(), mall], ['Miniso', P.MINISO, N.miniSolids(), []], ['Urfa Sofrası', P.URFA, N.urfaSolids().filter(q => q[4] !== 0.76), N.URFA.tables.flatMap(([u, d], i) => [-1, 1].map(s => [u + Math.sin(N.URFA.turn(i)) * s * 0.68, d + Math.cos(N.URFA.turn(i)) * s * 0.68]))]]) {
const solids = fixtures.filter(([, , , , top, bottom]) => top > (where === 'mall' ? 1.3 : 0.5) && bottom < 2)
const inSolid = (u, d, r) => solids.find(([a, b, c, e]) => Math.hypot(Math.max(a - u, 0, u - b), Math.max(c - d, 0, d - e)) < r)
const still = [...who.STAFF, ...who.STANDING], at = p => `${p.u.toFixed(2)}, ${p.d.toFixed(2)}`
for (const p of still) { const s = inSolid(p.u, p.d, 0.24); ok('stands clear', !s, `${at(p)} in ${s}`); ok('clear of the chairs', chairs.every(c => Math.hypot(c[0] - p.u, c[1] - p.d) > 0.42), at(p)) }
for (const p of who.SITTING) { ok('sits on a chair', chairs.some(c => Math.hypot(c[0] - p.u, c[1] - p.d) < 0.03), at(p)); const v = [p.table[0] - p.u, p.table[1] - p.d]; ok('facing the table', Math.sin(p.h) * v[0] + Math.cos(p.h) * v[1] > 0.6, at(p)) }
for (const [k, R] of who.ROUNDS.entries()) {
	const said = new Set(), once = (what, yes, more) => { if (!yes && !said.has(what)) { said.add(what); ok(what, false, `${where}, round ${k}: ${more}`) } }
	let was = P.onRound(R, 0, 0)
	for (let t = 0; t < R.T; t += 0.1) {
		const all = Array.from({ length: R.n }, (_, i) => P.onRound(R, i, t)), p = all[0], s = inSolid(p.u, p.d, 0.24)
		once('walks clear', !s, `${at(p)} in ${s}`); once('clear of the chairs', chairs.every(c => Math.hypot(c[0] - p.u, c[1] - p.d) > 0.4), at(p))
		once('no leaps', Math.hypot(p.u - was.u, p.d - was.d) < 0.12, at(p)); was = p
		for (const q of still) once('clear of those who stand', Math.hypot(q.u - p.u, q.d - p.d) > 0.5, `${at(p)} and ${at(q)}`)
		for (let i = 0; i < R.n; i++) for (let j = 0; j < i; j++) once('clear of one another', Math.hypot(all[i].u - all[j].u, all[i].d - all[j].d) > 0.5, `${at(all[i])} and ${at(all[j])} at ${t.toFixed(1)} of ${R.T.toFixed(0)}`)
	}
}
}
ok('shut at night', P.share(3) === 0 && P.share(22) === 0 && P.share(18) === 1)
console.log(bad ? `${bad} failed` : 'all passed', Object.fromEntries([['mall', P.MALL], ['Miniso', P.MINISO], ['Urfa Sofrası', P.URFA]].map(([k, w]) => [k, { staff: w.STAFF.length, customers: w.STANDING.length + w.SITTING.length + w.ROUNDS.reduce((n, R) => n + R.n, 0), rounds: w.ROUNDS.map(R => Math.round(R.T)) }])))
process.exit(bad ? 1 : 0)
