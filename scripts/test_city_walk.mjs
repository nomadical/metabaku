#!/usr/bin/env node
// Checks where people may walk in the city (src/cityWalkCore.mjs):  node scripts/test_city_walk.mjs
import fs from 'node:fs'
import { cornerFillets } from '../src/gores.mjs'
import { cityPaths, corner } from '../src/cityWalkCore.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const run = g => { let s; do s = g.next(); while (!s.done); return s.value }
const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01
const flat = (x, z) => [x, z], hw = () => 5 // pavement middles at 5 + 1.25

check('a right-angled corner lies on both pavements', near(corner({ u: [1, 0], o: 6 }, { u: [0, 1], o: 8 }), [8, 6]))
check('straight on, it lies beside the node', near(corner({ u: [1, 0], o: 6 }, { u: [-1, 0], o: 6 }), [0, 6]))

// a crossroads, with a footpath in one of its quarters
const doc = { roads: [{ k: 3, p: [[-100, 0], [0, 0], [100, 0]] }, { k: 3, p: [[0, -100], [0, 0], [0, 100]] }], paths: [{ p: [[0, 0], [60, 60]] }] }
const N = run(cityPaths(doc, flat, { hwOf: hw }))
check('eight pavements, two pieces round each corner, and the path', N.edges.length === 17)
check('no one steps on a carriageway', N.edges.every((_, e) => N.open(e)))
const reach = e => { const seen = new Set([e]), st = [e]; while (st.length) { const E = N.edges[st.pop()]; for (const n of [E.a, E.b]) for (const o of N.adj[n]) if (!seen.has(o)) { seen.add(o); st.push(o) } } return seen }
check('each quarter is on its own: the pavements round one corner, and the path in one', JSON.stringify(N.edges.map((_, e) => reach(e).size).sort()) === '[4,4,4,4,4,4,4,4,4,4,4,4,5,5,5,5,5]')
const W = run(cityPaths(doc, flat, { hwOf: hw, walls: [{ P: [[20, 3], [40, 3], [40, 30], [20, 30]] }] }))
check('a house across a pavement closes it, and the path', W.edges.filter((_, e) => !W.open(e)).length === 2)
run(N.closeUnder({ n: 1, start: [0, 4], xz: [50, 3, 60, 3, 60, 20, 50, 20] }))
check('a satellite house closes the pavement under it only', N.edges.filter((_, e) => !N.open(e)).length === 1)
check('near() finds what is near', N.near(80, 6, 3).length === 1 && N.near(500, 500, 50).length === 0)

// the city itself
const roads = JSON.parse(fs.readFileSync('data/roads.json', 'utf8')), B = JSON.parse(fs.readFileSync('data/buildings.json', 'utf8')).buildings
const K = Math.cos(40.375 * Math.PI / 180) * 111320, proj = (lon, lat) => [(lon - 49.85) * K, -(lat - 40.375) * 110540]
const { hwOf } = await streets()
const t0 = performance.now(), gen = cityPaths(roads, proj, { hwOf, centre: proj(49.8367, 40.3708), walls: B.map(b => ({ P: b.r.slice(0, -1).map(p => proj(...p)), holes: (b.i || []).map(h => h.map(p => proj(...p))), bottom: b.mh })) })
let longest = 0, s
do { const t = performance.now(); s = gen.next(); longest = Math.max(longest, performance.now() - t) } while (!s.done)
const C = s.value, took = performance.now() - t0
check('the city: built in steps', C.edges.length > 1e5, `${C.edges.length} edges, ${took.toFixed(0)} ms in all, longest step ${longest.toFixed(0)} ms`)
for (const [name, lon, lat, least] of [['Fountains Square', 49.8367, 40.3708, 80], ['Nizami street', 49.8425, 40.3735, 80], ['28 May', 49.8487, 40.3797, 60]]) {
	const L = C.near(...proj(lon, lat), 320), open = L.filter(e => C.open(e)), people = open.reduce((a, e) => a + C.edges[e].L * C.edges[e].on / 100, 0), all = L.reduce((a, e) => a + C.edges[e].L, 0), len = open.reduce((a, e) => a + C.edges[e].L, 0)
	check(`${name}: enough open pavement for a crowd`, people > least, `${(len / 1000).toFixed(1)} of ${(all / 1000).toFixed(1)} km open, ${people.toFixed(0)} people at the busiest`)
}
// a metro door draws people to the pavements round it (draw)
{
	const long = { roads: [{ k: 3, p: [[-400, 0], [0, 0], [400, 0]] }, { k: 3, p: [[0, -100], [0, 0], [0, 100]] }] }
	const D = run(cityPaths(long, flat, { hwOf: hw })), was = D.edges.map(E => E.on), [by] = D.near(300, 6, 3), [far] = D.near(-300, 6, 3)
	const added = D.draw([{ x: 300, z: 6, v: 5000 }])
	check('a door draws people to the pavement beside it, none to one far off', D.edges[by].on > was[by] + 1 && D.edges[far].on === was[far] && added > 0, `${was[by].toFixed(2)} -> ${D.edges[by].on.toFixed(2)} per 100 m`)
	const few = run(cityPaths(doc, flat, { hwOf: hw })), many = run(cityPaths(doc, flat, { hwOf: hw }))
	check('a busier door draws more, the busiest no more than a crowd', few.draw([{ x: 80, z: 6, v: 1000 }]) < many.draw([{ x: 80, z: 6, v: 8000 }]) && run(cityPaths(doc, flat, { hwOf: hw })).draw([{ x: 80, z: 6, v: 1e6 }]) === run(cityPaths(doc, flat, { hwOf: hw })).draw([{ x: 80, z: 6, v: 1e7 }]))
}
{
	const doors = JSON.parse(fs.readFileSync('data/metro_entrances.json', 'utf8')).entrances, M = JSON.parse(fs.readFileSync('data/metro_ridership.json', 'utf8')).stations, n = {}
	for (const e of doors) n[e.st] = (n[e.st] || 0) + 1
	check('every station with doors has its turnstile counts', doors.every(e => M[e.st]?.length === 7 && M[e.st].every(v => v > 0)))
	const round = (lon, lat) => C.near(...proj(lon, lat), 320).filter(e => C.open(e) && !C.edges[e].zebra).reduce((a, e) => a + C.edges[e].L * C.edges[e].on / 100, 0)
	const places = [['Koroglu', 49.9184, 40.4208], ['28 May', 49.8487, 40.3797], ['Bakmil', 49.8789, 40.4144], ['Fountains Square', 49.8367, 40.3708]], was = places.map(p => round(p[1], p[2]))
	const added = C.draw(doors.map(e => { const [x, z] = proj(e.lon, e.lat); return { x, z, v: M[e.st][2] / n[e.st] } })), now = places.map(p => round(p[1], p[2]))
	check('a Wednesday: the busy stations fill up, a quiet one hardly, a square with no door not at all', now[0] > was[0] + 40 && now[1] > was[1] + 40 && now[2] < was[2] + 30 && now[3] === was[3], places.map((p, i) => `${p[0]} ${was[i].toFixed(0)} -> ${now[i].toFixed(0)}`).join(', ') + `; ${added.toFixed(0)} people more in the city`)
}
// the kerbs drawn rounded: how much of the pavement people use lies on the asphalt inside the arc
const cells = new Map(), cell = (x, z) => Math.floor(x / 20) + ',' + Math.floor(z / 20)
for (const P of cornerFillets(roads.roads.filter(r => !r.b), proj, hwOf)) { const seen = new Set(); for (const [x, z] of P) for (const i of [-9, 9]) for (const j of [-9, 9]) seen.add(cell(x + i, z + j)); for (const k of seen) { if (!cells.has(k)) cells.set(k, []); cells.get(k).push(P) } }
const inP = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c }
let steps = 0, on = 0
for (const e of C.near(...proj(49.8450, 40.3760), 2000)) { const E = C.edges[e]; if (E.y !== 0.2 || !C.open(e)) continue; const [ax, az] = C.nodes[E.a]; for (let d = 0.25; d < E.L; d += 0.5) { const x = ax + E.dx * d, z = az + E.dz * d; steps++; if ((cells.get(cell(x, z)) || []).some(P => inP(x, z, P))) on++ } }
check('hardly any pavement cuts a rounded kerb', on / steps < 0.01, `${(on / steps * 100).toFixed(2)} % of ${(steps / 2000).toFixed(0)} km`)
process.exit(bad ? 1 : 0)

// hwOf without earcut, which streetsCore.mjs loads from the web: its width rules, cut out of the file
async function streets() {
	const src = fs.readFileSync('src/streetsCore.mjs', 'utf8'), from = src.indexOf('const LANE_W'), to = src.indexOf('// offset of the kerb lane')
	return import('data:text/javascript,' + encodeURIComponent(src.slice(from, to)))
}
