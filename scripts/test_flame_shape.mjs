#!/usr/bin/env node
// Checks the Flame Towers' shape (src/flameShape.mjs) on their mapped outlines:  node scripts/test_flame_shape.mjs
import { readFileSync, existsSync } from 'node:fs'
import { plan, middle, outer, inner, width } from '../src/flameShape.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), KX = 111320 * Math.cos(40.375 * Math.PI / 180)
const T = JSON.parse(readFileSync(here('data/buildings.json'), 'utf8')).buildings.filter(b => b.h >= 150 && Math.abs(b.r[0][0] - 49.8264) < 0.002 && Math.abs(b.r[0][1] - 40.36) < 0.0015)
check('three towers, 182, 165 and 161 m', T.length === 3 && T.map(b => Math.round(b.h)).sort().join() === '161,165,182', T.map(b => b.h).join())
const Ps = T.map(b => b.r.slice(0, -1).map(([a, c]) => [(a - 49.85) * KX, -(c - 40.375) * 110540])), G = middle(Ps), F = Ps.map(P => plan(P, G)), d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
check('each points away from the other two', F.every(f => d(f.world(1, 0), G) > d(f.world(0, 0), G) + 50))
check('the tip stands over the outer half', F.every(f => d(f.tip, f.world(1, 0)) < 0.2 * f.L))
check('at the foot they fill their outlines', F.every((f, i) => { const R = f.sides.flat().map(q => f.at(q, 0)); return Ps[i].every(p => Math.min(...R.map(r => d(r, p))) < 3) }))
check('three sides, each starting where the last one ended', F.every(f => f.sides.every((S, k) => d(f.at(S.at(-1), 0.5), f.at(f.sides[(k + 1) % 3][0], 0.5)) < 1e-6)))
let ok = true
for (let t = 0; t <= 1; t += 0.01) if (!(outer(t) > inner(t) && width(t) > 0.1 && width(t) < 1.05 && inner(t + 0.01) >= inner(t) - 1e-6)) ok = false
check('the sides never cross, the inner one only leans outwards', ok)
const glass = readFileSync(here('data/warehouse.json'), 'utf8')
check('the downloaded towers are gone', !glass.includes('flame_towers') && !existsSync(here('data/models/wh_flame_towers.glb')))
process.exit(bad ? 1 : 0)
