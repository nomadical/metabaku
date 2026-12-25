#!/usr/bin/env node
// Checks what stands in the Old City's lanes (src/oldLifeCore.mjs) on the city's own data:
//   node scripts/test_old_life.mjs
import fs from 'node:fs'
import * as K from '../src/oldHousesCore.mjs'
import { layLife, lifeLines, keptOff, SCENES, LAMP_H } from '../src/oldLifeCore.mjs'
import { monumentSolids } from '../src/oldMonumentsCore.mjs'
import { landmarkSolids } from '../src/oldLandmarksCore.mjs'
import { palaceSolids } from '../src/shirvanshahsCore.mjs'
import { standOn } from '../src/stand.mjs'
import { ground, stand, walker } from './lib/walker.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const none = (what, list) => check(what, !list.length, list.length ? `${list.length}, first ${JSON.stringify(list[0])}` : '')
const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), KX = Math.cos(40.375 * Math.PI / 180) * 111320, pt = ([a, b]) => [(a - 49.85) * KX, -(b - 40.375) * 110540], ring = r => r.slice(0, -1).map(pt)
// hwOf without earcut, as in test_city_walk.mjs
const core = fs.readFileSync('src/streetsCore.mjs', 'utf8'), { hwOf } = await import('data:text/javascript,' + encodeURIComponent(core.slice(core.indexOf('const LANE_W'), core.indexOf('// offset of the kerb lane'))))
const all = read('data/buildings.json').buildings.map((b, id) => ({ id, oc: b.oc, k: b.k, h: b.h, P: ring(b.r), holes: (b.i || []).map(ring) })).filter(b => b.k === 9), detail = read('data/city_detail.json'), roads = read('data/roads.json')
for (const b of all) { Object.assign(b, standOn(ground, b.P, b.h)); b.top = b.base + b.h; b.r = K.seedOf(b.P) }
for (const f of detail.facades) { const b = all.find(b => b.oc && K.inside(...pt(f.at), b.P)); if (b) b.front = { ...f, p: pt(f.at), faces: f.faces.map(e => ({ ...e, p: pt(e.at) })) } }
const roofs = K.roofIndex(all), houses = all.filter(b => b.oc).map(b => ({ ...b, lay: K.layHouse(b, ground, roofs) })), old = detail.oldCity.map(pt), lines = lifeLines(roads, pt, old, hwOf)
const solids = [...palaceSolids(), ...monumentSolids(), ...landmarkSolids()], keepOff = keptOff(solids.map(c => c.P), detail.walls.map(w => w.p.map(pt)))
const points = [...SCENES.map(pt), ...read('data/tree_inventory.json').trees.filter(t => Number.isFinite(t[1])).map(t => pt([t[1], t[2]])).filter(p => K.inside(...p, old))]
const args = { venues: detail.venues.map(([k, n, ...p]) => [k, n, ...pt(p)]), houses, roofs, ground, lines, ring: old, keepOff, points }
const t0 = performance.now(), L = layLife(args), count = {}
for (const i of L.items) count[i.part] = (count[i.part] || 0) + 1
console.log(`laid out in ${Math.round(performance.now() - t0)} ms: ${L.signs.length} signs, ${L.rugs.length} carpets, ${L.lamps.length} + ${L.posts.length} lamps, ${JSON.stringify(count)}`)
check('nearly every place has its sign', L.signs.length > detail.venues.length * 0.8, `${L.signs.length} for ${detail.venues.length}`)
check('every kind of thing is there', ['table', 'parasol', 'board', 'copper', 'crates', 'leanTo', 'cart'].every(p => count[p]) && L.rugs.length > 8)
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) }
const toLane = (x, z) => Math.min(...lines.flatMap(l => l.p.slice(1).map((b, i) => seg(x, z, l.p[i], b) - l.half)))
none('nothing stands in a house', L.solids.filter(s => s.P.some(p => roofs(...p) > -Infinity)).map(s => s.on))
none('nothing stands in a monument', L.solids.filter(s => s.P.some(p => keepOff(...p))).map(s => s.on))
none('nothing stands where people walk, or cars drive or park', L.solids.filter(s => s.P.some(p => toLane(...p) < -0.1)).map(s => [...s.on, +Math.min(...s.P.map(p => toLane(...p))).toFixed(2)]))
none('no doorway is blocked', houses.flatMap(h => h.lay.walls.flatMap(w => w.openings.filter(o => o.type === K.DOOR || o.type === K.SHOP).map(o => [w.p[0] + w.t[0] * o.u + w.n[0] * 0.7, w.p[1] + w.t[1] * o.u + w.n[1] * 0.7]))).filter(p => L.solids.some(s => K.inside(...p, s.P))))
none('signs hang clear of heads', L.signs.filter(s => s.y - s.h / 2 - ground(s.x, s.z) < 2.1).map(s => [s.text, +(s.y - s.h / 2 - ground(s.x, s.z)).toFixed(2)]))
none('no sign or carpet is inside a house', [...L.signs, ...L.rugs].filter(s => roofs(s.x, s.z) > -Infinity).map(s => [s.text || 'carpet', s.x, s.z]))
none('no two signs touch', L.signs.filter((s, i) => L.signs.some((e, j) => j < i && Math.abs(e.y - s.y) < 0.4 && Math.hypot(e.x - s.x, e.z - s.z) < 0.6)).map(s => s.text))
const spots = [...houses.flatMap(h => h.lay.fits.filter(f => f.part === 'lamp')), ...L.lamps, ...L.posts]
{ // how far from a lamp a walker can get
	let dark = 0, n = 0
	for (const l of lines) for (let i = 1; i < l.p.length; i++) { const [a, b] = [l.p[i - 1], l.p[i]], k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let j = 0; j < k; j++) { const x = a[0] + (b[0] - a[0]) * j / k, z = a[1] + (b[1] - a[1]) * j / k; if (!K.inside(x, z, old)) continue; n++; if (!spots.some(s => Math.hypot(s.x - x, s.z - z) < 20)) dark++ } }
	check('a lamp is within 20 m nearly everywhere on the lanes', dark < n * 0.05, `${(100 - 100 * dark / n).toFixed(1)}% of ${n} points, ${spots.length} lamps`)
}
none('wall lamps hang at their height', L.lamps.filter(l => Math.abs(l.y - ground(l.x + l.nx * 0.3, l.z + l.nz * 0.3) - LAMP_H) > 0.05))
// the lanes can still be walked: each mapped line, as far as it could be before
{
	const near = (P, S) => S.filter(c => c.P.some(q => P.some(p => Math.hypot(p[0] - q[0], p[1] - q[1]) < 40))), walls = stand(solids), life = stand(L.solids)
	const stops = []
	for (const l of lines) { const P = l.p.filter(p => K.inside(...p, old)); if (P.length < 2) continue; const a = walker(near(P, walls))(P), b = walker([...near(P, walls), ...near(P, life)])(P); if (!a.stop && b.stop) stops.push(b.stop) }
	none('every lane is as walkable as before', stops)
}
check('laid out the same every time', JSON.stringify(layLife(args)) === JSON.stringify(L))
if (process.argv[2] === '-v') { console.log(L.signs.map(s => `${s.blade ? 'b' : ' '} ${s.text} ${s.x.toFixed(0)},${s.z.toFixed(0)}`).join('\n')); console.log(L.items.filter(i => i.part !== 'table').map(i => `${i.part} ${i.x.toFixed(1)},${i.z.toFixed(1)} ${i.nx.toFixed(2)},${i.nz.toFixed(2)}`).join('\n')) }
console.log(bad ? `${bad} failed` : 'all good')
process.exit(bad ? 1 : 0)
