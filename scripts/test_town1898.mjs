// node scripts/test_town1898.mjs: in the town of 1898 nothing stands and nobody walks in a wall, the sea or the Old City
import { readFileSync } from 'node:fs'
import { populate, nearby, ring, along, unpack, CAMEL } from '../src/town1898Core.mjs'
const read = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url)))
const doc = read('baku1898.json'), town = read('baku1898_town.json'), pairs = q => { const o = []; for (let i = 0; i < q.length; i += 2) o.push([q[i], q[i + 1]]); return o }
const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c }
const C = 40, grid = new Map(), coast = pairs(doc.coast)
for (const h of doc.houses) { const P = pairs(h[1]), xs = P.map(p => p[0]), zs = P.map(p => p[1]); for (let i = Math.floor(Math.min(...xs) / C); i <= Math.max(...xs) / C; i++) for (let j = Math.floor(Math.min(...zs) / C); j <= Math.max(...zs) / C; j++) { const k = i + ',' + j; grid.get(k)?.push(P) || grid.set(k, [P]) } }
const wall = (x, z) => !!grid.get(Math.floor(x / C) + ',' + Math.floor(z / C))?.some(P => inside(x, z, P)), old = JSON.parse('[' + readFileSync(new URL('../src/gbaCore.mjs', import.meta.url), 'utf8').match(/const OLD_CITY = \[(.*?)\]\n/s)[1] + ']')
let bad = 0; const ok = (what, v, note = '') => { console.log((v ? 'ok   ' : 'FAIL ') + what, note); if (!v) bad++ }
const wrong = L => L.filter(([x, z]) => wall(x, z) || inside(x, z, coast) || inside(x, z, old)).length
for (const k of ['lamps', 'trees', 'tanks', 'stacks', 'props']) ok(`${k} stand clear`, town[k].length > 50 && !wrong(town[k]), `${town[k].length}, wrong ${wrong(town[k])}`)
{ let hit = 0; for (const [x, z, r] of town.tanks) for (let a = 0; a < 6.28; a += 0.4) if (wall(x + Math.cos(a) * r, z + Math.sin(a) * r)) hit++; ok('tanks have room', !hit, hit) }
for (const [k, step] of [['walks', 1], ['strolls', 1], ['drives', 2], ['there', 2]]) { const p = [0, 0]; let n = 0, hit = 0; for (const q of town[k]) { const r = ring(unpack(q, k === 'strolls' || k === 'there')); for (let s = 0; s < r.len; s += step) { along(r, s, p); n++; if (wall(...p) || inside(...p, coast) || inside(...p, old)) hit++ } } ok(`${k} run clear`, hit === 0, `${n} places, ${hit} wrong`) }
{ const r = ring([0, 0, 10, 0, 10, 10, 0, 10]); ok('along a ring', r.len === 40 && along(r, 45)[0] === 5 && along(r, -5)[1] === 5) }
const { walkers, beasts } = populate(town); ok('people and beasts', walkers.length > 1000 && beasts.length > 150 && beasts.some(b => b.kind === CAMEL), `${walkers.length}, ${beasts.length}`)
let clash = 0; for (const t of [0, 777, 5000]) for (const b of new Set(beasts.map(b => b.r))) { const L = beasts.filter(m => m.r === b).map(m => ((m.s + m.v * t) % b.len + b.len) % b.len).sort((a, c) => a - c); for (let i = 1; i < L.length; i++) if (L[i] - L[i - 1] < 4.4) clash++ } ok('none drives into the one before it', !clash, clash)
{ const seen = t => { const o = new Map(); nearby(walkers, t, -900, 100, 300, 0.4, (m, x, z) => o.set(m, [x, z])); return o }, a = seen(100), b = seen(100.1); let leap = 0; for (const [m, p] of a) { const q = b.get(m); if (q && Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.25) leap++ } ok('people near, none leaps', a.size > 60 && !leap, `${a.size}, ${leap}`) }
{ let off = 0; for (const [i] of [...town.balconies, ...town.awnings, ...town.chimneys]) if (!doc.houses[i] || !doc.houses[i][0]) off++; ok('balconies, awnings and chimneys are on houses', !off, off) }
process.exit(bad ? 1 : 0)
