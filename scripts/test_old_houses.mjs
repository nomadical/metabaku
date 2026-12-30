#!/usr/bin/env node
// Checks the layout of the Old City's houses (src/oldHousesCore.mjs) on the city's own data:
//   node scripts/test_old_houses.mjs
import fs from 'node:fs'
import * as K from '../src/oldHousesCore.mjs'
import { standOn } from '../src/stand.mjs'
import { makeGround, unpackPatch } from '../src/groundSample.mjs'
import { terrainFromBin } from '../src/packed.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const none = (what, list) => check(what, !list.length, list.length ? `${list.length}, first ${JSON.stringify(list[0])}` : '')
const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), meta = read('data/terrain.json'), bin = fs.readFileSync('data/terrain.bin')
const patches = ['oldcity', 'bluff', 'yanardag'].map(n => unpackPatch(read(`data/terrain_${n}.json`))), T = terrainFromBin(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length))
const ground = makeGround({ ...meta, patches }, Float32Array.from(T.data, d => d * meta.unit))
const KX = Math.cos(40.375 * Math.PI / 180) * 111320, ring = r => r.slice(0, -1).map(([a, b]) => [(a - 49.85) * KX, -(b - 40.375) * 110540])
const all = read('data/buildings.json').buildings.map((b, id) => ({ id, oc: b.oc, k: b.k, h: b.h, P: ring(b.r), holes: (b.i || []).map(ring) })).filter(b => b.k === 9)
for (const b of all) { Object.assign(b, standOn(ground, b.P, b.h)); b.top = b.base + b.h; b.r = K.seedOf(b.P) }
const pt = ([a, b]) => [(a - 49.85) * KX, -(b - 40.375) * 110540], F = read('data/city_detail.json').facades.map(f => ({ ...f, p: pt(f.at), faces: f.faces.map(e => ({ ...e, p: pt(e.at) })) }))
for (const b of all) if (b.oc) b.front = F.find(f => K.inside(...f.p, b.P))
const t0 = performance.now(), roofs = K.roofIndex(all), houses = all.filter(b => b.oc).map(b => ({ b, lay: K.layHouse(b, ground, roofs) }))
console.log(`${houses.length} houses laid out in ${Math.round(performance.now() - t0)} ms`)
const open = houses.flatMap(({ b, lay }) => lay.walls.flatMap(w => w.openings.map(o => ({ b, w, o, S: lay.style })))), at = (w, u, d) => [w.p[0] + w.t[0] * u + w.n[0] * d, w.p[1] + w.t[1] * u + w.n[1] * d]
const id = x => ({ house: x.b.id, ...x.o })
check('thousands of openings', open.length > 4000 && open.length < 9000, open.length)
none('every opening is whole and inside its wall', open.filter(({ w, o }) => !(o.u - o.w / 2 > 0.25 && o.u + o.w / 2 < w.L - 0.25 && o.y0 > w.y0 && o.y1 < w.y1 - 0.3 && o.y1 - o.y0 > (o.arch ? o.w / 2 + 0.05 : 0.5))).map(id))
none('no two openings of a wall touch', open.filter(({ w, o }) => w.openings.some(e => e !== o && Math.abs(e.u - o.u) < (e.w + o.w) / 2 + 0.2 && e.y0 < o.y1 + 0.2 && o.y0 < e.y1 + 0.2)).map(id))
none('none opens into a neighbour', open.filter(({ b, w, o }) => roofs(...at(w, o.u, 0.4), b.id) > o.y0).map(id))
none('none is under the ground', open.filter(({ w, o }) => ground(...at(w, o.u, 0.35)) > o.y0).map(id))
none('every door opens at the ground', open.filter(({ w, o }) => (o.type === K.DOOR || o.type === K.SHOP) && Math.abs(o.y0 - ground(...at(w, o.u, 0.35))) > 0.75).map(id))
{ // the flat panes that stand for the openings from afar
	const area = R => Math.abs(R.reduce((n, [x, y], i) => { const [u, v] = R[(i + 1) % R.length]; return n + x * v - u * y }, 0)) / 2
	const real = o => o.arch ? o.w * (o.y1 - o.y0) - o.w * o.w / 2 * (1 - Math.PI / 4) : o.w * (o.y1 - o.y0)
	none('each plain pane fills its opening and no more', open.filter(({ o }) => { const R = K.plainOutline(o); return Math.abs(area(R) / real(o) - 1) > 0.08 || R.some(([u, y]) => Math.abs(u - o.u) > o.w / 2 + 1e-6 || y < o.y0 - 1e-6 || y > o.y1 + 1e-6) }).map(id))
	none('its surround goes round it', open.filter(({ o }) => { const R = K.plainOutline(o, 0.16); return area(R) <= area(K.plainOutline(o)) || Math.max(...R.map(q => q[1])) > o.y1 + 0.16 + 1e-6 }).map(id))
}
const copied = houses.filter(h => h.b.front)
check('every house copied from photos is found', copied.length === F.length, `${copied.length} of ${F.length}`)
const want = f => f.faces.reduce((s, e) => s + e.rows.reduce((t, r) => t + [...r].reduce((n, c) => n + (c === '.' ? 0 : c === '2' ? 2 : 1), 0), 0), 0)
for (const { b, lay } of copied) { const got = lay.walls.filter(w => w.front).reduce((n, w) => n + w.openings.length, 0), n = want(b.front); if (got !== n) console.log('  short:', b.front.name, b.id, `${got} of ${n} openings`, lay.walls.filter(w => w.front).map(w => w.L.toFixed(1)).join(' + '), 'm') }
const placed = copied.reduce((n, { lay }) => n + lay.walls.filter(w => w.front).reduce((m, w) => m + w.openings.length, 0), 0), asked = F.reduce((n, f) => n + want(f), 0)
check('nearly every opening read off the photos is on its wall', placed >= asked * 0.95, `${placed} of ${asked}`)
const doors = houses.filter(h => h.lay.walls.some(w => w.openings.some(o => o.type === K.DOOR))).length
check('nearly every house has a door', doors > houses.length * 0.9, `${doors} of ${houses.length}`)
const hung = houses.filter(h => !h.b.front).flatMap(({ b, lay }) => lay.fits.filter(f => ['balcony', 'canopy', 'box'].includes(f.part)).map(f => ({ house: b.id, ...f, y: +f.y.toFixed(2) })))
const spot = (f, s, d) => [f.x + f.nz * s + f.nx * d, f.z - f.nx * s + f.nz * d]
none('no balcony or glazed box runs into a house', hung.filter(f => [-f.w / 2, 0, f.w / 2].some(s => roofs(...spot(f, s, 1.2)) > -Infinity)))
none('each hangs clear of heads', hung.filter(f => [-f.w / 2, 0, f.w / 2].some(s => f.y - 0.5 - ground(...spot(f, s, 0.9)) < 2.4)))
none('no two of them touch', hung.filter((f, i) => hung.some((e, j) => j < i && Math.abs(e.y - f.y) < 2.6 && Math.hypot(e.x - f.x, e.z - f.z) < (e.nx * f.nx + e.nz * f.nz > 0.9 ? (e.w + f.w) / 2 : 1.2))))
const count = {}
for (const { lay } of houses) { for (const f of lay.fits) count[f.part] = (count[f.part] || 0) + 1; const k = 'kind ' + lay.style.kind; count[k] = (count[k] || 0) + 1 }
check('every part of the kit is used', ['balcony', 'canopy', 'box', 'step', 'pot', 'ac', 'pipe', 'lamp', 'tank', 'dish'].every(p => count[p] > 20), JSON.stringify(count))
check('laid out the same every time', JSON.stringify(K.layHouse(houses[5].b, ground, roofs)) === JSON.stringify(houses[5].lay))
{ // the parapets' inner faces against the neighbours' walls
	const t1 = performance.now(), R = houses.map(h => h.b.P), G = K.partyGaps(R), D = K.parapetSteps(R), hits = d => G.reduce((n, g, i) => n + K.inTheWay(g, d ?? D[i]), 0) / 2
	const was = hits(0.02), is = hits()
	check('hardly a parapet stands in a neighbour\'s wall', is < was * 0.15, `${is} m of ${G.flat().length / 2} m, ${was} m if all stood 2 cm out; ${Math.round(performance.now() - t1)} ms`)
}
console.log(bad ? `${bad} failed` : 'all good')
process.exit(bad ? 1 : 0)
