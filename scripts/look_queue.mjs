#!/usr/bin/env node
// Where to stand to look at the most of the city's plain buildings in the fewest street panoramas.
//   node scripts/look_queue.mjs [list folder, default raw/building_list] [buildings, default 1000] [standpoints, default 50] [images.json] > queue.json
// Takes the most visible plain buildings (ranked.csv, scripts/list_buildings.mjs), leaves out those already looked at
// (scripts/look_ledger.json, style_seen.json, style_check.json), and picks points on the streets one after another, each
// the one that shows most of what is left. Sight is tested on outlines, heights and terrain; trees, walls and whether a
// panorama exists there are not known, so the ledger's failed points ("none", "blocked") are kept clear of.
// With images.json (scripts/fetch_mapillary.mjs) the points are Mapillary's photos instead of the streets, each looking its own way.
// Ledger: { spots: [{ from: [lon, lat], image: Mapillary's id if it was one, result: 'ok' | 'none' | 'blocked', date }], seen: { 'lon,lat' of the building: { style, col, storeys, sure, remark, image, year } } }
import fs from 'node:fs'
import { terrainFromBin } from '../src/packed.mjs'
const [dir = 'raw/building_list', TOP = 1000, SPOTS = 50, PHOTOS] = process.argv.slice(2)
const KX = 111320 * Math.cos(40.375 * Math.PI / 180), KY = 110540, S = 3, REACH = 150, RAYS = 360
const J = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'))
const proj = ([a, b]) => [(a - 49.85) * KX, -(b - 40.375) * KY], back = ([x, z]) => [+(49.85 + x / KX).toFixed(6), +(40.375 - z / KY).toFixed(6)]
const mid = r => { const n = r.length - 1; let x = 0, y = 0; for (let i = 0; i < n; i++) { x += r[i][0] / n; y += r[i][1] / n } return [x, y] }
const name = c => c.map(v => v.toFixed(6)).join(), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const parse = l => [...(',' + l).matchAll(/,(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(m => m[1] !== undefined ? m[1].replaceAll('""', '"') : m[2])
const pin = ([x, y], P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) s = !s } return s }

// every building, as an obstacle
const B = J('data/buildings.json').buildings.map(b => ({ r: b.r, h: b.h })), G = J('data/buildings_gba.json')
for (const o of G.buildings) { let x = o[1], y = o[2]; const r = [[x, y]]; for (let i = 3; i < o.length; i += 2) r.push([x += o[i], y += o[i + 1]]); r.push(r[0]); B.push({ r: r.map(([x, y]) => [G.center[0] + x * G.q, G.center[1] + y * G.q]), h: o[0] / 10 }) }
const at = new Map()
B.forEach((b, i) => { b.c = mid(b.r); b.P = b.r.map(proj); at.set(name(b.c), i) })

const [head, ...L] = fs.readFileSync(dir + '/ranked.csv', 'utf8').replace('\ufeff', '').trim().split('\n'), cols = parse(head)
const ranked = L.slice(0, +TOP).map(l => Object.fromEntries(parse(l).map((v, i) => [cols[i], v])))
const led = fs.existsSync(new URL('./look_ledger.json', import.meta.url)) ? J('scripts/look_ledger.json') : { spots: [], seen: {} }
const sample = J('scripts/style_sample.json'), seen = J('scripts/style_seen.json').seen, check = J('scripts/style_check.json').checked
const done = [...Object.keys(led.seen).map(k => k.split(',').map(Number)), ...sample.filter(s => seen[s.n]).map(s => s.at), ...check.filter(s => s.seen).map(s => s.at)].map(proj)
const bad = [...led.spots.filter(s => s.result !== 'ok' && !s.image).map(s => s.from), ...sample.filter(s => !seen[s.n]).map(s => s.from), ...check.filter(s => !s.seen).map(s => s.from)].map(proj)
const tried = new Set(led.spots.map(s => s.image))
const want = new Map()
let lost = 0, had = 0
for (const r of ranked) {
	const i = at.get(r.lon + ',' + r.lat)
	if (i === undefined) { lost++; continue }
	const c = proj(B[i].c)
	if (done.some(d => far(d, c) < 6)) { had++; continue }
	want.set(i, { r, view: +r.view_permille, c })
}

const tm = J('data/terrain.json'), tb = fs.readFileSync(new URL('../data/terrain.bin', import.meta.url)), T = terrainFromBin(tb.buffer.slice(tb.byteOffset, tb.byteOffset + tb.length))
const ground = (x, z) => T.data[Math.max(0, Math.min(tm.h - 1, Math.round((z - tm.z0) / tm.step))) * tm.w + Math.max(0, Math.min(tm.w - 1, Math.round((x - tm.x0) / tm.step)))] * tm.unit

// street points near a wanted building, one in each 12 m
const near = new Map(), cell = (x, z) => Math.floor(x / REACH) + ',' + Math.floor(z / REACH)
for (const t of want.values()) { const k = cell(...t.c); near.has(k) ? near.get(k).push(t) : near.set(k, [t]) }
const spots = new Map()
if (PHOTOS) for (const [lon, lat, id, dir, pano, t] of JSON.parse(fs.readFileSync(PHOTOS, 'utf8')).sort((a, b) => b[5] - a[5])) { // the newest of each 12 m and eighth of a turn
	if (pano || dir === null || tried.has(id)) continue // the 360 degree ones have no usable direction here
	const [x, z] = proj([lon, lat]), k = Math.round(x / 12) + ',' + Math.round(z / 12) + ',' + Math.round(dir / 45) % 8
	let ok = false
	for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (near.has(cell(x + a * REACH, z + b * REACH))) ok = true
	if (ok && !spots.has(k)) spots.set(k, Object.assign([x, z], { id, dir, year: new Date(t).getUTCFullYear() }))
}
else for (const r of J('data/roads.json').roads) { const P = r.p.map(proj); for (let i = 1; i < P.length; i++) { const n = Math.ceil(far(P[i - 1], P[i]) / 6) || 1; for (let j = 0; j <= n; j++) {
	const x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * j / n, z = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * j / n, k = Math.round(x / 12) + ',' + Math.round(z / 12)
	if (spots.has(k)) continue
	let ok = false
	for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (near.has(cell(x + a * REACH, z + b * REACH))) ok = true
	if (ok && !bad.some(q => far(q, [x, z]) < 20)) spots.set(k, [x, z])
} } }

// the roofs, in 3 m squares round those points
let X0 = 1e9, X1 = -1e9, Z0 = 1e9, Z1 = -1e9
for (const [x, z] of spots.values()) { X0 = Math.min(X0, x - 200); X1 = Math.max(X1, x + 200); Z0 = Math.min(Z0, z - 200); Z1 = Math.max(Z1, z + 200) }
const W = Math.ceil((X1 - X0) / S), H = Math.ceil((Z1 - Z0) / S), top = new Float32Array(W * H).fill(-1e9), who = new Int32Array(W * H).fill(-1)
B.forEach((b, i) => {
	b.g = ground(...proj(b.c)); const t = b.g + b.h, xs = b.P.map(p => p[0]), zs = b.P.map(p => p[1])
	for (let v = Math.max(0, Math.floor((Math.min(...zs) - Z0) / S)); v <= Math.min(H - 1, (Math.max(...zs) - Z0) / S); v++) for (let u = Math.max(0, Math.floor((Math.min(...xs) - X0) / S)); u <= Math.min(W - 1, (Math.max(...xs) - X0) / S); u++) {
		const k = v * W + u
		if (t > top[k] && pin([X0 + (u + 0.5) * S, Z0 + (v + 0.5) * S], b.P)) { top[k] = t; who[k] = i }
	}
})

// what a point shows: a building counts when at least half of its front there is clear, it is 10 degrees wide or more, and its top is not steeply overhead
const look = ([x, z]) => {
	const y = ground(x, z) + 2.5, hits = new Map(), u0 = Math.floor((x - X0) / S), v0 = Math.floor((z - Z0) / S)
	if (who[v0 * W + u0] >= 0) return []
	for (let q = 0; q < RAYS; q++) {
		const a = q / RAYS * 2 * Math.PI, dx = Math.sin(a), dz = -Math.cos(a), met = new Set()
		let hor = -Math.PI / 2
		for (let d = S; d < REACH; d += S * 0.8) {
			const i = who[Math.floor((z + dz * d - Z0) / S) * W + Math.floor((x + dx * d - X0) / S)]
			if (i < 0 || met.has(i)) continue
			met.add(i)
			const lo = Math.atan2(B[i].g - y, d), hi = Math.atan2(B[i].g + B[i].h - y, d)
			if (want.has(i)) { const h = hits.get(i) || { n: 0, all: 0, clear: 0, s: 0, c: 0, up: 0, d: 1e9 }; h.n++; h.all += hi - lo; h.clear += Math.max(0, hi - Math.max(lo, hor)); h.s += dx; h.c -= dz; h.up = Math.max(h.up, hi); h.d = Math.min(h.d, d); hits.set(i, h) }
			hor = Math.max(hor, hi)
		}
	}
	return [...hits].filter(([, h]) => h.n >= 10 && h.clear / h.all >= 0.5 && h.up < 65 * Math.PI / 180 && h.d > 8).map(([i, h]) => ({ i, q: h.clear / h.all, b: (Math.atan2(h.s, h.c) * 180 / Math.PI + 360) % 360, up: h.up * 180 / Math.PI, d: h.d }))
}
const turn = (a, b) => Math.abs((a - b + 540) % 360 - 180)
const shows = [...spots.values()].map(p => ({ p, L: look(p).filter(l => p.dir == null || turn(l.b, p.dir) < 30) })).filter(s => s.L.length)
const reach = new Set(shows.flatMap(s => s.L.map(l => l.i))), sum = I => [...I].reduce((a, i) => a + want.get(i).view, 0)
const left = new Set(reach), out = []
const gain = s => s.L.reduce((a, l) => a + (left.has(l.i) ? want.get(l.i).view * l.q : 0), 0)
while (out.length < +SPOTS && left.size) {
	let best, g = 0
	for (const s of shows) { const v = gain(s); if (v > g) { g = v; best = s } }
	if (!best) break
	const fresh = best.L.filter(l => left.has(l.i)).sort((a, b) => want.get(b.i).view - want.get(a.i).view), views = [], rest = [...fresh]
	while (rest.length) { // turns of the head: 75 degrees of the view's 90 are used
		let h = rest[0].b, most = 0
		for (const l of rest) for (const o of [-35, 0, 35]) { const n = rest.filter(m => turn(m.b, l.b + o) < 38).length; if (n > most) { most = n; h = (l.b + o + 360) % 360 } }
		const inIt = rest.filter(m => turn(m.b, h) < 38)
		views.push({ heading: Math.round(h), pitch: Math.round(Math.min(35, Math.max(...inIt.map(m => m.up)) / 2)), buildings: inIt.map(m => { const { r } = want.get(m.i); return { key: r.lon + ',' + r.lat, name: r.name || r.address || undefined, now: r.style, h: +r.height_m, bearing: Math.round(m.b), away: Math.round(m.d), clear: +m.q.toFixed(2), view: +r.view_permille } }) })
		for (const m of inIt) rest.splice(rest.indexOf(m), 1)
	}
	for (const l of fresh) left.delete(l.i)
	out.push({ n: out.length + 1, from: back(best.p), image: best.p.id, dir: best.p.dir ?? undefined, year: best.p.year, views })
}
const got = [...reach].filter(i => !left.has(i)), pct = v => (v / 10).toFixed(1) + '% of the view'
console.error(`${ranked.length} buildings: ${had} looked at already, ${lost} not found in the data now, ${want.size} to look at (${pct(sum(want.keys()))})`)
console.error(`${spots.size} street points tried; ${reach.size} of them can be seen from one (${pct(sum(reach))})`)
console.error(`${out.length} standpoints, ${out.reduce((a, s) => a + s.views.length, 0)} views: ${got.length} buildings (${pct(sum(got))})`)
console.log('[\n' + out.map(o => JSON.stringify(o)).join(',\n') + '\n]')
