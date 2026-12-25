#!/usr/bin/env node
// Checks the monuments by the Maiden Tower (src/oldMonumentsCore.mjs): their layout, and that a visitor can walk in:
//   node scripts/test_old_monuments.mjs
import fs from 'node:fs'
import { INNS, inn, SQUARE, BATH, RUINS, arcade, bathPortal, monumentSolids, isModelled, inside, along } from '../src/oldMonumentsCore.mjs'
import { landmarkSolids, KHANS, MOSQUES, BATHS, GASIM, side } from '../src/oldLandmarksCore.mjs'
import { MODELLED } from '../src/oldMonumentsCore.mjs'
import { ground, stand, walker } from './lib/walker.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const solids = stand([...monumentSolids(), ...landmarkSolids()]), walk = walker(solids)
check('every solid is whole', solids.every(c => c.top > c.bottom && c.P.flat().every(Number.isFinite)), solids.length + ' solids')
const goes = (what, P, y, by = 0.35) => { const r = walk(P); check(what, !r.stop && Math.abs(r.y - y) < by, r.stop ? 'stopped at ' + r.stop : r.y.toFixed(2)) }

const KX = Math.cos(40.375 * Math.PI / 180) * 111320, buildings = JSON.parse(fs.readFileSync('data/buildings.json')).buildings
const gone = buildings.filter(b => isModelled(b.r))
check('each stands in for its own outline', gone.length === MODELLED.length && MODELLED.every(([x, z]) => gone.some(b => inside(x, z, b.r.map(([a, c]) => [(a - 49.85) * KX, -(c - 40.375) * 110540])))), gone.length)
const others = buildings.filter(b => b.oc && !isModelled(b.r)).map(b => b.r.map(([a, c]) => [(a - 49.85) * KX, -(c - 40.375) * 110540]))
const clear = (what, P) => { let hit = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < l; s += 0.5) { const p = along(a, b, s); if (others.some(q => inside(...p, q) && q.some((c, j) => j && Math.abs((c[0] - q[j - 1][0]) * (p[1] - c[1]) - (c[1] - q[j - 1][1]) * (p[0] - c[0])) / (Math.hypot(c[0] - q[j - 1][0], c[1] - q[j - 1][1]) || 1) > 0.6) && depth(p, q) > 0.6)) hit++ } }); check(what + ' keeps out of the houses', !hit, hit || '') }
const depth = ([x, z], Q) => Math.min(...Q.slice(1).map((b, i) => { const a = Q[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) }))
for (const I of INNS) {
	const M = inn(I), y = ground(...I.on), out = [M.foot[0] + M.n[0] * 3.2, M.foot[1] + M.n[1] * 3.2], c = I.court.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]).map((v, i) => v + M.n[i] * 2.4) // in the court, on the gate's side of the pool
	clear(I.name, I.P)
	goes(`${I.name}: in at the gate to the court`, [out, M.foot, c], y + M.F)
	goes(`${I.name}: and out again`, [out, M.foot, c, M.foot, out], ground(...out))
	check(`${I.name}: its walls stop you`, !!walk([[c[0], c[1]], [c[0] + 30, c[1] + 30]]).stop)
	const top = Math.max(...M.O.map(p => ground(...p)))
	check(`${I.name}: its floor covers the ground`, y + M.F >= top - 0.02, `${(y + M.F).toFixed(2)} over ${top.toFixed(2)}`)
}
{
	const y = ground(...SQUARE.on), { front, back } = arcade()
	const g = [[-1116, 946], [-1112, 942], [-1112, 950], [-1120, 944], [-1115, 956]].map(p => ground(...p))
	check('the market square is level', Math.max(...g) - Math.min(...g) < 0.12, g.map(v => v.toFixed(2)).join(' '))
	clear('the arcade', [...front, ...[...back].reverse()]); clear('the bath-house', BATH.P)
	goes('into the square from the path by the bath-house', [[-1111, 960], [-1112, 956.5], [-1112.4, 948]], y + SQUARE.floor)
	check('columns stand between the arches', !!walk([[-1117, 948], [-1119.05, 951.7]]).stop || !!walk([[-1112.4, 948], [-1119.4, 951.2]]).stop)
	const p = bathPortal(), near = p.q(0, -2), inn = p.q(0, p.D - 0.7)
	goes('into the bath-house portal', [near, inn], ground(...near), 0.5)
	check('its door is shut', !!walk([near, p.q(0, 4)]).stop)
}
{
	const T = KHANS.tower.P, [W, E] = [side(T, 0), side(T, 2)], a = W.q(W.l / 2, 2.5), b = E.q(E.l / 2, 2.5)
	goes("through the Khans' Palace gate to the garden", [a, b], ground(...b)); goes('and back', [b, a], ground(...a))
	const c = side(KHANS.wings[0].P, 0); check('its wings are solid', !!walk([c.q(8, 2), c.q(8, -3)]).stop)
	const k = MOSQUES.find(m => m.name === 'khidir'), e = side(k.P, k.steps.side)
	goes('up the steps to the Khidir mosque', [e.q(k.steps.to + 1.2, 0.65), e.q(1.6, 0.65)], ground(...k.on) + k.steps.up, 0.4)
	for (const M of [...MOSQUES, GASIM, ...BATHS]) { const g = M.P.map(p => ground(...p)), y = ground(...M.on); check(`${M.name || 'gasim'}: the ground stays under its roof and over its foot`, y + M.h > Math.max(...g) && y - (M.low || 2.5) < Math.min(...g), `roof ${(y + M.h).toFixed(1)}, ground ${Math.min(...g).toFixed(1)}..${Math.max(...g).toFixed(1)}`) }
	for (const M of MOSQUES) clear(M.name, M.P)
}
check('the ruins are low', RUINS.walls.every(w => w[2] <= 1.3))
{ // the footpaths people stroll on: none through a wall
	const hits = []
	for (const w of JSON.parse(fs.readFileSync('data/roads.json')).paths) {
		const P = w.p.map(([a, c]) => [(a - 49.85) * KX, -(c - 40.375) * 110540])
		for (let j = 1; j < P.length; j++) for (let s = 0, l = Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]); s < l; s += 0.4) {
			const p = along(P[j - 1], P[j], s)
			if (p[0] < -1500 || p[0] > -1040 || p[1] < 680 || p[1] > 1270) continue
			const g = ground(...p)
			if (solids.some(c => c.top > g + 0.35 && c.bottom < g + 1.7 && inside(...p, c.P))) hits.push(p.map(v => v.toFixed(1)).join())
		}
	}
	check('no footpath runs through a wall', !hits.length, hits.slice(0, 3).join(' '))
}
console.log(bad ? `${bad} failed` : 'all good')
process.exit(bad ? 1 : 0)
