// Greenery and paving the other builds miss, added to data/green.json, data/roads.json and data/park_detail.json:
// - woods: natural=wood, city-wide (build_detail.mjs reads leisure and landuse only)
// - parks mapped as relations whose outline is split over several ways (Martyrs' Lane), which build_detail.mjs drops
// - pedestrian squares mapped as relations, which the w/highway filter drops (the terrace over the grand stair)
// - Highland Park's stonework, hedges and pool, traced (scripts/highland_park.json); paving c 2: pale cream stone
// Outlines already there are skipped, so it can run again. Then: build_trees.mjs, build_forest_trees.mjs, pack_data.mjs.
//   osmium tags-filter raw/city.osm.pbf wr/natural=wood r/leisure=park,garden r/highway=pedestrian -o raw/woods.osm.pbf --overwrite
//   osmium export raw/woods.osm.pbf -f geojson -a type,id -o raw/woods.geojson --overwrite
//   node scripts/build_highland_park.mjs raw/woods.geojson
import fs from 'node:fs'
const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), write = (f, d) => fs.writeFileSync(f, JSON.stringify(d))
const KX = 84800, KY = 110540, r6 = r => r.map(p => p.map(v => +v.toFixed(6)))
const key = r => r.slice(0, -1).map(p => p.join(',')).sort().join(';')
const inside = ([x, y], R) => { let s = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[i][1] > y) !== (R[j][1] > y) && x < (R[j][0] - R[i][0]) * (y - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) s = !s; return s }
const boxOf = R => [Math.min(...R.map(p => p[0])), Math.min(...R.map(p => p[1])), Math.max(...R.map(p => p[0])), Math.max(...R.map(p => p[1]))]
const G = read('data/green.json'), R = read('data/roads.json'), D = read('data/park_detail.json'), T = read('scripts/highland_park.json')
const count = { woods: 0, parks: 0, plazas: 0, covered: 0 }

const green = G.parks.map(p => ({ r: p.r, box: boxOf(p.r) })), have = new Set(G.parks.map(p => key(p.r)))
// the share of an outline that green areas already cover: two greens on one spot are one surface too many
const covered = r => {
	const [x0, y0, x1, y1] = boxOf(r), near = green.filter(g => g.box[0] < x1 && g.box[2] > x0 && g.box[1] < y1 && g.box[3] > y0)
	let n = 0, c = 0
	for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) { const p = [x0 + (i + 0.5) / 20 * (x1 - x0), y0 + (j + 0.5) / 20 * (y1 - y0)]; if (inside(p, r)) { n++; if (near.some(g => inside(p, g.r))) c++ } }
	return n ? c / n : 1
}
const addGreen = (k, r, what) => {
	if (have.has(key(r))) return
	if (covered(r) > 0.3) { count.covered++; return }
	have.add(key(r)); G.parks.push({ k, r }); green.push({ r, box: boxOf(r) }); count[what]++
}
const plazas = new Set(R.plazas.map(p => key(p.r)))
const addPlaza = p => { if (!plazas.has(key(p.r))) { plazas.add(key(p.r)); R.plazas.push(p); count.plazas++ } }

const F = read(process.argv[2]).features.flatMap(f => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : []).map(c => ({ t: f.properties, rings: c.map(r6) })))
for (const { t, rings } of F) if (/^(park|garden)$/.test(t.leisure) && t['@type'] === 'relation') addGreen(0, rings[0], 'parks')
for (const { t, rings } of F) if (t.natural === 'wood') addGreen(1, rings[0], 'woods')
for (const { t, rings } of F) if (t.highway === 'pedestrian' && t['@type'] === 'relation') addPlaza({ r: rings[0], i: rings.slice(1), c: 2 })

// a line widened to a ring, w m across
const buffer = (p, w) => {
	const P = p.map(([x, y]) => [x * KX, y * KY]), L = [], Q = []
	P.forEach((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2]; L.push([q[0] + n[0], q[1] + n[1]]); Q.unshift([q[0] - n[0], q[1] - n[1]]) })
	return r6([...L, ...Q, L[0]].map(([x, y]) => [x / KX, y / KY]))
}
for (const p of T.plazas) addPlaza({ r: p.r, i: p.i, c: 2 })
for (const w of T.walks) addPlaza({ r: buffer(w.p, w.w), i: [], c: 2 })
const lines = new Set([...D.hedges, ...D.ponds].map(r => JSON.stringify(r)))
for (const [k, list] of [['hedges', T.hedges], ['ponds', T.ponds]]) for (const r of list) if (!lines.has(JSON.stringify(r))) D[k].push(r)
D.walls = T.walls.map(({ p, h, w }) => ({ p, h, w }))
write('data/green.json', G); write('data/roads.json', R); write('data/park_detail.json', D)
console.log(count, 'walls', D.walls.length)
