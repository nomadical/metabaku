#!/usr/bin/env node
// Checks the Museum Center (data/landmarks.json, src/museumCenter.mjs):  node scripts/test_museum_center.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).museumCenter, K = 111320 * Math.cos(40.375 * Math.PI / 180), a = S.turn * Math.PI / 180
// [lon, lat] -> s along the avenue, d in from the front columns
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * K, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r), same = r => r.length === S.ring.length && r.every((p, i) => p[0] === S.ring[i][0] && p[1] === S.ring[i][1])
const [nx, nd, b] = S.bays, half = nx * b / 2, deep = nd * b, O = S.ring.map(st)
check("the ring is OSM's outline, and leaves out only that building", all.some(same) && all.filter(r => { const q = r.slice(0, -1); return inside([0, 1].map(i => q.reduce((t, p) => t + p[i] / q.length, 0)), S.ring) }).length === 1)
// OSM's is longer by the roof's lean; ours lies within it, near its middle, and is as deep
const lo = i => Math.min(...O.map(p => p[i])), hi = i => Math.max(...O.map(p => p[i])), long = hi(0) - lo(0) - 2 * half, over = hi(1) - lo(1) - deep
check("the columns stand within OSM's outline", lo(0) < -half && hi(0) > half && Math.abs(lo(0) + hi(0)) < 3 && long > 0 && long < 10, `${long.toFixed(1)} m of it left over in length`)
check('and it is as deep as that outline', over > 0 && over < 5 && Math.abs(lo(1) + hi(1) - deep) < 3.5, `${over.toFixed(1)} m left over in depth`)
const [C, A, H, T] = S.order
check('column, frieze, cornice and parapet rise in that order', C > S.floor + 12 && A > C + 2 && H > A + 1.5 && T > H && T < 23)
check('the columns leave room between them for the windows', b - 2 * S.r > 2.4)
const [c0, c1, e0, e1] = S.court, [dd, dr, d0, d1] = S.dome
check('the courts lie inside the walls', c0 < c1 && c1 < half - 4 && e0 > b + 4 && e1 < deep - 4)
check('the dome sits between the courts and shows over the parapet', dr + 0.6 < c0 && dd - dr > e0 - 2 && dd + dr < e1 + 2 && d0 > H && d1 > T + 3)
check('the steps stay between the corners of the foot', S.steps + 10 * 0.36 * 1.3 < half + 1.3)
const others = all.filter(r => !same(r)).map(r => r.map(st)).filter(r => r.some(p => Math.hypot(...p) < 200)), e = half + 2
const edge = []; for (let t = 0; t <= 1; t += 0.05) edge.push([-e + 2 * e * t, -6], [-e + 2 * e * t, deep + 4.5], [-e, -6 + (deep + 10.5) * t], [e, -6 + (deep + 10.5) * t])
check('no other building is touched', !edge.some(p => others.some(r => inside(p, r))) && !others.some(r => r.some(p => Math.abs(p[0]) < e && p[1] > -6 && p[1] < deep + 4.5)))
check('the downloaded museum is gone', !read('data/warehouse.json').includes('museum_center') && !existsSync(here('data/models/wh_museum_center.glb')))
process.exit(bad ? 1 : 0)
