#!/usr/bin/env node
// Checks the Ministry of Labour and Social Protection (data/landmarks.json, src/labourMinistryCore.mjs):  node scripts/test_labour_ministry.mjs
import { readFileSync, existsSync } from 'node:fs'
import * as K from '../src/labourMinistryCore.mjs'
import { line } from '../src/letters.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).labourMinistry, a = S.turn * Math.PI / 180
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * 84800, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), -S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const same = (r, s) => r.length === s.length && r.every((p, i) => p[0] === s[i][0] && p[1] === s[i][1]), all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r)
check('both rings are outlines of OSM', all.filter(r => same(r, S.ring)).length === 1 && all.filter(r => same(r, S.wing)).length === 1)
const far = (P, O) => Math.max(...P.map(p => Math.min(...O.map(q => Math.hypot(p[0] - q[0], p[1] - q[1]))))), A = K.ARM, W = K.LOW
const tower = [[-K.HALF, 0], [K.HALF, 0], [K.HALF, K.DEEP], [-K.HALF, K.DEEP]], behind = [[A.x[0], K.DEEP], [A.x[0], A.end], [W.x, W.end], [W.x, K.DEEP], [W.court, K.DEEP], [W.court, W.z], [A.x[1], W.z], [A.x[1], K.DEEP]]
const d = [far(tower, S.ring.map(st)), far(behind, S.wing.map(st))]; check("every corner is the outlines'", Math.max(...d) < 0.5, d.map(v => v.toFixed(2)).join(' '))
check('sixteen bars, one wave end each side', K.BARS.length === 16 && K.L.length === 16 && K.R.length === 16)
check('the storeys go up in even steps over two high ones', K.BARS.every((y, i) => !i || (i > 1 ? Math.abs(y - K.BARS[i - 1] - 3.35) < 0.02 : y - K.BARS[i - 1] > 4)) && K.BARS[0] > K.BEAM[1] + 3)
check('foot, bars, cap, frame and raised middle stand in order', K.FLOOR === K.PODIUM.low[0] && K.PODIUM.low[1] < K.PODIUM.high[0] && K.PODIUM.high[1] < K.BEAM[0] && K.BARS.at(-1) < K.ROOF_Y && K.ROOF_Y < K.CAP && K.CAP < K.TOP && K.TOP < K.CROWN)
const Y = Array.from({ length: 600 }, (_, i) => K.BEAM[1] + (K.CAP - K.BEAM[1]) * i / 599), w = Y.map(y => K.right(y) - K.left(y))
check('the wave never closes and never reaches the frame', Math.min(...w) > 9 && Y.every(y => K.left(y) > -K.PIER + 9 && K.right(y) < K.PIER - 9), Math.min(...w).toFixed(1))
check('the wave is smooth', Y.every((y, i) => !i || (Math.abs(K.left(y) - K.left(Y[i - 1])) < 0.06 && Math.abs(K.right(y) - K.right(Y[i - 1])) < 0.06)))
check('it swings west in the middle, as in the pictures', K.left(32) < K.left(60) - 2 && K.left(32) < K.left(9) - 2 && K.right(32) < K.right(60) - 1)
check('at the top it meets the raised middle', Math.abs(K.left(K.CAP) + K.MID) < 0.05 && Math.abs(K.right(K.CAP) - K.MID) < 0.05)
check('the strip of glass lies in the side wall, behind the pale field', K.STRIP.z[0] > K.DEEP && K.STRIP.z[1] < K.PALE && K.PALE < 0 && K.STRIP.y[1] < K.ROOF_Y)
check('the west arm is higher than the rest behind and lower than the tower', A.top > W.top && A.top < K.ROOF_Y && A.bars.every(y => y > A.foot && y < A.top))
const P = K.PORTAL, E = K.STEPS; check('the steps are of a usual height and pass between the posts', K.FLOOR / E.n > 0.12 && K.FLOOR / E.n < 0.18 && E.half <= P.x[0] && E.z === K.TERRACE.z)
check('the beam of the name lies over the doors, under the top of the posts', P.beam[0] > 4.4 && P.beam[1] < P.top && line(K.NAME).w > 0)
const mine = [tower, behind, [[-K.TERRACE.half, 0], [K.TERRACE.half, 0], [K.TERRACE.half, K.GRASS], [-K.TERRACE.half, K.GRASS]]], mid = Q => [Q.reduce((t, p) => t + p[0], 0) / Q.length, Q.reduce((t, p) => t + p[1], 0) / Q.length], inner = Q => { const m = mid(Q); return Q.map(p => [p[0] + (m[0] - p[0]) * 0.03, p[1] + (m[1] - p[1]) * 0.03]) }
const touches = Q => mine.some(M => inner(Q).some(p => inside(p, M)) || inner(M).some(p => inside(p, Q)))
check('no other building is touched, by the terrace neither', !all.filter(r => !same(r, S.ring) && !same(r, S.wing)).some(r => touches(r.map(st))))
const g = JSON.parse(read('data/buildings_gba.json')), hit = g.buildings.filter(b => { let u = 0, v = 0; const q = []; for (let k = 1; k < b.length - 1; k += 2) { u += b[k]; v += b[k + 1]; q.push(st([g.center[0] + u * g.q, g.center[1] + v * g.q])) } return touches(q) })
check('no satellite house touches it', hit.length === 0, `${hit.length}`)
const cross = JSON.parse(read('data/roads.json')).roads.filter(r => r.p.some((p, i) => { if (!i) return false; const B = st(r.p[i - 1]), C = st(p); return Array.from({ length: 21 }, (_, k) => [B[0] + (C[0] - B[0]) * k / 20, B[1] + (C[1] - B[1]) * k / 20]).some(q => mine.some(M => inside(q, M))) })); check('no street runs through it', cross.length === 0, `${cross.length}`)
check('the downloaded model is gone', !read('data/warehouse.json').includes('"labour_ministry"') && !existsSync(here('data/models/wh_labour_ministry.glb')) && !/b4de3e41343f1c16/.test(read('index.html') + read('README.md')))
process.exit(bad ? 1 : 0)
