#!/usr/bin/env node
// Checks Dalğa Plaza (data/landmarks.json):  node scripts/test_dalga_plaza.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).dalgaPlaza, P = S.ring.map(([a, b]) => [(a - 49.83458) * 84815, (b - 40.35795) * 110540])
const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), L = d(P[0], P[1]), D = d(P[1], P[2])
check('four corners, closed, the first side the long one', P.length === 5 && d(P[0], P[4]) < 0.01 && L > 2 * D, `${L.toFixed(1)} x ${D.toFixed(1)}`)
check('it is square: opposite sides alike, corners upright', Math.abs(L - d(P[2], P[3])) < 0.5 && Math.abs(((P[1][0] - P[0][0]) * (P[2][0] - P[1][0]) + (P[1][1] - P[0][1]) * (P[2][1] - P[1][1])) / L / D) < 0.02)
const mid = [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2], c = [(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2]
check('that side faces the avenue, to the west', mid[0] < c[0])
check('seven columns fit on it with room for a window past the last', S.pitch * 6 + 2 * 5 < L)
check('it steps up', [S.base, S.cornice, S.shoulder, S.tier, S.roof, S.crown, S.shaft].every((y, i, a) => !i || y > a[i - 1]))
check('the shafts stand inside the ends', S.shaftAt[0] > 0 && S.shaftAt[1] < D)
const Q = S.clear.map(([a, b]) => [(a - 49.83458) * 84815, (b - 40.35795) * 110540]), q = [(Q[2][0] + Q[3][0]) / 2, (Q[2][1] + Q[3][1]) / 2]
check('the space kept clear of trees lies before the middle of the front', d(q, mid) < 0.6 && (Q[0][0] - Q[3][0]) * (c[0] - mid[0]) < 0 && d(Q[2], Q[3]) > S.pitch * 2)
check('the downloaded building is gone', !read('data/warehouse.json').includes('dal_a_plaza') && !existsSync(here('data/models/wh_dal_a_plaza.glb')))
process.exit(bad ? 1 : 0)
