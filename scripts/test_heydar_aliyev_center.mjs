#!/usr/bin/env node
// Checks the Heydar Aliyev Center (data/landmarks.json, src/heydarAliyevCenter.mjs):  node scripts/test_heydar_aliyev_center.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).heydarAliyevCenter, K = 111320 * Math.cos(40.375 * Math.PI / 180), a = S.turn * Math.PI / 180
// the page's modules import three.js by name, so take the two plain functions out of the source
const src = read('src/heydarAliyevCenter.mjs'), cut = n => { const i = src.indexOf(`export function ${n}(`); return src.slice(i + 7, src.indexOf('\n}\n', i) + 2) }
const { surface, edgeLine } = new Function(`${cut('surface')}\n${cut('edgeLine')}\nreturn { surface, edgeLine }`)()
// [lon, lat] -> s from the north corner along the north-west side, d across the building
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * K, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), S.hand * (x * Math.cos(a) - y * Math.sin(a))] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const away = ([x, y], r) => Math.min(...r.map((p, i) => { const q = r[(i + 1) % r.length], u = q[0] - p[0], v = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * u + (y - p[1]) * v) / (u * u + v * v || 1))); return Math.hypot(x - p[0] - u * t, y - p[1] - v * t) }))
const O = S.ring.slice(0, -1).map(st), E = edgeLine(S.edge)
const off = Math.max(...O.map(p => away(p, E)))
check("the sheet's edge follows OSM's outline", off < 8, `furthest corner ${off.toFixed(1)} m`)
const H = surface([...S.edge.map(([s, d, top,,, full = top]) => [s, d, full]), ...S.points])
const miss = Math.max(...S.points.map(([s, d, h]) => Math.abs(H(s, d) - h)))
check('the surface passes through the measured heights', miss < 2.5, `worst ${miss.toFixed(2)} m`)
let top = 0, low = 99, n = 0
for (let s = 0; s < 180; s += 3) for (let d = 0; d < 155; d += 3) if (inside([s, d], E)) { const h = H(s, d); n++; top = Math.max(top, h); low = Math.min(low, h) }
check('it peaks at 74 m and never dives underground', n > 1500 && top > 70 && top < 78 && low > -1, `${low.toFixed(1)} to ${top.toFixed(1)} m`)
check('the shell never reaches below the ground or above its own top', E.every(e => e[3] >= 0 && e[3] < e[2]))
check('the well is inside the building', inside(S.well.slice(0, 2), E) && away(S.well.slice(0, 2), E) > S.well[2])
check('every door stands in glass tall enough for it', S.doors.length > 1 && S.doors.every(([s, d]) => E.reduce((m, e) => Math.hypot(e[0] - s, e[1] - d) < Math.hypot(m[0] - s, m[1] - d) ? e : m)[3] > 4))
check('the downloaded building is gone', !read('data/warehouse.json').includes('heydar_aliyev_center') && !existsSync(here('data/models/wh_heydar_aliyev_center.glb')))
process.exit(bad ? 1 : 0)
