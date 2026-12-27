#!/usr/bin/env node
// Checks the İçərişəhər station's glass entrance (data/landmarks.json):  node scripts/test_old_city_station.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).oldCityStation, [A, B, E] = S.ring.slice(0, 3).map(([a, b]) => [(a - 49.831655) * 84810, (b - 40.36592) * 110540])
const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1])
check('the low side is the longest', d(A, B) > d(A, E) && d(A, B) > d(B, E), [d(A, B), d(A, E), d(B, E)].map(x => x.toFixed(1)).join(' '))
check('the point stands to the east, by the walls', E[0] > A[0] && E[0] > B[0])
check('the way in is well inside the low side', S.door.u[0] > 5 && S.door.u[1] < d(A, B) - 5)
const nE = Math.abs((B[0] - A[0]) * (E[1] - A[1]) - (B[1] - A[1]) * (E[0] - A[0])) / d(A, B), slope = S.plinth + (S.h - S.plinth) * S.door.n[1] / nE
check('the canopy ends over the slope, not in it', S.door.y[0] > slope && S.door.y[0] - slope < 1.5, `${S.door.y[0]} ${slope.toFixed(1)}`)
const p = JSON.parse(read('data/city_detail.json')).pyramids.find(p => S.ring.every(c => p.r.some(q => q[0] === c[0] && q[1] === c[1])))
check('its corners are the map\'s, whose plain building the page leaves out', !!p)
check('the downloaded station is gone', !read('data/warehouse.json').includes('icheri_sheher') && !existsSync(here('data/models/wh_icheri_sheher_subway_station.glb')))
process.exit(bad ? 1 : 0)
