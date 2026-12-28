#!/usr/bin/env node
// Checks the Heydar Aliyev Palace (data/landmarks.json, src/aliyevPalaceCore.mjs):  node scripts/test_aliyev_palace.mjs
import { readFileSync, existsSync } from 'node:fs'
import * as K from '../src/aliyevPalaceCore.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).aliyevPalace, a = S.turn * Math.PI / 180
// [lon, lat] -> x along the front, z out of it (cityMosques.mjs, plan)
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * 84815, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), -S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const toLine = (p, q, r) => { const d = [r[0] - q[0], r[1] - q[1]], t = Math.max(0, Math.min(1, ((p[0] - q[0]) * d[0] + (p[1] - q[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))); return Math.hypot(q[0] + d[0] * t - p[0], q[1] + d[1] * t - p[1]) }
const all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r), same = r => r.length === S.ring.length && r.every((p, i) => p[0] === S.ring[i][0] && p[1] === S.ring[i][1])
const mid = r => { const q = r.slice(0, -1); return [0, 1].map(i => q.reduce((t, p) => t + p[i] / q.length, 0)) }
check("the ring is OSM's outline, and leaves out only that building", all.some(same) && all.filter(r => inside(mid(r), S.ring)).length === 1)
const O = S.ring.map(st), back = Math.min(...O.map(p => p[1])), front = Math.max(...O.map(p => p[1])), width = Math.max(...O.map(p => p[0])) - Math.min(...O.map(p => p[0]))
check("the slope's foot lies on OSM's back edge, to two metres", Math.abs(back + K.FOOT) < 2, `${back.toFixed(1)} against ${-K.FOOT}`)
check("the front is as wide as OSM's, to a metre, and 8 m further out", Math.abs(width - 2 * K.HALF) < 1 && Math.abs(front + 8) < 1, `${width.toFixed(1)} m wide, ${(-front).toFixed(1)} m out`)
check('the sides close up from front to back without a gap', K.half(0) === K.HALF && Math.abs(K.half(-K.DEEP) - K.BACK) < 1e-9 && K.PLAIN + K.PANEL * K.PANELS < K.DEEP)
check('their lower edge climbs from the floor to the lip', K.under(-K.MEET) === K.FLOOR && Math.abs(K.under(0) - K.LIP) < 1e-9 && K.under(-K.GLASS) < K.SOFFIT)
check('the heights rise in order', K.FLOOR < K.WING.sill && K.WING.sill < K.EAVE && K.EAVE < K.WING.low && K.WING.low < K.WING.high && K.WING.high < K.LIP && K.LIP < K.SOFFIT && K.SOFFIT < K.TOP)
check('fourteen piers stand between fifteen bays, evenly, inside the walls', Math.abs(K.pierX(0) + K.pierX(K.BAYS - 2)) < 1e-9 && K.pierX(K.BAYS - 2) < K.INNER && K.INNER < K.HALF - 1)
check('the canopies lie in the middle, the doors under them', K.CANOPIES[0] + K.CANOPIES.at(-1) === K.BAYS - 1 && K.DOORS.every(d => K.CANOPIES.includes(d)))
check('the piers stand on the landing, in front of the glass', K.PIER_FRONT.every(([, d]) => d < K.GLASS) && K.PIER_FRONT.at(-1)[0] === K.FLOOR && K.PIER_FRONT.at(-1)[1] >= K.LANDING)
const rise = K.FLOOR / K.STEPS; check('the steps can be climbed', rise > 0.13 && rise < 0.18, `${(rise * 100).toFixed(1)} cm`)
check('the name is all there and fits the front', K.lettering().w * K.LETTER < K.HALF * 1.5 && K.NAME.replace(/ /g, '').length === 18, `${(K.lettering().w * K.LETTER).toFixed(1)} m`)
const e = K.STEPS * K.TREAD - K.LANDING + 1.2, T = K.terrace(0) + 0.2, B = K.terrace(-K.TERRACE.back) + 0.2, foot = [[T, e], [B, -K.TERRACE.back - 5], [-B, -K.TERRACE.back - 5], [-T, e]]
let road = 99; for (const r of JSON.parse(read('data/roads.json')).roads) { const L = r.p.map(st); if (r.t) continue; for (let i = 1; i < L.length; i++) for (let j = 0; j < 4; j++) for (let k = 0; k <= 20; k++) road = Math.min(road, toLine([0, 1].map(c => foot[j][c] + (foot[(j + 1) % 4][c] - foot[j][c]) * k / 20), L[i - 1], L[i])) }
check('terrace and steps keep clear of the streets', road > 11, `${road.toFixed(1)} m to the middle of the nearest`)
check('no other building is touched', !all.some(r => !same(r) && r.map(st).some(p => inside(p, foot))))
const g = JSON.parse(read('data/buildings_gba.json')), hit = g.buildings.filter(b => { let u = 0, v = 0, X = 0, Y = 0, n = 0; for (let k = 1; k < b.length - 1; k += 2) { u += b[k]; v += b[k + 1]; X += u; Y += v; n++ } return inside(st([g.center[0] + X / n * g.q, g.center[1] + Y / n * g.q]), foot) })
check('no satellite house stands in it', hit.length === 0, `${hit.length}`)
check('the downloaded palace is gone', !read('data/warehouse.json').includes('heydar_aliyev_palace') && !existsSync(here('data/models/wh_heydar_aliyev_palace.glb')) && !read('index.html').includes('Heydar Aliyev Palace:'))
process.exit(bad ? 1 : 0)
