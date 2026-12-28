#!/usr/bin/env node
// Checks the Railways headquarters (data/landmarks.json, src/railwaysHq.mjs):  node scripts/test_railways_hq.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).railwaysHq, a = S.turn * Math.PI / 180
// [lon, lat] -> s along the front from its middle, d in from the plane of the arches
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * 84815, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const all = JSON.parse(read('data/buildings.json')).buildings.map(b => b.r), same = r => r.length === S.ring.length && r.every((p, i) => p[0] === S.ring[i][0] && p[1] === S.ring[i][1])
const [N, E] = S.ends, O = S.ring.map(st), lo = i => Math.min(...O.map(p => p[i])), hi = i => Math.max(...O.map(p => p[i]))
check("the ring is OSM's outline, and leaves out only that building", all.some(same) && all.filter(r => { const q = r.slice(0, -1); return inside([0, 1].map(i => q.reduce((t, p) => t + p[i] / q.length, 0)), S.ring) }).length === 1)
const F = O.filter(p => p[1] < 0).map(p => p[0]), f0 = Math.min(...F), f1 = Math.max(...F)
check("the front is as long as OSM's, the wings as far forward", Math.abs(f0 - N) < 1 && Math.abs(f1 - E) < 1 && Math.abs(lo(1) - S.fore) < 1, `${f0.toFixed(1)} to ${f1.toFixed(1)}, ${lo(1).toFixed(1)}`)
check("the south side stands within OSM's, which runs askew", hi(0) - E > 0 && hi(0) - E < 4.5, `${(hi(0) - E).toFixed(1)} m at the back`)
check("the back wall stands within OSM's, at most 5 m", hi(1) > S.back && hi(1) - S.back < 5, `${(hi(1) - S.back).toFixed(1)} m`)
const [pitch, wide, spring, apex] = S.arches
check('five arches fit between the wings with piers at both ends', 2 * pitch + wide / 2 < S.recess - 0.8 && pitch - wide > 3)
check('spring, apex, cornice and crest rise in that order, the wings lower', spring < apex && apex + 3 < S.top && S.wing < S.top - 4 && S.wing + S.mid[2] < S.top)
check('the crest narrows as it rises', S.crest.every((c, i) => !i || (c[0] < S.crest[i - 1][0] && c[1] > S.crest[i - 1][1])))
const [y0, y1, yd, ye] = S.yard
check('the yard lies inside the walls', y0 > N + 8 && y1 < E - 8 && S.main[1] < S.gallery && S.gallery < yd && yd < ye && ye < S.back - 8 && S.hall[0] > y0 && S.hall[1] < y1)
const P = [[N - 1, S.fore - 1], [E + 1, S.fore - 1], [E + 1, S.back + 1], [N - 1, S.back + 1]], others = all.filter(r => !same(r)).map(r => r.map(st)).filter(r => r.some(p => Math.hypot(...p) < 220)), edge = []
P.forEach((p, i) => { const q = P[(i + 1) % 4]; for (let t = 0; t < 1; t += 0.02) edge.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]) })
check('no other building is touched', !edge.some(p => others.some(r => inside(p, r))) && !others.some(r => r.some(p => inside(p, P))))
const g = JSON.parse(read('data/buildings_gba.json')), hit = g.buildings.filter(b => { let u = 0, v = 0, X = 0, Y = 0, n = 0; for (let k = 1; k < b.length - 1; k += 2) { u += b[k]; v += b[k + 1]; X += u; Y += v; n++ } return inside(st([g.center[0] + X / n * g.q, g.center[1] + Y / n * g.q]), P) })
check('no satellite house stands in it', hit.length === 0, `${hit.length}`)
const front = [[-S.steps - 2, -7], [S.steps + 2, -7], [N - 1, S.fore - 1], [E + 1, S.fore - 1], [N - 1, S.back + 1], [E + 1, S.back + 1]], roads = JSON.parse(read('data/roads.json')), L = roads.roads ?? roads
let near = Infinity; for (const r of L) { const q = (r.p ?? r.pts ?? r.c ?? []).map(st); for (let i = 0; i + 1 < q.length; i++) { const [A, B] = [q[i], q[i + 1]], l = (B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2; if (Math.min(Math.hypot(...A), Math.hypot(...B)) > 400) continue; for (const p of front) { const t = Math.max(0, Math.min(1, ((p[0] - A[0]) * (B[0] - A[0]) + (p[1] - A[1]) * (B[1] - A[1])) / (l || 1))); near = Math.min(near, Math.hypot(A[0] + t * (B[0] - A[0]) - p[0], A[1] + t * (B[1] - A[1]) - p[1])) } } }
check('walls and steps keep off the roads', near > 4 && near < 60, `${near.toFixed(1)} m to the nearest road's middle`)
check('the downloaded headquarters is gone', !read('data/warehouse.json').includes('railways_hq') && !existsSync(here('data/models/wh_railways_hq.glb')))
process.exit(bad ? 1 : 0)
