#!/usr/bin/env node
// Where the kiosks stand (src/kiosks.mjs): beside bus stops within REACH of the centre, just behind the pavement, facing
// the street. No survey: the stops are OSM's, the kiosks ours. A place is taken only if it is clear of every house (OSM and
// satellite), carriageway, lane, footpath, tree, lamp, bench, pitch, monument and metro door, and level.
//   node scripts/build_kiosks.mjs   > writes data/kiosks.json; then node scripts/test_kiosks.mjs
import fs from 'node:fs'
import { city, W, D } from './lib/kioskGround.mjs'

const REACH = 7000, APART = 160, SHARE = 0.7, SORTS = 8
const C = city(), hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v) }
const stops = new Map()
for (const r of C.read('data/bus_routes_osm.json').routes) for (const s of r.stops || []) { const p = C.pt([s.lon, s.lat]); stops.set(p.map(v => Math.round(v / 12)).join(), p) }
const out = [], done = []
for (const [x, z] of [...stops.values()].sort((a, b) => Math.hypot(a[0] + 1130, a[1] - 465) - Math.hypot(b[0] + 1130, b[1] - 465))) {
	if (Math.hypot(x + 1130, z - 465) > REACH) break
	if (hash(x, z) > SHARE || done.some(p => Math.hypot(p[0] - x, p[1] - z) < APART)) continue
	const s = C.street(x, z)
	if (!s) continue
	for (const u of [13, -13, 19, -19, 26, -26, 34, -34]) {
		const n = s.side, at = [s.foot[0] + s.t[0] * u, s.foot[1] + s.t[1] * u], off = s.hw + s.walk + 0.45 + D / 2 // the counter ends where the pavement does
		// as it will be read back: rounded
		const ll = [+(49.85 + (at[0] + n[0] * off) / C.KX).toFixed(6), +(40.375 - (at[1] + n[1] * off) / C.KY).toFixed(6)], p = C.pt(ll), turn = +Math.atan2(-n[0], -n[1]).toFixed(3)
		const near = C.street(...p) // at a corner another street may be the nearer one
		if (!near || near.side[0] * n[0] + near.side[1] * n[1] < 0.95 || C.trouble(p, turn)) continue
		out.push([...ll, turn, Math.floor(hash(p[1], p[0]) * SORTS)]); done.push(p)
		break
	}
}
fs.writeFileSync('data/kiosks.json', JSON.stringify({ source: 'Places worked out from bus stops, © OpenStreetMap contributors (ODbL), by scripts/build_kiosks.mjs; not surveyed', kiosks: out }))
console.log(`${out.length} kiosks by ${stops.size} stops`)
