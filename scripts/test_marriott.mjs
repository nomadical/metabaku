#!/usr/bin/env node
// Checks the JW Marriott's data (data/landmarks.json) against its outline:  node scripts/test_marriott.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const M = JSON.parse(read('data/landmarks.json')).marriott, m = R => R.map(([a, b]) => [(a - 49.8565) * 84800, (b - 40.3744) * 110540])
const P = m(M.ring).slice(0, -1), L = P.map((p, i) => { const q = P[(i + 1) % P.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) }), i = L.indexOf(Math.max(...L)), A = P[i], B = P[(i + 1) % P.length]
check('the outline\'s longest side is the front, about 31 m', Math.abs(L[i] - 30.7) < 1, L[i].toFixed(1))
const C = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]), side = p => (B[0] - A[0]) * (p[1] - A[1]) - (B[1] - A[1]) * (p[0] - A[0])
check('it faces the square, to the west', (A[0] + B[0]) / 2 < C[0])
check('the canopy, shops and hall reach out before it', ['canopy', 'shops', 'glass'].every(k => m(M[k]).filter(p => side(p) * side(C) < 0).length >= 5))
const a = [(B[0] - A[0]) / L[i], (B[1] - A[1]) / L[i]], S = P.map(p => (p[0] - (A[0] + B[0]) / 2) * a[0] + (p[1] - (A[1] + B[1]) / 2) * a[1])
check('the tower\'s ends stay within the outline', Math.max(...S) > M.tip - 1 && Math.min(...S) < 1 - M.tip, `${Math.min(...S).toFixed(1)} ${Math.max(...S).toFixed(1)}`)
const floor = (M.h - 6.2 - M.podium) / M.floors
check('floors about 3.3 m', floor > 3 && floor < 3.7, floor.toFixed(2))
check('the downloaded hotel is gone', !read('data/warehouse.json').includes('absheron_hotel') && !existsSync(here('data/models/wh_absheron_hotel.glb')))
process.exit(bad ? 1 : 0)
