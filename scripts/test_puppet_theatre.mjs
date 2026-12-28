#!/usr/bin/env node
// Checks the Puppet Theatre (data/landmarks.json, src/puppetTheatre.mjs):  node scripts/test_puppet_theatre.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).puppetTheatre, R = S.ring.map(([a, b]) => [(a - 49.839243) * 84815, (b - 40.366992) * 110540])
const P = R.slice(0, -1), n = P.length
const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), area = Q => Math.abs(Q.reduce((a, p, i) => { const q = Q[(i + 1) % Q.length]; return a + p[0] * q[1] - q[0] * p[1] }, 0) / 2)
const O = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r).find(r => Math.hypot((r[0][0] - S.ring[0][0]) * 84815, (r[0][1] - S.ring[0][1]) * 110540) < 0.3).map(([a, b]) => [(a - 49.839243) * 84815, (b - 40.366992) * 110540])
check('closed, eighteen walls', d(R[0], R.at(-1)) < 0.1 && n === 18)
check("it stands on OSM's outline, but for the bay and the cut corners", Math.abs(area(P) - area(O.slice(0, -1))) < 20, `${area(P).toFixed(0)} and ${area(O.slice(0, -1)).toFixed(0)} m2`)
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
let hits = 0
for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) if ((j + 1) % n !== i) { const [a, b, c, e] = [P[i], P[i + 1], P[j], P[(j + 1) % n]]; if (cross(a, b, c) * cross(a, b, e) < 0 && cross(c, e, a) * cross(c, e, b) < 0) hits++ }
check('no two walls cross', hits === 0)
const side = i => [P[i], P[(i + 1) % n]], mid = ([a, b]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], bay = side(15), sea = side(6), c = P.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0])
check('the bay with the door faces the avenue, to the north-west', mid(bay)[0] < c[0] && mid(bay)[1] > c[1] && d(...bay) > 10 && d(...bay) < 12, d(...bay).toFixed(1) + ' m')
check('the other door faces the sea, across the building', mid(sea)[0] > c[0] && mid(sea)[1] < c[1] && d(mid(bay), mid(sea)) > 30)
const whole = d(P[13], P[0]), b0 = d(P[13], P[15]), b1 = d(P[13], P[16])
check('a dome stands either side of the bay, inside the front', S.domes.length === 2 && S.domes[0] < b0 && S.domes[1] > b1 && S.domes[0] > 2.25 && S.domes[1] < whole - 2.25, `${S.domes} of ${whole.toFixed(1)}`)
check('the downloaded building is gone', !read('data/warehouse.json').includes('puppet') && !existsSync(here('data/models/wh_puppet_theatre.glb')))
process.exit(bad ? 1 : 0)
