#!/usr/bin/env node
// Checks the Carpet Museum's data (data/landmarks.json) and its outline:  node scripts/test_carpet_museum.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const M = JSON.parse(read('data/landmarks.json')).carpetMuseum, P = M.ring.slice(0, -1).map(([a, b]) => [(a - 49.83557) * 84820, (b - 40.359928) * 110540])
const L = P.map((p, i) => { const q = P[(i + 1) % P.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) }), len = Math.max(...L), i = L.indexOf(len)
check('the roll\'s side is about 120 m', Math.abs(len - 120.4) < 2, len.toFixed(1))
const A = P[i], B = P[(i + 1) % P.length], n = p => Math.abs((B[0] - A[0]) * (p[1] - A[1]) - (B[1] - A[1]) * (p[0] - A[0])) / len
check('the loose ends reach as far north as the outline, give or take 2 m', Math.abs(Math.max(...P.map(n)) - M.east.n) < 2 && M.west.n < M.east.n, Math.max(...P.map(n)).toFixed(1))
check('gallery, steps, terrace and entrance stand in a row', M.gallery.s[1] < M.terrace.s[0] && M.terrace.s[1] < len - M.west.w)
// the plain building must go: its middle has to lie inside the filled-in outline
const b = JSON.parse(read('data/buildings.json')).buildings.find(b => M.ring.slice(0, -1).every(p => b.r.some(q => q[0] === p[0] && q[1] === p[1])))
const R = b?.r.slice(0, -1), c = R?.reduce((s, p) => [s[0] + p[0] / R.length, s[1] + p[1] / R.length], [0, 0])
let inside = false; if (c) for (let k = 0, j = M.ring.length - 1; k < M.ring.length; j = k++) { const [x, y] = M.ring[k], [u, v] = M.ring[j]; if ((y > c[1]) !== (v > c[1]) && c[0] < (u - x) * (c[1] - y) / (v - y) + x) inside = !inside }
check('it takes the plain building\'s place', inside)
check('the downloaded museum is gone', !read('data/warehouse.json').includes('carpet_museum') && !existsSync(here('data/models/wh_azerbaijan_carpet_museum.glb')))
process.exit(bad ? 1 : 0)
