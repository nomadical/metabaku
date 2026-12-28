#!/usr/bin/env node
// Checks the Lutheran church (data/landmarks.json, src/lutheranChurch.mjs):  node scripts/test_lutheran_church.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).lutheranChurch, K = 111320 * Math.cos(40.375 * Math.PI / 180), a = S.turn * Math.PI / 180
// [lon, lat] -> s from the street end into the church, d across it
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * K, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), x * Math.cos(a) - y * Math.sin(a)] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r), same = r => r.length === S.ring.length && r[0][0] === S.ring[0][0] && r[0][1] === S.ring[0][1]
const R = S.ring.map(st), others = all.filter(r => !same(r)).map(r => r.map(st)).filter(r => r.some(p => Math.hypot(...p) < 90))
check("it stands on OSM's outline", all.some(same) && Math.abs(Math.min(...R.map(p => p[0]))) < 0.6 && Math.abs(Math.max(...R.map(p => p[0])) - S.length) < 0.6)
check('the hall and its buttresses keep inside it', S.half + 0.95 < Math.max(...R.map(p => Math.abs(p[1]))) + 0.1)
const [c, t] = S.tower, spots = [[c - t - 3, 0], [c - t - 1.1, -3], [c - t - 1.1, 3], [S.length + 3.4, -1.7], [S.length + 3.4, 1.7], [S.length + 1.7, 3.6], [S.length + 1.7, -3.6]]
check('tower, steps and apse touch no other building', !spots.some(p => others.some(r => inside(p, r))))
check('wing, gable and tower follow one another', S.wing > c - t && S.wing < S.gable && c + t < S.gable && S.gable < S.length / 4)
check('eave, ridge, storey, belfry and spire rise in that order', S.eave < S.ridge && S.ridge < S.storey && S.storey < S.belfry && S.belfry + 8 < S.spire)
check('the space kept free of trees is before the door', S.clear.map(st).every(([s, d]) => s < c - t + 0.1 && Math.abs(d) < 4))
check('the downloaded church is gone', !read('data/warehouse.json').includes('lutheran') && !existsSync(here('data/models/wh_lutheran_church_of_the_savio.glb')))
process.exit(bad ? 1 : 0)
