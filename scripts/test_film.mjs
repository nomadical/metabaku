#!/usr/bin/env node
// Film mode's director (src/director.mjs) and the names of the parts of the city (src/areas.mjs), over the real ground,
// kiosks, houses and sights, with buses driven along real streets.
//   node scripts/test_film.mjs
import fs from 'node:fs'
import { ground } from './lib/walker.mjs'
import { createDirector, crownTest } from '../src/director.mjs'
import { createAreas } from '../src/areas.mjs'
import { SIGHTS } from '../src/sights.mjs'
let bad = 0
const ok = (what, good, say = '') => { if (!good) bad++; console.log(good ? 'ok  ' : 'FAIL', what, say) }
const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), KX = Math.cos(40.375 * Math.PI / 180) * 111320, pt = ([a, b]) => [(a - 49.85) * KX, -(b - 40.375) * 110540]
let seed = 7; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
// the houses, in a 40 m grid
const CELL = 40, grid = new Map()
const add = (P, top) => { const X = P.map(p => p[0]), Z = P.map(p => p[1]); for (let i = Math.floor(Math.min(...X) / CELL); i <= Math.floor(Math.max(...X) / CELL); i++) for (let j = Math.floor(Math.min(...Z) / CELL); j <= Math.floor(Math.max(...Z) / CELL); j++) { const k = i + ',' + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push({ P, top }) } }
for (const b of read('data/buildings.json').buildings) { const P = b.r.map(pt); add(P, ground(...P[0]) + b.h) }
const inside = (x, z, P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) s = !s; return s }
const clear = (x, y, z) => !(grid.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || []).some(c => y < c.top && inside(x, z, c.P))
// buses at 8 m/s, there and back along the longer main streets of the centre
const lines = read('data/roads.json').roads.filter(r => r.k >= 1 && r.k <= 2 && !r.t).map(r => r.p.map(pt)).filter(P => Math.hypot(P[0][0] + 1130, P[0][1] - 465) < 4000 && Math.hypot(P[0][0] - P.at(-1)[0], P[0][1] - P.at(-1)[1]) > 250).slice(0, 60)
let time = 0
const buses = () => lines.map((P, i) => { let len = 0; for (let j = 1; j < P.length; j++) len += Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]); let d = (time * 8 + i * 37) % len; for (let j = 1; j < P.length; j++) { const l = Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]); if (d <= l || j === P.length - 1) { const dx = (P[j][0] - P[j - 1][0]) / l, dz = (P[j][1] - P[j - 1][1]) / l; return { id: 'b' + i, x: P[j - 1][0] + dx * d, z: P[j - 1][1] + dz * d, h: 0, dx, dz, route: String(i), ikarus: i % 3 === 0 } } d -= l } })
const kiosks = read('data/kiosks.json').kiosks.map(([lon, lat, a]) => { const [x, z] = pt([lon, lat]); return { x, z, fx: Math.sin(a), fz: Math.cos(a) } })
const sights = SIGHTS.map(s => { const [x, z] = pt(s.at); return { ...s, x, z } })
// the trees of the city's register
const T = read('data/tree_inventory.json').trees.filter(t => Number.isFinite(t[1])).map(t => [...pt([t[1], t[2]]), t[4] || 6]), wood = crownTest(T, ground)
const run = (o, seconds) => {
	const D = createDirector({ ground, clear, leaves: wood, buses, kiosks, sights, random }), out = []; D.start()
	let none = 0, wall = 0, leafy = 0, low = 0, jump = 0, last = null
	for (let i = 0; i < seconds * 20; i++) {
		time += 0.05
		const s = D.update(0.05, o)
		if (!s) { none++; continue }
		if (s.cut) out.push(s)
		if (!clear(...s.from)) wall++
		if (wood(...s.from)) leafy++
		if (s.from[1] < ground(s.from[0], s.from[2]) + 0.25) low++
		if (last && !s.cut && Math.hypot(s.from[0] - last[0], s.from[2] - last[2]) > 3) jump++
		last = s.from
	}
	return { out, none, wall, leafy, low, jump }
}
const r = run({}, 600), kinds = new Set(r.out.map(s => s.kind))
ok('there is always a shot', r.none === 0, r.none || '')
ok('of every sort', ['bonnet', 'side', 'behind', 'kerb', 'kiosk', 'crane', 'pass'].every(k => kinds.has(k)), [...kinds].join(' '))
ok('six to ten seconds each, about', r.out.length > 60 && r.out.length < 160, r.out.length + ' in ten minutes')
ok('the camera is hardly ever in a wall', r.wall < 600 * 20 * 0.01, r.wall + ' of 12000 pictures')
ok('nor in a tree', r.leafy < 600 * 20 * 0.02, r.leafy)
ok('and never in the ground', r.low === 0, r.low || '')
ok('it moves without jumps between cuts', r.jump === 0, r.jump || '')
ok('no landmark twice in a row', r.out.filter(s => s.kind === 'crane' || s.kind === 'pass').every((s, i, a) => !i || s.name !== a[i - 1].name))
ok('no bus shots in time-lapse', !run({ fast: true }, 120).out.some(s => ['bonnet', 'side', 'behind', 'kerb'].includes(s.kind)))
ok('nor of buses by an underpass', (() => { const D = createDirector({ ground, clear, buses: () => buses().map(b => ({ ...b, low: true })), random }); return D.update(0.05) === null })())
ok('with no buses and nothing else: no picture, no hang', createDirector({ ground, clear, buses: () => [] }).update(0.05) === null)

const old = read('data/city_detail.json').oldCity.map(pt), places = read('data/districts.json').places.map(([n, a, b]) => [n, ...pt([a, b]), 'district']), stops = new Map()
for (const l of read('data/metro.json').lines) for (const s of l.stops) stops.set(s.name, [s.name, ...pt([s.lon, s.lat]), 'metro'])
const all = [...places, ...stops.values()], A = () => createAreas(all, old)
for (const [name, at] of [['İçərişəhər', [49.8350, 40.3665]], ['Sahil', [49.8450, 40.3720]], ['Bayıl', [49.8371, 40.3448]], ['Badamdar', [49.8077, 40.3412]]]) ok(name + ' is called so', A().at(...pt(at)) === name, A().at(...pt(at)))
ok('out at sea there is no name', A().at(...pt([49.90, 40.33])) === null)
const a = A(), p = pt([49.8450, 40.3720]); let said = 0
for (let i = 0; i < 100; i++) if (a.enter(p[0] + (i % 2) * 5, p[1], 0.05)) said++
ok('a name is said once', said === 1, said)
process.exit(bad ? 1 : 0)
