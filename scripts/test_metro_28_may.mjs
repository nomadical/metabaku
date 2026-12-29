#!/usr/bin/env node
// Checks the 28 May metro station's entrance hall (data/landmarks.json, src/metro28MayCore.mjs):  node scripts/test_metro_28_may.mjs
import { readFileSync, existsSync } from 'node:fs'
import * as K from '../src/metro28MayCore.mjs'
import { line } from '../src/letters.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).metro28May, a = S.turn * Math.PI / 180
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * 84815, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), -S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const toLine = (p, q, r) => { const d = [r[0] - q[0], r[1] - q[1]], t = Math.max(0, Math.min(1, ((p[0] - q[0]) * d[0] + (p[1] - q[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))); return Math.hypot(q[0] + d[0] * t - p[0], q[1] + d[1] * t - p[1]) }
const toRing = (p, r) => Math.min(...r.map((q, i) => toLine(p, q, r[(i + 1) % r.length]))), xz = p => [p[0], p[2]]
const all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r), same = (r, s) => r.length === s.length && r.every((p, i) => p[0] === s[i][0] && p[1] === s[i][1])
const mid = r => { const q = r.slice(0, -1); return [0, 1].map(i => q.reduce((t, p) => t + p[i] / q.length, 0)) }
const gone = all.filter(r => same(r, S.ring) || inside(mid(r), S.ring))
check("the ring is OSM's outline and leaves out that building alone", gone.length === 1 && same(gone[0], S.ring), `${gone.length}`)
const O = S.ring.map(st), roof = [K.TIP, K.EAST, K.NE, K.NW].map(xz), off = Math.max(...['sw', 'se'].map(k => toRing(K.HALL[k], O)))
const past = O.map(p => inside(p, roof) ? 0 : toRing(p, roof)).sort((p, q) => q - p)
check("the hall's glass front lies on OSM's wall, to a metre; the shell covers its outline but for the north-east corner, 4 m nearer on aerial imagery", off < 1 && past[0] < 5 && past.filter(v => v > 1.5).length <= 2, `${off.toFixed(2)}, ${past.map(v => v.toFixed(1))}`)
check('every wall of the hall stands under the shell', Object.values(K.HALL).every(p => inside(p, roof)))
check('the prow is the highest point and leans out past its foot', K.TIP[1] > Math.max(K.EAST[1], K.NE[1], K.NW[1], K.APEX[1]) && Math.hypot(K.FOLD[0], K.FOLD[2]) > 8 && inside(xz(K.FOLD), roof) && inside(K.FOOT.at, roof))
check('the heights rise in order', [K.FLOOR, K.FLOOR + K.DOOR_H, K.SOFFIT, K.DECK, K.INNER_N[1], K.INNER[1], K.TIP[1]].every((v, i, A) => !i || v > A[i - 1]) && K.DECK < Math.min(K.NE[1], K.INNER_E[1]))
const len = Math.hypot(K.HALL.se[0] - K.HALL.sw[0], K.HALL.se[1] - K.HALL.sw[1]), parts = [...K.DOORS.map(([x, n, w]) => [x, x + n * w]), ...K.POSTERS].sort((p, q) => p[0] - q[0])
check('doors and notices fit along the front without touching', parts[0][0] > 0.5 && parts.at(-1)[1] < len && parts.every((p, i) => !i || p[0] > parts[i - 1][1] + 0.5))
check('so do the doors beside the foot', K.SIDE.doors[0] + K.SIDE.doors[1] * K.SIDE.doors[2] < K.SIDE.glass)
check('the steps can be climbed and reach the paving at the foot', K.RISE > 0.13 && K.RISE < 0.18 && K.TREAD > 0.28 && Math.abs(K.FLOOR - K.STEPS * K.RISE) < 0.02)
check('the name fits on the foot', line('BAKI METROPOLİTENİ').w * 0.17 < 3.6 && line('28 MAY').w * 0.44 < 3.4)
// the beds: clear of the steps, of one another, and of the underpass stairs
const T = K.TURN * Math.PI / 180, own = ([e, n]) => { const x = e - K.TIP_AT[0], y = n - K.TIP_AT[1]; return [x * Math.sin(T) + y * Math.cos(T), x * Math.cos(T) - y * Math.sin(T)] }, B = K.BEDS.map(b => b.map(own))
check("the beds use the building's own place and turn", K.TURN === S.turn && Math.hypot(...st([K.C[0] + K.TIP_AT[0] / 84815, K.C[1] + K.TIP_AT[1] / 110540])) < 0.1)
const reach = (K.STEPS - 1) * K.TREAD, edge = K.TERRACE.map(p => [p[0], p[1] + reach]), along = (r, n = 24) => r.flatMap((p, i) => Array.from({ length: n }, (_, k) => [0, 1].map(c => p[c] + (r[(i + 1) % r.length][c] - p[c]) * k / n)))
const gap = Math.min(...B.flatMap(b => along(b).map(p => Math.min(toLine(p, edge[0], edge[1]), toLine(p, edge[1], edge[2]))))); check('people can pass between the steps and the beds', gap > 1.5, `${gap.toFixed(1)} m`)
check('no two beds touch', B.every((b, i) => B.every((c, j) => i === j || along(b).every(p => !inside(p, c) && toRing(p, c) > 0.8))))
const E = JSON.parse(read('data/metro_entrances.json')).entrances, near = E.filter(e => e.k === 'stair' && Math.hypot(...st([e.lon, e.lat])) < 110).map(e => { const p = st([e.lon, e.lat]), q = st([e.lon + Math.sin(e.a) * 7 / 84815, e.lat - Math.cos(e.a) * 7 / 110540]); return [p, q] })
const least = Math.min(...near.flatMap(([p, q]) => B.flatMap(b => along(b).map(r => toLine(r, p, q))))); check('nor any the underpass stairs', near.length === 2 && least > 1.7, `${near.length}, ${least.toFixed(1)} m`)
const door = E.find(e => e.st === '28 May' && e.k === 'door'), D = st([door.lon, door.lat]); check("the station's way in is before its doors", door.m === 0 && D[1] > K.HALL.sw[1] && D[0] > K.HALL.sw[0] - 2 && D[0] < 25, D.map(v => v.toFixed(1)).join(', '))
const foot = [...roof, ...B.flat()], others = all.filter(q => !same(q, S.ring)); check('no other building is touched', !others.some(q => q.map(st).some(p => inside(p, roof) || B.some(b => inside(p, b))) || foot.some(p => inside(p, q.map(st)))))
const g = JSON.parse(read('data/buildings_gba.json')), hit = g.buildings.filter(b => { let u = 0, v = 0, x = 0, w = 0, n = 0; for (let k = 1; k < b.length - 1; k += 2) { u += b[k]; v += b[k + 1]; x += u; w += v; n++ } const p = st([g.center[0] + x / n * g.q, g.center[1] + w / n * g.q]); return inside(p, roof) || B.some(b => inside(p, b)) })
check('no satellite house stands in it', hit.length === 0, `${hit.length}`)
check('the downloaded station is gone', !read('data/warehouse.json').includes('metro_28may') && !existsSync(here('data/models/wh_metro_28may.glb')) && !read('index.html').includes('28 May metro station: <a'))
process.exit(bad ? 1 : 0)
