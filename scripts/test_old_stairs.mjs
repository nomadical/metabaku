#!/usr/bin/env node
// Checks the Old City's stairs (src/oldStairsCore.mjs) on the city's own ground, houses and lanes:
//   node scripts/test_old_stairs.mjs
import fs from 'node:fs'
import { layStairs, stairWays, KIND, LANE, RISE, RUN } from '../src/oldStairsCore.mjs'
import { monumentSolids } from '../src/oldMonumentsCore.mjs'
import { landmarkSolids } from '../src/oldLandmarksCore.mjs'
import { palaceSolids } from '../src/shirvanshahsCore.mjs'
import { ground, stand, walker } from './lib/walker.mjs'

let bad = 0
const ok = (is, what) => { if (!is) bad++; console.log(is ? 'ok  ' : 'FAIL', what) }
const read = f => JSON.parse(fs.readFileSync(`data/${f}.json`, 'utf8')), KX = Math.cos(40.375 * Math.PI / 180) * 111320, pt = ([a, b]) => [(a - 49.85) * KX, -(b - 40.375) * 110540]
// hwOf without earcut, as in test_city_walk.mjs
const core = fs.readFileSync('src/streetsCore.mjs', 'utf8'), { hwOf } = await import('data:text/javascript,' + encodeURIComponent(core.slice(core.indexOf('const LANE_W'), core.indexOf('// offset of the kerb lane'))))
const finite = L => [L.pos, L.nor, L.aux].every(a => a.every(Number.isFinite)), inRing = (x, z, P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) s = !s } return s }

{ // a plain slope between two walls, six metres up over forty
	const hill = (x, z) => x * 0.15, walls = [[[-5, 2], [45, 2], [45, 9], [-5, 9]], [[-5, -9], [45, -9], [45, -1.5], [-5, -1.5]]], L = layStairs([[[0, 0], [40, 0]]], { ground: hill, walls }), [f] = L.flights
	ok(finite(L) && L.idx.every(i => i < L.pos.length / 3), 'every number is one')
	ok(Math.abs(f.steps - 6 / RISE) < 1.5 && f.landings > 5, `forty steps or so, in groups with landings (${f.steps}, ${f.landings})`)
	ok(f.open === 0 && f.frames.every(q => Math.abs(q.w[0] + q.w[1] - 3.62) < 0.02), 'from wall to wall')
	ok(Math.abs(Math.max(...f.parts.map(p => p.y)) - 6 - LANE) < 0.02, 'they end level with the lane above')
	const M = layStairs([[[0, 0], [40, 0]]], { ground: hill, walls: [] }); ok(M.flights[0].open > 70, 'side walls where no house stands')
	const R = layStairs([[[0, 0], [40, 0]]], { ground: hill, walls, roads: [{ p: [[20, -9], [20, 9]], half: 3 }] }); ok(R.flights.length === 2 && R.at(20, 0) === null && R.at(10, 0) !== null, 'a street crosses them free')
}
const built = [...palaceSolids(), ...monumentSolids(), ...landmarkSolids()], houses = read('buildings').buildings.map(b => b.r.slice(0, -1).map(pt))
const detail = read('city_detail'), steps = detail.steps.map(l => l.map(pt)), walls = [...houses, ...built.filter(c => c.bottom < 1 && c.top > 1.2).map(c => c.P)], ways = stairWays(read('roads'), detail.steps, pt, hwOf)
const t0 = performance.now(), L = layStairs(steps, { ground, walls, ...ways }), ms = performance.now() - t0, parts = L.flights.flatMap(f => f.parts)
console.log(`     ${L.flights.length} flights, ${parts.length} steps, ${L.flights.reduce((a, f) => a + f.landings, 0)} landings, ${Math.round(L.flights.reduce((a, f) => a + f.open, 0))} m of side wall, ${Math.round(L.flights.reduce((a, f) => a + f.railed, 0))} m with a railing; ${L.idx.length / 3} triangles; ${Math.round(ms)} ms`)
ok(finite(L), 'every number is one')
ok(ms < 400 && L.idx.length / 3 < 70000, 'soon done, and not too much of it')
ok(steps.every(l => { let n = 0, on = 0; for (let i = 1; i < l.length; i++) for (let t = 0.05; t < 1; t += 0.1) { const x = l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t, z = l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t; if (ways.roads.some(r => r.p.slice(1).some((b, k) => { const a = r.p[k], dx = b[0] - a[0], dz = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u) < r.half + 0.3 }))) continue; n++; if (L.at(x, z) !== null) on++ } return n < 3 || on / n > 0.85 }), 'each mapped line has its stairs, but for the streets')
ok(parts.every(p => p.rise > 0.09 && p.rise < 0.19), `risers one can climb (${Math.min(...parts.map(p => p.rise)).toFixed(3)} to ${Math.max(...parts.map(p => p.rise)).toFixed(3)})`)
ok(parts.filter(p => p.b - p.a < RUN - 0.03).length < 5, `treads one can stand on (${parts.filter(p => p.b - p.a < RUN - 0.03).length} short ones)`)
ok(L.flights.every(f => { const t = f.parts; return t.every((p, i) => !i || Math.abs(p.a - t[i - 1].b) < 0.02) }), 'no gap between one step and the next')
{ // over the lane everywhere but at a foot, and never far over it
	let under = 0, most = 0, n = 0; for (const f of L.flights) for (const q of f.frames) for (const o of [-f.frames.length ? -q.w[1] * 0.9 : 0, 0, q.w[0] * 0.9]) { const x = q.x + q.n[0] * o, z = q.z + q.n[1] * o, y = L.at(x, z); if (y === null) continue; n++; const d = y - ground(x, z) - 0.2; if (d < -0.02) under++; most = Math.max(most, d) }
	ok(under / n < 0.03, `the lane does not come up through them (${under} of ${n} spots, at their feet)`); ok(most < 1.5, `nowhere high over the lane (${most.toFixed(2)} m at most, at the lower side)`)
}
ok(ways.roads.every(r => r.p.every((b, i) => { if (!i) return true; const a = r.p[i - 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let k = 0; k <= n; k++) if (L.at(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) !== null) return false; return true })), 'none on a carriageway')
{ // up and down each flight, as walk.mjs does it
	const S = [...L.solids, ...houses.map(P => ({ P, bottom: -50, top: 200 })), ...stand(built)], stops = []
	for (const f of L.flights) { const P = f.frames.filter((_, i) => i % 4 === 0 || i === f.frames.length - 1).map(q => { const c = (q.w[0] - q.w[1]) / 2; return [q.x + q.n[0] * c, q.z + q.n[1] * c] }), near = S.filter(c => c.P.some(p => P.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 30)) ), go = walker(near); for (const W of [P, [...P].reverse()]) { const r = go(W); if (r.stop) stops.push([...r.stop, near.filter(c => c.top > r.stop[2] + 0.45 && c.P.some((p, i) => { const q = c.P[(i + 1) % c.P.length], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((r.stop[0] - p[0]) * dx + (r.stop[1] - p[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(r.stop[0] - p[0] - dx * t, r.stop[1] - p[1] - dz * t) < 0.6 })).map(c => [c.top.toFixed(1), c.P.length])]) } }
	ok(!stops.length, `every flight can be walked up and down ${JSON.stringify(stops)}`)
}
{ // no side wall across a lane that comes in
	const tall = L.solids.filter(c => { const m = c.P.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]), y = L.at(...m); return y === null }), cut = ways.lanes.filter(l => l.slice(1).some((b, i) => { const a = l[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; if (tall.some(c => c.top > ground(x, z) + 0.7 && inRing(x, z, c.P))) return true } return false }))
	ok(!cut.length, `no side wall across a lane that comes in ${JSON.stringify(cut.map(l => l[0].map(Math.round)))}`)
}
console.log(bad ? `${bad} failed` : 'all ok'); process.exit(bad ? 1 : 0)
