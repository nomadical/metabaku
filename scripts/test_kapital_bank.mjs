#!/usr/bin/env node
// Checks Kapital Bank's former head office (data/landmarks.json, src/kapitalBank.mjs):  node scripts/test_kapital_bank.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).kapitalBank, K = 111320 * Math.cos(40.375 * Math.PI / 180), a = S.turn * Math.PI / 180
// [lon, lat] -> s east along Füzuli street, d in from the front
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * K, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r), [L, D] = S.size, T = S.top
const gone = all.filter(r => { const q = r.slice(0, -1); return inside([0, 1].map(i => q.reduce((t, p) => t + p[i] / q.length, 0)), S.ring) })
check("the ring leaves out OSM's bank and no other mapped building", gone.length === 1)
const O = gone[0].map(st), worst = Math.max(...O.map(([s, d]) => Math.max(-s, s - L, -d, d - D)))
check("OSM's outline lies in the plan, but for the pavement side", worst < 3, `at most ${worst.toFixed(1)} m outside`)
// satellite houses (data/buildings_gba.json): none may stand in the plan or against its walls
const g = JSON.parse(read('data/buildings_gba.json')), hit = g.buildings.filter(b => { let u = 0, v = 0, X = 0, Y = 0, n = 0; for (let k = 1; k < b.length - 1; k += 2) { u += b[k]; v += b[k + 1]; X += u; Y += v; n++ } const [s, d] = st([g.center[0] + X / n * g.q, g.center[1] + Y / n * g.q]); return s > -2 && s < L + 4 && d > -2 && d < D + 1 })
check('no satellite house stands in it or against it', hit.length === 0, `${hit.length}`)
const others = all.filter(r => !gone.includes(r)).map(r => r.map(st)).filter(r => r.some(p => Math.hypot(...p) < 200)), edge = []
for (let t = 0; t <= 1; t += 0.05) edge.push([-1 + (L + 2) * t, -2.5], [-1 + (L + 2) * t, D + 0.6], [-1, (D + 0.6) * t], [L + 1, (D + 0.6) * t])
check('no other building is touched', !edge.some(p => others.some(r => inside(p, r))) && !others.some(r => r.some(p => p[0] > -1 && p[0] < L + 1 && p[1] > -2.5 && p[1] < D + 0.6)))
let gap = 99; for (const list of ['roads', 'minor']) for (const { p } of JSON.parse(read('data/roads.json'))[list]) { const q = p.map(st); for (let i = 1; i < q.length; i++) for (let t = 0; t <= 1; t += 0.02) { const s = q[i - 1][0] + (q[i][0] - q[i - 1][0]) * t, d = q[i - 1][1] + (q[i][1] - q[i - 1][1]) * t; gap = Math.min(gap, Math.hypot(Math.max(0 - s, 0, s - L), Math.max(-2.5 - d, 0, d - D))) } }
check('the walls and steps keep off the roads', gap > 3.5, `${gap.toFixed(1)} m to the nearest road's middle`)
const [g0, , g1] = S.glass, [cs, , cr, dt] = S.drum, { upper, lower, from, to } = S.bands
check('ground floor, glass, head and drum rise in that order', S.lintel[1] <= g0 && g1 > g0 + 30 && T > g1 + 3 && dt > T + 1 && T < 48)
check('the bands lie on the glass, a storey apart, four over three', upper.length === 4 && lower.length === 3 && [...upper, ...lower].every((h, i, q) => h < g1 && h - S.band > g0 && (!i || Math.abs(q[i - 1] - h - S.storey) < 0.1)))
check('the drum stands between the glass and the east wall', cs + cr < L - S.east && cs - cr > from && from < to && to < cs - cr)
check('the downloaded bank is gone', !read('data/warehouse.json').includes('kapital_bank') && !existsSync(here('data/models/wh_kapital_bank.glb')))
process.exit(bad ? 1 : 0)
