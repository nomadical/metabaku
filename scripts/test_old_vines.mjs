#!/usr/bin/env node
// Checks the vines over the Old City's lanes (src/oldVinesCore.mjs) on the city's own ways and houses:
//   node scripts/test_old_vines.mjs
import fs from 'node:fs'
import * as K from '../src/oldHousesCore.mjs'
import { layVines, HEAD } from '../src/oldVinesCore.mjs'
import { oldWays } from '../src/oldLanesCore.mjs'
import { layStairs, stairWays } from '../src/oldStairsCore.mjs'
import { standOn } from '../src/stand.mjs'
import { ground } from './lib/walker.mjs'

let bad = 0
const ok = (is, what) => { if (!is) bad++; console.log(is ? 'ok  ' : 'FAIL', what) }
const read = f => JSON.parse(fs.readFileSync(`data/${f}.json`, 'utf8')), KX = Math.cos(40.375 * Math.PI / 180) * 111320, pt = ([a, b]) => [(a - 49.85) * KX, -(b - 40.375) * 110540]
// hwOf without earcut, as in test_city_walk.mjs
const core = fs.readFileSync('src/streetsCore.mjs', 'utf8'), { hwOf, travelHwOf } = await import('data:text/javascript,' + encodeURIComponent(core.slice(core.indexOf('const LANE_W'), core.indexOf('// offset of the kerb lane'))))
const detail = read('city_detail'), doc = read('roads'), old = detail.oldCity, inOld = l => l.p.filter(p => K.inside(...p, old)).length * 2 >= l.p.length
const all = read('buildings').buildings.map((b, id) => ({ id, oc: b.oc, k: b.k, h: b.h, P: b.r.slice(0, -1).map(pt), holes: (b.i || []).map(r => r.slice(0, -1).map(pt)) })).filter(b => b.k === 9)
for (const b of all) { Object.assign(b, standOn(ground, b.P, b.h)); b.top = b.base + b.h; b.r = K.seedOf(b.P) }
const roofs = K.roofIndex(all), houses = all.filter(b => b.oc).map(b => ({ P: b.P, lay: K.layHouse(b, ground, roofs) }))
const stairs = layStairs(detail.steps.map(l => l.map(pt)), { ground, walls: all.map(b => b.P), ...stairWays(doc, detail.steps, pt, hwOf) }), ways = oldWays(doc, pt, inOld, hwOf, travelHwOf)
const args = { ways: [...ways.minor, ...ways.paths], houses, roofs, ground, keepOff: (x, z) => stairs.near(x, z, 0.5) }, t0 = performance.now(), V = layVines(args), ms = performance.now() - t0
const tris = V.reduce((s, v) => s + v.idx.length / 3, 0)
console.log(`     ${V.length} vines, ${V.map(v => `${v.L.toFixed(0)}x${v.W.toFixed(1)}`).join(' ')} m; ${V.reduce((s, v) => s + v.leaves, 0)} sprays, ${tris} triangles; ${Math.round(ms)} ms`)
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(V.map(({ near, far, h, L, W, foot }) => ({ near, far, h, L, W, foot }))))
ok(V.length >= 6 && V.length <= 18, 'some lanes have one, not all'); ok(ms < 400, 'soon laid out'); ok(tris < 260000, 'not too many triangles')
ok(V.every(v => [v.pos, v.nor, v.uv, v.col].every(a => a.every(Number.isFinite)) && v.idx.every(i => i < v.bark.length) && v.pos.length === v.bark.length * 3 && v.uv.length === v.bark.length * 2), 'every number is one')
const again = layVines(args); ok(again.length === V.length && again.every((v, i) => v.pos.length === V[i].pos.length && v.pos.every((p, j) => p === V[i].pos[j])), 'the same each time')
let head = 0, house = 0, n = 0, stair = 0, high = 0
for (const v of V) for (let i = 0; i < v.pos.length; i += 3) {
	const [x, y, z] = [v.pos[i], v.pos[i + 1], v.pos[i + 2]], g = ground(x, z), s = [0, v.near.length >> 1, v.near.length - 1]; n++
	if (y > g + 5) high++
	// how near the walls: the middle of the lane is what people need
	const d = Math.min(...[v.near, v.far].map(P => Math.min(...P.map(p => Math.hypot(p[0] - x, p[1] - z))))); if (d > 0.75 && y < g + HEAD - 0.3) head++
	const r = roofs(x, z); if (r > y + 0.1 && !all.some(b => K.inside(x, z, b.P) && b.P.some((a, k) => { const q = b.P[(k + 1) % b.P.length], dx = q[0] - a[0], dz = q[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < 0.35 }))) house++
	if (stairs.at(x, z) !== null) stair++
}
ok(!head, `heads pass below (${head} of ${n} too low)`); ok(!house, `none grows into a house (${house})`); ok(!stair, `none over the stairs (${stair})`); ok(!high, `none floats (${high})`)
ok(V.every(v => { const w = v.wall, u = (v.foot[0] - w.p[0]) * w.t[0] + (v.foot[1] - w.p[1]) * w.t[1], g = ground(...v.foot); return !w.openings.some(o => Math.abs(o.u - u) < o.w / 2 + 0.25 && o.y0 < g + 3.4) }), 'no trunk before a door or window')
{ const B = houses.flatMap(h => h.lay.fits.filter(f => ['balcony', 'box', 'canopy', 'ac', 'lamp'].includes(f.part.replace(/w$/, ''))))
	let hit = 0; for (const v of V) for (const f of B) { if (Math.hypot(f.x - v.x, f.z - v.z) > 9) continue; for (let i = 0; i < v.pos.length; i += 3) { const a = v.pos[i] - f.x, b = v.pos[i + 2] - f.z, out = a * f.nx + b * f.nz, along = Math.abs(a * f.nz - b * f.nx); if (out > 0 && out < 0.9 && along < (f.w || 0.5) / 2 && v.pos[i + 1] > f.y - 0.1 && v.pos[i + 1] < f.y + 0.9) { hit++; break } } }
	ok(!hit, `none through a balcony or a lamp (${hit})`) }
ok(V.every((v, i) => V.every((o, j) => i === j || Math.hypot(v.x - o.x, v.z - o.z) > 30)), 'well apart')
console.log(bad ? `${bad} failed` : 'all ok'); process.exit(bad ? 1 : 0)
