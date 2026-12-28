#!/usr/bin/env node
// Checks Park Bulvar (data/landmarks.json):  node scripts/test_park_bulvar.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).parkBulvar, t = S.turn * Math.PI / 180
const ring = S.ring.map(([a, b]) => { const e = (a - S.at[0]) * 84815, n = (b - S.at[1]) * 110540; return [e * Math.cos(t) + n * Math.sin(t), n * Math.cos(t) - e * Math.sin(t)] })
const inside = ([x, y], P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c }
const near = ([x, y], P) => Math.min(...P.map((p, i) => { const q = P[(i + 1) % P.length], dx = q[0] - p[0], dy = q[1] - p[1], k = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] + dx * k - x, p[1] + dy * k - y) }))
const off = p => inside(p, ring) ? 0 : near(p, ring)
check('blocks stand inside the map\'s outline', S.blocks.every(b => b.plan.every(p => off(p) < 1.5)))
check('the ring runs along the turn: its long sides are level', Math.max(...ring.map(p => p[1])) - Math.min(...ring.map(p => p[1])) < 66)
check('four shells, each foot between its pylon and its end, on the outline', S.shells.length === 4 && S.shells.every(s => (s.foot - s.pylon) * (s.end - s.foot) > 0 && near([s.foot, s.vo], ring) < 1.5))
// the shell's height at a given v: walls under it must not poke through
const top = (s, v) => { const q = Math.abs(v - s.vi) / Math.abs(s.vo - s.vi); return q >= 1 ? 0 : s.h * Math.cos(Math.asin(q ** (1 / 0.9))) ** 0.6 }
const over = (u, v) => S.shells.filter(s => Math.sign(s.end) === Math.sign(u) && (v - s.vi) * (s.vo - s.vi) > 0)
check('blocks and glass stay under the shells', [...S.blocks.map(b => [b.plan, b.h]), ...S.upper.map(b => [b.plan, b.y[1]])].every(([P, h]) => P.every(([u, v]) => over(u, v).every(s => top(s, v) > h))))
check('pylons rise above the shells', S.pylons.length === 4 && S.pylons.every(p => Math.max(...p.tops) > S.shells[0].h + 3))
check('the eggs stand at the two ends, over the shells', S.eggs.length === 2 && S.eggs[0].at[0] * S.eggs[1].at[0] < 0 && S.eggs.every(e => e.h > S.shells[0].h))
check('the downloaded mall is gone', !read('data/warehouse.json').includes('park_bulvar') && !existsSync(here('data/models/wh_park_bulvar_english_park_bou.glb')))
process.exit(bad ? 1 : 0)
