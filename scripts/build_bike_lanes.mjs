#!/usr/bin/env node
// build_bike_lanes.mjs — the bicycle lanes and bicycle parking of Baku -> data/bike_lanes.json
//
// Two files of the Land Transport Agency (Azərbaycan Yerüstü Nəqliyyat Agentliyi) on opendata.az, both CC0, both
// saved from Google Earth:
// - "Velosiped zolaqlarının coğrafi koordinatları": the lanes there are, one line each, named by street, drawn by
//   hand along the lane (the folder "Mövcud zolaqlar");
// - "Velosiped parkinq məntəqələrinin coğrafi koordinatları": a point for each parking place. The file also holds
//   an older copy of the lanes and Google Earth's own sample places (the Eiffel Tower...): only its points in Baku
//   are taken, one of each pair closer than 3 m.
// Out: { lanes: [{ name, p: [[lon, lat]...] }], parking: [[lon, lat, a]...] }, a the bearing (rad, in the page's
// x/z plane) of the nearest street within 40 m, along which the rack stands; 0 where there is none. A point that
// falls on the model's carriageway is moved to the pavement beside it.
//
//   for d in velosiped-zolaqlarinin-cografi-koordinatlari velosiped-parkinq-menteqelerinin-cografi-koordinatlari; do
//     curl -sL -o raw/$d.kmz "$(curl -s "https://admin.opendata.az/api/3/action/package_show?id=$d" | node -pe 'JSON.parse(fs.readFileSync(0)).result.resources[0].url')"
//     unzip -p raw/$d.kmz doc.kml > raw/$d.kml
//   done
//   node scripts/build_bike_lanes.mjs raw/velosiped-zolaqlarinin-cografi-koordinatlari.kml raw/velosiped-parkinq-menteqelerinin-cografi-koordinatlari.kml
import fs from 'node:fs'

const [lanesPath, parkingPath] = process.argv.slice(2)
if (!lanesPath || !parkingPath) { console.error('usage: build_bike_lanes.mjs <lanes.kml> <parking.kml>'); process.exit(2) }
const LON0 = 49.85, LAT0 = 40.375, KX = Math.cos(LAT0 * Math.PI / 180) * 111320, KY = 110540
const proj = ([lon, lat]) => [(lon - LON0) * KX, -(lat - LAT0) * KY] // as the page's: north = -z
const BAKU = { s: 40.2, n: 40.6, w: 49.6, e: 50.3 }
const inBaku = ([lon, lat]) => lat > BAKU.s && lat < BAKU.n && lon > BAKU.w && lon < BAKU.e
const THIN = 0.3, TWIN = 3, STREET = 40, MINOR_HW = 2.2, OFF = 0.9 // m: OFF, a rack's distance behind the kerb

const placemarks = kml => (kml.match(/<Placemark[\s\S]*?<\/Placemark>/g) || []).map(pm => ({
	name: (pm.match(/<name>([^<]*)<\/name>/) || [])[1]?.trim() || '',
	line: /<LineString/.test(pm),
	pts: ((pm.match(/<coordinates>\s*([^<]+)/) || [])[1] || '').trim().split(/\s+/).map(t => t.split(',').slice(0, 2).map(Number)).filter(p => Number.isFinite(p[0]) && Number.isFinite(p[1])),
}))

// Douglas-Peucker, in metres
function thin(pts) {
	const P = pts.map(proj), keep = new Uint8Array(pts.length), todo = [[0, pts.length - 1]]
	keep[0] = keep[pts.length - 1] = 1
	while (todo.length) {
		const [a, b] = todo.pop(), [ax, az] = P[a], dx = P[b][0] - ax, dz = P[b][1] - az, l = Math.hypot(dx, dz)
		let far = -1, fd = THIN
		for (let i = a + 1; i < b; i++) { const d = l < 1e-6 ? Math.hypot(P[i][0] - ax, P[i][1] - az) : Math.abs((P[i][0] - ax) * dz - (P[i][1] - az) * dx) / l; if (d > fd) { fd = d; far = i } }
		if (far > 0) { keep[far] = 1; todo.push([a, far], [far, b]) }
	}
	return pts.filter((_, i) => keep[i])
}

// the lanes: the folder of those that exist (the file has no other, but a later one may add the planned)
const lanesKml = fs.readFileSync(lanesPath, 'utf8'), at = lanesKml.indexOf('<name>Mövcud zolaqlar</name>')
if (at < 0) { console.error(`${lanesPath}: no folder "Mövcud zolaqlar"`); process.exit(1) }
const end = lanesKml.indexOf('</Folder>', at)
const lanes = placemarks(lanesKml.slice(at, end < 0 ? undefined : end)).filter(m => m.line && m.pts.length > 1 && m.pts.every(inBaku))
	.map(m => ({ name: m.name.replace(/\.$/, ''), p: thin(m.pts).map(([lon, lat]) => [+lon.toFixed(6), +lat.toFixed(6)]) }))
let metres = 0
for (const l of lanes) for (let i = 1; i < l.p.length; i++) { const a = proj(l.p[i - 1]), b = proj(l.p[i]); metres += Math.hypot(b[0] - a[0], b[1] - a[1]) }

// the streets, in 50 m cells: a rack stands along the nearest one, and one that the point puts on a carriageway
// (the points are a few metres out, the model's streets as wide as their class) is moved to the pavement beside it
const core = fs.readFileSync(new URL('../src/streetsCore.mjs', import.meta.url), 'utf8') // its width rules, without its imports
const { hwOf } = await import('data:text/javascript,' + encodeURIComponent(core.slice(core.indexOf('const LANE_W'), core.indexOf('// offset of the kerb lane'))))
const roads = JSON.parse(fs.readFileSync(new URL('../data/roads.json', import.meta.url), 'utf8')), cells = new Map()
for (const r of [...roads.roads.map(r => [r, hwOf(r)]), ...(roads.minor || []).map(r => [r, MINOR_HW])]) for (let i = 1; i < r[0].p.length; i++) {
	const a = proj(r[0].p[i - 1]), b = proj(r[0].p[i]), s = [a, b, r[1]]
	for (let x = Math.floor((Math.min(a[0], b[0]) - STREET) / 50); x <= Math.floor((Math.max(a[0], b[0]) + STREET) / 50); x++) for (let z = Math.floor((Math.min(a[1], b[1]) - STREET) / 50); z <= Math.floor((Math.max(a[1], b[1]) + STREET) / 50); z++) {
		const k = x + ':' + z
		if (!cells.has(k)) cells.set(k, [])
		cells.get(k).push(s)
	}
}
// the street nearest a point: { d, a (its bearing), hw, nx, nz (the unit vector from it to the point) }, or null
function nearest([x, z]) {
	let best = null
	for (const [a, b, hw] of cells.get(Math.floor(x / 50) + ':' + Math.floor(z / 50)) || []) {
		const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), ox = x - a[0] - dx * t, oz = z - a[1] - dz * t, d = Math.hypot(ox, oz)
		if (d < STREET && (!best || d - hw < best.d - best.hw)) { const l = Math.sqrt(l2), side = (dx * oz - dz * ox) < 0 ? -1 : 1; best = { d, hw, a: Math.atan2(dz, dx), nx: d > 0.05 ? ox / d : -dz / l * side, nz: d > 0.05 ? oz / d : dx / l * side } }
	}
	return best
}
const unproj = ([x, z]) => [LON0 + x / KX, LAT0 - z / KY]

const seen = [], parking = []
let twins = 0, away = 0, moved = 0
for (const m of placemarks(fs.readFileSync(parkingPath, 'utf8'))) {
	if (m.line || m.pts.length !== 1) continue
	if (!inBaku(m.pts[0])) { away++; continue }
	let p = proj(m.pts[0])
	if (seen.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < TWIN)) { twins++; continue }
	seen.push(p)
	// off the carriageway: twice at most, for a point between two streets
	let s = nearest(p)
	for (let i = 0; i < 2 && s && s.d < s.hw + OFF / 2; i++) { p = [p[0] + s.nx * (s.hw + OFF - s.d), p[1] + s.nz * (s.hw + OFF - s.d)]; if (!i) moved++; s = nearest(p) }
	const [lon, lat] = unproj(p)
	parking.push([+lon.toFixed(6), +lat.toFixed(6), +(s ? s.a : 0).toFixed(2)])
}

fs.writeFileSync(new URL('../data/bike_lanes.json', import.meta.url), JSON.stringify({
	source: 'Azərbaycan Yerüstü Nəqliyyat Agentliyi, "Velosiped zolaqlarının coğrafi koordinatları" and "Velosiped parkinq məntəqələrinin coğrafi koordinatları" (opendata.az), CC0',
	note: 'Lanes as drawn by hand along them; parking: lon, lat, bearing of the nearest street.',
	lanes, parking,
}))
console.log(`${lanes.length} lanes, ${(metres / 1000).toFixed(1)} km, ${lanes.reduce((n, l) => n + l.p.length, 0)} points; ${parking.length} parking places (${twins} twins and ${away} outside Baku left out, ${moved} moved off a carriageway) -> data/bike_lanes.json`)
