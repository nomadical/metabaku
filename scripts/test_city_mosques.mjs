#!/usr/bin/env node
// Checks the three mosques of src/cityMosques.mjs (data/landmarks.json):  node scripts/test_city_mosques.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8'), json = f => JSON.parse(read(f))
const { martyrsMosque: M, siniqqala: Q, bibiHeybat: B } = json('data/landmarks.json'), K = 111320 * Math.cos(40.375 * Math.PI / 180)
// [lon, lat] -> the mosque's own plan: s along its bearing, d to the right (hand -1: left)
const st = S => ([lon, lat]) => { const a = S.turn * Math.PI / 180, h = S.hand ?? 1, x = (lon - S.at[0]) * K, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), (x * Math.cos(a) - y * Math.sin(a)) * h] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const mid = r => r.slice(0, -1).reduce((a, p) => [a[0] + p[0] / (r.length - 1), a[1] + p[1] / (r.length - 1)], [0, 0]), near = (p, q, e) => Math.hypot(p[0] - q[0], p[1] - q[1]) < e
const houses = json('data/buildings.json').buildings.map(b => b.r)

// their points in OSM: the outline must hold them, or the city adds a generic dome and minaret
for (const [name, S, p] of [["Martyrs'", M, [49.82788, 40.358614]], ['Siniqqala', Q, [49.83467, 40.365389]], ['Bibi-Heybat', B, [49.8203, 40.308664]]]) check(name + " stands round OSM's point", inside(p, S.ring))

const R = M.ring.map(st(M)), s = R.map(p => p[0]), d = R.map(p => p[1])
check("Martyrs': the plan fits OSM's outline", houses.some(r => near(r[0], M.ring[0], 1e-7)) && [[Math.min(...s), -6.5], [Math.max(...s), 14], [Math.min(...d), -10], [Math.max(...d), 10]].every(([a, b]) => Math.abs(a - b) < 0.8))
check("Martyrs': the space kept free of trees is before the porch", M.clear.map(st(M)).every(([a, b]) => a > 12 && Math.abs(b) < 8))

const W = Q.walls, q = houses.map(r => r.map(st(Q)))
check('Siniqqala: no mapped house stands in it, nor it in a house', !q.some(r => r.some(p => inside(p, W)) || W.some(p => inside(p, r)) || inside(Q.minaret, r)))
check('Siniqqala: door, buttress and minaret in their order along the front', Q.minaret[0] < Q.door - 2 && Q.door + 1 < Q.buttress[0] - Q.buttress[1] && Q.buttress[0] + Q.buttress[1] < W[1][0] - 2 && Q.top > Q.wall + 4)

const b = houses.filter(r => near(mid(r).map((v, i) => (v - B.at[i]) * [K, 110540][i]), [0, 0], 70)).map(r => mid(r)).map(st(B))
check('Bibi-Heybat: domes and minarets stand on those of the map', B.domes.length === 3 && [...B.domes, ...B.minarets].every(p => b.some(c => near(c, p, 0.4))))
check('Bibi-Heybat: the domes stand on the hall, the minarets outside it', B.domes.every(([a, c, r]) => a - r > 0 && a + r < B.length && c - r > 0 && c + r < B.depth) && B.minarets.every(([a]) => a < -2 || a > B.length + 2))
check('Bibi-Heybat: the portal is midway between the minarets', Math.abs(B.portal - (B.minarets[0][0] + B.minarets[1][0]) / 2) < 0.2)
check('the downloaded mosques are gone', !/mosque/.test(read('data/warehouse.json')) && !['turk_martyrs', 'siniqqala', 'bibi_heybat'].some(n => existsSync(here(`data/models/wh_${n}_mosque.glb`))))
process.exit(bad ? 1 : 0)
