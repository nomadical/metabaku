#!/usr/bin/env node
// Checks the circus (data/landmarks.json, src/circus.mjs):  node scripts/test_circus.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).circus, R = +read('src/circus.mjs').match(/ R = ([\d.]+)/)[1]
const mid = k => (Math.min(...S.ring.map(p => p[k])) + Math.max(...S.ring.map(p => p[k]))) / 2, c = [mid(0), mid(1)]
const r = S.ring.map(([a, b]) => Math.hypot((a - c[0]) * 84815, (b - c[1]) * 110540))
check('the outline is round, and the drum is as wide', Math.max(...r) - Math.min(...r) < 0.6 && Math.abs(r.reduce((a, b) => a + b) / r.length - R) < 0.3, `${Math.min(...r).toFixed(1)}-${Math.max(...r).toFixed(1)} m, drum ${R}`)
check("it is OSM's outline as the buildings have it", JSON.parse(read('data/buildings.json')).buildings.some(b => JSON.stringify(b.r) === JSON.stringify(S.ring)))
check('the porch faces the avenue, to the west-south-west', S.front > 235 && S.front < 260)
check('a shallow dome: it rises less than a third of its radius', S.top > S.rim + 4 && S.top - S.rim < R / 3)
check('the downloaded building is gone', !read('data/warehouse.json').includes('circus') && !existsSync(here('data/models/wh_circus.glb')))
process.exit(bad ? 1 : 0)
