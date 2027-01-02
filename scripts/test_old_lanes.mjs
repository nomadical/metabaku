#!/usr/bin/env node
// Checks the Old City's paving (src/oldLanesCore.mjs) on the city's own ways and houses:
//   node scripts/test_old_lanes.mjs
import fs from 'node:fs'
import { layLanes, oldWays, TYPE, UP } from '../src/oldLanesCore.mjs'
import { layStairs, stairWays } from '../src/oldStairsCore.mjs'
import { ground } from './lib/walker.mjs'

let bad = 0
const ok = (is, what) => { if (!is) bad++; console.log(is ? 'ok  ' : 'FAIL', what) }
const read = f => JSON.parse(fs.readFileSync(`data/${f}.json`, 'utf8')), KX = Math.cos(40.375 * Math.PI / 180) * 111320, pt = ([a, b]) => [(a - 49.85) * KX, -(b - 40.375) * 110540]
// hwOf without earcut, as in test_city_walk.mjs
const core = fs.readFileSync('src/streetsCore.mjs', 'utf8'), { hwOf, travelHwOf } = await import('data:text/javascript,' + encodeURIComponent(core.slice(core.indexOf('const LANE_W'), core.indexOf('// offset of the kerb lane'))))
const within = (x, z, P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) s = !s } return s }
const to = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) }

const detail = read('city_detail'), doc = read('roads'), old = detail.oldCity, inOld = l => l.p.filter(p => within(...p, old)).length * 2 >= l.p.length
const walls = read('buildings').buildings.filter(b => b.oc || b.k === 9).map(b => b.r.slice(0, -1).map(pt)), stairs = layStairs(detail.steps.map(l => l.map(pt)), { ground, walls, ...stairWays(doc, detail.steps, pt, hwOf) })
const args = { ...oldWays(doc, pt, inOld, hwOf, travelHwOf), ring: old.slice(0, -1).map(pt), walls, ground, taken: (x, z) => stairs.near(x, z, 0.4) }, t0 = performance.now(), L = layLanes(args), ms = performance.now() - t0, { data, w, h, rows, x0, z0, cx, cz } = L.map
console.log(`     ${L.ways.length} ways, ${L.segs.length} stretches, a map of ${w} x ${h + rows}; ${Math.round(L.length)} m of pavement, ${L.idx.length / 3} triangles; ${Math.round(ms)} ms`)
ok(ms < 700 && data.length * 2 < 3e6, 'soon done, and the map is small')
ok([L.pos, L.nor, L.aux].every(a => a.every(Number.isFinite)) && L.idx.every(i => i < L.pos.length / 3), 'every number is one')
ok(data.every(v => v > -32767 && v < 32767), 'nothing runs out of the map’s numbers')
ok(Object.values(TYPE).every(t => L.ways.some(w => w.type === t)), 'every kind of paving is there')
const again = layLanes(args).map.data; ok(data.every((v, i) => v === again[i]), 'the same each time')
{ // as the shader reads it: on every way's own line that way comes out, at the right place along it
	const per = Math.floor(w / 2), seg = n => { const k = (w * (h + Math.floor(n / per)) + n % per * 2) * 4; return Array.from(data.subarray(k, k + 8)) }; let n = 0, miss = 0, far = 0
	for (const s of L.segs) for (const t of [0.3, 0.5, 0.7]) {
		const x = s.a[0] + (s.b[0] - s.a[0]) * t, z = s.a[1] + (s.b[1] - s.a[1]) * t, c = (Math.floor(z - z0) * w + Math.floor(x - x0)) * 4; if (!(x > x0 && z > z0 && x < x0 + w - 1 && z < z0 + h - 1)) continue
		n++; const got = [data[c], data[c + 1]].filter(Boolean).map(i => { const q = seg(i - 1), a = [q[0] / 100 + cx, q[1] / 100 + cz], b = [q[2] / 100 + cx, q[3] / 100 + cz]; return { q, d: to(x, z, a, b), L: L.segs[i - 1] } }); if (!got.length) { miss++; continue } if (Math.min(...got.map(g => g.d)) > 0.05) far++
		if (got.some(g => g.q[4] !== g.L.way.type || Math.abs(g.q[6] / 10 - g.L.u) > 0.06)) miss++
	}
	ok(!miss, `the map names a way everywhere on one (${n} spots)`); ok(far / n < 0.03, `and nearly always the right one (${far} others, where several meet)`)
}
{ // the walls' distance: less than nothing in a house
	let wrong = 0, n = 0; for (const P of walls) for (const p of P.slice(0, 1)) for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) { const i = Math.floor(p[0] + dx - x0), j = Math.floor(p[1] + dz - z0); if (i < 0 || j < 0 || i >= w || j >= h) continue; const x = x0 + i + 0.5, z = z0 + j + 0.5; n++; if (walls.some(Q => within(x, z, Q)) !== data[(j * w + i) * 4 + 2] < 0) wrong++ } ok(wrong / n < 0.01, `it knows what is under a roof (${wrong} of ${n} wrong)`)
}
{ // the pavements keep off everything else
	let road = 0, roof = 0, stair = 0, lane = 0, out = 0, sunk = 0, most = 0, n = 0; const S = L.segs
	for (let i = 0; i < L.idx.length; i += 3) { const V = [0, 1, 2].map(k => L.idx[i + k] * 3); if (L.nor[V[0] + 1] < 0.9) continue; const x = (L.pos[V[0]] + L.pos[V[1]] + L.pos[V[2]]) / 3, z = (L.pos[V[0] + 2] + L.pos[V[1] + 2] + L.pos[V[2] + 2]) / 3; n++
		if (S.some(s => s.way.kind === 'road' && to(x, z, s.a, s.b) < s.way.hw - 0.35)) road++; if (walls.some(P => within(x, z, P) && P.every((a, k) => to(x, z, a, P[(k + 1) % P.length]) > 0.25))) roof++; if (stairs.at(x, z) !== null) stair++; if (!within(x, z, args.ring)) out++
		if (L.up(x, z) !== UP) lane++; const d = ground(x, z) + UP - (L.pos[V[0] + 1] + L.pos[V[1] + 1] + L.pos[V[2] + 1]) / 3; if (d > 0.1) sunk++; most = Math.max(most, Math.abs(d)) }
	ok(L.length > 800, 'the streets have their pavements'); ok(road / n < 0.01, `not on what is driven on (${road} of ${n})`); ok(roof / n < 0.01, `not in a house (${roof})`); ok(!stair, `not on the stairs (${stair})`); ok(lane / n < 0.01, `people stand on top of them (${lane} missed)`); ok(out / n < 0.05, `inside the walls, but for an edge (${out})`); ok(!sunk, `the lane does not come up through them (${sunk}; ${most.toFixed(2)} m off at most)`)
}
console.log(bad ? `${bad} failed` : 'all ok'); process.exit(bad ? 1 : 0)
