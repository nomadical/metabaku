#!/usr/bin/env node
// Checks Azəriqaz and the stone house beside it (data/landmarks.json, src/azeriqazCore.mjs):  node scripts/test_azeriqaz.mjs
import { readFileSync, existsSync } from 'node:fs'
import * as K from '../src/azeriqazCore.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).azeriqaz, a = S.turn * Math.PI / 180
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * 84815, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), -S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const same = (r, s) => r.length === s.length && r.every((p, i) => p[0] === s[i][0] && p[1] === s[i][1]), all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r)
check('both rings are outlines of OSM', all.filter(r => same(r, S.ring)).length === 1 && all.filter(r => same(r, S.house)).length === 1)
const O = S.ring.map(st), H = S.house.map(st), xs = O.map(p => p[0]), near = (v, w, d) => Math.abs(v - w) < d
check('the front is as long as the outline', near(Math.max(...xs), K.HALF, 0.4) && near(Math.min(...xs), -K.HALF, 0.4), `${Math.min(...xs).toFixed(2)} ${Math.max(...xs).toFixed(2)}`)
const zs = O.map(p => p[1]); check('and the building lies within its depth', Math.max(...zs) > 0 && Math.max(...zs) < 2 && Math.min(...zs) < -K.DEEP, `${Math.min(...zs).toFixed(2)} ${Math.max(...zs).toFixed(2)}`)
const h = K.HOUSE, L = [[h.x0, h.z1], [h.x1, h.z1], [h.x1, h.z0], [h.wing, h.z0], [h.wing, h.back], [h.x0, h.back]], off = L.map(p => Math.min(...H.map(q => Math.hypot(p[0] - q[0], p[1] - q[1]))))
check("the stone house's corners are the outline's", Math.max(...off) < 0.5, Math.max(...off).toFixed(2)); check('it stands beside the office, not in it', h.x0 >= K.HALF)
check('no storey is out of line', K.LEVELS.every((v, i, A) => i < 2 || near(v - A[i - 1], K.FLOOR, 1e-6)) && K.SILL < K.FLOOR / 2)
check('the pillars stand in order, five of them, on the front', K.PILLARS.length === 5 && K.PILLARS.every(([p, q], i, A) => q - p > 0.7 && q - p < 1.2 && (!i || q < A[i - 1][0])) && near(K.PILLARS[0][1], K.HALF, 1e-6) && near(K.PILLARS[4][0], -K.HALF, 1e-6))
check('the pink bars lie on the wing', K.BARS.every(([y, p, q]) => q < p && q >= K.SOUTH.x1 - 0.01 && p <= K.NORTH.x0 + 0.01 && y < K.TOP.wing - 0.6)); check('and the upright ones on the tower', K.RODS.every(([x, p, q]) => x > K.SIGN.x0 && x < K.SIGN.x1 && p < K.SIGN.y0 && q > K.SIGN.y1 && q < K.TOP.tower - 0.75))
check('the name fits its band', K.SIGN.text[0] > K.SIGN.x0 && K.SIGN.text[1] < K.SIGN.x1); check('one walks under the canopy upright', K.CANOPY.y - K.LAND > K.DOOR.h + 0.5)
const rise = K.LAND / K.STEPS; check('the steps can be climbed', rise > 0.12 && rise < 0.19 && K.stairEnd < K.APRON, rise.toFixed(3))
const others = all.filter(r => !same(r, S.ring) && !same(r, S.house)), B = [[-K.HALF, 0], [K.HALF, 0], [K.HALF, -K.DEEP], [-K.HALF, -K.DEEP]]
check('no other building is touched', !others.some(r => { const Q = r.map(st); return Q.some(p => inside(p, B) || inside(p, L)) || [...B, ...L].some(p => inside(p, Q)) }))
const g = JSON.parse(read('data/buildings_gba.json')), hit = g.buildings.filter(b => { let u = 0, v = 0; const q = []; for (let k = 1; k < b.length - 1; k += 2) { u += b[k]; v += b[k + 1]; q.push(st([g.center[0] + u * g.q, g.center[1] + v * g.q])) } return q.length && inside([0, 1].map(i => q.reduce((t, p) => t + p[i], 0) / q.length), [...B]) })
check('no satellite house stands in it', hit.length === 0, `${hit.length}`)
check('the downloaded model is gone', !read('data/warehouse.json').includes('"azeriqaz_socar"') && !existsSync(here('data/models/wh_azeriqaz_socar.glb')) && !/AzeriQaz \(SOCAR\)/.test(read('index.html') + read('README.md')))
process.exit(bad ? 1 : 0)
