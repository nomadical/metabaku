#!/usr/bin/env node
// Checks ISR Plaza (data/landmarks.json, src/isrPlaza.mjs):  node scripts/test_isr_plaza.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).isrPlaza, K = 111320 * Math.cos(40.375 * Math.PI / 180), a = S.turn * Math.PI / 180
// [lon, lat] -> s east along the street front, d in from it
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * K, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r), same = r => r.length === S.ring.length && r.every((p, i) => p[0] === S.ring[i][0] && p[1] === S.ring[i][1])
const O = S.ring.slice(0, -1).map(st), [s0, s1, d0, d1] = S.tower, w = S.wing, foot = [[s0 - w, d0], [s1 + w, d0], [s1 + w, d1], [s0 - w, d1]]
const off = Math.max(...foot.map(p => Math.min(...O.map(q => Math.hypot(p[0] - q[0], p[1] - q[1])))))
check("the tower with its side awnings fills OSM's outline", all.some(same) && off < 0.7, `worst corner ${off.toFixed(2)} m`)
const [G, U] = S.sheets, [k, wide] = S.sheet, half = (s1 - s0) / 2
check('the glass fits its walls: two sheets and the slot on the long fronts, one on the sides', k + wide / 2 < half - 1 && k - wide / 2 > 3.2 && S.side < d1 - d0 - 6)
check('foot, glass and upper storeys rise in that order', G > 4 && U > G + 25 && S.top > U + 8 && S.top < 56)
const c = (s0 + s1) / 2, [cw, cd] = S.canopy, others = all.filter(r => !same(r)).map(r => r.map(st)).filter(r => r.some(p => Math.hypot(...p) < 160))
check('canopy and awnings touch no other building', ![[c - cw / 2 - 1, d0 - cd - 1], [c + cw / 2 + 1, d0 - cd - 1], [s0, d0 - 2.6], [s1, d0 - 2.6]].some(p => others.some(r => inside(p, r))))
check('the downloaded tower is gone', !read('data/warehouse.json').includes('isr_plaza') && !existsSync(here('data/models/wh_isr_plaza.glb')))
process.exit(bad ? 1 : 0)
