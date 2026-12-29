#!/usr/bin/env node
// Checks the Mugham Center (data/landmarks.json):  node scripts/test_mugham_center.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).mughamCenter, ring = S.ring.map(([a, b]) => [(a - S.at[0]) * 84815, (b - S.at[1]) * 110540])
const inside = ([x, y], P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c }
const near = ([x, y], P) => Math.min(...P.map((p, i) => { const q = P[(i + 1) % P.length], dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] + dx * t - x, p[1] + dy * t - y) }))
const parts = [...S.drums.map(d => d.foot), S.hall.plan]
check('drums and hall keep to the map\'s outline', parts.flat().every(p => inside(p, ring) || near(p, ring) < 2))
check('and cover all of its corners', ring.every(p => parts.some(P => inside(p, P) || near(p, P) < 2)))
check('each roof lies inside its foot', S.drums.every(d => d.roof.every(p => inside(p, d.foot))))
check('each dome stands over its rim, the big drum over the hall', S.drums.every(d => d.top > d.h) && S.drums[0].h > S.hall.h)
const C = S.columns.at, gap = C.slice(1).map((p, i) => Math.hypot(p[0] - C[i][0], p[1] - C[i][1]))
check('seven columns, 3 to 6 m apart, clear of the walls', C.length === 7 && gap.every(g => g > 3 && g < 6) && C.every(p => parts.every(P => !inside(p, P) && near(p, P) > 1)), gap.map(g => g.toFixed(1)).join(' '))
check('the downloaded center is gone', !read('data/warehouse.json').includes('mugham') && !existsSync(here('data/models/wh_mugham_center.glb')))
process.exit(bad ? 1 : 0)
