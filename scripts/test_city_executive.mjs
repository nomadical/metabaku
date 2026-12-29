#!/usr/bin/env node
// Checks the Baku City Executive Power (data/landmarks.json, src/cityExecutive.mjs):  node scripts/test_city_executive.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).cityExecutive, K = 111320 * Math.cos(40.375 * Math.PI / 180), a = S.turn * Math.PI / 180
// [lon, lat] -> s north along the street, d in from it
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * K, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), x * Math.cos(a) - y * Math.sin(a)] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r), same = r => r.length === S.ring.length && r[0][0] === S.ring[0][0] && r[0][1] === S.ring[0][1]
const O = S.ring.slice(0, -1).map(st), off = Math.max(...S.walls.map((w, i) => Math.min(...O.map(p => Math.hypot(p[0] - w[0], p[1] - w[1])))))
check("the squared-up walls keep to OSM's outline", all.some(same) && S.walls.length === O.length && off < 0.7, `worst corner ${off.toFixed(2)} m`)
const area = r => Math.abs(r.reduce((t, p, i) => { const q = r[(i + 1) % r.length]; return t + p[0] * q[1] - q[0] * p[1] }, 0)) / 2, on = S.roofs.flatMap(([s0, s1, d0, d1]) => [[s0 + 0.1, d0 + 0.1], [s1 - 0.1, d0 + 0.1], [s1 - 0.1, d1 - 0.1], [s0 + 0.1, d1 - 0.1]])
check('every roof stands on walls', on.every(p => inside(p, S.walls)), `${area(S.walls).toFixed(0)} m2 of building`)
const [G, F1, F2, H] = S.storeys, [t0, t1, d1] = S.tower
check('storeys, cornice and roof rise in that order', G < F1 && F1 + 3.1 < F2 && F2 + 2.5 < H && H < S.roof)
check('the tower stands before the raised middle, at its centre', d1 < S.front && Math.abs((t0 + t1) / 2 - (S.middle[0] + S.middle[1]) / 2) < 0.1 && t0 > S.middle[0] && t1 < S.middle[1])
const others = all.filter(r => !same(r)).map(r => r.map(st)).filter(r => r.some(p => Math.hypot(...p) < 160)), spots = [[t0, d1], [t1, d1], [(t0 + t1) / 2, d1 - 2]]
check('tower and balcony touch no other building', !spots.some(p => others.some(r => inside(p, r))))
check('the space kept free of trees is round the tower', S.clear.map(st).every(([s, d]) => s > S.middle[0] && s < S.middle[1] && d < S.front && d > d1 - 6))
check('the downloaded building is gone', !read('data/warehouse.json').includes('city_executive2') && !existsSync(here('data/models/wh_city_executive2.glb')))
process.exit(bad ? 1 : 0)
