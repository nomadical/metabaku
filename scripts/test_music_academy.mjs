#!/usr/bin/env node
// Checks the Music Academy, its forecourt and its Opera Studio (data/landmarks.json, src/musicAcademyCore.mjs):  node scripts/test_music_academy.mjs
import { readFileSync, existsSync } from 'node:fs'
import * as K from '../src/musicAcademyCore.mjs'
import { line } from '../src/letters.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).musicAcademy, a = S.turn * Math.PI / 180
// [lon, lat] -> x along the front, z out of it (cityMosques.mjs, plan)
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * 84815, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), -S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const toLine = (p, q, r) => { const d = [r[0] - q[0], r[1] - q[1]], t = Math.max(0, Math.min(1, ((p[0] - q[0]) * d[0] + (p[1] - q[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))); return Math.hypot(q[0] + d[0] * t - p[0], q[1] + d[1] * t - p[1]) }
const toRing = (p, r) => Math.min(...r.map((q, i) => toLine(p, q, r[(i + 1) % r.length])))
const all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r), same = (r, s) => r.length === s.length && r.every((p, i) => p[0] === s[i][0] && p[1] === s[i][1])
const mid = r => { const q = r.slice(0, -1); return [0, 1].map(i => q.reduce((t, p) => t + p[i] / q.length, 0)) }
const gone = all.filter(r => [S.ring, S.opera].some(s => same(r, s) || inside(mid(r), s)))
check("the rings are OSM's outlines, and leave out those two buildings and no other", gone.length === 2 && gone.some(r => same(r, S.ring)) && gone.some(r => same(r, S.opera)), `${gone.length}`)
const O = S.ring.map(st), W = K.WING, M = K.MID, worst = (P, r) => Math.max(...P.map(p => toRing(p, r)))
const main = [[W.west, W.z], [M.half, W.z], [M.half, 0], [-M.half, 0], [-M.half, W.z], [W.east, W.z], [W.east, W.back], [K.NOTCH[0], W.back], [K.NOTCH[0], K.NOTCH[3]], [K.NOTCH[1], K.NOTCH[3]], [K.NOTCH[1], W.back], [W.west, W.back]]
check("the academy's plan lies on OSM's outline, to a metre", worst(main, O) < 1 && worst(O, main) < 1, `${worst(main, O).toFixed(2)}, ${worst(O, main).toFixed(2)} m`)
const P = K.OPERA, box = [[P.x0, P.z0], [P.x1, P.z0], [P.x1, P.z1], [P.x0, P.z1]], Q = S.opera.map(st)
check("so does the Opera Studio's", worst(box, Q) < 1 && worst(Q, box) < 1, `${worst(box, Q).toFixed(2)}, ${worst(Q, box).toFixed(2)} m`)
check('the two stand side by side', P.z1 <= W.back && W.back - P.z1 < 0.3)
check('six columns stand in the portico, evenly', Math.abs(K.colX(0) + K.colX(K.COLUMN.n - 1)) < 1e-9 && K.colX(K.COLUMN.n - 1) + K.COLUMN.r * 1.3 < M.open + 0.1 && K.COLUMN.z > M.back)
check('the heights rise in order', [K.PLAZA, K.FLOOR, M.soffit, M.attic, M.frieze, M.low, M.top].every((v, i, A) => !i || v > A[i - 1]) && [W.belt, W.band, W.sill, ...W.arch, W.frieze, W.roof, W.top, M.attic].every((v, i, A) => !i || v > A[i - 1]))
check('the avenue front runs without a gap to the Opera Studio, its bays inside each part', K.AVENUE.every(([u0, u1, , n, from, w], i) => (i ? u0 === K.AVENUE[i - 1][1] : u0 === 0) && from + n * w <= u1 - u0) && Math.abs(W.z - K.AVENUE.at(-1)[1] - W.back) < 1e-9)
let y = K.FLOOR, z = 0, ok = true; for (const [, h, n, edge] of K.FLIGHTS) { ok &&= Math.abs(y - h) < 1e-9 && edge > z + 1; y = h - n * K.RISE; z = edge + (n - 1) * K.TREAD }
check('the steps lead from the portico to the square without a gap', ok && Math.abs(y - K.PLAZA) < 1e-9, `to ${y.toFixed(2)} m`)
const r = K.PLAZA / K.SQUARE.steps; check('they and those to the pavement can be climbed', K.RISE > 0.13 && K.RISE < 0.18 && r > 0.13 && r < 0.18, `${(r * 100).toFixed(1)} cm`)
const mon = JSON.parse(read('data/monuments.json')).monuments.find(m => m.id === 'n2041604165'), p = st(mon.at)
const glb = readFileSync(here('data/models/hajibeyov_monument.glb')), J = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12))), A = J.accessors[1], nd = J.nodes[0], size = [0, 1, 2].map(i => (A.max[i] - A.min[i]) / 32767 * nd.scale[i])
check('its bronze is 2.9 m high, fits on the stone and is light enough', Math.abs(size[1] - 2.9) < 0.01 && Math.abs(A.min[1] / 32767 * nd.scale[1] + nd.translation[1]) < 0.01 && size[0] < 2 * K.MONUMENT.side && size[2] < 2.7 && J.accessors[0].count / 3 < 36000, `${size.map(v => v.toFixed(2))} m, ${J.accessors[0].count / 3} triangles`)
check('the carved name fits its round front', K.CARVED.every((t, i) => line(t).w * [0.125, 0.165, 0.085][i] < 1.6))
check('the monument stands on its platform, clear of the steps, raised with the square', Math.abs(p[0]) < 0.6 && Math.abs(p[1] - K.MONUMENT.z) < 0.15 && p[1] - 2.4 > z && Math.abs(mon.up - K.PLAZA - K.MONUMENT.step * K.MONUMENT.steps) < 0.1 && mon.ph === K.MONUMENT.h, `${p.map(v => v.toFixed(1))}, up ${mon.up}`)
check('the names fit', line(K.NAME[0]).w * 0.42 < 2 * M.open && line(K.SCHOOL[1]).w * 0.36 < 5 && line(K.STUDIO[1]).w * 0.42 < 4.2)
const F = K.SQUARE.front + K.SQUARE.steps * K.TREAD, X = K.SQUARE.bed, foot = [[-X, W.z], [-X, 11.4], [-K.SQUARE.half - 0.3, 11.4], [-K.SQUARE.half, F], [K.SQUARE.half, F], [K.SQUARE.half + 0.3, 11.4], [X, 11.4], [X, W.z], [W.west, W.z], [W.west, P.z0], [P.x0, P.z0], [P.x0, W.z]]
let road = 99; for (const q of JSON.parse(read('data/roads.json')).roads) { const L = q.p.map(st); if (q.t) continue; for (let i = 1; i < L.length; i++) for (let j = 0; j < foot.length; j++) for (let k = 0; k <= 20; k++) road = Math.min(road, toLine([0, 1].map(c => foot[j][c] + (foot[(j + 1) % foot.length][c] - foot[j][c]) * k / 20), L[i - 1], L[i])) }
check('walls, square and steps keep clear of the streets', road > 4, `${road.toFixed(1)} m to the middle of the nearest`)
check('no other building is touched', !all.some(q => !same(q, S.ring) && !same(q, S.opera) && q.map(st).some(v => inside(v, foot))))
const g = JSON.parse(read('data/buildings_gba.json')), hit = g.buildings.filter(b => { let u = 0, v = 0, x = 0, w = 0, n = 0; for (let k = 1; k < b.length - 1; k += 2) { u += b[k]; v += b[k + 1]; x += u; w += v; n++ } return inside(st([g.center[0] + x / n * g.q, g.center[1] + w / n * g.q]), foot) })
check('no satellite house stands in it', hit.length === 0, `${hit.length}`)
check('the downloaded academy is gone', !read('data/warehouse.json').includes('music_academy') && !existsSync(here('data/models/wh_music_academy.glb')) && !read('index.html').includes('Music Academy: <a'))
process.exit(bad ? 1 : 0)
