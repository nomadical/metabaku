#!/usr/bin/env node
// Checks the old railway station (data/landmarks.json, src/oldStation.mjs):  node scripts/test_old_station.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).oldStation, K = 111320 * Math.cos(40.375 * Math.PI / 180), a = S.turn * Math.PI / 180
// [lon, lat] -> s along the front from its south-west corner, d back from it
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * K, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r.map(st)), mid = r => [0, 1].map(i => r.reduce((t, p) => t + p[i], 0) / r.length)
const near = all.filter(r => r.some(p => p[0] > -60 && p[0] < 150 && Math.abs(p[1]) < 90)), own = near.filter(r => { const [s, d] = mid(r); return s > 0 && s < S.length && d > 0 && d < S.deep }), others = near.filter(r => !own.includes(r))
const s = own.flat().map(p => p[0]), d = own.flat().map(p => p[1])
check('it stands on the five outlines OSM gives the row', own.length === 5 && Math.abs(Math.min(...s)) < 1 && Math.abs(Math.max(...s) - S.length) < 1 && Math.abs(Math.min(...d)) < 1 && Math.abs(Math.max(...d) - S.deep) < 1.2, `${own.length} outlines, ${Math.min(...s).toFixed(1)} to ${Math.max(...s).toFixed(1)} m, ${Math.max(...d).toFixed(1)} m deep`)
const [m0, m1] = S.middle.at, W = S.end.wide
check('its middle and ends are where the outlines part', [m0, m1, W, S.length - W].every(c => s.some(v => Math.abs(v - c) < 0.8)))
check('the same wing on both sides', Math.abs((m0 - W) - (S.length - W - m1)) < 1)
check('wings, ends, middle, turrets and dome rise in that order', S.wing.h < S.end.h && S.end.h < S.middle.h && S.middle.h < S.middle.turret && S.middle.turret < S.middle.dome && S.end.top > S.end.h)
const L = S.length, D = S.deep, spots = [[L + 0.3, D - 3], [L + 5.6, D - 3], [L + 5.6, D - 8.3], [L + 3, D - 10.4], [(m0 + m1) / 2 - 6.7, -4.8], [(m0 + m1) / 2 + 6.7, -4.8], [W - S.end.tower, -0.8]]
check('porch, steps and towers touch no other building', !spots.some(p => others.some(r => inside(p, r))))
check('the space kept free of trees is before the doors', S.clear.map(st).every(([s, d]) => s > W && s < L - W && d < 0.1 && d > -10))
check('the downloaded station and its credits are gone', !existsSync(here('data/models/old_station.glb')) && !read('index.html').includes('surakhani') && !read('README.md').includes('surakhani'))
process.exit(bad ? 1 : 0)
