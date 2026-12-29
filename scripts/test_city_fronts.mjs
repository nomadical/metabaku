#!/usr/bin/env node
// Checks the buildings outside the Old City whose fronts are copied from photos (scripts/city_facades.json):
//   node scripts/test_city_fronts.mjs
import fs from 'node:fs'
import * as K from '../src/oldHousesCore.mjs'
import { standOn } from '../src/stand.mjs'
import { makeGround, unpackPatch } from '../src/groundSample.mjs'
import { terrainFromBin } from '../src/packed.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), meta = read('data/terrain.json'), bin = fs.readFileSync('data/terrain.bin')
const patches = ['oldcity', 'bluff', 'yanardag'].map(n => unpackPatch(read(`data/terrain_${n}.json`))), T = terrainFromBin(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length))
const ground = makeGround({ ...meta, patches }, Float32Array.from(T.data, d => d * meta.unit))
const pt = ([a, b]) => [(a - 49.85) * Math.cos(40.375 * Math.PI / 180) * 111320, -(b - 40.375) * 110540], ring = r => r.slice(0, -1).map(pt)
const F = read('data/city_detail.json').fronts.map(f => ({ ...f, p: pt(f.at), faces: f.faces.map(e => ({ ...e, p: pt(e.at) })) })), src = read('scripts/city_facades.json').houses
check('data/city_detail.json has the fronts of scripts/city_facades.json', JSON.stringify(read('data/city_detail.json').fronts) === JSON.stringify(src.map(({ photos, ...h }) => h)))
check('each names its photos', src.every(h => h.photos?.length))
const odd = src.flatMap(h => h.faces.flatMap(e => (e.hang || []).filter(([part, f, a, b]) => !(a >= 0 && b <= e.rows[f]?.length && (part === 'columns' ? a <= b : a < b))).map(g => `${h.name}: ${g.join(' ')}`)))
check('what hangs on a wall spans a bay at least (from and to are the edges of the bays, counted from 0)', !odd.length, odd.slice(0, 5).join('; '))
const PLAIN = ['balcony', 'box', 'canopy', 'columns'], strange = src.flatMap(h => [...h.faces.flatMap(e => [...(e.hang || []).filter(g => !PLAIN.includes(g[0]) && !K.RICH[g[0]]).map(g => g[0]), ...(e.roof || []).filter(([p, o]) => !['hip', 'mansard'].includes(p) || !(o.rise > 0 && o.s[1] > o.s[0] && o.b[1] > o.b[0])).map(g => g[0])]), ...Object.keys(h.top || {}).filter(k => !K.TOPS.includes(k))].map(p => `${h.name}: ${p}`))
check('only parts there are, roofs with a rise and a rectangle to stand on', !strange.length, strange.join('; '))
const drawn = fs.readFileSync('src/facadeKit.mjs', 'utf8'), laidOut = [...fs.readFileSync('src/oldHousesCore.mjs', 'utf8').matchAll(/kit\.push\(\{[^}]*part: '(\w+)'/g)].map(m => m[1]), opened = ['glass', 'loggia', 'gate', 'iron'] // cut into the wall, or one of the plain fittings
const undrawn = [...new Set([...laidOut, 'hip', 'mansard', ...Object.keys(K.RICH).filter(k => !opened.includes(k))])].filter(k => !drawn.includes(`e.part === '${k}'`))
check('every richer part is drawn by facadeKit.mjs', laidOut.length > 4 && !undrawn.length, undrawn.join(', '))
const all = read('data/buildings.json').buildings.map((b, id) => ({ id, b, h: b.h, P: ring(b.r), holes: (b.i || []).map(ring) })).filter(x => F.some(f => Math.hypot(x.P[0][0] - f.p[0], x.P[0][1] - f.p[1]) < 250))
for (const b of all) { Object.assign(b, standOn(ground, b.P, b.h)); b.top = b.base + b.h; b.r = K.seedOf(b.P) }
const roofs = K.roofIndex(all), marked = all.filter(x => x.b.ph)
check('every front has its building, every marked building its front', marked.length === F.length && marked.every(b => F.filter(f => K.inside(...f.p, b.P)).length === 1), `${marked.length} of ${F.length}`)
const count = r => [...r].reduce((n, c) => n + (c === '.' ? 0 : c === '2' || c === 'p' ? 2 : 1), 0)
const doors = new Set(), through = []
for (const b of marked) {
	const f = b.front = F.find(f => K.inside(...f.p, b.P)), { style, walls, fits, kit } = K.layHouse(b, ground, roofs), at = (w, u, d) => [w.p[0] + w.t[0] * u + w.n[0] * d, w.p[1] + w.t[1] * u + w.n[1] * d]
	const got = walls.filter(w => w.front).reduce((n, w) => n + w.openings.length, 0), want = f.faces.reduce((n, e) => n + e.rows.reduce((s, r) => s + count(r), 0), 0), O = walls.flatMap(w => w.openings.map(o => ({ w, o })))
	console.log(f.name, `storeys of ${style.fh.toFixed(1)} m, ${O.length} openings`)
	check('  each face has a wall of its own', (n => f.faces.every(e => e.alone) ? n === f.faces.length : n >= f.faces.length)(walls.filter(w => w.front).length), // one mapped in pieces, not `alone`, runs over them all
		 walls.filter(w => w.front).map(w => w.L.toFixed(0) + ' m').join(', '))
	check('  every opening read off the photos is on its wall', got >= want * 0.95, `${got} of ${want}`)
	check('  storeys of a believable height', style.fh > 3.2 && style.fh < 6.6) // the arcade's two are the tallest
	check('  each opening is whole, inside its wall, over the ground and clear of the neighbours', O.every(({ w, o }) => o.u - o.w / 2 > 0.25 && o.u + o.w / 2 < w.L - 0.25 && o.y1 < w.y1 - 0.3 && o.y0 > ground(...at(w, o.u, 0.35)) && roofs(...at(w, o.u, 0.4), b.id) <= o.y0))
	check('  no two touch', O.every(({ w, o }) => !w.openings.some(e => e !== o && Math.abs(e.u - o.u) < (e.w + o.w) / 2 + 0.15 && e.y0 < o.y1 + 0.2 && o.y0 < e.y1 + 0.2)))
	const big = f.faces.flatMap(e => (e.hang || []).filter(g => K.RICH[g[0]])), laid = kit.length + fits.filter(e => e.part === 'balcony').length + O.filter(({ o }) => o.type >= K.GLASS || o.y1 - o.y0 > 4.5).length
	if (big.length || f.top) check('  its richer parts are laid out, each at its wall', laid >= big.length && kit.every(e => [e.x, e.y, e.z, e.nx, e.nz, e.w].every(Number.isFinite) && Math.min(...walls.map(w => { const u = Math.max(0, Math.min(w.L, (e.x - w.p[0]) * w.t[0] + (e.z - w.p[1]) * w.t[1])); return Math.hypot(...at(w, u, 0).map((v, i) => v - [e.x, e.z][i])) })) < 0.1 + 1.5 * (e.in || 0) && e.y >= b.base - 1 && e.y <= b.top + 1), `${kit.length} parts`)
	const own = O.some(({ o }) => o.type === K.DOOR)
	if (own) doors.add(f.name)
	if (f.doorOf) through.push(f) // wholly behind another part of the same building (`doorOf`, that part's name): entered through it
	else check('  it has a door', own, Object.entries(fits.reduce((c, f) => ({ ...c, [f.part]: (c[f.part] || 0) + 1 }), {})).join(' '))
}
for (const f of through) check(`${f.name} is entered through ${f.doorOf}`, doors.has(f.doorOf))
console.log(bad ? `${bad} failed` : 'all good')
process.exit(bad ? 1 : 0)
