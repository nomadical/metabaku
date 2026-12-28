#!/usr/bin/env node
// Checks the former Central Bank (data/landmarks.json, src/centralBank.mjs):  node scripts/test_central_bank.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).centralBank, K = 111320 * Math.cos(40.375 * Math.PI / 180), a = S.turn * Math.PI / 180
// [lon, lat] -> s south along the avenue, d in from it
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * K, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r), same = r => r.length === S.ring.length && r.every((p, i) => p[0] === S.ring[i][0] && p[1] === S.ring[i][1])
const O = S.ring.map(st), [fold, corner, wing] = S.half, [out] = S.front, [ts, td, tw] = S.tower, h = tw * Math.SQRT1_2, [cs, cd, c0, c1] = S.canopy
const shaft = f => [[f * ts, td], [f * (ts + h), td + h], [f * ts, td + 2 * h], [f * (ts - h), td + h]]
check("the ring is OSM's outline, and leaves out only that building", all.some(same) && all.filter(r => { const q = r.slice(0, -1); return inside([0, 1].map(i => q.reduce((t, p) => t + p[i] / q.length, 0)), S.ring) }).length === 1)
// OSM drew the roof, which leans towards the avenue in the imagery: the same front, 13 to 17 m nearer, up to 6 m along
const near = p => Math.min(...O.map(q => Math.hypot(p[0] - q[0], p[1] - q[1])))
let best = [99]; for (let i = 0; i <= 8; i += 0.5) for (let j = -20; j <= -8; j += 0.5) { const e = Math.max(...[[-fold, 0], [fold, 0], [-corner, -out], [corner, -out]].map(([s, d]) => near([s + i, d + j]))); if (e < best[0]) best = [e, i, j] }
check("moved by the roof's lean, the folded front lies on OSM's", best[0] < 3.2 && best[1] <= 6 && best[2] <= -13 && best[2] >= -17, `worst corner ${best[0].toFixed(1)} m, moved ${best[1]}, ${best[2]}`)
const foot = [...shaft(-1), ...shaft(1), [0, S.apex]]
check('the towers and the back corner stand within the plot', foot.every(p => p[1] < S.yard[2] - 1 && p[0] > S.yard[0] && p[0] < S.yard[1]))
check('the towers join the glass and stand over it', ts - h < wing && ts > wing && S.top > S.glass + 3 && S.top < 56 && S.glass > 42)
check('the low building stands clear of the tower and inside the wall', S.shed[0] >= ts + h - 0.5 && S.shed[3] < S.yard[2] && S.shed[1] < S.yard[1])
const others = all.filter(r => !same(r)).map(r => r.map(st)).filter(r => r.some(p => Math.hypot(...p) < 200))
check('no other building is touched', ![...foot, [0, -cd - 3], [-cs, -out], [cs, -out], [S.shed[1], S.shed[2]], [S.shed[1], S.shed[3]]].some(p => others.some(r => inside(p, r))))
// the steps end before the drive in front
const roads = JSON.parse(read('data/roads.json')).minor.map(r => r.p.map(st)); let gap = 99
for (const r of roads) for (let i = 1; i < r.length; i++) for (let t = 0; t <= 1; t += 0.02) { const p = [r[i - 1][0] + (r[i][0] - r[i - 1][0]) * t, r[i - 1][1] + (r[i][1] - r[i - 1][1]) * t]; if (Math.abs(p[0]) < 12 && p[1] < 0) gap = Math.min(gap, Math.hypot(p[0], p[1] + cd + 3)) }
check('the steps end before the drive', gap > 4, `${gap.toFixed(1)} m to its middle`)
check('the canopy is over a door one can walk through', c0 > 5 && c1 > c0 + 1 && cd > out)
check('the downloaded bank is gone', !read('data/warehouse.json').includes('central_bank') && !existsSync(here('data/models/wh_central_bank.glb')))
process.exit(bad ? 1 : 0)
