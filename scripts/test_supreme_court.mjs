#!/usr/bin/env node
// Checks the Supreme Court (data/landmarks.json, src/supremeCourtCore.mjs):  node scripts/test_supreme_court.mjs
import { readFileSync, existsSync } from 'node:fs'
import * as K from '../src/supremeCourtCore.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).supremeCourt, a = S.turn * Math.PI / 180
// [lon, lat] -> x along the front, z out of it (cityMosques.mjs, plan)
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * 84815, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), -S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r), same = r => r.length === S.ring.length && r.every((p, i) => p[0] === S.ring[i][0] && p[1] === S.ring[i][1])
const mid = r => { const q = r.slice(0, -1); return [0, 1].map(i => q.reduce((t, p) => t + p[i] / q.length, 0)) }
check("the ring is OSM's outline, and leaves out only that building", all.some(same) && all.filter(r => inside(mid(r), S.ring)).length === 1)
const P = K.PORTICO, W = [...K.WALLS, [-P.half, P.out], [P.half, P.out]], O = S.ring.map(st)
const off = O.map(p => Math.min(...W.map((q, i) => { const r = W[(i + 1) % W.length], d = [r[0] - q[0], r[1] - q[1]], t = Math.max(0, Math.min(1, ((p[0] - q[0]) * d[0] + (p[1] - q[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))); return Math.hypot(q[0] + d[0] * t - p[0], q[1] + d[1] * t - p[1]) })))
check("every corner of OSM's outline lies on our walls, to a metre and a half", Math.max(...off) < 1.5, `${Math.max(...off).toFixed(2)} m at worst`)
check('the heights rise in order', P.floor < K.SILL && K.SILL < K.COLUMN && K.COLUMN < K.CORNICE && P.top < P.cornice && P.cornice < P.apex && K.CORNICE < K.ATTIC.top && K.ATTIC.top < K.UPPER.top && K.UPPER.top < K.TOP.top && K.TOP.top < K.PYRAMID.foot && K.PYRAMID.foot < K.PYRAMID.top)
const gap = K.columnX(1) - K.columnX(0); check('eight columns stand clear of each other, inside the portico', P.columns === 8 && gap > 4 * P.r && Math.abs(K.columnX(7)) + P.r < P.half, `${gap.toFixed(2)} m apart`)
check('no two columns stand before the middle door', Math.abs(K.columnX(3)) > 0.95 + P.r * 0.5 && P.columns % 2 === 0)
const rise = P.floor / (K.STEPS + 1); check('the steps can be climbed', rise > 0.13 && rise < 0.18, `${(rise * 100).toFixed(1)} cm`)
check('the name is all there and fits the frieze', K.lettering().w * 0.62 < 9 && K.lettering().strokes.length > 30)
const box = [[-K.HALF - K.SIDE.out, 8], [K.HALF + K.SIDE.out, 8], [K.HALF + K.SIDE.out, -K.DEEP - 4], [-K.HALF - K.SIDE.out, -K.DEEP - 4]]
check('no other building is touched', !all.some(r => !same(r) && r.map(st).some(p => inside(p, box))))
const g = JSON.parse(read('data/buildings_gba.json')), hit = g.buildings.filter(b => { let u = 0, v = 0, X = 0, Y = 0, n = 0; for (let k = 1; k < b.length - 1; k += 2) { u += b[k]; v += b[k + 1]; X += u; Y += v; n++ } return inside(st([g.center[0] + X / n * g.q, g.center[1] + Y / n * g.q]), box) })
check('no satellite house stands in it', hit.length === 0, `${hit.length}`)
check('the downloaded court is gone', !read('data/warehouse.json').includes('supreme_court') && !existsSync(here('data/models/wh_supreme_court.glb')) && !read('index.html').includes('Supreme Court:'))
process.exit(bad ? 1 : 0)
