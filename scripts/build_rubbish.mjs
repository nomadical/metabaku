// data/rubbish.json: where OpenStreetMap has rubbish containers (amenity=waste_disposal, and recycling containers) in Baku, as [lon, lat].
//   node scripts/build_rubbish.mjs [overpass answer.json]
// The rest of the city's are worked out by src/rubbishCore.mjs.
import { readFileSync, writeFileSync } from 'node:fs'
const q = '[out:json][timeout:45];(nwr["amenity"~"^(waste_disposal|recycling)$"](40.30,49.70,40.50,50.05););out center tags;'
const doc = process.argv[2] ? JSON.parse(readFileSync(process.argv[2])) : await (await fetch('https://overpass-api.de/api/interpreter?data=' + encodeURIComponent(q), { headers: { 'User-Agent': 'map-research' } })).json()
const spots = doc.elements.filter(e => /^(waste_disposal|recycling)$/.test(e.tags?.amenity) && e.tags.recycling_type !== 'centre').map(e => [e.lon ?? e.center.lon, e.lat ?? e.center.lat].map(v => +v.toFixed(6))).sort((a, b) => a[0] - b[0] || a[1] - b[1])
writeFileSync(new URL('../data/rubbish.json', import.meta.url), JSON.stringify({ source: 'Rubbish containers, © OpenStreetMap contributors (ODbL), by scripts/build_rubbish.mjs', spots }) + '\n')
console.log(spots.length, 'places')
