#!/usr/bin/env node
// Checks the Russian Drama Theatre (data/landmarks.json, src/russianDramaCore.mjs):  node scripts/test_russian_drama.mjs
import { readFileSync, existsSync } from 'node:fs'
import * as K from '../src/russianDramaCore.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).russianDrama, a = S.turn * Math.PI / 180
// [lon, lat] -> x along the front, z out of it (cityMosques.mjs, plan)
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * 84815, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), -S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const toLine = (p, q, r) => { const d = [r[0] - q[0], r[1] - q[1]], t = Math.max(0, Math.min(1, ((p[0] - q[0]) * d[0] + (p[1] - q[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))); return Math.hypot(q[0] + d[0] * t - p[0], q[1] + d[1] * t - p[1]) }
const toRing = (p, r) => Math.min(...r.map((q, i) => toLine(p, q, r[(i + 1) % r.length])))
const all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r), same = r => r.length === S.ring.length && r.every((p, i) => p[0] === S.ring[i][0] && p[1] === S.ring[i][1])
// as makeLandmarkFilter does: by a building's middle, which for this one lies in its yard, or by its own outline
const mid = r => { const q = r.slice(0, -1); return [0, 1].map(i => q.reduce((t, p) => t + p[i] / q.length, 0)) }, F = read('src/landmarks.mjs')
check("the ring is OSM's outline, and leaves out that building and no other", all.filter(same).length === 1 && all.filter(r => same(r) || inside(mid(r), S.ring)).length === 1 && F.includes('rings.some(r => own(b, r) ||') && /const rings = \[[^\n]*\bdoc\.russianDrama,/.test(F))
const O = S.ring.map(st), off = Math.max(...K.PLAN.map(p => toRing(p, O))), off2 = Math.max(...O.map(p => toRing(p, K.PLAN)))
check("the plan lies on OSM's outline, to a metre and a half", off < 1.5 && off2 < 1.5, `${off.toFixed(2)}, ${off2.toFixed(2)} m`)
const A = K.ARCHES, end = A.from + A.n * A.pitch
check('seven arches fit between the corner and the glass, piers between them', K.archX(0) - A.half > -K.HALF && end + A.pitch / 2 - A.half < K.GLASS.from && A.pitch > 2 * A.half)
check('each lower arch stands inside the one above and further in', K.NEST[0].half < A.half && K.NEST[1].half < K.NEST[0].half && K.NEST[0].spring + K.NEST[0].half < A.spring + A.half && K.NEST[1].spring + K.NEST[1].half < K.NEST[0].spring + K.NEST[0].half && K.RECESS > K.NEST[0].z && K.NEST[0].z > K.NEST[1].z)
check('the piers draw in going down, without a gap', K.TIERS.every((t, i) => i === 0 || t[1] === K.TIERS[i - 1][0] && t[2] < K.TIERS[i - 1][2]) && K.TIERS.at(-1)[0] === 0 && K.TIERS.at(-1)[2] > K.RECESS)
check('the windows fit under the lowest arches', K.WINDOW[0] < K.NEST[1].half && K.WINDOW[1] > K.BASE && K.WINDOW[2] < K.NEST[1].spring)
const G = K.GLASS, h = (G.head - 0.85) / G.rows; check("the porch ends on one of the glass front's bars", Math.abs((G.door[2] - 0.85) / h % 1) < 0.02 || Math.abs((G.door[2] - 0.85) / h % 1) > 0.98)
check('the parts lie side by side up to the east corner', G.from < G.door[0] && G.door[1] < G.to && G.to < K.WING.arch && K.WING.door + 0.6 < K.HALF && K.WING.top < K.TOP && K.TOP < G.top)
check('the names fit their niches', [...K.FRONT_TEXT, ...K.SIDE_TEXT].every(([t, s, y]) => K.line(t).w * s < 2 * K.NEST[1].half - 0.1 && y + s < K.NEST[1].spring))
const D = K.SIDE; check("the side street's windows step down and back", [0, 1].every(i => D.tops[i] > D.tops[i + 1] && D.sills[i] > D.sills[i + 1] && D.feet[i] > D.feet[i + 1] && D.plane[i] > D.plane[i + 1]) && D.plane[2] > D.wall && D.edge - 3 * D.bay > D.end)
const X = K.HALF, foot = [[-X, 0], [18, 0], [18, 3.7], [X, 3.7], [X, -15.6], [X - 0.2, -37], [9.3, -37], [2.4, -39], [-X, -39]]
// beside a street, not past its end: Xaqani's roadway stops a metre before the steps
const past = (p, L, i) => { const d = [L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]], t = ((p[0] - L[i - 1][0]) * d[0] + (p[1] - L[i - 1][1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1); return i === 1 && t < 0 || i === L.length - 1 && t > 1 }
let road = 99; for (const r of JSON.parse(read('data/roads.json')).roads) { const L = r.p.map(st); if (r.t) continue; for (let i = 1; i < L.length; i++) for (let j = 0; j < foot.length; j++) for (let k = 0; k <= 20; k++) { const p = [0, 1].map(c => foot[j][c] + (foot[(j + 1) % foot.length][c] - foot[j][c]) * k / 20); if (!past(p, L, i)) road = Math.min(road, toLine(p, L[i - 1], L[i])) } }
check('steps and walls keep clear of the streets', road > 4, `${road.toFixed(1)} m to the middle of the nearest`)
const g = JSON.parse(read('data/buildings_gba.json')), hit = g.buildings.filter(b => { let u = 0, v = 0, x = 0, y = 0, n = 0; for (let k = 1; k < b.length - 1; k += 2) { u += b[k]; v += b[k + 1]; x += u; y += v; n++ } return inside(st([g.center[0] + x / n * g.q, g.center[1] + y / n * g.q]), O) })
check('no satellite house stands in it', hit.length === 0, `${hit.length}`)
check('the downloaded theatre is gone', !read('data/warehouse.json').includes('russian_drama') && !existsSync(here('data/models/wh_russian_drama.glb')) && !read('index.html').includes('Russian Drama Theatre: <a'))
process.exit(bad ? 1 : 0)
