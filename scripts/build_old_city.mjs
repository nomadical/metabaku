// Puts the Old City's houses (scripts/old_city_houses.json: one per roof, checked against aerial imagery) into the
// city: data/buildings.json loses the outlines inside the walls it had, except the monuments, and gets these;
// data/buildings_gba.json loses its houses there. data/city_detail.json gets the Old City's whole outline (`oldCity`,
// where the paving is setts), its mapped stairs (`steps`) and its shops and cafés (`venues`).
// Running it again changes nothing. Run after anything that rebuilds those files, then scripts/pack_data.mjs.
//   node scripts/build_old_city.mjs [raw/oldcity_ways.geojson]
import fs from 'node:fs'

const ways = process.argv[2] || 'raw/oldcity_ways.geojson'
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'))
const inRing = ([x, y], R) => { let s = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [a, b] = R[i], [c, d] = R[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) s = !s } return s }
const mean = r => { const P = r.slice(0, -1); return P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]) }
const { ring, keep, houses } = read('scripts/old_city_houses.json')
const kept = new Set(keep.map(String))

// The new houses take the places of the old ones in the list and the rest go to its end: a building's colours
// follow its place, so the others keep theirs
{
	const f = 'data/buildings.json', doc = read(f), old = b => (inRing(mean(b.r), ring) || b.oc) && !kept.has(String(b.r[0]))
	const fresh = houses.map(({ r, i, h, rc }) => ({ h, k: 9, oc: 1, r, ...(i && { i }), ...(rc && { rc }) })), was = doc.buildings.filter(old).length
	if (fresh.length < was) throw new Error(`${was} outlines to replace, only ${fresh.length} houses`)
	let n = 0
	doc.buildings = doc.buildings.map(b => (old(b) ? fresh[n++] : b)).concat(fresh.slice(was))
	fs.writeFileSync(f, JSON.stringify(doc))
	console.log(`${f}: ${fresh.length} houses for ${was} outlines, ${doc.buildings.filter(b => kept.has(String(b.r[0]))).length} of ${kept.size} monuments kept`)
}
// a house: [height in 0.1 m, x, y, dx, dy, ...] in steps of doc.q degrees from doc.center; the last ones move into the gaps
{
	const f = 'data/buildings_gba.json', doc = read(f), B = doc.buildings, q = doc.q, [lon0, lat0] = doc.center
	const inside = a => {
		let x = a[1], y = a[2], sx = x, sy = y, n = 1
		for (let i = 3; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; sx += x; sy += y; n++ }
		return inRing([lon0 + sx / n * q, lat0 + sy / n * q], ring)
	}
	let gone = 0
	for (let i = 0; i < B.length; i++) while (i < B.length && inside(B[i])) { const last = B.pop(); gone++; if (i < B.length) B[i] = last }
	if (gone) fs.writeFileSync(f, JSON.stringify(doc))
	console.log(`${f}: ${gone} houses inside the walls dropped`)
}
{
	const f = 'data/city_detail.json', doc = read(f), r6 = v => +v.toFixed(6)
	doc.oldCity = ring
	doc.facades = read('scripts/old_city_facades.json').houses // copied from photos (src/oldHousesCore.mjs)
	doc.fronts = read('scripts/city_facades.json').houses.map(({ photos, ...h }) => h) // the same, outside the walls (buildings with ph)
	doc.venues = read('scripts/old_city_life.json').venues // whose signs and tables stand in the lanes (src/oldLifeCore.mjs)
	if (fs.existsSync(ways)) {
		doc.steps = read(ways).features.filter(({ properties: t, geometry: g }) => t.highway === 'steps' && !t.tunnel && !t.covered && g.type === 'LineString' && g.coordinates.every(p => inRing(p, ring)))
			.map(w => w.geometry.coordinates.map(p => p.map(r6)))
			.filter(p => p.slice(1).reduce((s, q, i) => s + Math.hypot((q[0] - p[i][0]) * 84800, (q[1] - p[i][1]) * 110540), 0) > 3)
	}
	fs.writeFileSync(f, JSON.stringify(doc))
	console.log(`${f}: outline of ${ring.length} points, ${doc.steps?.length ?? 0} stairs`)
}
