#!/usr/bin/env node
// Draws the buildings whose real style is looked up in street panoramas (docs/realism-plan.md, step 1) from
// raw/building_list/all.csv (scripts/list_buildings.mjs), and works out where to stand and which way to look.
//   node scripts/style_sample.mjs [raw folder] > sample.json
// So many of each generic look, the more visible the likelier (by the square root of the share of the view), at
// least 60 m apart; the draw is seeded, so it comes out the same again. Every fourth of a look is held out: "test".
import fs from 'node:fs'
const raw = process.argv[2] || 'raw', KX = 111320 * Math.cos(40.375 * Math.PI / 180), KY = 110540
const TAKE = { 'glass (by height alone)': 60, mixed: 60, housing: 22, 'small house': 24, 'oil-boom stone': 14, commercial: 8, civic: 6, industrial: 6 }
const parse = l => [...(',' + l).matchAll(/,(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(m => m[1] !== undefined ? m[1].replaceAll('""', '"') : m[2])
const [head, ...L] = fs.readFileSync(raw + '/building_list/all.csv', 'utf8').replace('\ufeff', '').trim().split('\n'), cols = head.split(',')
const all = L.map(l => Object.fromEntries(parse(l).map((v, i) => [cols[i], v]))).filter(r => r.drawn === 'plain' && +r.view_permille > 0 && +r.area_m2 >= 40)
const xz = r => [(+r.lon - 49.85) * KX, -(+r.lat - 40.375) * KY], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
let seed = 20261226
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const roads = JSON.parse(fs.readFileSync(new URL('../data/roads.json', import.meta.url))).roads.flatMap(r => { const P = r.p.map(([a, b]) => [(a - 49.85) * KX, -(b - 40.375) * KY]), o = []; for (let i = 1; i < P.length; i++) { const n = Math.ceil(far(P[i - 1], P[i]) / 8) || 1; for (let j = 0; j <= n; j++) o.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * j / n, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * j / n]) } return o })
const out = []
for (const [style, n] of Object.entries(TAKE)) {
	const pool = all.filter(r => r.style === style).map(r => [Math.pow(rnd(), 1 / Math.sqrt(+r.view_permille)), r]).sort((a, b) => b[0] - a[0])
	let k = 0
	for (const [, r] of pool) {
		if (k === n) break
		const c = xz(r)
		if (out.some(o => far(o.c, c) < 60)) continue
		// from a street, about as far off as the building is high, clear of its own walls
		const size = Math.sqrt(+r.area_m2) / 2, want = size + Math.min(70, Math.max(18, +r.height_m))
		let best = null, bd = 1e9
		for (const p of roads) { const d = far(p, c), e = Math.abs(d - want); if (d > size + 8 && e < bd) { bd = e; best = p } }
		if (!best || far(best, c) > 160) continue
		const d = far(best, c)
		out.push({ c, n: out.length + 1, at: [+r.lon, +r.lat], osm: r.osm.replace('https://www.openstreetmap.org/', ''), name: r.name, now: style, h: +r.height_m, area: +r.area_m2, view: +r.view_permille, test: k % 4 === 3 ? 1 : 0,
			from: [+(49.85 + best[0] / KX).toFixed(6), +(40.375 - best[1] / KY).toFixed(6)], heading: Math.round((Math.atan2(c[0] - best[0], -(c[1] - best[1])) * 180 / Math.PI + 360) % 360), pitch: Math.round(Math.atan2(+r.height_m * 0.45, d) * 180 / Math.PI) })
		k++
	}
}
console.log('[\n' + out.map(({ c, ...o }) => JSON.stringify(o)).join(',\n') + '\n]')
