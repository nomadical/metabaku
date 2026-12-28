#!/usr/bin/env node
// Checks the Hajinski house and its neighbour (data/landmarks.json, src/hajinskiHouse.mjs):  node scripts/test_hajinski_house.mjs
import { readFileSync, existsSync } from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const here = f => new URL('../' + f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const S = JSON.parse(read('data/landmarks.json')).hajinskiHouse, K = 111320 * Math.cos(40.375 * Math.PI / 180), a = S.turn * Math.PI / 180
// [lon, lat] -> s west along the south front, d north along the avenue
const st = ([lon, lat]) => { const x = (lon - S.at[0]) * K, y = (lat - S.at[1]) * 110540; return [x * Math.sin(a) + y * Math.cos(a), x * Math.cos(a) - y * Math.sin(a)] }
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
const open = r => r[0][0] === r.at(-1)[0] && r[0][1] === r.at(-1)[1] ? r.slice(0, -1) : r, mid = r => open(r).reduce((t, p, i, l) => [t[0] + p[0] / l.length, t[1] + p[1] / l.length], [0, 0])
// the page leaves out the buildings whose corners' middle lies in the ring: these two and no other
const taken = JSON.parse(read('data/buildings.json')).buildings.filter(b => inside(mid(b.r), S.ring)).map(b => open(b.r).map(st))
check('it takes the place of two mapped buildings', taken.length === 2, taken.length)
for (const [what, walls] of [['house', S.house], ['neighbour', S.annex]]) {
	// every mapped point lies on a wall (one is where the neighbour joins, midway along), and every corner has its point
	const seg = (p, a, b) => { const d = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2))); return Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t) }
	const off = Math.min(...taken.map(r => Math.max(...r.map(p => Math.min(...walls.map((w, i) => seg(p, w, walls[(i + 1) % walls.length])))), ...walls.map(w => Math.min(...r.map(p => Math.hypot(p[0] - w[0], p[1] - w[1])))))))
	check(`the ${what} keeps to OSM's outline`, off < 0.7, `worst corner ${off.toFixed(2)} m`)
}
for (const [i, walls] of [S.house, S.annex].entries()) check(`roof ${i + 1} stands on walls`, S.roofs[i].flatMap(([s0, s1, d0, d1]) => [[s0 + 0.1, d0 + 0.1], [s1 - 0.1, d0 + 0.1], [s1 - 0.1, d1 - 0.1], [s0 + 0.1, d1 - 0.1]]).every(p => inside(p, walls)))
const up = l => l.every((h, i) => !i || h - l[i - 1] > 2.5), t = S.tower
check('the storeys rise evenly, the neighbour ends below the house', up(S.storeys) && up(S.next) && S.next.at(-1) < S.storeys.at(-1))
check('the tower stands on the corner and rises over the cornice', Math.hypot(...t.at) < t.r && S.storeys.at(-1) < t.loggia && t.loggia + 2 < t.eave && t.eave < t.dome)
check('the downloaded house is gone', !read('data/warehouse.json').includes('wh_bldg.glb') && !existsSync(here('data/models/wh_bldg.glb')))
process.exit(bad ? 1 : 0)
