#!/usr/bin/env node
// Checks the tall house with the two dark oriels (data/landmarks.json, src/orielTowerCore.mjs):  node scripts/test_oriel_tower.mjs
import { readFileSync, existsSync } from 'node:fs'
import * as K from '../src/orielTowerCore.mjs'
import { line } from '../src/letters.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8'), near = (v, w, d) => Math.abs(v - w) < d
const S = JSON.parse(read('data/landmarks.json')).orielTower, a = S.turn * Math.PI / 180
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * 84800, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), -S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const same = (r, s) => r.length === s.length && r.every((p, i) => p[0] === s[i][0] && p[1] === s[i][1]), all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r)
check('the ring is an outline of OSM', all.filter(r => same(r, S.ring)).length === 1)
const B = [[-K.HALF, 0], [K.HALF, 0], [K.HALF, -K.DEEP], [-K.HALF, -K.DEEP]], O = S.ring.map(st), off = B.map(p => Math.min(...O.map(q => Math.hypot(p[0] - q[0], p[1] - q[1]))))
check("every corner is the outline's", Math.max(...off) < 0.8, Math.max(...off).toFixed(2))
const spans = (c, h) => [c - h, c + h], low = [spans(0, K.MIDDLE.half), ...K.ARCHES.map(c => spans(c, K.ARCH.half + 0.36)), spans(K.PORTAL.at, K.PORTAL.half)].sort((p, q) => p[0] - q[0])
check('arches and portals stand side by side along the granite storey', low.every((p, i) => !i || p[0] > low[i - 1][1]) && low.at(-1)[1] < K.HALF)
check('a portal holds its columns and its door', [K.PORTAL, K.MIDDLE].every(p => p.cols[0] - 0.55 > K.DOOR.half + 0.4 && p.cols.at(-1) + 0.55 < p.half))
check('arch, gable and round window end under the entablature', K.ARCH.spring + K.ARCH.half + 0.36 < K.BAND[0] && K.DOOR.gable[1] < K.DOOR.eye - 0.6 && K.DOOR.eye + 0.72 < K.BAND[0])
const O0 = K.ORIEL.at - K.ORIEL.back, O1 = K.ORIEL.at + K.ORIEL.back; check('the loggia strips stand on both sides of an oriel', K.STRIPS[0] + K.STRIP.half < O0 + 0.1 && K.STRIPS[1] - K.STRIP.half > O1 - 0.1 && K.STRIPS[1] + K.STRIP.half + 0.3 < K.HALF)
check('the balconies have their wall between strip and pier', K.BALCONY - 1.35 > K.PIERS[1] + 0.36 && K.BALCONY + 1.35 < K.STRIPS[0] - K.STRIP.half - 0.55)
check('twelve floors end under the cornice', K.sill(K.FLOORS) + K.WIN < K.CORNICE[0] && near(K.floor(1), K.BAND[1], 1e-9)); check('the arched strips end under the shoulder, the shoulder at a floor', K.STRIP.spring + K.STRIP.half + 0.3 < K.SHOULDER && K.SHOULDER > K.floor(K.ARCHED + 1) && K.SHOULDER < K.sill(K.ARCHED + 1))
check("the side's tall fields leave room for the balconies between them", K.SIDE[1][0] - K.SIDE[1][1] - 0.55 > K.SIDE[0][0] + K.FIELD && K.SIDE[1][0] + K.SIDE[1][1] + 0.55 < K.SIDE[2][0] - K.FIELD && K.SIDE[2][0] + K.FIELD < K.DEEP)
check('the lower windows stay under the band, the roof over the cornice', K.LOWER[1] < K.BAND[1] - 0.45 && K.ROOF[0] > K.CORNICE[1] && K.ROOF[1] > K.ROOF[0]); check("the bank's name can be written", line('ABB').w > 0)
const others = all.filter(r => !same(r, S.ring)); check('no other building is touched', !others.some(r => { const Q = r.map(st); return Q.some(p => inside(p, B)) || B.some(p => inside(p, Q)) }))
const g = JSON.parse(read('data/buildings_gba.json')), hit = g.buildings.filter(b => { let u = 0, v = 0; const q = []; for (let k = 1; k < b.length - 1; k += 2) { u += b[k]; v += b[k + 1]; q.push(st([g.center[0] + u * g.q, g.center[1] + v * g.q])) } return q.some(p => inside(p, B)) || B.some(p => inside(p, q)) })
check('no satellite house touches it', hit.length === 0, `${hit.length}`)
check('the downloaded model is gone', !read('data/warehouse.json').includes('"bldg_aea0"') && !existsSync(here('data/models/wh_bldg_aea0.glb')) && !/aea02f8a9c32800f/.test(read('index.html') + read('README.md')))
process.exit(bad ? 1 : 0)
