#!/usr/bin/env node
// Checks the house with the round loggias (data/landmarks.json, src/loggiaHouseCore.mjs):  node scripts/test_loggia_house.mjs
import { readFileSync, existsSync } from 'node:fs'
import * as K from '../src/loggiaHouseCore.mjs'
import { line } from '../src/letters.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8'), near = (v, w, d) => Math.abs(v - w) < d
const S = JSON.parse(read('data/landmarks.json')).loggiaHouse, a = S.turn * Math.PI / 180
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * 84800, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), -S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const same = (r, s) => r.length === s.length && r.every((p, i) => p[0] === s[i][0] && p[1] === s[i][1]), all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r)
check('the ring is an outline of OSM', all.filter(r => same(r, S.ring)).length === 1)
const P = K.PLAN, B = [P.south, P.bend, P.north, P.northBack, ...P.court, P.southBack], O = S.ring.map(st), off = B.map(p => Math.min(...O.map(q => Math.hypot(p[0] - q[0], p[1] - q[1]))))
check("every corner is the outline's", Math.max(...off) < 0.4, Math.max(...off).toFixed(2))
check('the bays fill the long front', K.BAYS[0] > 1.7 && K.LONG - K.BAYS.at(-1) > 1.7 && K.BAYS.length === 9)
const n = K.NOBLE; check('twin windows fit under their arch, arches between the pilasters', n.off + n.half < n.arch && n.arch + 0.24 < K.PITCH / 2 && n.off > n.half + 0.1)
check('no floor runs into the next', K.SHOP.sign[1] < K.BAND[0] && n.sill > K.BAND[1] && n.at + n.arch + 0.24 < K.ENTAB[0] && K.SECOND.sill > K.ENTAB[1] && K.SECOND.spring + K.SECOND.half < K.STRING && K.THIRD.sill > K.STRING && K.THIRD.top < K.CORNICE[0])
const L = K.LOGGIA.cols; check('the loggia ends at the bend, alike to both sides', near(L[3][0], K.SHORT, 0.01) && L[1][1] === L[2][1] && near(L[1][0] - L[0][0], L[3][0] - L[2][0], 0.15)); check('its parapets are high enough', K.LOGGIA.rail2 - K.ENTAB[1] > 1 && K.LOGGIA.rail3 - K.STRING > 1.1)
check('the shop names can be written', ['BVLGARI', 'TIFFANY'].every(t => line(t).w > 0))
const others = all.filter(r => !same(r, S.ring)); check('no other building is touched', !others.some(r => { const Q = r.map(st); return Q.some(p => inside(p, B)) || B.some(p => inside(p, Q)) }))
const g = JSON.parse(read('data/buildings_gba.json')), hit = g.buildings.filter(b => { let u = 0, v = 0; const q = []; for (let k = 1; k < b.length - 1; k += 2) { u += b[k]; v += b[k + 1]; q.push(st([g.center[0] + u * g.q, g.center[1] + v * g.q])) } return q.some(p => inside(p, B)) || B.some(p => inside(p, q)) })
check('no satellite house touches it', hit.length === 0, `${hit.length}`)
check('the downloaded model is gone', !read('data/warehouse.json').includes('"residential_block"') && !existsSync(here('data/models/wh_residential_block.glb')) && !/Residential block:/.test(read('index.html') + read('README.md')))
process.exit(bad ? 1 : 0)
