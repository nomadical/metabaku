#!/usr/bin/env node
// Checks the Baku City Main Police Department (data/landmarks.json, src/policeHeadquartersCore.mjs):  node scripts/test_police_headquarters.mjs
import { readFileSync, existsSync } from 'node:fs'
import * as K from '../src/policeHeadquartersCore.mjs'
import { line } from '../src/letters.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).policeHeadquarters, a = S.turn * Math.PI / 180
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * 84800, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), -S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const same = (r, s) => r.length === s.length && r.every((p, i) => p[0] === s[i][0] && p[1] === s[i][1]), all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r)
check('the ring is an outline of OSM', all.filter(r => same(r, S.ring)).length === 1)
const c = K.COURT, B = [[-K.HALF, K.OUT], [K.HALF, K.OUT], [K.HALF, K.DEEP], [c.half, K.DEEP], [c.half, c.z], [-c.half, c.z], [-c.half, K.DEEP], [-K.HALF, K.DEEP]], O = S.ring.map(st), off = B.map(p => Math.min(...O.map(q => Math.hypot(p[0] - q[0], p[1] - q[1]))))
check("every corner is the outline's", Math.max(...off) < 0.8, Math.max(...off).toFixed(2))
const apart = (L, l) => L.every(([p, q], i) => p < q && p >= 0 && q <= l && (!i || p > L[i - 1][1] + 0.3))
check('the strips of glass stand apart, inside their corner', apart(K.STRIPS, K.HALF - K.WING) && apart(K.SSTRIPS, K.OUT - K.SIDE.end))
check('the windows of the white wall stand apart, between the middle and the corner', K.X.every((x, i) => x - K.W > (i ? K.X[i - 1] + K.W + 0.3 : K.BAY.half) && x + K.W < K.WING))
check("the side's three windows fit its white part", K.SX.at(-1) + K.W < (K.SIDE.end - K.SIDE.far) / 2 && K.SX[1] - K.SX[0] > 2 * K.W + 0.3 && Math.abs(K.BAND.side[2][1]) < (K.SIDE.end - K.SIDE.far) / 2)
check('four storeys of them, the long windows over them, then the parapet', K.ROWS.every((y, i) => y - K.H > (i ? K.ROWS[i - 1] + K.H + 0.5 : K.PLINTH)) && K.ROWS[3] + K.H < K.BAND.foot && K.BAND.foot < K.BAND.glass[0] && K.BAND.glass[1] < K.PARAPET.white[0] && K.PARAPET.white[1] < K.PARAPET.wing[1])
check('the grey corners: two parts of glass, the long window, the parapet', K.PLINTH < K.LOWER[0] && K.LOWER[1] < K.UPPER[0] && K.UPPER[1] < K.TOPS[0] && K.TOPS[1] < K.PARAPET.wing[0])
const b = K.BAY, f = Math.hypot(b.half - b.flat, b.z - b.end); check('the bent middle: it comes forward, holds its strips, is the highest', b.z > b.end && b.end > 0 && apart(b.strips, f) && b.mid < b.flat && b.glass[1] < b.foot && b.top[0] > K.PARAPET.wing[1] && b.top[1] > b.top[0])
check('the emblem stands over the glass, under the top', K.EMBLEM.y - K.EMBLEM.h / 2 > b.foot && K.EMBLEM.y + K.EMBLEM.h / 2 * 1.12 < b.top[1])
check('the canopy lies over the doors and under the glass, its columns inside', K.CANOPY.y[0] > 4.25 && K.CANOPY.y[1] < b.glass[0] && K.CANOPY.cols.at(-1) + 0.47 < K.CANOPY.half && K.CANOPY.out < K.STEPS.z)
check('the steps are of a usual height, and end before the fence', K.FLOOR / K.STEPS.n > 0.12 && K.FLOOR / K.STEPS.n < 0.18 && K.STEPS.z + K.STEPS.n * K.STEPS.tread < 10 && Math.min(...K.YARD.z) > 14)
check('the name can be written', line(K.NAME.replaceAll('Ş', 'S')).w > 0)
const Y = [[K.YARD.x[0], K.YARD.z[0]], [K.YARD.x[1], K.YARD.z[1]], [K.YARD.x[1], K.YARD.back], [K.YARD.x[0], K.YARD.back]], touches = Q => Q.some(p => inside(p, B) || inside(p, Y)) || [...B, ...Y].some(p => inside(p, Q))
check('no other building is touched, by the yard neither', !all.filter(r => !same(r, S.ring)).some(r => touches(r.map(st))))
const g = JSON.parse(read('data/buildings_gba.json')), hit = g.buildings.filter(b => { let u = 0, v = 0; const q = []; for (let k = 1; k < b.length - 1; k += 2) { u += b[k]; v += b[k + 1]; q.push(st([g.center[0] + u * g.q, g.center[1] + v * g.q])) } return touches(q) })
check('no satellite house touches it', hit.length === 0, `${hit.length}`)
const roads = JSON.parse(read('data/roads.json')).roads, cross = roads.filter(r => r.p.some((p, i) => { if (!i) return false; const A = st(r.p[i - 1]), C = st(p); return Array.from({ length: 21 }, (_, k) => [A[0] + (C[0] - A[0]) * k / 20, A[1] + (C[1] - A[1]) * k / 20]).some(q => inside(q, Y)) })); check('no street runs through the yard', cross.length === 0, `${cross.length}`)
check('the downloaded model is gone', !read('data/warehouse.json').includes('"police_hq"') && !existsSync(here('data/models/wh_police_hq.glb')) && !/b27e1a4df26a0b67/.test(read('index.html') + read('README.md')))
process.exit(bad ? 1 : 0)
