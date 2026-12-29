#!/usr/bin/env node
// Checks the State Property Committee's tower (data/landmarks.json, src/statePropertyCore.mjs):  node scripts/test_state_property.mjs
import { readFileSync, existsSync } from 'node:fs'
import * as K from '../src/statePropertyCore.mjs'
import { line } from '../src/letters.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).stateProperty, a = S.turn * Math.PI / 180
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * 84815, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), -S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], P = K.POD, C = K.CANOPY
const all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r), same = (r, s) => r.length === s.length && r.every((p, i) => p[0] === s[i][0] && p[1] === s[i][1])
const mid = r => { const q = r.slice(0, -1); return [0, 1].map(i => q.reduce((t, p) => t + p[i] / q.length, 0)) }
const gone = all.filter(r => same(r, S.ring) || inside(mid(r), S.ring)); check("the ring is OSM's outline and leaves out that building alone", gone.length === 1 && same(gone[0], S.ring), `${gone.length}`)
const O = S.ring.map(st), X = O.map(p => p[0]), Z = O.map(p => p[1]), size = [Math.max(...X) - Math.min(...X), Math.max(...Z) - Math.min(...Z)], c = mid(O)
check("the tower has the outline's size and turn, to 0.6 m", Math.abs(size[0] - 2 * K.HALF) < 0.6 && Math.abs(size[1] - K.DEEP) < 0.6, size.map(v => v.toFixed(1)).join(' x '))
check("and stands within 4 m of it", Math.hypot(c[0], c[1] + K.DEEP / 2) < 4, Math.hypot(c[0], c[1] + K.DEEP / 2).toFixed(1))
check('the heights rise in order', [P.floor, P.sill, P.lintel, P.band, P.eaves, K.BASE, K.SILL, K.PIER.top, K.BOX.y0, K.CAP[0], K.CAP[1], K.CAP[1] + K.SLOPE.rise, K.SLOPE.top].every((v, i, A) => !i || v > A[i - 1]))
check('the top storey fits under the pale band', K.SILL + (K.ROWS - 1) * K.ROW + K.STRIP < K.CAP[0])
check('the raised box starts between two window strips', K.BOX.y0 >= K.SILL + 4 * K.ROW + K.STRIP - 0.01 && K.BOX.y0 < K.SILL + 5 * K.ROW)
check('the podium surrounds the tower', P.x0 < -K.HALF - 1 && P.x1 > K.HALF + 1 && P.z0 < -K.DEEP && P.z1 > 2)
check('its bays stand apart, clear of the way in', K.BAYS.every(([p, q], i) => q > p && (!i || p > K.BAYS[i - 1][1] + 0.4)) && K.BAYS[1][1] < -K.DOOR && K.BAYS[2][0] > K.DOOR && K.BAYS[0][0] > P.x0 && K.BAYS.at(-1)[1] < P.x1)
check('the steps can be climbed and end by the pylons', P.floor / K.STEPS > 0.13 && P.floor / K.STEPS < 0.18 && K.TREAD > 0.28 && K.LAND + (K.STEPS - 1) * K.TREAD < C.z1)
check('one walks in upright', C.spring - 0.4 - P.floor > 2.5 && C.crown > C.spring && C.pylon[2] > C.crown + 1)
check('the name fits left of the canopy', line('ƏMLAK MƏSƏLƏLƏRİ DÖVLƏT KOMİTƏSİ').w * 0.25 < 8.9)
const roads = JSON.parse(read('data/roads.json')).roads, front = C.z1 + 2.2; let near = 99; for (const r of roads) { const q = (r.p || r.r || r.c || Object.values(r).find(v => Array.isArray(v) && Array.isArray(v[0]))).map(st); for (let i = 1; i < q.length; i++) for (let k = 0; k <= 60; k++) { const x = q[i - 1][0] + (q[i][0] - q[i - 1][0]) * k / 60, z = q[i - 1][1] + (q[i][1] - q[i - 1][1]) * k / 60; if (Math.abs(x) < 25 && z > 0) near = Math.min(near, z - front) } }
check("the hedges keep clear of the avenue's middle by over 9 m", near > 9 && near < 60, near.toFixed(1))
const lots = [rect(P.x0, P.x1, P.z0, P.z1), rect(-C.half, C.half, P.z1, C.z1)], hits = r => { const q = r.map(st); return q.some(p => lots.some(l => inside(p, l))) || lots.flat().some(p => inside(p, q)) }
check('no other building is touched', !all.some(r => !same(r, S.ring) && hits(r)), `${all.filter(r => !same(r, S.ring) && hits(r)).length}`)
const g = JSON.parse(read('data/buildings_gba.json')), hit = g.buildings.filter(b => { let u = 0, v = 0; const q = []; for (let k = 1; k < b.length - 1; k += 2) { u += b[k]; v += b[k + 1]; q.push([g.center[0] + u * g.q, g.center[1] + v * g.q]) } return q.length > 2 && hits(q) })
check('no satellite house stands in it', hit.length === 0, `${hit.length}`)
check('the downloaded model is gone', !read('data/warehouse.json').includes('"republic_st"') && !existsSync(here('data/models/wh_republic_st.glb')) && !read('index.html').includes('State Property Committee: <a'))
process.exit(bad ? 1 : 0)
