// Footpaths by the Maiden Tower that OSM draws through what stands there (src/oldMonumentsCore.mjs), led round it: to
// the Bukhara caravanserai's gate, and round the market square's arcade and the chapel's footings. Found by their first
// and last points; used by build_roads.mjs. Run by itself it corrects data/roads.json in place:
//   node scripts/old_city_paths.mjs
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
const KX = Math.cos(40.375 * Math.PI / 180) * 111320, KY = 110540
const lonLat = ([x, z]) => [+(49.85 + x / KX).toFixed(6), +(40.375 - z / KY).toFixed(6)], MEET = [-1105, 943.8] // three of them meet at the arcade's corner
// [first, last] as OSM has them, then the line in scene metres; null: that point of OSM's own
const LED = [
	{ ends: [[-1081.9, 898.4], [-1090.9, 904]], p: [null, [-1085, 901.6], [-1088, 903.7]] },
	{ ends: [[-1107, 943.1], [-1028.5, 1025.1]], first: MEET },
	{ ends: [[-1123.3, 998.8], [-1107, 943.1]], p: [null, [-1113, 983], [-1102.6, 969.6], [-1104.6, 952], MEET] },
	{ ends: [[-1153.3, 951.2], [-1107, 943.1]], p: [null, [-1137.8, 942.1], [-1121.5, 932], [-1117.5, 930.6], [-1111.8, 930.4], MEET] },
]
const near = (c, [x, z]) => Math.hypot((c[0] - 49.85) * KX - x, -(c[1] - 40.375) * KY - z) < 0.6
export function leadRound(paths) {
	let n = 0
	for (const w of paths) {
		const e = LED.find(l => near(w.p[0], l.ends[0]) && near(w.p.at(-1), l.ends[1]))
		if (!e) continue
		w.p = e.first ? [lonLat(e.first), ...w.p.slice(1)] : [w.p[0], ...e.p.slice(1).map(lonLat)]; n++
	}
	return n
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
	const f = 'data/roads.json', doc = JSON.parse(fs.readFileSync(f)), n = leadRound(doc.paths)
	if (n) fs.writeFileSync(f, JSON.stringify(doc))
	console.log(n, 'of', LED.length, 'paths led round')
}
