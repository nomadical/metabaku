#!/usr/bin/env node
// add_open_bus_routes.mjs — the bus routes OSM lacks, from the Land Transport Agency's open data, into
// data/bus_routes_osm.json.
//
// "Avtobusların hərəkət trayektoriyası" (opendata.az, Azərbaycan Yerüstü Nəqliyyat Agentliyi, CC0): one line per
// route, there and back in one closed loop, drawn backwards, a few metres beside the mapped streets, with the
// route's number and nothing else. So for a route added here:
// - the two directions are the loop cut at its start and at the point farthest from it (halfway round, if that is
//   far from halfway);
// - the stops are the stops of the OSM routes that lie on its kerb (the data has none of its own): a bus is taken
//   to call at every stop it passes, which an express does not;
// - from / to are the names of the stops nearest its two ends, or, with no stop there (most end beyond the routes
//   OSM has), of the OSM settlement or quarter the end lies in (places.geojson); carrier, duration and fare are unknown.
// Routes OSM has are left as they are. Run again after build_bus_osm.mjs (it writes the file anew):
//
//   curl -L -o raw/bus_open.kmz "$(curl -s 'https://admin.opendata.az/api/3/action/package_show?id=avtobuslarin-hereket-trayektoriyasi' | node -pe 'JSON.parse(fs.readFileSync(0)).result.resources[0].url')"
//   unzip -p raw/bus_open.kmz doc.kml > raw/bus_open.kml
//   osmium tags-filter raw/azerbaijan.osm.pbf n/place=city,town,village,suburb,neighbourhood,quarter,hamlet -o raw/places.osm.pbf --overwrite
//   osmium export raw/places.osm.pbf -f geojson -o raw/places.geojson --overwrite
//   node scripts/add_open_bus_routes.mjs raw/bus_open.kml data/bus_routes_osm.json raw/places.geojson
//   node scripts/mend_bus_routes.mjs data/bus_routes_osm.json data/bus_routes_osm.json opendata.az --snap   (its lines run beside the mapped streets and cut corners)
//   node scripts/pack_data.mjs
import fs from 'node:fs'

const [kmlPath, docPath, placesPath] = process.argv.slice(2)
if (!kmlPath || !docPath) { console.error('usage: add_open_bus_routes.mjs <doc.kml> <bus_routes_osm.json> [places.geojson]'); process.exit(2) }
const SOURCE = 'opendata.az'
const OSM_SOURCE = 'OpenStreetMap contributors, ODbL 1.0 — route=bus relations around Baku'
// m: a stop this near the path is on it; this far to its left at most. Tried on the 150 routes both sources have,
// with the stops OSM gives them: five in six of the stops found are the route's own, nine in ten of its stops found
const KERB = 14, BEHIND = 1.5
const SIMPLIFY = 1 // m

const KX = Math.cos((40.4 * Math.PI) / 180) * 111320, KY = 110540
const xy = ([lon, lat]) => [lon * KX, lat * KY]
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const length = pts => { let m = 0; for (let i = 1; i < pts.length; i++) m += dist(xy(pts[i - 1]), xy(pts[i])); return m }

// the same test as build_bus_osm.mjs: Sumqayıt and the Absheron villages have routes of their own
const BAKU = { s: 40.3, n: 40.47, w: 49.76, e: 50.05 }
const inBaku = ([lon, lat]) => lat > BAKU.s && lat < BAKU.n && lon > BAKU.w && lon < BAKU.e

// Douglas-Peucker, in metres
function simplify(pts, tol) {
	const P = pts.map(xy), keep = new Uint8Array(pts.length), todo = [[0, pts.length - 1]]
	keep[0] = keep[pts.length - 1] = 1
	while (todo.length) {
		const [a, b] = todo.pop(), [ax, ay] = P[a], dx = P[b][0] - ax, dy = P[b][1] - ay, l = Math.hypot(dx, dy)
		let far = -1, fd = tol
		for (let i = a + 1; i < b; i++) {
			const d = l < 1e-6 ? dist(P[i], P[a]) : Math.abs((P[i][0] - ax) * dy - (P[i][1] - ay) * dx) / l
			if (d > fd) { fd = d; far = i }
		}
		if (far > 0) { keep[far] = 1; todo.push([a, far], [far, b]) }
	}
	return pts.filter((_, i) => keep[i])
}
const tidy = pts => simplify(pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]), SIMPLIFY).map(([lon, lat]) => [+lon.toFixed(6), +lat.toFixed(6)])

// the KML: <Placemark><name>135</name> ... <LineString><coordinates>lon,lat,0 lon,lat,0 ...
const kml = fs.readFileSync(kmlPath, 'utf8'), lines = new Map()
for (const pm of kml.match(/<Placemark[\s\S]*?<\/Placemark>/g) || []) {
	const number = (pm.match(/<name>([^<]*)<\/name>/) || [])[1]?.trim()
	if (!number) continue
	for (const c of pm.matchAll(/<coordinates>\s*([^<]+)/g)) {
		const pts = c[1].trim().split(/\s+/).map(t => t.split(',').slice(0, 2).map(Number)).filter(p => Number.isFinite(p[0]) && Number.isFinite(p[1]))
		if (pts.length < 2) continue
		if (!lines.has(number)) lines.set(number, [])
		lines.get(number).push(pts.reverse()) // drawn against the traffic, every one: against the one-way streets, and OSM's directions

	}
}

const doc = JSON.parse(fs.readFileSync(docPath, 'utf8'))
doc.routes = doc.routes.filter(r => r.source !== SOURCE) // a second run starts over
const have = new Set(doc.routes.map(r => r.number))

// every stop of the OSM routes, once, in 100 m cells
const cells = new Map(), seen = new Set()
for (const r of doc.routes) for (const s of r.stops || []) {
	const k = s.lon + ',' + s.lat
	if (seen.has(k) || s.lon == null) continue
	seen.add(k)
	const p = xy([s.lon, s.lat]), c = Math.floor(p[0] / 100) + ':' + Math.floor(p[1] / 100)
	if (!cells.has(c)) cells.set(c, [])
	cells.get(c).push({ name: s.name || '', lon: s.lon, lat: s.lat, p })
}
function near(p, r) {
	const out = [], n = Math.ceil(r / 100), cx = Math.floor(p[0] / 100), cy = Math.floor(p[1] / 100)
	for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const s of cells.get((cx + i) + ':' + (cy + j)) || []) if (dist(s.p, p) <= r) out.push(s)
	return out
}
// the stops on a direction's kerb, in the order it passes them
function stopsAlong(pts, direction) {
	const P = pts.map(xy), got = new Map()
	let along = 0
	for (let i = 1; i < P.length; i++) {
		const [ax, ay] = P[i - 1], dx = P[i][0] - ax, dy = P[i][1] - ay, l = Math.hypot(dx, dy)
		if (l < 0.01) continue
		for (const s of near([ax + dx / 2, ay + dy / 2], l / 2 + KERB)) {
			const t = Math.max(0, Math.min(l, ((s.p[0] - ax) * dx + (s.p[1] - ay) * dy) / l))
			const d = Math.hypot(s.p[0] - ax - (dx / l) * t, s.p[1] - ay - (dy / l) * t)
			const right = ((s.p[0] - ax) * dy - (s.p[1] - ay) * dx) / l // + to the right of travel, where the kerb is
			if (d > KERB || right < -BEHIND) continue
			const was = got.get(s)
			if (!was || d < was.d) got.set(s, { d, at: along + t })
		}
		along += l
	}
	return [...got].sort((a, b) => a[1].at - b[1].at).map(([s]) => ({ name: s.name, lon: s.lon, lat: s.lat, direction }))
}
// the name of a route's end: a stop's within STOP_AT m; else the settlement's or quarter's it lies in, the nearest
// within PLACE_AT (not the city's own: every end is in Bakı); else a stop's within STOP_FAR
const STOP_AT = 300, PLACE_AT = 3000, STOP_FAR = 1000
const places = placesPath ? JSON.parse(fs.readFileSync(placesPath, 'utf8')).features.filter(f => f.geometry?.type === 'Point' && f.properties.name && f.properties.name !== 'Bakı').map(f => ({ name: f.properties['name:az'] || f.properties.name, p: xy(f.geometry.coordinates) })) : []
const stopAt = (pt, r) => near(xy(pt), r).filter(s => s.name && !/^\d+$/.test(s.name)) // a stop named by a route's number is no name for an end
	.sort((a, b) => dist(a.p, xy(pt)) - dist(b.p, xy(pt)))[0]?.name || ''
const placeAt = pt => { let best = null, bd = PLACE_AT; for (const pl of places) { const d = dist(pl.p, xy(pt)); if (d < bd) { bd = d; best = pl } } return best ? best.name : '' }
const nameAt = pt => stopAt(pt, STOP_AT) || placeAt(pt) || stopAt(pt, STOP_FAR)

let added = 0, outside = 0, odd = 0
for (const [number, ls] of lines) {
	if (have.has(number)) continue
	const all = ls.flat()
	if (all.filter(inBaku).length / all.length < 0.15) { outside++; continue }
	// a closed line is the whole round, there and back: cut it at the point farthest from its start (a second, short
	// closed line is a variant: the longest is the route). Two open lines are the two directions already.
	const closed = ls.filter(l => dist(xy(l[0]), xy(l[l.length - 1])) < 150).sort((a, b) => length(b) - length(a))
	let halves
	if (closed.length) {
		const pts = closed[0], a = xy(pts[0]), cum = [0]
		for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(xy(pts[i - 1]), xy(pts[i])))
		let far = 0, fd = 0
		pts.forEach((p, i) => { const d = dist(xy(p), a); if (d > fd) { fd = d; far = i } })
		// a ring, or a lopsided round (out by one road, back by a much shorter one): cut it halfway instead. busSim
		// gives both directions the same running time, and the short half would be driven at a crawl, the long at speed
		const total = cum[cum.length - 1]
		if (cum[far] < 0.4 * total || cum[far] > 0.6 * total) far = cum.findIndex(c => c >= total / 2)
		if (far < 1 || far > pts.length - 2) { odd++; continue }
		halves = [pts.slice(0, far + 1), pts.slice(far)]
	} else if (ls.length === 2) halves = ls
	else { odd++; continue } // in pieces: not worth guessing their order
	const geoms = halves.map(tidy)
	if (geoms.some(g => g.length < 2 || length(g) < 300)) { odd++; continue }
	const from = nameAt(geoms[0][0]), to = nameAt(geoms[0][geoms[0].length - 1])
	const directions = geoms.map((geometry, i) => ({ direction: i + 1, destination: i ? `${to || '?'} - ${from || '?'}` : `${from || '?'} - ${to || '?'}`, geometry }))
	doc.routes.push({
		id: 0, number, carrier: '', from, to,
		lengthKm: +(Math.max(...geoms.map(length)) / 1000).toFixed(1), durationMin: 0, fare: '', // the longer way: the running time is worked out from it

		directions, stops: directions.flatMap(d => stopsAlong(d.geometry, d.direction)),
		source: SOURCE,
	})
	added++
}

doc.routes.sort((a, b) => a.number.localeCompare(b.number, 'en', { numeric: true }))
doc.routes.forEach((r, i) => (r.id = i + 1))
doc.routeCount = doc.routes.length
doc.source = added ? `${OSM_SOURCE}; routes marked source "${SOURCE}": Azərbaycan Yerüstü Nəqliyyat Agentliyi, "Avtobusların hərəkət trayektoriyası" (opendata.az), CC0` : OSM_SOURCE
doc.note = 'Route geometry and stops only; no timetable. Positions are simulated.' + (added ? ' The opendata.az routes have no stops of their own: theirs are the OSM stops along their way.' : '')
fs.writeFileSync(docPath, JSON.stringify(doc))
const mine = doc.routes.filter(r => r.source === SOURCE)
console.log(`${added} routes added (${mine.reduce((n, r) => n + r.stops.length, 0)} stops, ${mine.reduce((n, r) => n + r.directions.reduce((m, d) => m + d.geometry.length, 0), 0)} points), ${outside} outside Baku and ${odd} in pieces left out, ${lines.size - added - outside - odd} already in OSM -> ${doc.routes.length} routes in ${docPath}`)
