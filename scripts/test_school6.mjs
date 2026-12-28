#!/usr/bin/env node
// Checks School 6 (data/landmarks.json, src/school6.mjs):  node scripts/test_school6.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).school6, K = 111320 * Math.cos(40.375 * Math.PI / 180), a = S.turn * Math.PI / 180
// [lon, lat] -> s west along the park front, d in from it
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * K, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r), same = r => r.length === S.ring.length && r.every((p, i) => p[0] === S.ring[i][0] && p[1] === S.ring[i][1])
const O = S.ring.slice(0, -1).map(st), W = S.walls, off = Math.max(...W.map(w => Math.min(...O.map(p => Math.hypot(p[0] - w[0], p[1] - w[1])))))
check("the walls keep to OSM's outline", all.some(same) && W.length === O.length && off < 0.8, `worst corner ${off.toFixed(2)} m`)
check('every roof stands on walls', S.roofs.flatMap(([s0, s1, d0, d1]) => [[s0 + 0.1, d0 + 0.1], [s1 - 0.1, d0 + 0.1], [s1 - 0.1, d1 - 0.1], [s0 + 0.1, d1 - 0.1]]).every(p => inside(p, W)))
const p = S.pavilion, h = S.storeys
check('the storeys rise evenly, then roof, pavilion and dome', h.every((v, i) => !i || v - h[i - 1] > 2.4) && h.at(-1) < S.top && h.at(-1) + 2 < p.h && p.h < p.dome)
check("the pavilion is where OSM's front steps out, its upper wall behind the columns", W.some(w => w[0] === p.from && w[1] === p.out) && W.some(w => w[0] === p.to && w[1] === p.out) && p.back - p.out > 2 && p.back < 0)
const others = all.filter(r => !same(r)).map(r => r.map(st)).filter(r => r.some(q => Math.hypot(...q) < 160)), c = (p.from + p.to) / 2
check('stairs, gallery and canopy touch no other building', ![[c - 6, p.out - 2.3], [c + 6, p.out - 2.3], [1, -1.8], [72, -1.8], [23.8, 19], [23.8, 26.5]].some(q => others.some(r => inside(q, r))))
check('the downloaded school is gone', !read('data/warehouse.json').includes('school_6_baku') && !existsSync(here('data/models/wh_school_6_baku.glb')))
process.exit(bad ? 1 : 0)
