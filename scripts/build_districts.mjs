#!/usr/bin/env node
// The districts and settlements of Baku by name and place, for the names that come up on the screen (src/areas.mjs).
//   node scripts/build_districts.mjs [saved Overpass answer]   > writes data/districts.json
import fs from 'node:fs'
const Q = '[out:json][timeout:50];(node["place"~"^(suburb|neighbourhood|quarter|town|village|borough|locality)$"](40.30,49.68,40.52,50.12););out body;'
const doc = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) : await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'user-agent': 'osm-build-script' }, body: new URLSearchParams({ data: Q }) }).then(r => { if (!r.ok) throw new Error('Overpass: ' + r.status); return r.json() })
const places = doc.elements.filter(e => e.tags?.name).map(e => [e.tags.name.replace(/ qəsəbəsi$/i, ''), +e.lon.toFixed(5), +e.lat.toFixed(5)]).sort((a, b) => a[0].localeCompare(b[0], 'az'))
fs.writeFileSync('data/districts.json', JSON.stringify({ source: '© OpenStreetMap contributors (ODbL)', places }))
console.log(places.length + ' places')
